import React, { useState } from 'react';
import { X, Copy, Check, ExternalLink } from 'lucide-react';
import type { PubMedArticle } from '../types/pubmed';
import { formatAPA, formatAMA, formatBibTeX, formatRIS } from '../utils/citation';

interface CitationModalProps {
  article: PubMedArticle | null;
  onClose: () => void;
}

export const CitationModal: React.FC<CitationModalProps> = ({ article, onClose }) => {
  const [selectedFormat, setSelectedFormat] = useState<'APA' | 'AMA' | 'BibTeX' | 'RIS'>('APA');
  const [copied, setCopied] = useState(false);

  if (!article) return null;

  let text = '';
  if (selectedFormat === 'APA') text = formatAPA(article);
  else if (selectedFormat === 'AMA') text = formatAMA(article);
  else if (selectedFormat === 'BibTeX') text = formatBibTeX(article);
  else if (selectedFormat === 'RIS') text = formatRIS(article);

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <h3 className="font-bold text-slate-900 text-sm sm:text-base">
            Cite Article (PMID: {article.pmid})
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            {(['APA', 'AMA', 'BibTeX', 'RIS'] as const).map((fmt) => (
              <button
                key={fmt}
                onClick={() => setSelectedFormat(fmt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  selectedFormat === fmt
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          <div className="relative">
            <textarea
              readOnly
              value={text}
              rows={selectedFormat === 'BibTeX' || selectedFormat === 'RIS' ? 8 : 4}
              className="w-full p-3 font-mono text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden resize-none leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <a
              href={`https://pubmed.ncbi.nlm.nih.gov/${article.pmid}/`}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-blue-600 hover:underline flex items-center gap-1"
            >
              <span>Verify on PubMed</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-xs cursor-pointer transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied to Clipboard' : `Copy ${selectedFormat}`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
