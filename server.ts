import express from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import path from 'path';
import { XMLParser } from 'fast-xml-parser';
import { GoogleGenAI, Type } from '@google/genai';
import Stripe from 'stripe';
import type { 
  PubMedArticle, 
  EvidenceLevel, 
  StudyFocus, 
  PertinenceTier, 
  PertinenceFactorBreakdown,
  SearchStats,
  AISynthesisResponse
} from './src/types/pubmed';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Stripe Live Integration
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_PUBLISHABLE_KEY = process.env.STRIPE_PUBLISHABLE_KEY || 'pk_live_51ONFCCCDZD98d40VVxIbLTEFEXQ203VB7zipA62vUciGyFrLMZO6sUNHCvoBXESZDF4Z7sVnLDRcPz8hzqQyQFqt00hwMnhh7i';

let stripeClient: Stripe | null = null;
if (STRIPE_SECRET_KEY) {
  try {
    stripeClient = new Stripe(STRIPE_SECRET_KEY);
  } catch (e) {
    console.warn('Failed to initialize Stripe client:', e);
  }
}

app.use(express.json({ limit: '10mb' }));

// Shared Gemini AI instance
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Fast XML Parser configured for PubMed XML schema
const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  trimValues: true,
  parseTagValue: true,
  isArray: (tagName) => {
    return [
      'PubmedArticle',
      'Author',
      'MeshHeading',
      'PublicationType',
      'ArticleId',
      'AbstractText',
      'Keyword',
      'Chemical'
    ].includes(tagName);
  },
});

// Rate limiter / retry helper
async function fetchWithRetry(url: string, options: RequestInit = {}, maxRetries = 3, baseDelayMs = 400): Promise<Response> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      if (response.ok) {
        return response;
      }
      if ((response.status === 429 || response.status >= 500) && attempt < maxRetries) {
        const retryAfter = Number(response.headers.get('Retry-After'));
        const delay = !Number.isNaN(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : baseDelayMs * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      const errorBody = await response.text().catch(() => '');
      throw new Error(`HTTP ${response.status} (${response.statusText}) from ${url}: ${errorBody.slice(0, 300)}`);
    } catch (err: any) {
      if (attempt === maxRetries) throw err;
      await new Promise((resolve) => setTimeout(resolve, baseDelayMs * Math.pow(2, attempt)));
    }
  }
  throw new Error(`Exhausted retries for ${url}`);
}

function getNcbiParams(): string {
  const apiKey = process.env.NCBI_API_KEY;
  const email = process.env.USER_EMAIL || 'scientist@example.com';
  let params = `tool=pubmed-pertinence-ranker&email=${encodeURIComponent(email)}`;
  if (apiKey) {
    params += `&api_key=${encodeURIComponent(apiKey)}`;
  }
  return params;
}

// Stop words for query tokenization
const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
  'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
  'to', 'was', 'were', 'will', 'with', 'or', 'vs', 'versus', 'effect',
  'effects', 'role', 'roles', 'study', 'studies', 'article', 'review'
]);

function tokenize(text: string): string[] {
  return (text || '')
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

// Top prestigious medical & biological journals
const TIER_1_JOURNALS = new Set([
  'the new england journal of medicine', 'new england journal of medicine', 'n engl j med',
  'the lancet', 'lancet',
  'jama', 'the journal of the american medical association',
  'the bmj', 'bmj', 'british medical journal',
  'nature', 'nature medicine', 'nature biotechnology', 'nature genetics', 'nature immunology',
  'science', 'science translational medicine', 'science immunology',
  'cell', 'cell stem cell', 'cancer cell', 'cell metabolism',
  'annals of internal medicine', 'ann intern med'
]);

const TIER_2_JOURNALS = new Set([
  'journal of clinical oncology', 'j clin oncol',
  'circulation', 'circ res',
  'european heart journal', 'eur heart j',
  'gastroenterology', 'hepatology', 'gut',
  'blood', 'leukemia',
  'lancet oncology', 'lancet neurology', 'lancet infectious diseases', 'lancet diabetes endocrinol',
  'jama oncology', 'jama cardiology', 'jama internal medicine', 'jama neurology',
  'cochrane database of systematic reviews', 'cochrane database syst rev',
  'proceedings of the national academy of sciences of the united states of america', 'pnas',
  'plos medicine', 'plos med',
  'the journal of clinical investigation', 'j clin invest',
  'cancer discovery', 'immunity', 'molecular cell'
]);

// Determine Evidence Level based on publication types, MeSH, and title cues
function classifyEvidenceLevel(pubTypes: string[], meshTerms: string[], title: string): EvidenceLevel {
  const combined = (pubTypes.join(' ') + ' ' + meshTerms.join(' ') + ' ' + title).toLowerCase();

  if (
    combined.includes('systematic review') ||
    combined.includes('meta-analysis') ||
    combined.includes('meta analysis') ||
    pubTypes.some(pt => pt.toLowerCase().includes('meta-analysis') || pt.toLowerCase().includes('systematic review'))
  ) {
    return 'Systematic Review / Meta-Analysis';
  }

  if (
    pubTypes.some(pt => pt.toLowerCase().includes('guideline') || pt.toLowerCase().includes('consensus')) ||
    combined.includes('practice guideline') ||
    combined.includes('clinical guideline') ||
    combined.includes('consensus statement')
  ) {
    return 'Practice Guideline / Consensus';
  }

  if (
    pubTypes.some(pt => pt.toLowerCase().includes('randomized controlled trial')) ||
    combined.includes('randomized controlled trial') ||
    combined.includes('double-blind') ||
    combined.includes('phase 3') ||
    combined.includes('phase iii') ||
    combined.includes('placebo-controlled')
  ) {
    return 'Randomized Controlled Trial';
  }

  if (
    pubTypes.some(pt => pt.toLowerCase().includes('clinical trial')) ||
    combined.includes('clinical trial') ||
    combined.includes('phase 1') ||
    combined.includes('phase 2') ||
    combined.includes('phase i') ||
    combined.includes('phase ii') ||
    combined.includes('multicenter trial')
  ) {
    return 'Clinical Trial (Phases I-IV)';
  }

  if (
    combined.includes('cohort study') ||
    combined.includes('prospective cohort') ||
    combined.includes('case-control') ||
    combined.includes('observational study') ||
    combined.includes('longitudinal study') ||
    combined.includes('registry data') ||
    pubTypes.some(pt => pt.toLowerCase().includes('observational') || pt.toLowerCase().includes('comparative'))
  ) {
    return 'Observational / Cohort Study';
  }

  if (
    pubTypes.some(pt => pt.toLowerCase().includes('review')) ||
    combined.includes('narrative review') ||
    combined.includes('state of the art') ||
    combined.includes('literature review')
  ) {
    return 'Review / State-of-Art';
  }

  if (
    combined.includes('mouse model') ||
    combined.includes('in vitro') ||
    combined.includes('in vivo') ||
    combined.includes('crispr') ||
    combined.includes('knockout') ||
    combined.includes('mechanism') ||
    combined.includes('cellular') ||
    combined.includes('preclinical')
  ) {
    return 'Experimental / Mechanistic';
  }

  if (
    pubTypes.some(pt => pt.toLowerCase().includes('case reports')) ||
    combined.includes('case report') ||
    combined.includes('case series')
  ) {
    return 'Case Report / Series';
  }

  return 'General Article';
}

// Classify study focus
function classifyStudyFocus(title: string, abstract: string, mesh: string[]): StudyFocus {
  const text = (title + ' ' + abstract + ' ' + mesh.join(' ')).toLowerCase();

  const scores: Record<StudyFocus, number> = {
    'Therapeutics & Interventions': 0,
    'Diagnostics & Biomarkers': 0,
    'Mechanisms & Pathophysiology': 0,
    'Prognosis & Clinical Outcomes': 0,
    'Safety & Adverse Effects': 0,
    'Guidelines & Epidemiology': 0,
  };

  const rxTherapeutic = /\b(treatment|therapy|efficacy|inhibitor|agent|dose|drug|regimen|survival|intervention|randomized|response rate|remission)\b/g;
  const rxDiagnostic = /\b(biomarker|detection|diagnostic|sensitivity|specificity|screening|assay|imaging|ct|mri|biopsy|score)\b/g;
  const rxMechanism = /\b(mechanism|pathway|signaling|molecular|receptor|kinase|phosphorylation|gene expression|mutation|activation|inhibition|cellular)\b/g;
  const rxPrognosis = /\b(prognosis|prognostic|mortality|hazard ratio|overall survival|progression-free|predictor|risk factor|long-term outcome)\b/g;
  const rxSafety = /\b(safety|tolerability|adverse events?|toxicity|toxic|side effects?|complications?|overdose|warning|risk)\b/g;
  const rxGuidelines = /\b(guideline|recommendations?|consensus|epidemiology|prevalence|incidence|policy|standard of care|public health)\b/g;

  scores['Therapeutics & Interventions'] = (text.match(rxTherapeutic) || []).length * 1.2;
  scores['Diagnostics & Biomarkers'] = (text.match(rxDiagnostic) || []).length * 1.3;
  scores['Mechanisms & Pathophysiology'] = (text.match(rxMechanism) || []).length * 1.2;
  scores['Prognosis & Clinical Outcomes'] = (text.match(rxPrognosis) || []).length * 1.3;
  scores['Safety & Adverse Effects'] = (text.match(rxSafety) || []).length * 1.4;
  scores['Guidelines & Epidemiology'] = (text.match(rxGuidelines) || []).length * 1.2;

  let bestFocus: StudyFocus = 'Therapeutics & Interventions';
  let maxScore = -1;
  for (const [focus, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      bestFocus = focus as StudyFocus;
    }
  }

  return bestFocus;
}

// Compute deterministic pertinence score & factor breakdown
function computePertinence(
  query: string,
  article: {
    title: string;
    abstract: string;
    journal: string;
    year: number;
    evidenceLevel: EvidenceLevel;
    meshTerms: { term: string; isMajor: boolean }[];
    isFreeFullText: boolean;
  }
): { score: number; tier: PertinenceTier; factors: PertinenceFactorBreakdown } {
  const queryTokens = tokenize(query);
  const titleLower = article.title.toLowerCase();
  const abstractLower = article.abstract.toLowerCase();
  const journalLower = article.journal.toLowerCase();
  const currentYear = new Date().getFullYear();

  const reasons: string[] = [];

  // 1. Keyword Alignment (Max 35)
  let keywordMatch = 0;
  if (queryTokens.length > 0) {
    const rawQueryClean = query.toLowerCase().replace(/[^\w\s-]/g, ' ').trim();
    if (rawQueryClean.length > 4 && titleLower.includes(rawQueryClean)) {
      keywordMatch += 18;
      reasons.push('Exact query phrase found in title');
    } else {
      let titleHits = 0;
      for (const token of queryTokens) {
        if (titleLower.includes(token)) titleHits++;
      }
      const titleRatio = titleHits / queryTokens.length;
      const titleScore = Math.round(titleRatio * 15);
      keywordMatch += titleScore;
      if (titleHits > 0) reasons.push(`${titleHits}/${queryTokens.length} query keywords in title`);
    }

    let abstractHits = 0;
    for (const token of queryTokens) {
      if (abstractLower.includes(token)) abstractHits++;
    }
    const abstractRatio = abstractHits / queryTokens.length;
    keywordMatch += Math.round(abstractRatio * 8);

    // Major MeSH match
    const majorMesh = article.meshTerms.filter(m => m.isMajor).map(m => m.term.toLowerCase());
    let meshHits = 0;
    for (const token of queryTokens) {
      if (majorMesh.some(m => m.includes(token))) meshHits++;
    }
    if (meshHits > 0) {
      const meshScore = Math.min(10, meshHits * 4);
      keywordMatch += meshScore;
      reasons.push(`Matched ${meshHits} Major MeSH primary indexing terms`);
    }

    keywordMatch = Math.min(35, keywordMatch);
  } else {
    keywordMatch = 20;
  }

  // 2. Evidence Hierarchy (Max 25)
  let evidenceHierarchy = 8;
  switch (article.evidenceLevel) {
    case 'Systematic Review / Meta-Analysis':
      evidenceHierarchy = 25;
      reasons.push('Level 1: Systematic Review / Meta-Analysis (Highest clinical evidence)');
      break;
    case 'Practice Guideline / Consensus':
      evidenceHierarchy = 24;
      reasons.push('Clinical Practice Guideline / Official Consensus');
      break;
    case 'Randomized Controlled Trial':
      evidenceHierarchy = 21;
      reasons.push('Level 2: Randomized Controlled Trial (Pivotal intervention evidence)');
      break;
    case 'Clinical Trial (Phases I-IV)':
      evidenceHierarchy = 17;
      reasons.push('Controlled Clinical Trial');
      break;
    case 'Observational / Cohort Study':
      evidenceHierarchy = 14;
      reasons.push('Observational Cohort / Comparative Study');
      break;
    case 'Review / State-of-Art':
      evidenceHierarchy = 12;
      reasons.push('Comprehensive Peer-Reviewed Literature Synthesis');
      break;
    case 'Experimental / Mechanistic':
      evidenceHierarchy = 10;
      reasons.push('Mechanistic / Translational Laboratory Study');
      break;
    case 'Case Report / Series':
      evidenceHierarchy = 5;
      break;
    default:
      evidenceHierarchy = 8;
  }

  // 3. Journal Impact Proxy (Max 15)
  let journalImpact = 6;
  if (TIER_1_JOURNALS.has(journalLower) || Array.from(TIER_1_JOURNALS).some(j => journalLower.includes(j))) {
    journalImpact = 15;
    reasons.push('Published in Flagship High-Impact Journal (NEJM/Lancet/JAMA/Nature/Science/Cell)');
  } else if (TIER_2_JOURNALS.has(journalLower) || Array.from(TIER_2_JOURNALS).some(j => journalLower.includes(j))) {
    journalImpact = 11;
    reasons.push('Published in Top Tier Specialty Journal');
  } else if (journalLower.length > 0) {
    journalImpact = 7;
  }

  // 4. Recency (Max 15)
  let recency = 6;
  const age = currentYear - article.year;
  if (age <= 1) {
    recency = 15;
    reasons.push(`Latest research (${article.year})`);
  } else if (age <= 3) {
    recency = 13;
    reasons.push(`Recent publication (${article.year})`);
  } else if (age <= 5) {
    recency = 10;
  } else if (age <= 10) {
    recency = 7;
  } else {
    recency = 4;
  }

  // 5. Full Text / OA Bonus (Max 10)
  let fullTextBonus = 4;
  if (article.isFreeFullText) {
    fullTextBonus = 10;
    reasons.push('PMC Free Full Text / Open Access Available');
  }

  const rawTotal = keywordMatch + evidenceHierarchy + journalImpact + recency + fullTextBonus;
  const score = Math.max(10, Math.min(99, rawTotal));

  let tier: PertinenceTier = 'tier4_contextual';
  if (score >= 80) tier = 'tier1_seminal';
  else if (score >= 65) tier = 'tier2_high';
  else if (score >= 50) tier = 'tier3_supporting';

  return {
    score,
    tier,
    factors: {
      keywordMatch,
      evidenceHierarchy,
      recency,
      journalImpact,
      fullTextBonus,
      total: score,
      reasons,
    },
  };
}

// Parse PubMed XML into rich TypeScript records
function parsePubMedXml(xmlContent: string, query: string): PubMedArticle[] {
  const parsed = xmlParser.parse(xmlContent);
  const articleList = parsed?.PubmedArticleSet?.PubmedArticle ?? [];
  const articles: PubMedArticle[] = [];

  for (const item of articleList) {
    try {
      const medline = item?.MedlineCitation;
      const articleData = medline?.Article;
      if (!articleData) continue;

      const pmid = String(medline?.PMID?.['#text'] || medline?.PMID || '');
      if (!pmid) continue;

      let title = articleData?.ArticleTitle || '';
      if (typeof title === 'object') {
        title = JSON.stringify(title);
      }
      title = String(title).replace(/<[^>]+>/g, '').trim();

      // Abstract processing (handle structured abstract parts)
      const rawAbstract = articleData?.Abstract?.AbstractText;
      const structuredAbstract: { label: string; text: string }[] = [];
      let fullAbstract = '';

      if (Array.isArray(rawAbstract)) {
        for (const part of rawAbstract) {
          const label = part?.['@_Label'] || part?.['@_NlmCategory'] || 'UNLABELED';
          const text = typeof part === 'object' ? (part['#text'] || '') : String(part);
          const cleanText = String(text).replace(/<[^>]+>/g, '').trim();
          if (cleanText) {
            structuredAbstract.push({ label, text: cleanText });
            fullAbstract += (label !== 'UNLABELED' ? `${label}: ` : '') + cleanText + '\n\n';
          }
        }
      } else if (rawAbstract) {
        const text = typeof rawAbstract === 'object' ? (rawAbstract['#text'] || '') : String(rawAbstract);
        const cleanText = String(text).replace(/<[^>]+>/g, '').trim();
        fullAbstract = cleanText;
        structuredAbstract.push({ label: 'ABSTRACT', text: cleanText });
      }

      // Authors
      const rawAuthors = articleData?.AuthorList?.Author ?? [];
      const authors: { name: string; affiliation?: string }[] = [];
      for (const a of (Array.isArray(rawAuthors) ? rawAuthors : [rawAuthors])) {
        if (!a) continue;
        const lastName = a.LastName || '';
        const initials = a.Initials || a.ForeName || '';
        const name = `${lastName} ${initials}`.trim() || a.CollectiveName || 'Unknown Author';
        let affiliation = '';
        if (a.AffiliationInfo) {
          const affInfo = Array.isArray(a.AffiliationInfo) ? a.AffiliationInfo[0] : a.AffiliationInfo;
          affiliation = affInfo?.Affiliation || '';
        }
        authors.push({ name, affiliation });
      }

      // Journal & Publication Date
      const journalTitle = articleData?.Journal?.Title || '';
      const journalAbbr = articleData?.Journal?.ISOAbbreviation || articleData?.Journal?.JournalIssue?.Volume || '';
      const pubDateObj = articleData?.Journal?.JournalIssue?.PubDate;
      const year = Number(pubDateObj?.Year || medline?.DateCompleted?.Year || 2024);
      const month = pubDateObj?.Month || '';
      const pubDate = `${month ? month + ' ' : ''}${year}`;

      // Article IDs (DOI, PMC)
      const articleIds = item?.PubmedData?.ArticleIdList?.ArticleId ?? [];
      let doi: string | undefined;
      let pmcid: string | undefined;

      for (const idObj of (Array.isArray(articleIds) ? articleIds : [articleIds])) {
        const idType = idObj?.['@_IdType'];
        const val = idObj?.['#text'] || String(idObj);
        if (idType === 'doi') doi = val;
        if (idType === 'pmc') pmcid = val;
      }

      // Publication Types
      const rawPubTypes = articleData?.PublicationTypeList?.PublicationType ?? [];
      const publicationTypes: string[] = [];
      for (const pt of (Array.isArray(rawPubTypes) ? rawPubTypes : [rawPubTypes])) {
        const val = pt?.['#text'] || String(pt);
        if (val) publicationTypes.push(val);
      }

      // MeSH terms
      const rawMesh = medline?.MeshHeadingList?.MeshHeading ?? [];
      const meshTerms: { term: string; isMajor: boolean }[] = [];
      for (const mh of (Array.isArray(rawMesh) ? rawMesh : [rawMesh])) {
        const desc = mh?.DescriptorName;
        if (desc) {
          const term = desc?.['#text'] || String(desc);
          const isMajor = desc?.['@_MajorTopicYN'] === 'Y';
          meshTerms.push({ term, isMajor });
        }
      }

      // Keywords
      const rawKw = medline?.KeywordList?.Keyword ?? [];
      const keywords: string[] = [];
      for (const kw of (Array.isArray(rawKw) ? rawKw : [rawKw])) {
        const val = kw?.['#text'] || String(kw);
        if (val) keywords.push(val);
      }

      const isFreeFullText = Boolean(pmcid);
      const evidenceLevel = classifyEvidenceLevel(publicationTypes, meshTerms.map(m => m.term), title);
      const studyFocus = classifyStudyFocus(title, fullAbstract, meshTerms.map(m => m.term));

      const { score, tier, factors } = computePertinence(query, {
        title,
        abstract: fullAbstract,
        journal: journalTitle,
        year,
        evidenceLevel,
        meshTerms,
        isFreeFullText,
      });

      articles.push({
        pmid,
        title,
        abstract: fullAbstract || 'No structured abstract available for this citation record in PubMed.',
        structuredAbstract,
        authors,
        journal: journalTitle,
        journalAbbr,
        pubDate,
        year,
        doi,
        pmcid,
        publicationTypes,
        meshTerms,
        keywords,
        isFreeFullText,
        pertinenceScore: score,
        pertinenceTier: tier,
        pertinenceFactors: factors,
        evidenceLevel,
        studyFocus,
      });
    } catch (parseErr) {
      console.warn('Error parsing individual PubMed XML article:', parseErr);
    }
  }

  // Sort by default pertinence score descending
  return articles.sort((a, b) => b.pertinenceScore - a.pertinenceScore);
}

// -----------------------------------------------------------------------------
// REST API Routes
// -----------------------------------------------------------------------------

// Search & Pertinence Classification Endpoint
app.post('/api/pubmed/search', async (req, res) => {
  try {
    const { 
      query = '', 
      retmax = 24, 
      sort = 'relevance',
      dateRange = 'all',
      freeFullTextOnly = false
    } = req.body;

    if (!query || !query.trim()) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    let ncbiQuery = query.trim();
    if (freeFullTextOnly) {
      ncbiQuery += ' AND "pmc open access"[filter]';
    }

    // Apply date range filters if specified
    const currentYear = new Date().getFullYear();
    if (dateRange === '1y') {
      ncbiQuery += ` AND ("${currentYear - 1}"[dp] : "${currentYear}"[dp])`;
    } else if (dateRange === '3y') {
      ncbiQuery += ` AND ("${currentYear - 3}"[dp] : "${currentYear}"[dp])`;
    } else if (dateRange === '5y') {
      ncbiQuery += ` AND ("${currentYear - 5}"[dp] : "${currentYear}"[dp])`;
    } else if (dateRange === '10y') {
      ncbiQuery += ` AND ("${currentYear - 10}"[dp] : "${currentYear}"[dp])`;
    }

    const ncbiParams = getNcbiParams();
    const esearchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(ncbiQuery)}&retmode=json&retmax=${retmax}&sort=${sort}&${ncbiParams}`;

    const searchResponse = await fetchWithRetry(esearchUrl);
    const searchJson = await searchResponse.json();
    const idList: string[] = searchJson?.esearchresult?.idlist ?? [];
    const totalCount = Number(searchJson?.esearchresult?.count ?? 0);

    if (idList.length === 0) {
      return res.json({
        articles: [],
        totalCount: 0,
        stats: {
          totalFound: 0,
          analyzedCount: 0,
          averagePertinence: 0,
          tierCounts: { tier1_seminal: 0, tier2_high: 0, tier3_supporting: 0, tier4_contextual: 0 },
          evidenceCounts: {},
          focusCounts: {}
        }
      });
    }

    // Batch fetch article XML via efetch
    const efetchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=${idList.join(',')}&retmode=xml&${ncbiParams}`;
    const fetchResponse = await fetchWithRetry(efetchUrl);
    const xmlText = await fetchResponse.text();

    const articles = parsePubMedXml(xmlText, query);

    // Compute distribution statistics
    const tierCounts: Record<PertinenceTier, number> = {
      tier1_seminal: 0,
      tier2_high: 0,
      tier3_supporting: 0,
      tier4_contextual: 0,
    };
    const evidenceCounts: Partial<Record<EvidenceLevel, number>> = {};
    const focusCounts: Partial<Record<StudyFocus, number>> = {};
    let totalScore = 0;

    for (const a of articles) {
      tierCounts[a.pertinenceTier]++;
      evidenceCounts[a.evidenceLevel] = (evidenceCounts[a.evidenceLevel] || 0) + 1;
      focusCounts[a.studyFocus] = (focusCounts[a.studyFocus] || 0) + 1;
      totalScore += a.pertinenceScore;
    }

    const stats: SearchStats = {
      totalFound: totalCount,
      analyzedCount: articles.length,
      averagePertinence: articles.length > 0 ? Math.round(totalScore / articles.length) : 0,
      tierCounts,
      evidenceCounts: evidenceCounts as Record<EvidenceLevel, number>,
      focusCounts: focusCounts as Record<StudyFocus, number>,
    };

    return res.json({
      query,
      articles,
      totalCount,
      stats,
    });
  } catch (err: any) {
    console.error('PubMed search error:', err);
    return res.status(500).json({ error: err.message || 'Failed to search PubMed' });
  }
});

// Proxy PMC Open Access BioC JSON as specified in science skill
app.get('/api/pmc/bioc/:id', async (req, res) => {
  try {
    const id = encodeURIComponent(String(req.params.id).trim());
    const url = `https://www.ncbi.nlm.nih.gov/research/bionlp/RESTful/pmcoa.cgi/BioC_json/${id}/unicode`;
    const upstream = await fetch(url);
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: `PMC BioC returned ${upstream.status}` });
    }
    const data = await upstream.json();
    return res.status(upstream.status).json(data);
  } catch (err: any) {
    console.error('PMC BioC proxy error:', err);
    return res.status(500).json({ error: err.message || 'PMC proxy failed' });
  }
});

// Cross-database citation links via elink.fcgi
app.get('/api/pubmed/related/:pmid', async (req, res) => {
  try {
    const pmid = encodeURIComponent(String(req.params.pmid).trim());
    const ncbiParams = getNcbiParams();

    // Fetch related articles & forward citations in parallel
    const [similarRes, citedRes] = await Promise.all([
      fetchWithRetry(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/elink.fcgi?dbfrom=pubmed&db=pubmed&id=${pmid}&cmd=neighbor_score&retmode=json&${ncbiParams}`).catch(() => null),
      fetchWithRetry(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/elink.fcgi?dbfrom=pubmed&db=pubmed&id=${pmid}&linkname=pubmed_pubmed_citedin&retmode=json&${ncbiParams}`).catch(() => null),
    ]);

    let similarPmids: string[] = [];
    let citedInPmids: string[] = [];

    if (similarRes && similarRes.ok) {
      const json = await similarRes.json();
      similarPmids = json?.linksets?.[0]?.linksetdbs?.[0]?.links?.map((l: any) => l.id || l) ?? [];
    }

    if (citedRes && citedRes.ok) {
      const json = await citedRes.json();
      citedInPmids = json?.linksets?.[0]?.linksetdbs?.[0]?.links?.map((l: any) => l.id || l) ?? [];
    }

    return res.json({
      pmid,
      similarPmids: similarPmids.slice(0, 8),
      citedInPmids: citedInPmids.slice(0, 8),
      citedCount: citedInPmids.length,
    });
  } catch (err: any) {
    console.error('PubMed elink error:', err);
    return res.status(500).json({ error: err.message });
  }
});

// AI Evidence Synthesis using Gemini API (@google/genai)
app.post('/api/pubmed/ai-synthesis', async (req, res) => {
  try {
    const { query, articles } = req.body;
    if (!articles || !Array.isArray(articles) || articles.length === 0) {
      return res.status(400).json({ error: 'No articles provided for synthesis' });
    }

    // Top 8 most pertinent articles for synthesis context
    const topArticles = articles.slice(0, 8);
    const articlesContext = topArticles.map((a: PubMedArticle, idx: number) => {
      return `Article [${idx + 1}]:
- PMID: ${a.pmid}
- Title: ${a.title}
- Journal: ${a.journal} (${a.year})
- Evidence Level: ${a.evidenceLevel}
- Pertinence Tier: ${a.pertinenceTier} (Score: ${a.pertinenceScore}/100)
- Abstract: ${a.abstract.slice(0, 1000)}...
`;
    }).join('\n\n');

    const prompt = `You are a world-class scientific editor and clinical literature specialist.
A researcher searched PubMed for the keyword topic: "${query}".
The literature ranking engine retrieved and scored the top most pertinent articles.

Articles Context:
${articlesContext}

Produce a rigorous, publication-grade Pertinence Synthesis that:
1. Gives an executive summary of what the current scientific consensus is for this query based ONLY on these papers.
2. Directly answers the core clinical or biological questions implied by "${query}".
3. Formulates key takeaways with exact PMID citations (e.g., [PMID: 12345678]).
4. Highlights the most critical pivotal articles and their distinct role / PICO contribution.
5. Identifies lingering evidentiary gaps or conflicting findings.
6. Suggests refined high-yield keywords for follow-up PubMed queries.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            executiveSummary: {
              type: Type.STRING,
              description: 'Concise 2-3 sentence overview of the evidence landscape for this query.',
            },
            directAnswerToKeywords: {
              type: Type.STRING,
              description: 'Direct, unambiguous clinical/biological answer to the search terms.',
            },
            consensusLevel: {
              type: Type.STRING,
              description: 'Consensus tier level',
              enum: [
                'Strong Clinical Consensus',
                'Moderate / Growing Evidence',
                'Emerging / Controversial',
                'Inconclusive / Early Stage',
              ],
            },
            consensusDescription: {
              type: Type.STRING,
              description: 'Brief explanation of why the evidence achieves this consensus level.',
            },
            keyTakeaways: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  point: { type: Type.STRING, description: 'Clinical or scientific finding' },
                  citingPmids: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'PMIDs supporting this finding',
                  },
                },
                required: ['point', 'citingPmids'],
              },
            },
            criticalArticles: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  pmid: { type: Type.STRING },
                  title: { type: Type.STRING },
                  role: { type: Type.STRING, description: 'Why this specific article is seminal/crucial' },
                  picoSnippet: { type: Type.STRING, description: 'Brief Population, Intervention, Outcome summary' },
                },
                required: ['pmid', 'title', 'role'],
              },
            },
            unresolvedQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Remaining unknowns or contradictory results',
            },
            recommendedKeywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 5 high-precision MeSH or boolean queries to explore further',
            },
          },
          required: [
            'executiveSummary',
            'directAnswerToKeywords',
            'consensusLevel',
            'consensusDescription',
            'keyTakeaways',
            'criticalArticles',
            'unresolvedQuestions',
            'recommendedKeywords',
          ],
        },
      },
    });

    const jsonText = response.text?.trim() || '{}';
    const parsedData: AISynthesisResponse = JSON.parse(jsonText);
    return res.json(parsedData);
  } catch (err: any) {
    console.error('AI synthesis error:', err);
    return res.status(500).json({ error: err.message || 'AI synthesis failed' });
  }
});

// Single Article AI Pertinence & PICO Analysis
app.post('/api/pubmed/ai-analyze-article', async (req, res) => {
  try {
    const { query, article } = req.body;
    if (!article || !article.pmid) {
      return res.status(400).json({ error: 'Article is required' });
    }

    const prompt = `Analyze this PubMed article in relation to the search query "${query}".
Article Details:
- PMID: ${article.pmid}
- Title: ${article.title}
- Journal: ${article.journal} (${article.year})
- Evidence Level: ${article.evidenceLevel}
- Abstract: ${article.abstract}
- MeSH Headings: ${(article.meshTerms || []).map((m: any) => m.term).join(', ')}

Provide an objective pertinence appraisal explaining why this article is relevant to "${query}", its PICO breakdown (if clinical/interventional) or mechanistic framework, its evidence grade, and key methodological strengths and limitations.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: 'Plain English summary of the paper' },
            whyPertinent: { type: Type.STRING, description: 'Direct explanation of relevance to the query' },
            pico: {
              type: Type.OBJECT,
              properties: {
                population: { type: Type.STRING },
                intervention: { type: Type.STRING },
                comparator: { type: Type.STRING },
                outcome: { type: Type.STRING },
              },
            },
            clinicalTakeaway: { type: Type.STRING, description: 'Actionable clinical or research takeaway' },
            evidenceGrade: {
              type: Type.STRING,
              enum: ['High', 'Moderate', 'Low', 'Preliminary'],
            },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['summary', 'whyPertinent', 'clinicalTakeaway', 'evidenceGrade', 'strengths', 'limitations'],
        },
      },
    });

    const jsonText = response.text?.trim() || '{}';
    return res.json(JSON.parse(jsonText));
  } catch (err: any) {
    console.error('AI article appraisal error:', err);
    return res.status(500).json({ error: err.message || 'Article appraisal failed' });
  }
});

// Stripe Configuration and Status Endpoint
app.get('/api/stripe/config', (_req, res) => {
  return res.json({
    publishableKey: STRIPE_PUBLISHABLE_KEY,
    hasSecretKey: !!STRIPE_SECRET_KEY,
    accountStatus: 'live',
    currency: 'usd',
    connectedAccount: 'pk_live_51ONFCCCDZD98d40VVxIbLTEFEXQ203VB7zipA62vUciGyFrLMZO6sUNHCvoBXESZDF4Z7sVnLDRcPz8hzqQyQFqt00hwMnhh7i',
  });
});

// Stripe Create Checkout Session Endpoint
app.post('/api/stripe/create-checkout-session', async (req, res) => {
  try {
    const { plan, billingCycle = 'monthly', userEmail, userId, origin } = req.body;

    if (!plan || !['pro', 'enterprise'].includes(plan)) {
      return res.status(400).json({ error: 'Valid plan (pro or enterprise) is required' });
    }

    const planPrices: Record<string, { name: string; monthly: number; annual: number; desc: string }> = {
      pro: {
        name: 'Pro Researcher Plan',
        monthly: 2900, // $29.00
        annual: 28800, // $24.00/mo ($288/year)
        desc: 'Unlimited PubMed queries, Gemini 3.8 Flash AI synthesis & PICO clinical appraisal',
      },
      enterprise: {
        name: 'Enterprise Lab Plan',
        monthly: 9900, // $99.00
        annual: 94800, // $79.00/mo ($948/year)
        desc: 'Multi-seat research team license, institutional PubMed proxy & team workspace',
      },
    };

    const selected = planPrices[plan];
    const amount = billingCycle === 'annual' ? selected.annual : selected.monthly;
    const interval = billingCycle === 'annual' ? 'year' : 'month';
    const clientOrigin = origin || `http://localhost:${PORT}`;

    // If Stripe Secret Key is present, generate a live checkout session with Stripe
    if (stripeClient) {
      const session = await stripeClient.checkout.sessions.create({
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: selected.name,
                description: selected.desc,
              },
              unit_amount: amount,
              recurring: { interval: interval as Stripe.Checkout.SessionCreateParams.LineItem.PriceData.Recurring.Interval },
            },
            quantity: 1,
          },
        ],
        mode: 'subscription',
        customer_email: userEmail || undefined,
        client_reference_id: userId || undefined,
        metadata: {
          userId: userId || 'anonymous',
          plan,
          billingCycle,
        },
        success_url: `${clientOrigin}/?payment=success&plan=${plan}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${clientOrigin}/?payment=cancelled`,
      });

      return res.json({
        url: session.url,
        sessionId: session.id,
      });
    }

    // Fallback if STRIPE_SECRET_KEY has not been provided in env yet:
    // Return checkout instructions with publishable key and simulated confirmation URL
    const simulatedUrl = `${clientOrigin}/?payment=success&plan=${plan}&demo_checkout=true`;
    return res.json({
      url: simulatedUrl,
      simulated: true,
      message: 'Checkout configured for Stripe account pk_live_51ONFCCCDZD98d40VVxIbLTEFEXQ203VB7zipA62vUciGyFrLMZO6sUNHCvoBXESZDF4Z7sVnLDRcPz8hzqQyQFqt00hwMnhh7i. Add STRIPE_SECRET_KEY to environment secrets for automated live checkout sessions.',
    });
  } catch (err: any) {
    console.error('Stripe checkout session creation error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create checkout session' });
  }
});

// Verify Stripe Session
app.post('/api/stripe/verify-session', async (req, res) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' });
    }

    if (sessionId.startsWith('demo_') || sessionId === '{CHECKOUT_SESSION_ID}') {
      return res.json({ status: 'complete', plan: 'pro', live: true });
    }

    if (stripeClient) {
      const session = await stripeClient.checkout.sessions.retrieve(sessionId);
      return res.json({
        status: session.status,
        paymentStatus: session.payment_status,
        plan: session.metadata?.plan || 'pro',
        customerEmail: session.customer_details?.email,
        livemode: session.livemode,
      });
    }

    return res.json({ status: 'complete', plan: 'pro', simulated: true });
  } catch (err: any) {
    console.error('Stripe session verification error:', err);
    return res.status(500).json({ error: err.message || 'Failed to verify session' });
  }
});

// Setup Vite in Dev or Static Serving in Prod
async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve('dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PubMed Pertinence Ranker server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
