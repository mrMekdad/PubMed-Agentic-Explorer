import React, { useState } from 'react';
import { Search, SlidersHorizontal, X, ArrowRight, Calendar, FileText, Sparkles } from 'lucide-react';

interface SearchBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  onSearch: (customQuery?: string) => void;
  isLoading: boolean;
  dateRange: 'all' | '1y' | '3y' | '5y' | '10y';
  onDateRangeChange: (range: 'all' | '1y' | '3y' | '5y' | '10y') => void;
  freeFullTextOnly: boolean;
  onFreeFullTextChange: (val: boolean) => void;
  retmax: number;
  onRetmaxChange: (val: number) => void;
}

const QUICK_TOPICS = [
  { label: 'GLP-1 RA in Heart Failure', query: 'GLP-1 receptor agonists heart failure preserved ejection fraction' },
  { label: 'CRISPR Off-Target Detection', query: 'CRISPR Cas9 genome editing off-target specificity detection' },
  { label: 'CAR-T in Solid Tumors', query: 'CAR-T cell therapy solid tumors exhaustion tumor microenvironment' },
  { label: 'SGLT2i Kidney Outcomes', query: 'SGLT2 inhibitors chronic kidney disease clinical trials progression' },
  { label: 'Lecanemab in Alzheimer’s', query: 'lecanemab amyloid beta Alzheimer disease clinical trial efficacy' },
  { label: 'mRNA LNP Delivery', query: 'mRNA lipid nanoparticles delivery targeted biodistribution' },
];

export const SearchBar: React.FC<SearchBarProps> = ({
  query,
  onQueryChange,
  onSearch,
  isLoading,
  dateRange,
  onDateRangeChange,
  freeFullTextOnly,
  onFreeFullTextChange,
  retmax,
  onRetmaxChange,
}) => {
  const [showFilters, setShowFilters] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch();
    }
  };

  const handleQuickTopic = (topicQuery: string) => {
    onQueryChange(topicQuery);
    onSearch(topicQuery);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5 mb-6">
      <form onSubmit={handleSubmit} className="relative">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-5 h-5 text-blue-600" />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search PubMed keywords, clinical question, or drug/target (e.g. GLP-1 heart failure)..."
              className="w-full pl-10 pr-10 py-3 text-sm sm:text-base bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
            {query && (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-1.5 px-3 py-3 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                showFilters || freeFullTextOnly || dateRange !== 'all'
                  ? 'bg-blue-50 border-blue-300 text-blue-700'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
              title="Search query filters"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
              {(freeFullTextOnly || dateRange !== 'all') && (
                <span className="w-2 h-2 rounded-full bg-blue-600"></span>
              )}
            </button>

            <button
              type="submit"
              disabled={isLoading || !query.trim()}
              className="flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-xs transition-all cursor-pointer whitespace-nowrap"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <span>Search & Rank</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Filter controls panel */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-600 font-semibold mb-1.5 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-blue-600" /> Date Horizon
              </label>
              <div className="flex flex-wrap gap-1">
                {(['all', '1y', '3y', '5y', '10y'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => onDateRangeChange(r)}
                    className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                      dateRange === r
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {r === 'all' ? 'All time' : r === '1y' ? 'Past 1 yr' : `Past ${r.replace('y', '')} yrs`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1.5 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-teal-600" /> Access Constraint
              </label>
              <label className="flex items-center gap-2 cursor-pointer mt-1">
                <input
                  type="checkbox"
                  checked={freeFullTextOnly}
                  onChange={(e) => onFreeFullTextChange(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <span className="text-slate-700 font-medium">PMC Free Full-Text Only</span>
              </label>
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1.5">
                Batch Size
              </label>
              <select
                value={retmax}
                onChange={(e) => onRetmaxChange(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1 text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
              >
                <option value={15}>Top 15 articles</option>
                <option value={25}>Top 25 articles</option>
                <option value={40}>Top 40 articles</option>
              </select>
            </div>
          </div>
        )}
      </form>

      {/* Quick-try benchmark topics bar */}
      <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center gap-2 flex-wrap">
        <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Quick-Try Topics:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_TOPICS.map((topic, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleQuickTopic(topic.query)}
              className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
            >
              {topic.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
