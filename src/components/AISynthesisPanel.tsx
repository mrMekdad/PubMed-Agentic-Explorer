import React, { useState } from 'react';
import { Sparkles, BrainCircuit, ChevronDown, ChevronUp, CheckCircle2, AlertCircle, ArrowUpRight, Search } from 'lucide-react';
import type { AISynthesisResponse, PubMedArticle } from '../types/pubmed';

interface AISynthesisPanelProps {
  synthesis: AISynthesisResponse;
  query: string;
  articles: PubMedArticle[];
  onSelectPmid: (pmid: string) => void;
  onRefinedSearch: (kw: string) => void;
}

export const AISynthesisPanel: React.FC<AISynthesisPanelProps> = ({
  synthesis,
  query,
  articles,
  onSelectPmid,
  onRefinedSearch,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  // Map consensus badge color
  let consensusColor = 'bg-slate-100 text-slate-800 border-slate-300';
  if (synthesis.consensusLevel === 'Strong Clinical Consensus') {
    consensusColor = 'bg-emerald-50 text-emerald-800 border-emerald-300';
  } else if (synthesis.consensusLevel === 'Moderate / Growing Evidence') {
    consensusColor = 'bg-blue-50 text-blue-800 border-blue-300';
  } else if (synthesis.consensusLevel === 'Emerging / Controversial') {
    consensusColor = 'bg-amber-50 text-amber-800 border-amber-300';
  }

  return (
    <div className="bg-gradient-to-b from-indigo-50/50 via-white to-white rounded-xl border border-indigo-200/80 shadow-sm p-5 mb-6 relative overflow-hidden">
      {/* Accent strip */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-teal-500" />

      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-indigo-100 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs">
            <BrainCircuit className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                AI Pertinence Synthesis & Evidence Verdict
              </h3>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                Gemini 3.8 Flash
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Synthesized from top pertinent PubMed articles for <span className="font-semibold text-slate-700">"{query}"</span>
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-slate-500 hover:text-slate-700 p-1.5 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          title={isExpanded ? 'Collapse synthesis' : 'Expand synthesis'}
        >
          {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-4 text-xs sm:text-sm">
          {/* Consensus & Direct Answer banner */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-lg bg-white border border-slate-200 shadow-xs">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Evidence Consensus Tier
              </div>
              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border ${consensusColor} mb-2`}>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{synthesis.consensusLevel}</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {synthesis.consensusDescription}
              </p>
            </div>

            <div className="md:col-span-2 p-3.5 rounded-lg bg-white border border-slate-200 shadow-xs">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" /> Direct Answer to Query
              </div>
              <p className="text-sm font-medium text-slate-900 leading-relaxed">
                {synthesis.directAnswerToKeywords}
              </p>
            </div>
          </div>

          {/* Executive Summary */}
          <div className="p-3.5 rounded-lg bg-slate-50/80 border border-slate-200">
            <span className="font-semibold text-slate-900 block mb-1">Executive Summary:</span>
            <p className="text-slate-700 leading-relaxed">{synthesis.executiveSummary}</p>
          </div>

          {/* Key Findings with clickable PMID citations */}
          <div>
            <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
              <span>Key Empirical Findings & Citations</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {synthesis.keyTakeaways.map((takeaway, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-white border border-slate-200 flex flex-col justify-between">
                  <p className="text-slate-800 text-xs mb-2 leading-relaxed">
                    {takeaway.point}
                  </p>
                  <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100">
                    <span className="text-[11px] text-slate-400 font-medium">Evidence:</span>
                    {takeaway.citingPmids.map((pmid) => {
                      const article = articles.find(a => a.pmid === pmid);
                      return (
                        <button
                          key={pmid}
                          type="button"
                          onClick={() => onSelectPmid(pmid)}
                          className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors flex items-center gap-0.5 cursor-pointer"
                          title={article ? article.title : `PMID: ${pmid}`}
                        >
                          <span>PMID:{pmid}</span>
                          <ArrowUpRight className="w-2.5 h-2.5 opacity-70" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Critical Seminal Articles Breakdown */}
          {synthesis.criticalArticles && synthesis.criticalArticles.length > 0 && (
            <div>
              <h4 className="font-bold text-slate-900 mb-2">Pivotal Articles in this Landscape</h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden bg-white">
                {synthesis.criticalArticles.map((item, idx) => (
                  <div key={idx} className="p-3 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <button
                          type="button"
                          onClick={() => onSelectPmid(item.pmid)}
                          className="font-mono font-bold text-xs text-blue-700 hover:underline cursor-pointer"
                        >
                          PMID:{item.pmid}
                        </button>
                        <span className="text-xs font-semibold text-slate-800 line-clamp-1">{item.title}</span>
                      </div>
                      <p className="text-xs text-slate-600">
                        <strong className="text-slate-700">Role:</strong> {item.role}
                      </p>
                      {item.picoSnippet && (
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          <strong className="text-slate-600">PICO:</strong> {item.picoSnippet}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectPmid(item.pmid)}
                      className="self-start sm:self-center text-xs font-medium px-2.5 py-1 text-slate-700 hover:text-blue-700 hover:bg-blue-50 rounded border border-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Inspect Paper
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Unresolved Questions & Refined Search Queries */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {synthesis.unresolvedQuestions && synthesis.unresolvedQuestions.length > 0 && (
              <div className="p-3 rounded-lg bg-amber-50/60 border border-amber-200">
                <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5 mb-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                  Remaining Gaps & Unknowns
                </div>
                <ul className="space-y-1 text-xs text-amber-950">
                  {synthesis.unresolvedQuestions.map((q, idx) => (
                    <li key={idx} className="flex items-start gap-1">
                      <span className="text-amber-600 font-bold">•</span>
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {synthesis.recommendedKeywords && synthesis.recommendedKeywords.length > 0 && (
              <div className="p-3 rounded-lg bg-blue-50/60 border border-blue-200">
                <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5 mb-1.5">
                  <Search className="w-3.5 h-3.5 text-blue-600" />
                  High-Yield Refined Queries
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {synthesis.recommendedKeywords.map((kw, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onRefinedSearch(kw)}
                      className="text-xs px-2.5 py-1 bg-white hover:bg-blue-100 text-blue-900 border border-blue-300 rounded-md transition-colors cursor-pointer text-left"
                    >
                      {kw}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Scientific source provenance & URLs notification per skill instructions */}
          <div className="text-[11px] text-slate-400 border-t border-slate-100 pt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Primary sources indexed on PubMed:</span>
            {articles.slice(0, 5).map((a) => (
              <a
                key={a.pmid}
                href={`https://pubmed.ncbi.nlm.nih.gov/${a.pmid}/`}
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-blue-600"
              >
                https://pubmed.ncbi.nlm.nih.gov/{a.pmid}/
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
