import React, { useState, useEffect } from 'react';
import { 
  X, 
  Sparkles, 
  ExternalLink, 
  FileText, 
  Copy, 
  Bookmark, 
  BookmarkCheck, 
  Check, 
  Network, 
  BrainCircuit, 
  Layers
} from 'lucide-react';
import type { PubMedArticle, ArticleAiAnalysis } from '../types/pubmed';
import { PertinenceBadge } from './PertinenceBadge';
import { HighlightText } from '../utils/highlighter';
import { formatAPA, formatBibTeX, formatAMA } from '../utils/citation';

interface ArticleInspectorModalProps {
  article: PubMedArticle | null;
  searchQuery: string;
  isSaved: boolean;
  onToggleSave: (article: PubMedArticle) => void;
  onClose: () => void;
  onSelectRelatedPmid: (pmid: string) => void;
}

export const ArticleInspectorModal: React.FC<ArticleInspectorModalProps> = ({
  article,
  searchQuery,
  isSaved,
  onToggleSave,
  onClose,
  onSelectRelatedPmid,
}) => {
  const [activeTab, setActiveTab] = useState<'abstract' | 'aiCritique' | 'citations' | 'pmcFullText'>('abstract');
  const [aiAnalysis, setAiAnalysis] = useState<ArticleAiAnalysis | null>(null);
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Related & citing articles from ELink
  const [relatedData, setRelatedData] = useState<{ similarPmids: string[]; citedInPmids: string[]; citedCount: number } | null>(null);
  const [isLoadingRelated, setIsLoadingRelated] = useState(false);

  // PMC BioC Full Text state
  const [pmcBioCText, setPmcBioCText] = useState<string | null>(null);
  const [isLoadingPmc, setIsLoadingPmc] = useState(false);
  const [pmcError, setPmcError] = useState<string | null>(null);

  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);

  useEffect(() => {
    if (!article) return;
    setActiveTab('abstract');
    setAiAnalysis(article.aiAnalysis || null);
    setRelatedData(null);
    setPmcBioCText(null);
    setAiError(null);
    setPmcError(null);

    // Fetch ELink related papers
    setIsLoadingRelated(true);
    fetch(`/api/pubmed/related/${article.pmid}`)
      .then(res => res.json())
      .then(data => {
        setRelatedData(data);
      })
      .catch(err => console.warn('Failed to load related links:', err))
      .finally(() => setIsLoadingRelated(false));

    // If has PMCID, prefetch BioC full text if user switches
    if (article.pmcid) {
      setIsLoadingPmc(true);
      fetch(`/api/pmc/bioc/${article.pmcid}`)
        .then(async res => {
          if (!res.ok) throw new Error(`PMC returned ${res.status}`);
          const json = await res.json();
          // Extract text passages from BioC JSON
          let extracted = '';
          const documents = json?.documents ?? [];
          for (const doc of documents) {
            for (const pass of (doc?.passages ?? [])) {
              if (pass.text) {
                const section = pass.infons?.section_type || '';
                if (section && section !== 'ABSTRACT') {
                  extracted += `[${section}]\n${pass.text}\n\n`;
                } else if (!section) {
                  extracted += `${pass.text}\n\n`;
                }
              }
            }
          }
          setPmcBioCText(extracted || 'Full text extracted from PMC Open Access BioC JSON.');
        })
        .catch(err => setPmcError(err.message))
        .finally(() => setIsLoadingPmc(false));
    }
  }, [article?.pmid]);

  if (!article) return null;

  const handleGenerateAiCritique = async () => {
    setIsLoadingAi(true);
    setAiError(null);
    try {
      const res = await fetch('/api/pubmed/ai-analyze-article', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery, article }),
      });
      if (!res.ok) throw new Error('Failed to generate AI appraisal');
      const data: ArticleAiAnalysis = await res.json();
      setAiAnalysis(data);
    } catch (err: any) {
      setAiError(err.message || 'AI analysis failed');
    } finally {
      setIsLoadingAi(false);
    }
  };

  const copyCitation = (format: 'APA' | 'AMA' | 'BibTeX') => {
    let str = '';
    if (format === 'APA') str = formatAPA(article);
    else if (format === 'AMA') str = formatAMA(article);
    else if (format === 'BibTeX') str = formatBibTeX(article);

    navigator.clipboard.writeText(str);
    setCopiedFormat(format);
    setTimeout(() => setCopiedFormat(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Top Header */}
        <div className="p-4 sm:p-6 border-b border-slate-200 flex items-start justify-between gap-4 bg-slate-50/70">
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <PertinenceBadge
                score={article.pertinenceScore}
                tier={article.pertinenceTier}
                factors={article.pertinenceFactors}
                size="lg"
              />
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-purple-50 text-purple-800 border border-purple-200">
                {article.evidenceLevel}
              </span>
              <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-white text-slate-700 border border-slate-200">
                {article.studyFocus}
              </span>
              {article.isFreeFullText && (
                <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                  PMC Open Access
                </span>
              )}
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
              {article.title}
            </h2>

            <div className="text-xs text-slate-600 flex items-center gap-2 flex-wrap">
              <span className="italic font-semibold text-slate-800">{article.journal}</span>
              <span>•</span>
              <span className="font-mono">{article.pubDate || article.year}</span>
              <span>•</span>
              <span className="font-mono font-bold text-slate-800">PMID: {article.pmid}</span>
              {article.doi && (
                <>
                  <span>•</span>
                  <a
                    href={`https://doi.org/${article.doi}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline flex items-center gap-0.5"
                  >
                    <span>DOI: {article.doi}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleSave(article)}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
              }`}
              title={isSaved ? 'Saved to library' : 'Save to library'}
            >
              {isSaved ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-white text-slate-500 hover:text-slate-800 border border-slate-300 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-4 sm:px-6 border-b border-slate-200 bg-white overflow-x-auto text-xs sm:text-sm font-semibold">
          <button
            onClick={() => setActiveTab('abstract')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'abstract'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Abstract & Details</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('aiCritique');
              if (!aiAnalysis && !isLoadingAi) {
                handleGenerateAiCritique();
              }
            }}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'aiCritique'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>AI Pertinence & PICO</span>
          </button>

          <button
            onClick={() => setActiveTab('citations')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'citations'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Network className="w-4 h-4" />
            <span>Citation Network & ELink</span>
          </button>

          {article.isFreeFullText && (
            <button
              onClick={() => setActiveTab('pmcFullText')}
              className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'pmcFullText'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Layers className="w-4 h-4 text-emerald-600" />
              <span>PMC BioC Full-Text</span>
            </button>
          )}
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5 text-slate-800 text-xs sm:text-sm">
          {/* Tab 1: Abstract & Details */}
          {activeTab === 'abstract' && (
            <div className="space-y-5">
              {/* Abstract */}
              <div>
                <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider mb-2">
                  Abstract
                </h3>
                {article.structuredAbstract.length > 0 ? (
                  <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200 leading-relaxed">
                    {article.structuredAbstract.map((sec, idx) => (
                      <div key={idx}>
                        <div className="font-bold text-xs uppercase tracking-wider text-blue-900 mb-1">
                          {sec.label}
                        </div>
                        <p className="text-slate-700 text-xs sm:text-sm">
                          <HighlightText text={sec.text} query={searchQuery} />
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 leading-relaxed text-slate-700">
                    <HighlightText text={article.abstract} query={searchQuery} />
                  </div>
                )}
              </div>

              {/* Authors & Affiliations */}
              <div>
                <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider mb-2">
                  Authors & Institutional Affiliations
                </h3>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg p-3 bg-white space-y-2">
                  {article.authors.map((auth, idx) => (
                    <div key={idx} className="pt-1.5 first:pt-0">
                      <div className="font-semibold text-slate-900">{auth.name}</div>
                      {auth.affiliation && (
                        <div className="text-[11px] text-slate-500 leading-snug">{auth.affiliation}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* MeSH Headings & Descriptors */}
              {article.meshTerms.length > 0 && (
                <div>
                  <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider mb-2">
                    Medical Subject Headings (MeSH)
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {article.meshTerms.map((m, idx) => (
                      <span
                        key={idx}
                        className={`text-xs px-2.5 py-1 rounded-md border ${
                          m.isMajor
                            ? 'bg-blue-50 text-blue-800 border-blue-300 font-semibold'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {m.isMajor ? `★ ${m.term}` : m.term}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Citation Formats */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-2 flex items-center justify-between">
                  <span>Bibliographic Citations</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['APA', 'AMA', 'BibTeX'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => copyCitation(fmt)}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 font-medium text-xs rounded-lg border border-slate-300 shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      {copiedFormat === fmt ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedFormat === fmt ? 'Copied' : `Copy ${fmt}`}</span>
                    </button>
                  ))}
                  <a
                    href={`https://pubmed.ncbi.nlm.nih.gov/${article.pmid}/`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors"
                  >
                    <span>View on PubMed</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: AI Pertinence Critique */}
          {activeTab === 'aiCritique' && (
            <div className="space-y-4">
              {isLoadingAi ? (
                <div className="p-10 text-center space-y-3">
                  <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-slate-600 font-medium">
                    Analyzing study pertinence, PICO elements, and methodological rigor with Gemini...
                  </p>
                </div>
              ) : aiError ? (
                <div className="p-4 rounded-lg bg-red-50 text-red-700 border border-red-200">
                  <p>Error generating AI analysis: {aiError}</p>
                  <button
                    onClick={handleGenerateAiCritique}
                    className="mt-2 px-3 py-1 bg-red-600 text-white text-xs rounded font-medium"
                  >
                    Retry Analysis
                  </button>
                </div>
              ) : aiAnalysis ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-indigo-900 text-xs uppercase tracking-wider flex items-center gap-1">
                        <BrainCircuit className="w-4 h-4 text-indigo-600" />
                        Why This Paper is Pertinent to "{searchQuery}"
                      </span>
                      <span className="font-bold text-xs px-2 py-0.5 rounded bg-white text-indigo-800 border border-indigo-200">
                        Evidence Grade: {aiAnalysis.evidenceGrade}
                      </span>
                    </div>
                    <p className="text-slate-800 text-xs sm:text-sm leading-relaxed">
                      {aiAnalysis.whyPertinent}
                    </p>
                  </div>

                  {/* Plain Language Summary */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="font-bold text-slate-900 text-xs uppercase tracking-wider block mb-1">
                      Study Summary
                    </span>
                    <p className="text-slate-700 leading-relaxed">{aiAnalysis.summary}</p>
                  </div>

                  {/* PICO Breakdown */}
                  {aiAnalysis.pico && (
                    <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                      <span className="font-bold text-slate-900 text-xs uppercase tracking-wider block mb-2">
                        PICO Framework Breakdown
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {aiAnalysis.pico.population && (
                          <div className="p-2.5 rounded bg-slate-50 border border-slate-100">
                            <span className="font-bold text-slate-700 block mb-0.5">Population (P):</span>
                            <span className="text-slate-600">{aiAnalysis.pico.population}</span>
                          </div>
                        )}
                        {aiAnalysis.pico.intervention && (
                          <div className="p-2.5 rounded bg-slate-50 border border-slate-100">
                            <span className="font-bold text-slate-700 block mb-0.5">Intervention (I):</span>
                            <span className="text-slate-600">{aiAnalysis.pico.intervention}</span>
                          </div>
                        )}
                        {aiAnalysis.pico.comparator && (
                          <div className="p-2.5 rounded bg-slate-50 border border-slate-100">
                            <span className="font-bold text-slate-700 block mb-0.5">Comparator (C):</span>
                            <span className="text-slate-600">{aiAnalysis.pico.comparator}</span>
                          </div>
                        )}
                        {aiAnalysis.pico.outcome && (
                          <div className="p-2.5 rounded bg-slate-50 border border-slate-100">
                            <span className="font-bold text-slate-700 block mb-0.5">Outcome (O):</span>
                            <span className="text-slate-600">{aiAnalysis.pico.outcome}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Key Clinical Takeaway */}
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
                    <span className="font-bold text-emerald-900 text-xs uppercase tracking-wider block mb-1">
                      Clinical / Practical Takeaway
                    </span>
                    <p className="text-emerald-950 font-medium leading-relaxed">
                      {aiAnalysis.clinicalTakeaway}
                    </p>
                  </div>

                  {/* Strengths & Limitations */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-200">
                      <span className="font-bold text-blue-900 text-xs uppercase tracking-wider block mb-1.5">
                        Key Strengths
                      </span>
                      <ul className="space-y-1 text-xs text-blue-950">
                        {aiAnalysis.strengths.map((s, idx) => (
                          <li key={idx} className="flex items-start gap-1">
                            <span className="text-blue-600 font-bold">•</span>
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200">
                      <span className="font-bold text-amber-900 text-xs uppercase tracking-wider block mb-1.5">
                        Methodological Limitations
                      </span>
                      <ul className="space-y-1 text-xs text-amber-950">
                        {aiAnalysis.limitations.map((l, idx) => (
                          <li key={idx} className="flex items-start gap-1">
                            <span className="text-amber-600 font-bold">•</span>
                            <span>{l}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <button
                    onClick={handleGenerateAiCritique}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold text-xs shadow-xs"
                  >
                    Generate AI Pertinence & PICO Appraisal
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Citations & Related via ELink */}
          {activeTab === 'citations' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold text-slate-900 text-xs uppercase tracking-wider block mb-1">
                  NCBI Entrez Cross-Database Citation Traversal
                </span>
                <p className="text-xs text-slate-600">
                  Traversing NCBI <code className="bg-slate-200 px-1 rounded text-slate-800">elink.fcgi</code> link sets (<code className="text-slate-800">pubmed_pubmed_citedin</code> and <code className="text-slate-800">neighbor_score</code>).
                </p>
              </div>

              {isLoadingRelated ? (
                <div className="p-6 text-center text-slate-500 space-y-2">
                  <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  <span>Loading linked citations from NCBI...</span>
                </div>
              ) : relatedData ? (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-bold text-slate-900 mb-2 flex items-center justify-between">
                      <span>Papers that Cite this Article (Forward Citations: {relatedData.citedCount})</span>
                    </h4>
                    {relatedData.citedInPmids.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {relatedData.citedInPmids.map((cpmid) => (
                          <button
                            key={cpmid}
                            type="button"
                            onClick={() => onSelectRelatedPmid(cpmid)}
                            className="p-2.5 rounded-lg border border-slate-200 hover:border-blue-400 bg-white hover:bg-blue-50 text-left transition-colors cursor-pointer"
                          >
                            <span className="font-mono text-xs font-bold text-blue-700 block">
                              PMID: {cpmid}
                            </span>
                            <span className="text-[11px] text-slate-500">Inspect paper &rarr;</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic bg-white p-3 rounded-lg border border-slate-200">
                        No direct forward citing records indexed in NCBI PubMed yet (note: recent papers have a 4-8 week citation indexing lag).
                      </p>
                    )}
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-900 mb-2">
                      Top Semantically Related Articles (Neighbor Score)
                    </h4>
                    {relatedData.similarPmids.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {relatedData.similarPmids.map((spmid) => (
                          <button
                            key={spmid}
                            type="button"
                            onClick={() => onSelectRelatedPmid(spmid)}
                            className="p-2.5 rounded-lg border border-slate-200 hover:border-teal-400 bg-white hover:bg-teal-50 text-left transition-colors cursor-pointer"
                          >
                            <span className="font-mono text-xs font-bold text-teal-700 block">
                              PMID: {spmid}
                            </span>
                            <span className="text-[11px] text-slate-500">Inspect paper &rarr;</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">No neighbor records returned.</p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Citation linking unavailable.</p>
              )}
            </div>
          )}

          {/* Tab 4: PMC BioC Full-Text */}
          {activeTab === 'pmcFullText' && article.isFreeFullText && (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                <span className="text-xs text-emerald-900 font-semibold">
                  PMC Open Access Full-Text BioC JSON ({article.pmcid})
                </span>
                <a
                  href={`https://www.ncbi.nlm.nih.gov/pmc/articles/${article.pmcid}/`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-emerald-700 font-bold hover:underline flex items-center gap-1"
                >
                  <span>Open on PubMed Central</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {isLoadingPmc ? (
                <div className="p-8 text-center text-slate-500 space-y-2">
                  <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  <span>Fetching full-text passages from PMC BioC JSON...</span>
                </div>
              ) : pmcError ? (
                <div className="p-4 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs">
                  <p>Could not fetch direct BioC full-text: {pmcError}.</p>
                  <p className="mt-1">
                    You can still view the full text on{' '}
                    <a
                      href={`https://www.ncbi.nlm.nih.gov/pmc/articles/${article.pmcid}/`}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-bold"
                    >
                      PubMed Central ({article.pmcid})
                    </a>.
                  </p>
                </div>
              ) : pmcBioCText ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs text-slate-800 whitespace-pre-wrap max-h-[500px] overflow-y-auto leading-relaxed">
                  {pmcBioCText}
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Modal Bottom Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 text-xs">
          <div className="text-slate-500 flex items-center gap-1">
            <span>Score: <strong className="text-slate-900 font-mono">{article.pertinenceScore}/100</strong></span>
            <span>•</span>
            <span>{article.pertinenceTier.replace('_', ' ').toUpperCase()}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 font-semibold rounded-lg border border-slate-300 transition-colors cursor-pointer"
            >
              Close
            </button>
            <a
              href={`https://pubmed.ncbi.nlm.nih.gov/${article.pmid}/`}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
            >
              <span>PubMed Article</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
