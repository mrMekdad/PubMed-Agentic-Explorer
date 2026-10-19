export type PertinenceTier = 
  | 'tier1_seminal'     // >= 80
  | 'tier2_high'        // 65 - 79
  | 'tier3_supporting'  // 50 - 64
  | 'tier4_contextual'; // < 50

export type EvidenceLevel =
  | 'Systematic Review / Meta-Analysis'
  | 'Randomized Controlled Trial'
  | 'Clinical Trial (Phases I-IV)'
  | 'Practice Guideline / Consensus'
  | 'Observational / Cohort Study'
  | 'Review / State-of-Art'
  | 'Experimental / Mechanistic'
  | 'Case Report / Series'
  | 'General Article';

export type StudyFocus =
  | 'Therapeutics & Interventions'
  | 'Diagnostics & Biomarkers'
  | 'Mechanisms & Pathophysiology'
  | 'Prognosis & Clinical Outcomes'
  | 'Safety & Adverse Effects'
  | 'Guidelines & Epidemiology';

export interface AuthorInfo {
  name: string;
  affiliation?: string;
}

export interface StructuredAbstractSection {
  label: string;
  text: string;
}

export interface PertinenceFactorBreakdown {
  keywordMatch: number;        // Max 35
  evidenceHierarchy: number;   // Max 25
  recency: number;             // Max 15
  journalImpact: number;       // Max 15
  fullTextBonus: number;       // Max 10
  total: number;               // 0 - 100
  reasons: string[];
}

export interface ArticleAiAnalysis {
  summary: string;
  whyPertinent: string;
  pico?: {
    population?: string;
    intervention?: string;
    comparator?: string;
    outcome?: string;
  };
  clinicalTakeaway: string;
  evidenceGrade: 'High' | 'Moderate' | 'Low' | 'Preliminary';
  strengths: string[];
  limitations: string[];
}

export interface PubMedArticle {
  pmid: string;
  title: string;
  abstract: string;
  structuredAbstract: StructuredAbstractSection[];
  authors: AuthorInfo[];
  journal: string;
  journalAbbr: string;
  pubDate: string;
  year: number;
  doi?: string;
  pmcid?: string;
  publicationTypes: string[];
  meshTerms: { term: string; isMajor: boolean }[];
  keywords: string[];
  isFreeFullText: boolean;
  pertinenceScore: number;
  pertinenceTier: PertinenceTier;
  pertinenceFactors: PertinenceFactorBreakdown;
  evidenceLevel: EvidenceLevel;
  studyFocus: StudyFocus;
  aiAnalysis?: ArticleAiAnalysis;
}

export interface SearchStats {
  totalFound: number;
  analyzedCount: number;
  averagePertinence: number;
  tierCounts: Record<PertinenceTier, number>;
  evidenceCounts: Record<EvidenceLevel, number>;
  focusCounts: Record<StudyFocus, number>;
}

export interface AISynthesisResponse {
  executiveSummary: string;
  directAnswerToKeywords: string;
  consensusLevel: 'Strong Clinical Consensus' | 'Moderate / Growing Evidence' | 'Emerging / Controversial' | 'Inconclusive / Early Stage';
  consensusDescription: string;
  keyTakeaways: {
    point: string;
    citingPmids: string[];
  }[];
  criticalArticles: {
    pmid: string;
    title: string;
    role: string;
    picoSnippet?: string;
  }[];
  unresolvedQuestions: string[];
  recommendedKeywords: string[];
}

export interface SearchFilters {
  query: string;
  evidenceLevels: EvidenceLevel[];
  dateRange: 'all' | '1y' | '3y' | '5y' | '10y';
  minPertinence: number;
  freeFullTextOnly: boolean;
  selectedFocus?: StudyFocus | 'all';
  sortBy: 'pertinence' | 'evidence' | 'pub_date' | 'title';
}
