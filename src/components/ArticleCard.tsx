import React, { useState } from 'react';
import { 
  Bookmark, 
  BookmarkCheck, 
  ExternalLink, 
  Copy, 
  Sparkles, 
  FileText, 
  ChevronDown, 
  ChevronUp, 
  Check,
  Eye
} from 'lucide-react';
import type { PubMedArticle } from '../types/pubmed';
import { PertinenceBadge } from './PertinenceBadge';
import { HighlightText } from '../utils/highlighter';
import { formatAPA } from '../utils/citation';

interface ArticleCardProps {
  article: PubMedArticle;
  searchQuery: string;
  isSaved: boolean;
  onToggleSave: (article: PubMedArticle) => void;
  onInspect: (article: PubMedArticle) => void;
  onOpenCitation: (article: PubMedArticle) => void;
  onAiCritique: (article: PubMedArticle) => void;
}

export const ArticleCard: React.FC<ArticleCardProps> = ({
  article,
  searchQuery,
  isSaved,
  onToggleSave,
  onInspect,
  onOpenCitation,
  onAiCritique,
}) => {
  const [isAbstractExpanded, setIsAbstractExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  // Evidence level badge color
  let evidenceBadgeClass = 'bg-slate-100 text-slate-800 border-slate-200';
  if (article.evidenceLevel === 'Systematic Review / Meta-Analysis') {
    evidenceBadgeClass = 'bg-purple-50 text-purple-800 border-purple-200';
  } else if (article.evidenceLevel === 'Randomized Controlled Trial') {
    evidenceBadgeClass = 'bg-teal-50 text-teal-800 border-teal-200';
  } else if (article.evidenceLevel === 'Clinical Trial (Phases I-IV)') {
    evidenceBadgeClass = 'bg-blue-50 text-blue-800 border-blue-200';
  } else if (article.evidenceLevel === 'Practice Guideline / Consensus') {
    evidenceBadgeClass = 'bg-amber-50 text-amber-800 border-amber-200';
  } else if (article.evidenceLevel === 'Observational / Cohort Study') {
    evidenceBadgeClass = 'bg-sky-50 text-sky-800 border-sky-200';
  }

  // Quick copy APA citation
  const handleQuickCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    const citation = formatAPA(article);
    navigator.clipboard.writeText(citation);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const hasStructured = article.structuredAbstract && article.structuredAbstract.length > 0;
  const abstractTruncated = article.abstract.length > 320 && !isAbstractExpanded;

  return (
    <article className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 shadow-xs hover:shadow-sm transition-all p-5 flex flex-col justify-between group">
      <div>
        {/* Header badges: Pertinence score, Evidence level, Focus, Free Full Text */}
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <PertinenceBadge
              score={article.pertinenceScore}
              tier={article.pertinenceTier}
              factors={article.pertinenceFactors}
            />

            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${evidenceBadgeClass}`}>
              {article.evidenceLevel}
            </span>

            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
              {article.studyFocus}
            </span>

            {article.isFreeFullText && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                <FileText className="w-3 h-3" />
                <span>PMC Free OA</span>
              </span>
            )}
          </div>

          {/* Bookmark save toggle */}
          <button
            type="button"
            onClick={() => onToggleSave(article)}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              isSaved
                ? 'text-blue-600 bg-blue-50 hover:bg-blue-100'
                : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
            }`}
            title={isSaved ? 'Remove from saved library' : 'Save to library'}
          >
            {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
          </button>
        </div>

        {/* Title */}
        <h2 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors leading-snug mb-2 cursor-pointer"
            onClick={() => onInspect(article)}>
          <HighlightText text={article.title} query={searchQuery} />
        </h2>

        {/* Authors, Journal, Date, PMID, DOI */}
        <div className="text-xs text-slate-500 mb-3 space-y-1">
          <div className="text-slate-700 font-medium line-clamp-1">
            {article.authors.map(a => a.name).join(', ') || 'Authors not specified'}
          </div>
          <div className="flex items-center gap-2 flex-wrap text-slate-500">
            <span className="italic font-medium text-slate-800">{article.journal || 'PubMed'}</span>
            <span>•</span>
            <span className="font-mono">{article.pubDate || article.year}</span>
            <span>•</span>
            <span className="font-mono bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded text-[11px]">
              PMID: {article.pmid}
            </span>
            {article.doi && (
              <>
                <span>•</span>
                <a
                  href={`https://doi.org/${article.doi}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline text-blue-600 flex items-center gap-0.5 text-[11px]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span>DOI</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </>
            )}
          </div>
        </div>

        {/* Abstract */}
        <div className="text-xs text-slate-600 bg-slate-50/70 p-3 rounded-lg border border-slate-100 mb-3 leading-relaxed">
          {hasStructured && isAbstractExpanded ? (
            <div className="space-y-2">
              {article.structuredAbstract.map((part, idx) => (
                <div key={idx}>
                  <span className="font-bold uppercase tracking-wider text-[10px] text-slate-700 block mb-0.5">
                    {part.label}
                  </span>
                  <p>
                    <HighlightText text={part.text} query={searchQuery} />
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div>
              <p className={abstractTruncated ? 'line-clamp-3' : ''}>
                <HighlightText text={article.abstract} query={searchQuery} />
              </p>
            </div>
          )}

          {article.abstract.length > 320 && (
            <button
              type="button"
              onClick={() => setIsAbstractExpanded(!isAbstractExpanded)}
              className="mt-2 text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
            >
              <span>{isAbstractExpanded ? 'Show Less' : 'Read Full Abstract'}</span>
              {isAbstractExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        {/* MeSH Headings & Keywords */}
        {article.meshTerms.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap mb-3">
            <span className="text-[10px] uppercase font-bold text-slate-400 mr-1">MeSH:</span>
            {article.meshTerms.slice(0, 4).map((m, i) => (
              <span
                key={i}
                className={`text-[10px] px-2 py-0.5 rounded-full border ${
                  m.isMajor
                    ? 'bg-blue-50 text-blue-700 border-blue-200 font-semibold'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {m.term}
              </span>
            ))}
            {article.meshTerms.length > 4 && (
              <span className="text-[10px] text-slate-400">+{article.meshTerms.length - 4} more</span>
            )}
          </div>
        )}
      </div>

      {/* Bottom Action Footer */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => onInspect(article)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium transition-colors cursor-pointer"
            title="Inspect full abstract, citations, and PMC text"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Deep Inspect</span>
          </button>

          <button
            type="button"
            onClick={() => onAiCritique(article)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-medium transition-colors cursor-pointer"
            title="Generate AI PICO appraisal and pertinence critique"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>AI Critique</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenCitation(article)}
            className="flex items-center gap-1 px-2 py-1.5 rounded-md hover:bg-slate-100 text-slate-600 font-medium transition-colors cursor-pointer"
            title="Cite in APA, AMA, BibTeX, RIS format"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Cite</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleQuickCopy}
            className="text-[11px] text-slate-400 hover:text-slate-600 flex items-center gap-0.5"
            title="Quick copy APA reference"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-600" />
                <span className="text-emerald-600 font-semibold">Copied</span>
              </>
            ) : (
              <span>Quick Ref</span>
            )}
          </button>

          <a
            href={`https://pubmed.ncbi.nlm.nih.gov/${article.pmid}/`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-colors"
            title="Open official record on PubMed"
          >
            <span>PubMed</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </article>
  );
};
