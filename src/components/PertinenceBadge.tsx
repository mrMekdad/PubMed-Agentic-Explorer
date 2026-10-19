import React, { useState } from 'react';
import { Sparkles, Info, ShieldCheck, Award, Zap, FileText } from 'lucide-react';
import type { PertinenceTier, PertinenceFactorBreakdown } from '../types/pubmed';

interface PertinenceBadgeProps {
  score: number;
  tier: PertinenceTier;
  factors: PertinenceFactorBreakdown;
  size?: 'sm' | 'md' | 'lg';
}

export const PertinenceBadge: React.FC<PertinenceBadgeProps> = ({
  score,
  tier,
  factors,
  size = 'md',
}) => {
  const [showTooltip, setShowTooltip] = useState(false);

  // Visual styling based on score & tier
  let badgeColors = 'bg-slate-100 text-slate-700 border-slate-300';
  let tierLabel = 'Contextual Evidence';
  let tierIcon = <Info className="w-3.5 h-3.5 text-slate-500" />;

  if (tier === 'tier1_seminal') {
    badgeColors = 'bg-blue-50 text-blue-800 border-blue-300 ring-1 ring-blue-400/30';
    tierLabel = 'Seminal & Highly Pertinent';
    tierIcon = <Sparkles className="w-3.5 h-3.5 text-blue-600" />;
  } else if (tier === 'tier2_high') {
    badgeColors = 'bg-emerald-50 text-emerald-800 border-emerald-300';
    tierLabel = 'High Relevance & Clinical Impact';
    tierIcon = <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />;
  } else if (tier === 'tier3_supporting') {
    badgeColors = 'bg-teal-50 text-teal-800 border-teal-300';
    tierLabel = 'Supporting & Mechanistic';
    tierIcon = <Award className="w-3.5 h-3.5 text-teal-600" />;
  }

  const isSmall = size === 'sm';
  const isLarge = size === 'lg';

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setShowTooltip(!showTooltip)}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className={`flex items-center gap-1.5 font-semibold rounded-md border transition-all cursor-pointer shadow-xs hover:brightness-95 ${badgeColors} ${
          isSmall ? 'px-2 py-0.5 text-xs' : isLarge ? 'px-3 py-1.5 text-sm' : 'px-2.5 py-1 text-xs'
        }`}
        aria-label={`Pertinence score ${score} out of 100`}
      >
        {tierIcon}
        <span className="font-mono font-bold tracking-tight">{score}</span>
        <span className="opacity-75 font-normal text-[11px]">/ 100</span>
        <span className="ml-1 text-[11px] font-medium hidden sm:inline">{tierLabel.split('&')[0]}</span>
      </button>

      {/* Explanatory breakdown popover */}
      {showTooltip && (
        <div
          role="tooltip"
          className="absolute z-50 bottom-full left-0 mb-2 w-80 p-3.5 bg-white text-slate-800 text-xs rounded-lg shadow-xl border border-slate-200 animate-in fade-in zoom-in-95 pointer-events-none"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2.5">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              Pertinence Breakdown
            </div>
            <span className="font-mono font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-900">
              {score}/100
            </span>
          </div>

          <div className="space-y-2 mb-2.5">
            {/* Keyword Match */}
            <div>
              <div className="flex justify-between text-[11px] mb-0.5">
                <span className="text-slate-600 flex items-center gap-1">
                  <Zap className="w-3 h-3 text-amber-500" /> Query & MeSH Alignment
                </span>
                <span className="font-mono font-semibold text-slate-800">{factors.keywordMatch} / 35</span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full"
                  style={{ width: `${(factors.keywordMatch / 35) * 100}%` }}
                />
              </div>
            </div>

            {/* Evidence Hierarchy */}
            <div>
              <div className="flex justify-between text-[11px] mb-0.5">
                <span className="text-slate-600 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-blue-600" /> Evidence Hierarchy Level
                </span>
                <span className="font-mono font-semibold text-slate-800">{factors.evidenceHierarchy} / 25</span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full"
                  style={{ width: `${(factors.evidenceHierarchy / 25) * 100}%` }}
                />
              </div>
            </div>

            {/* Journal Impact */}
            <div>
              <div className="flex justify-between text-[11px] mb-0.5">
                <span className="text-slate-600 flex items-center gap-1">
                  <Award className="w-3 h-3 text-purple-600" /> Journal Prestige / Impact
                </span>
                <span className="font-mono font-semibold text-slate-800">{factors.journalImpact} / 15</span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-purple-600 rounded-full"
                  style={{ width: `${(factors.journalImpact / 15) * 100}%` }}
                />
              </div>
            </div>

            {/* Recency */}
            <div>
              <div className="flex justify-between text-[11px] mb-0.5">
                <span className="text-slate-600 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-emerald-600" /> Currency / Recency
                </span>
                <span className="font-mono font-semibold text-slate-800">{factors.recency} / 15</span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full"
                  style={{ width: `${(factors.recency / 15) * 100}%` }}
                />
              </div>
            </div>

            {/* Full text */}
            <div>
              <div className="flex justify-between text-[11px] mb-0.5">
                <span className="text-slate-600 flex items-center gap-1">
                  <FileText className="w-3 h-3 text-teal-600" /> PMC Full Text OA
                </span>
                <span className="font-mono font-semibold text-slate-800">{factors.fullTextBonus} / 10</span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal-600 rounded-full"
                  style={{ width: `${(factors.fullTextBonus / 10) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {factors.reasons.length > 0 && (
            <div className="border-t border-slate-100 pt-2">
              <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider block mb-1">
                Scoring Signals:
              </span>
              <ul className="space-y-1 text-[11px] text-slate-600">
                {factors.reasons.slice(0, 3).map((r, i) => (
                  <li key={i} className="flex items-start gap-1">
                    <span className="text-blue-500 font-bold">•</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
