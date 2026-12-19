import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
  Target,
  Sliders,
  CheckCircle2,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { AssessmentPeriod, MaturityLevel, SeverityTier } from '../types/diagnostic';
import { PILLARS_DATA, MATURITY_COLORS, MATURITY_BANDS } from '../data/diagnosticData';
import { calculatePillarScore, calculateGaps, getLevelLabel } from '../utils/scoring';

interface GapsViewProps {
  period: AssessmentPeriod;
  onProceedToPathways: () => void;
}

export const GapsView: React.FC<GapsViewProps> = ({ period, onProceedToPathways }) => {
  const [targetLevel, setTargetLevel] = useState<MaturityLevel>(4); // Default Level 4 Established
  const [viewMode, setViewMode] = useState<'cross' | 'within'>('cross');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'major'>('all');

  // Calculate pillar scores
  const pillarScores = useMemo(() => {
    const scores: Record<number, number | null> = {};
    for (const pillar of PILLARS_DATA) {
      scores[pillar.id] = calculatePillarScore(pillar.id, period.indicatorScores);
    }
    return scores;
  }, [period.indicatorScores]);

  // Run gap calculations
  const {
    crossPillarGaps,
    withinPillarGaps,
    criticalCount,
    majorCount,
    minorCount,
    targetMetCount,
  } = useMemo(() => {
    return calculateGaps(pillarScores, period.indicatorScores, targetLevel, period.scopedPillars);
  }, [pillarScores, period.indicatorScores, targetLevel, period.scopedPillars]);

  // Filter within-pillar gaps
  const filteredWithinGaps = useMemo(() => {
    if (severityFilter === 'critical') {
      return withinPillarGaps.filter((g) => g.severity === 'Critical');
    }
    if (severityFilter === 'major') {
      return withinPillarGaps.filter((g) => g.severity === 'Critical' || g.severity === 'Major');
    }
    return withinPillarGaps;
  }, [withinPillarGaps, severityFilter]);

  const targetBand = MATURITY_BANDS[targetLevel - 1];

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Title & Target Level Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            <span>Step 3 of 5</span>
            <span>·</span>
            <span>Readiness Gap Analysis</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0D2B36] tracking-tight">
            Identify Operational & Clinical Gaps
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare current institutional maturity against the target benchmark level and isolate high-risk vulnerabilities.
          </p>
        </div>

        {/* Target Level Selector Box */}
        <div className="bg-white border border-slate-200 p-3.5 rounded-xl shadow-xs flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-[#0D2B36]" />
            <div>
              <div className="text-[11px] font-semibold text-slate-500 uppercase">
                Target Benchmark Level
              </div>
              <div className="text-xs font-bold text-slate-900">
                {targetBand.name} (Level {targetLevel})
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
            {([2, 3, 4, 5] as MaturityLevel[]).map((lvl) => {
              const isSelected = targetLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setTargetLevel(lvl)}
                  className={`px-2.5 py-1 text-xs font-bold rounded transition-all ${
                    isSelected
                      ? 'bg-[#0D2B36] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  L{lvl}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Severity Tiers Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-800 uppercase tracking-wide">
              Critical Gaps
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-rose-900">
            {criticalCount}
          </div>
          <p className="text-[11px] text-rose-700 leading-snug">
            3+ levels below target (e.g. scored Level 1 vs Target Level 4)
          </p>
        </div>

        <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wide">
              Major Gaps
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-amber-900">
            {majorCount}
          </div>
          <p className="text-[11px] text-amber-700 leading-snug">
            2 levels below target benchmark
          </p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-yellow-800 uppercase tracking-wide">
              Minor Gaps
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-yellow-900">
            {minorCount}
          </div>
          <p className="text-[11px] text-yellow-700 leading-snug">
            1 level below target benchmark
          </p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wide">
              Target Met
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-900">
            {targetMetCount}
          </div>
          <p className="text-[11px] text-emerald-700 leading-snug">
            At or exceeding target benchmark
          </p>
        </div>
      </div>

      {/* View Switcher: Cross-Pillar vs Within-Pillar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
          <button
            type="button"
            onClick={() => setViewMode('cross')}
            className={`px-4 py-1.5 rounded-md font-bold transition-all ${
              viewMode === 'cross'
                ? 'bg-white text-[#0D2B36] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1. Cross-Pillar Gaps (Ranked Lowest to Highest)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('within')}
            className={`px-4 py-1.5 rounded-md font-bold transition-all ${
              viewMode === 'within'
                ? 'bg-white text-[#0D2B36] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2. Within-Pillar Indicator Gaps (Flags & Outliers)
          </button>
        </div>

        {viewMode === 'within' && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Filter Severity:</span>
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded border border-slate-200">
              <button
                type="button"
                onClick={() => setSeverityFilter('all')}
                className={`px-2 py-1 rounded text-xs ${
                  severityFilter === 'all' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600'
                }`}
              >
                All ({withinPillarGaps.length})
              </button>
              <button
                type="button"
                onClick={() => setSeverityFilter('critical')}
                className={`px-2 py-1 rounded text-xs ${
                  severityFilter === 'critical' ? 'bg-white text-rose-700 font-bold shadow-xs' : 'text-slate-600'
                }`}
              >
                Critical Only ({criticalCount})
              </button>
              <button
                type="button"
                onClick={() => setSeverityFilter('major')}
                className={`px-2 py-1 rounded text-xs ${
                  severityFilter === 'major' ? 'bg-white text-amber-700 font-bold shadow-xs' : 'text-slate-600'
                }`}
              >
                Major + Critical ({criticalCount + majorCount})
              </button>
            </div>
          </div>
        )}
      </div>

      {/* VIEW 1: Cross-Pillar Gaps */}
      {viewMode === 'cross' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-5 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Cross-Pillar Gap Ranking
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pillars ordered by greatest distance from the Target Benchmark Level {targetLevel} ({targetBand.name}, {(targetLevel / 5) * 100}%).
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {crossPillarGaps.map((item, index) => {
              const gapIsNegative = item.gapPoints > 0;
              const pillar = PILLARS_DATA.find((p) => p.id === item.pillarId)!;

              return (
                <div
                  key={item.pillarId}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 font-mono font-bold text-xs flex items-center justify-center shrink-0">
                      #{index + 1}
                    </span>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {item.pillarId}. {item.pillarName}
                        </span>

                        {item.hasCriticalFlag && (
                          <span className="flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.2 rounded">
                            <ShieldAlert className="w-3 h-3 text-rose-600" />
                            <span>Contains Level 1 Indicator</span>
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <span>Current Score: <strong className="text-slate-800 font-mono">{item.currentScore.toFixed(1)}%</strong></span>
                        <span>·</span>
                        <span>Avg Level: <strong className="text-slate-800 font-mono">{item.averageLevel.toFixed(1)}</strong> / 5</span>
                        <span>·</span>
                        <span>Lowest Indicator: <strong className="text-slate-800 font-mono">Level {item.lowestIndicatorScore || '—'}</strong></span>
                      </div>
                    </div>
                  </div>

                  {/* Distance from target */}
                  <div className="flex items-center gap-6 shrink-0">
                    <div className="text-right">
                      <div className="text-[11px] text-slate-400 font-medium">
                        Distance to Target
                      </div>
                      <div
                        className={`text-base font-bold font-mono tabular-nums ${
                          item.gapPoints > 20
                            ? 'text-rose-600'
                            : item.gapPoints > 0
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                        }`}
                      >
                        {item.gapPoints > 0 ? `-${item.gapPoints.toFixed(1)} pts` : 'Target Met'}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {item.gapPoints > 0
                          ? `(-${(item.gapPoints / 20).toFixed(1)} levels)`
                          : `(+${Math.abs(item.gapPoints).toFixed(1)} pts surplus)`}
                      </div>
                    </div>

                    {/* Visual gap mini-bar */}
                    <div className="w-32 hidden sm:block">
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, item.currentScore)}%`,
                            backgroundColor:
                              item.gapPoints > 25
                                ? MATURITY_COLORS[1]
                                : item.gapPoints > 10
                                ? MATURITY_COLORS[2]
                                : MATURITY_COLORS[4],
                          }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] text-slate-400 mt-0.5 font-mono">
                        <span>0%</span>
                        <span>Target: {(targetLevel / 5) * 100}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: Within-Pillar Indicator Gaps */}
      {viewMode === 'within' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-5 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Within-Pillar Indicator Vulnerability Analysis
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Specific indicators lagging below target benchmark, prioritizing Level 1 flags and patient-safety critical elements.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredWithinGaps.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                No indicators match the selected severity filter.
              </div>
            ) : (
              filteredWithinGaps.map((item) => {
                const isCriticalScore = item.currentScore === 1;

                return (
                  <div
                    key={item.indicatorId}
                    className="p-5 flex flex-col md:flex-row md:items-start justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="space-y-1.5 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {item.indicatorName}
                        </span>

                        <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.2 rounded font-medium">
                          {item.pillarName}
                        </span>

                        {isCriticalScore && (
                          <span className="flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.2 rounded">
                            <ShieldAlert className="w-3 h-3 text-rose-600" />
                            <span>Scored Level 1: Not In Place</span>
                          </span>
                        )}

                        {item.isSafetyCritical && (
                          <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.2 rounded">
                            Safety-Critical
                          </span>
                        )}

                        <span className="text-[10px] text-slate-500 font-mono">
                          {item.frameworkRef}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">
                        {item.whatItMeasures}
                      </p>
                    </div>

                    {/* Scores & Gap Tier Badge */}
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <div className="flex items-center gap-1.5 justify-end">
                          <span className="text-xs text-slate-500">Current:</span>
                          <span
                            className="font-mono font-bold text-xs px-1.5 py-0.2 rounded text-white"
                            style={{ backgroundColor: MATURITY_COLORS[item.currentScore] }}
                          >
                            L{item.currentScore}
                          </span>
                          <span className="text-slate-400">→</span>
                          <span className="text-xs text-slate-500">Target:</span>
                          <span className="font-mono font-bold text-xs px-1.5 py-0.2 rounded bg-slate-800 text-white">
                            L{item.targetLevel}
                          </span>
                        </div>

                        <div className="mt-1">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded uppercase ${
                              item.severity === 'Critical'
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : item.severity === 'Major'
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : item.severity === 'Minor'
                                ? 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            {item.severity} ({item.gapLevels > 0 ? `-${item.gapLevels} Levels` : 'Met'})
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Navigation to next step */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200">
        <div className="text-xs text-slate-500">
          Gaps identified. Proceed to select intervention pathways and build the Year-1 action plan.
        </div>
        <button
          type="button"
          onClick={onProceedToPathways}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#0D2B36] text-white text-xs font-bold rounded-lg hover:bg-[#153e4d] transition-colors shadow-sm"
        >
          <span>Proceed to Step 4: SELECT PATHWAYS</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
