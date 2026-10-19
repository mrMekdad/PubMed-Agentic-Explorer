import React from 'react';
import { X, Trash2, Download, Copy, Bookmark, ExternalLink } from 'lucide-react';
import type { PubMedArticle } from '../types/pubmed';
import { exportArticlesToCSV, exportArticlesToMarkdown } from '../utils/citation';

interface SavedCollectionModalProps {
  savedArticles: PubMedArticle[];
  onRemove: (pmid: string) => void;
  onClear: () => void;
  onClose: () => void;
  onInspect: (article: PubMedArticle) => void;
}

export const SavedCollectionModal: React.FC<SavedCollectionModalProps> = ({
  savedArticles,
  onRemove,
  onClear,
  onClose,
  onInspect,
}) => {
  const handleDownloadCSV = () => {
    const csv = exportArticlesToCSV(savedArticles);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `pubmed_pertinent_library_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadBibTeX = () => {
    const bibtex = savedArticles.map(a => {
      const citeKey = (a.authors[0]?.name.split(' ')[0] || 'article') + (a.year || '2024') + a.pmid;
      const authorsBib = a.authors.map(auth => auth.name).join(' and ');
      return `@article{${citeKey},
  title = {${a.title.replace(/[{}]/g, '')}},
  author = {${authorsBib}},
  journal = {${a.journal}},
  year = {${a.year || ''}},
  pmid = {${a.pmid}},
  ${a.doi ? `doi = {${a.doi}},` : ''}
  url = {https://pubmed.ncbi.nlm.nih.gov/${a.pmid}/}
}`;
    }).join('\n\n');

    const blob = new Blob([bibtex], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `pubmed_citations_${new Date().toISOString().slice(0, 10)}.bib`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyMarkdown = () => {
    const md = exportArticlesToMarkdown('Curated Saved Library', savedArticles);
    navigator.clipboard.writeText(md);
    alert('Copied Markdown literature report to clipboard!');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center">
              <Bookmark className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                Saved Reading Library ({savedArticles.length})
              </h3>
              <p className="text-xs text-slate-500">
                Curated pertinent biomedical articles
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {savedArticles.length === 0 ? (
            <div className="p-10 text-center text-slate-500 space-y-2">
              <Bookmark className="w-8 h-8 mx-auto text-slate-300" />
              <p className="font-semibold text-slate-700">Your library is currently empty.</p>
              <p className="text-xs">
                Click the bookmark icon on any PubMed card to save articles for literature review.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {savedArticles.map((article) => (
                <div
                  key={article.pmid}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white flex items-start justify-between gap-3 shadow-2xs"
                >
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <span className="font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                        Score: {article.pertinenceScore}/100
                      </span>
                      <span className="font-mono text-slate-500">PMID: {article.pmid}</span>
                      <span className="text-slate-600 font-medium">{article.evidenceLevel}</span>
                    </div>

                    <h4
                      onClick={() => {
                        onClose();
                        onInspect(article);
                      }}
                      className="font-bold text-sm text-slate-900 hover:text-blue-700 cursor-pointer leading-snug"
                    >
                      {article.title}
                    </h4>

                    <div className="text-xs text-slate-500">
                      <span className="italic">{article.journal}</span> ({article.year})
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onRemove(article.pmid)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                      title="Remove from saved library"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer with export actions */}
        {savedArticles.length > 0 && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              onClick={onClear}
              className="text-red-600 hover:text-red-800 font-medium flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </button>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={handleCopyMarkdown}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-medium text-slate-700 flex items-center gap-1 cursor-pointer shadow-2xs"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Markdown</span>
              </button>
              <button
                onClick={handleDownloadBibTeX}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-medium text-slate-700 flex items-center gap-1 cursor-pointer shadow-2xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export .bib</span>
              </button>
              <button
                onClick={handleDownloadCSV}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 font-semibold text-white flex items-center gap-1 cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
