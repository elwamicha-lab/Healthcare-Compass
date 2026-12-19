import React, { useMemo } from 'react';
import {
  TrendingUp,
  AlertTriangle,
  Award,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { AssessmentPeriod, MaturityLevel } from '../types/diagnostic';
import { PILLARS_DATA, MATURITY_COLORS, MATURITY_BANDS } from '../data/diagnosticData';
import {
  calculatePillarScore,
  calculateOverallScore,
  getMaturityBand,
  getLevelLabel,
  DEFAULT_PILLAR_WEIGHT,
} from '../utils/scoring';
import { RadarChart } from './RadarChart';
import { FormulaTooltip } from './FormulaTooltip';

interface ScoreViewProps {
  period: AssessmentPeriod;
  onProceedToGaps: () => void;
  onStartYear2?: () => void;
  onProceedToProgress?: () => void;
}

export const ScoreView: React.FC<ScoreViewProps> = ({
  period,
  onProceedToGaps,
  onStartYear2,
  onProceedToProgress,
}) => {
  // 1. Calculate pillar scores
  const pillarScores = useMemo(() => {
    const scores: Record<number, number | null> = {};
    for (const pillar of PILLARS_DATA) {
      scores[pillar.id] = calculatePillarScore(pillar.id, period.indicatorScores);
    }
    return scores;
  }, [period.indicatorScores]);

  // 2. Calculate overall score
  const { overallScore, activePillarsCount, weightWarning } = useMemo(() => {
    return calculateOverallScore(pillarScores, period.pillarWeights, period.scopedPillars);
  }, [pillarScores, period.pillarWeights, period.scopedPillars]);

  const maturityBand = getMaturityBand(overallScore);

  // 3. Find strongest and weakest pillars
  const { strongestPillar, weakestPillar, pointGap } = useMemo(() => {
    let strong: { pillar: typeof PILLARS_DATA[0]; score: number } | null = null;
    let weak: { pillar: typeof PILLARS_DATA[0]; score: number } | null = null;

    for (const pillar of PILLARS_DATA) {
      if (!period.scopedPillars.includes(pillar.id)) continue;
      const score = pillarScores[pillar.id];
      if (score !== null && score !== undefined) {
        if (!strong || score > strong.score) {
          strong = { pillar, score };
        }
        if (!weak || score < weak.score) {
          weak = { pillar, score };
        }
      }
    }

    const gap = strong && weak ? Math.round((strong.score - weak.score) * 100) / 100 : 0;
    return { strongestPillar: strong, weakestPillar: weak, pointGap: gap };
  }, [pillarScores, period.scopedPillars]);

  // 4. Histogram of indicator scores by level (1 to 5)
  const histogram = useMemo(() => {
    const counts: Record<MaturityLevel, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let totalRated = 0;

    for (const pillar of PILLARS_DATA) {
      if (!period.scopedPillars.includes(pillar.id)) continue;
      for (const ind of pillar.indicators) {
        const score = period.indicatorScores[ind.id]?.score;
        if (score) {
          counts[score]++;
          totalRated++;
        }
      }
    }

    return { counts, totalRated };
  }, [period.indicatorScores, period.scopedPillars]);

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Title & Headline Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            <span>Step 2 of 5</span>
            <span>·</span>
            <span>Composite Benchmarking Profile</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0D2B36] tracking-tight">
            Institutional AI Readiness Score
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Overall readiness index, 8-pillar radar profile, and indicator distribution for {period.institutionName}.
          </p>
        </div>

        {/* Headline Score Card */}
        <div className="flex items-center gap-5 bg-white border border-slate-200 p-4 rounded-xl shadow-xs shrink-0">
          <div className="text-right">
            <div className="flex items-center justify-end gap-1 text-xs text-slate-500 font-medium">
              <span>Overall Score</span>
              <FormulaTooltip
                title="Overall Readiness Score Formula"
                formula="Score = ∑ (PillarScore_i × Weight_i) ÷ ∑ ActiveWeights"
                explanation="Calculated as the weighted average of rated pillar scores. Default weight is 12.5% per pillar. Pillars with no rated indicators are excluded until scored."
              />
            </div>
            <div className="flex items-baseline justify-end gap-1">
              <span className="text-4xl font-bold font-mono tabular-nums text-[#0D2B36]">
                {overallScore !== null ? overallScore.toFixed(1) : '—'}
              </span>
              <span className="text-sm font-semibold text-slate-400">/ 100</span>
            </div>
          </div>

          <div
            className="px-3.5 py-2 rounded-xl text-center border min-w-32"
            style={{
              backgroundColor: maturityBand.badgeBg,
              borderColor: `${maturityBand.color}40`,
            }}
          >
            <div
              className="text-xs uppercase font-bold tracking-wide"
              style={{ color: maturityBand.textColor }}
            >
              {maturityBand.name}
            </div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              Band {maturityBand.minScore}–{maturityBand.maxScore === 100 ? '100' : maturityBand.maxScore}
            </div>
          </div>
        </div>
      </div>

      {weightWarning && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Pillar weights do not sum to 100%. Active weights have been proportionally normalized to compute the overall score.
          </span>
        </div>
      )}

      {/* High-Impact Insight Banner: Spread & Average Callout */}
      {strongestPillar && weakestPillar && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
              <Award className="w-4 h-4 text-emerald-600" />
              <span>Strongest Pillar</span>
            </div>
            <div className="text-sm font-bold text-slate-900">
              {strongestPillar.pillar.name}
            </div>
            <div className="text-xs font-mono font-semibold text-emerald-700">
              {strongestPillar.score.toFixed(1)}% · {getMaturityBand(strongestPillar.score).name}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-800">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Weakest Pillar (Vulnerability)</span>
            </div>
            <div className="text-sm font-bold text-slate-900">
              {weakestPillar.pillar.name}
            </div>
            <div className="text-xs font-mono font-semibold text-rose-700">
              {weakestPillar.score.toFixed(1)}% · {getMaturityBand(weakestPillar.score).name}
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
              <span>Point Spread:</span>
              <span className="font-mono tabular-nums text-sm text-amber-800">
                {pointGap.toFixed(1)} points
              </span>
            </div>
            <p className="text-xs text-slate-600 italic leading-relaxed">
              "An average can hide a wide spread." High maturity in infrastructure does not protect patient safety if clinical validation or incident reporting lag behind.
            </p>
          </div>
        </div>
      )}

      {/* Main Visuals Grid: Radar Chart + Pillar Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column (5 Cols): 8-Axis Radar Chart */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col items-center justify-center">
          <div className="w-full flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <h3 className="font-bold text-sm text-slate-900">
              8-Axis Readiness Polygon
            </h3>
            <span className="text-[11px] text-slate-500">
              Target: 80% (Established)
            </span>
          </div>

          <div className="py-2">
            <RadarChart primaryScores={pillarScores} size={420} interactive={true} />
          </div>

          <div className="text-center text-xs text-slate-500 mt-4 leading-relaxed max-w-sm">
            Hover over vertices to view exact pillar scores and maturity classifications. A balanced, convex polygon represents comprehensive institutional safety.
          </div>
        </div>

        {/* Right Column (7 Cols): Pillar Score Bars */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5 font-bold text-sm text-slate-900">
              <span>Pillar Performance Summary</span>
              <FormulaTooltip
                title="Pillar Score Formula"
                formula="PillarScore = (∑ RatedIndicatorScores ÷ (5 × CountRated)) × 100"
                explanation="Each rated indicator is scored 1 to 5. The sum of rated scores is divided by the maximum possible score (5 × count of rated indicators) and multiplied by 100. Unrated indicators are excluded."
              />
            </div>
            <span className="text-xs text-slate-500 font-mono">
              Weight: {DEFAULT_PILLAR_WEIGHT}% each
            </span>
          </div>

          <div className="space-y-4 pt-1">
            {PILLARS_DATA.map((pillar) => {
              const score = pillarScores[pillar.id];
              const isScoped = period.scopedPillars.includes(pillar.id);
              const band = getMaturityBand(score);
              const weight = period.pillarWeights[pillar.id] ?? DEFAULT_PILLAR_WEIGHT;

              // Count rated indicators in this pillar
              let ratedCount = 0;
              pillar.indicators.forEach((ind) => {
                if (period.indicatorScores[ind.id]?.score) ratedCount++;
              });

              return (
                <div
                  key={pillar.id}
                  className={`space-y-1.5 ${!isScoped ? 'opacity-40' : ''}`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800">
                        {pillar.id}. {pillar.name}
                      </span>
                      <span className="text-slate-400 font-mono text-[11px]">
                        ({ratedCount}/10 scored)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase"
                        style={{
                          backgroundColor: band.badgeBg,
                          color: band.textColor,
                        }}
                      >
                        {band.name}
                      </span>
                      <span className="font-mono tabular-nums font-bold text-slate-900 text-sm">
                        {score !== null ? `${score.toFixed(1)}%` : '—'}
                      </span>
                    </div>
                  </div>

                  {/* Progress bar container */}
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden relative">
                    {/* Target guideline marker at 80% */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-slate-400 z-10"
                      style={{ left: '80%' }}
                      title="Target Level 4 (80%)"
                    />

                    {score !== null && (
                      <div
                        className="h-full rounded-full transition-all duration-500 ease-out"
                        style={{
                          width: `${Math.min(100, Math.max(2, score))}%`,
                          backgroundColor: band.color,
                        }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Maturity Band Reference Legend */}
          <div className="pt-4 border-t border-slate-100">
            <div className="text-[11px] font-semibold text-slate-500 mb-2">
              Official Diagnostic Maturity Scale (0–100):
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {MATURITY_BANDS.map((band) => (
                <div
                  key={band.name}
                  className="p-2 rounded border text-center space-y-0.5"
                  style={{
                    backgroundColor: band.badgeBg,
                    borderColor: `${band.color}30`,
                  }}
                >
                  <div
                    className="text-[11px] font-bold"
                    style={{ color: band.textColor }}
                  >
                    Level {band.level}
                  </div>
                  <div className="text-[10px] text-slate-700 font-medium">
                    {band.name}
                  </div>
                  <div className="text-[9px] font-mono text-slate-500">
                    {band.minScore}–{band.maxScore === 100 ? '100' : band.maxScore}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Histogram of Indicator Scores */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-sm text-slate-900">
              Indicator Score Distribution (Levels 1 to 5)
            </h3>
            <p className="text-xs text-slate-500">
              Frequency distribution of all {histogram.totalRated} rated indicators across the institution.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-600">
            Total Rated: {histogram.totalRated} / 80
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 pt-2">
          {([1, 2, 3, 4, 5] as MaturityLevel[]).map((level) => {
            const count = histogram.counts[level];
            const pct = histogram.totalRated > 0
              ? Math.round((count / histogram.totalRated) * 100)
              : 0;
            const band = MATURITY_BANDS[level - 1];

            return (
              <div
                key={level}
                className="p-4 rounded-xl border space-y-2 text-center"
                style={{
                  backgroundColor: band.badgeBg,
                  borderColor: `${band.color}40`,
                }}
              >
                <div
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: band.textColor }}
                >
                  Level {level}
                </div>
                <div className="text-xs text-slate-700 font-medium">
                  {band.name}
                </div>
                <div className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                  {count}
                </div>
                <div className="text-[11px] text-slate-500 font-mono">
                  {pct}% of rated
                </div>

                <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: band.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Multi-Period Transition Card: Year 1 to Year 2 */}
      <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm font-bold text-emerald-950 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
            <span>Cycle: {period.name} (Score: {overallScore !== null ? overallScore.toFixed(1) : '—'} · {maturityBand.name})</span>
          </div>
          <p className="text-xs text-emerald-800 leading-relaxed max-w-2xl">
            {period.name.includes('Year 2')
              ? 'Year 2 scores recorded. Compare Year 1 vs Year 2 side by side in Step 5: Measure Progress to analyze targeted investments.'
              : 'Year 1 baseline recorded. After targeted investment in clinical validation and patient safety, input Year 2 scores to track your progress.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!period.name.includes('Year 2') && onStartYear2 && (
            <button
              type="button"
              onClick={onStartYear2}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg shadow-xs transition-colors"
            >
              Input Year 2 Scores →
            </button>
          )}

          {onProceedToProgress && (
            <button
              type="button"
              onClick={onProceedToProgress}
              className="px-4 py-2 bg-[#0D2B36] hover:bg-[#153e4d] text-white font-bold text-xs rounded-lg shadow-xs transition-colors"
            >
              View Measure Progress (Side-by-Side)
            </button>
          )}
        </div>
      </div>

      {/* Navigation to next step */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200">
        <div className="text-xs text-slate-500">
          Step 2 complete. Proceed to analyze specific operational and clinical gaps.
        </div>
        <button
          type="button"
          onClick={onProceedToGaps}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#0D2B36] text-white text-xs font-bold rounded-lg hover:bg-[#153e4d] transition-colors shadow-sm"
        >
          <span>Proceed to Step 3: IDENTIFY GAPS</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
