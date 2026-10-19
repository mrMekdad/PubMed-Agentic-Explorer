import React from 'react';
import { Sparkles, BarChart3, Layers, BookCheck, BrainCircuit } from 'lucide-react';
import type { SearchStats, PertinenceTier } from '../types/pubmed';

interface MetricsBarProps {
  stats: SearchStats;
  selectedTier: PertinenceTier | 'all';
  onSelectTier: (tier: PertinenceTier | 'all') => void;
  onTriggerAiSynthesis: () => void;
  isAiSynthesizing: boolean;
  hasAiSynthesis: boolean;
}

export const MetricsBar: React.FC<MetricsBarProps> = ({
  stats,
  selectedTier,
  onSelectTier,
  onTriggerAiSynthesis,
  isAiSynthesizing,
  hasAiSynthesis,
}) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Key figures */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-100">
              <BookCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium">PubMed Total Hits</div>
              <div className="text-lg font-bold font-mono text-slate-900">
                {stats.totalFound.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="h-8 w-px bg-slate-200 hidden sm:block" />

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium">Avg Pertinence Index</div>
              <div className="text-lg font-bold font-mono text-slate-900 flex items-baseline gap-1">
                <span>{stats.averagePertinence}</span>
                <span className="text-xs font-normal text-slate-400">/100</span>
              </div>
            </div>
          </div>

          <div className="h-8 w-px bg-slate-200 hidden sm:block" />

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center border border-purple-100">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium">High Evidence Articles</div>
              <div className="text-lg font-bold font-mono text-slate-900">
                {(stats.evidenceCounts['Systematic Review / Meta-Analysis'] || 0) +
                  (stats.evidenceCounts['Randomized Controlled Trial'] || 0) +
                  (stats.evidenceCounts['Clinical Trial (Phases I-IV)'] || 0)}
              </div>
            </div>
          </div>
        </div>

        {/* AI Synthesis CTA button */}
        <div>
          <button
            type="button"
            onClick={onTriggerAiSynthesis}
            disabled={isAiSynthesizing}
            className={`w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold shadow-xs transition-all cursor-pointer ${
              hasAiSynthesis
                ? 'bg-purple-50 text-purple-800 border border-purple-200 hover:bg-purple-100'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white'
            }`}
          >
            {isAiSynthesizing ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                <span>Generating AI Evidence Synthesis...</span>
              </>
            ) : (
              <>
                <BrainCircuit className="w-4 h-4" />
                <span>{hasAiSynthesis ? 'Re-Synthesize Evidence with AI' : 'Synthesize Top Evidence with AI'}</span>
                <Sparkles className="w-3.5 h-3.5 opacity-80" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive Pertinence Tier Filters */}
      <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-500 mr-1">Pertinence Tier Filter:</span>

        <button
          onClick={() => onSelectTier('all')}
          className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
            selectedTier === 'all'
              ? 'bg-slate-900 text-white font-semibold'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          All Scored ({stats.analyzedCount})
        </button>

        <button
          onClick={() => onSelectTier('tier1_seminal')}
          className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-colors ${
            selectedTier === 'tier1_seminal'
              ? 'bg-blue-600 text-white font-semibold'
              : 'bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100'
          }`}
        >
          <Sparkles className="w-3 h-3 text-blue-500" />
          <span>Tier 1: Seminal (≥80)</span>
          <span className="font-mono font-bold ml-1">({stats.tierCounts.tier1_seminal})</span>
        </button>

        <button
          onClick={() => onSelectTier('tier2_high')}
          className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-colors ${
            selectedTier === 'tier2_high'
              ? 'bg-emerald-600 text-white font-semibold'
              : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
          }`}
        >
          <span>Tier 2: High Relevance (65–79)</span>
          <span className="font-mono font-bold ml-1">({stats.tierCounts.tier2_high})</span>
        </button>

        <button
          onClick={() => onSelectTier('tier3_supporting')}
          className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-colors ${
            selectedTier === 'tier3_supporting'
              ? 'bg-teal-600 text-white font-semibold'
              : 'bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100'
          }`}
        >
          <span>Tier 3: Supporting (50–64)</span>
          <span className="font-mono font-bold ml-1">({stats.tierCounts.tier3_supporting})</span>
        </button>

        <button
          onClick={() => onSelectTier('tier4_contextual')}
          className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-colors ${
            selectedTier === 'tier4_contextual'
              ? 'bg-slate-700 text-white font-semibold'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <span>Tier 4: Contextual (&lt;50)</span>
          <span className="font-mono font-bold ml-1">({stats.tierCounts.tier4_contextual})</span>
        </button>
      </div>
    </div>
  );
};
