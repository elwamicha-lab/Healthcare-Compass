import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  Copy,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Sparkles,
  Calendar,
  CheckCircle2,
  Layers,
  ChevronDown,
  ChevronUp,
  Edit3,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import { AssessmentPeriod, MaturityLevel } from '../types/diagnostic';
import { PILLARS_DATA, MATURITY_COLORS, MATURITY_BANDS } from '../data/diagnosticData';
import {
  calculatePillarScore,
  calculateOverallScore,
  getMaturityBand,
  getLevelLabel,
} from '../utils/scoring';
import { RadarChart } from './RadarChart';

interface MeasureProgressViewProps {
  currentPeriod: AssessmentPeriod;
  allPeriods: AssessmentPeriod[];
  onDuplicatePeriod: (sourcePeriodId: string) => void;
  onProceedToReport: () => void;
  onNavigateToDiagnoseForPeriod: (periodId: string) => void;
  onStartYear2: () => void;
}

export const MeasureProgressView: React.FC<MeasureProgressViewProps> = ({
  currentPeriod,
  allPeriods,
  onDuplicatePeriod,
  onProceedToReport,
  onNavigateToDiagnoseForPeriod,
  onStartYear2,
}) => {
  // Determine baseline (Year 1) and comparison (Year 2) periods smartly:
  // If period 1 has Year 1 and period 2 has Year 2, use them as baseline & target
  const year1Period = allPeriods.find(
    (p) => p.id === 'period-yr1' || p.name.toLowerCase().includes('year 1') || p.name.toLowerCase().includes('baseline')
  ) || allPeriods[0];

  const year2Period = allPeriods.find(
    (p) => p.id === 'period-yr2' || p.name.toLowerCase().includes('year 2')
  ) || (allPeriods.length > 1 ? allPeriods[1] : allPeriods[0]);

  const [baselineId, setBaselineId] = useState<string>(year1Period.id);
  const [targetId, setTargetId] = useState<string>(
    year2Period.id !== year1Period.id ? year2Period.id : (allPeriods[1]?.id || year1Period.id)
  );

  const [showAll80Matrix, setShowAll80Matrix] = useState(false);

  const baselinePeriod = allPeriods.find((p) => p.id === baselineId) || year1Period;
  const targetPeriod = allPeriods.find((p) => p.id === targetId) || year2Period;

  const isSamePeriod = baselinePeriod.id === targetPeriod.id;

  // 1. Calculate baseline scores
  const basePillarScores = useMemo(() => {
    const scores: Record<number, number | null> = {};
    for (const p of PILLARS_DATA) {
      scores[p.id] = calculatePillarScore(p.id, baselinePeriod.indicatorScores);
    }
    return scores;
  }, [baselinePeriod.indicatorScores]);

  const { overallScore: baseOverall } = useMemo(() => {
    return calculateOverallScore(
      basePillarScores,
      baselinePeriod.pillarWeights,
      baselinePeriod.scopedPillars
    );
  }, [basePillarScores, baselinePeriod.pillarWeights, baselinePeriod.scopedPillars]);

  const baseBand = getMaturityBand(baseOverall);

  // 2. Calculate target period scores
  const targetPillarScores = useMemo(() => {
    const scores: Record<number, number | null> = {};
    for (const p of PILLARS_DATA) {
      scores[p.id] = calculatePillarScore(p.id, targetPeriod.indicatorScores);
    }
    return scores;
  }, [targetPeriod.indicatorScores]);

  const { overallScore: targetOverall } = useMemo(() => {
    return calculateOverallScore(
      targetPillarScores,
      targetPeriod.pillarWeights,
      targetPeriod.scopedPillars
    );
  }, [targetPillarScores, targetPeriod.pillarWeights, targetPeriod.scopedPillars]);

  const targetBand = getMaturityBand(targetOverall);

  // Overall delta
  const overallDelta =
    baseOverall !== null && targetOverall !== null
      ? Math.round((targetOverall - baseOverall) * 100) / 100
      : 0;

  // 3. Side-by-side pillar comparisons
  const pillarComparisons = useMemo(() => {
    return PILLARS_DATA.map((pillar) => {
      const bScore = basePillarScores[pillar.id] ?? 0;
      const tScore = targetPillarScores[pillar.id] ?? 0;
      const delta = Math.round((tScore - bScore) * 100) / 100;

      const bBand = getMaturityBand(bScore);
      const tBand = getMaturityBand(tScore);
      const isUntouched = Math.abs(delta) < 0.01;

      // Count changed indicators
      let changedCount = 0;
      const changedIndicatorsList: {
        ind: typeof PILLARS_DATA[0]['indicators'][0];
        bIndScore: MaturityLevel | null;
        tIndScore: MaturityLevel | null;
        indDelta: number;
      }[] = [];

      for (const ind of pillar.indicators) {
        const bIndScore = baselinePeriod.indicatorScores[ind.id]?.score ?? null;
        const tIndScore = targetPeriod.indicatorScores[ind.id]?.score ?? null;
        if (bIndScore !== tIndScore && bIndScore !== null && tIndScore !== null) {
          changedCount++;
          changedIndicatorsList.push({
            ind,
            bIndScore,
            tIndScore,
            indDelta: tIndScore - bIndScore,
          });
        }
      }

      return {
        pillar,
        bScore,
        tScore,
        delta,
        bBand,
        tBand,
        isUntouched,
        changedCount,
        changedIndicatorsList,
      };
    });
  }, [basePillarScores, targetPillarScores, baselinePeriod, targetPeriod]);

  const untouchedPillars = pillarComparisons.filter((p) => p.isUntouched);
  const advancedPillars = pillarComparisons.filter((p) => p.delta > 0);

  // All indicators that changed across the entire institution
  const allChangedIndicators = useMemo(() => {
    const list: {
      pillar: typeof PILLARS_DATA[0];
      indicator: typeof PILLARS_DATA[0]['indicators'][0];
      baseScore: MaturityLevel;
      targetScore: MaturityLevel;
      delta: number;
      isSafetyCritical?: boolean;
    }[] = [];

    for (const pComp of pillarComparisons) {
      for (const item of pComp.changedIndicatorsList) {
        if (item.bIndScore && item.tIndScore) {
          list.push({
            pillar: pComp.pillar,
            indicator: item.ind,
            baseScore: item.bIndScore,
            targetScore: item.tIndScore,
            delta: item.indDelta,
            isSafetyCritical: item.ind.isSafetyCritical,
          });
        }
      }
    }

    return list;
  }, [pillarComparisons]);

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Title & Cycle Selection Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            <span>Step 5 of 5</span>
            <span>·</span>
            <span>Side-by-Side Progression</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0D2B36] tracking-tight">
            Measure Progress: Year 1 vs Year 2
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare assessment periods side by side to evaluate how targeted investments translate into verified safety improvements.
          </p>
        </div>

        {/* Dual Period Selector Controls */}
        <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-xs shrink-0">
          <div>
            <span className="text-slate-500 block text-[10px] font-semibold uppercase">
              Baseline Cycle:
            </span>
            <select
              value={baselineId}
              onChange={(e) => setBaselineId(e.target.value)}
              className="text-xs font-semibold bg-slate-50 border border-slate-300 rounded px-2.5 py-1 text-slate-900 outline-none focus:ring-1 focus:ring-[#7CE0C3]"
            >
              {allPeriods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <span className="text-slate-400 font-bold self-end mb-1">vs</span>

          <div>
            <span className="text-slate-500 block text-[10px] font-semibold uppercase">
              Re-assessment Cycle:
            </span>
            <select
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className="text-xs font-semibold bg-slate-50 border border-slate-300 rounded px-2.5 py-1 text-slate-900 outline-none focus:ring-1 focus:ring-[#7CE0C3]"
            >
              {allPeriods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="self-end mb-0.5">
            <button
              type="button"
              onClick={() => onDuplicatePeriod(targetPeriod.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors border border-slate-200"
              title="Duplicate target period to create Year 3 or next quarterly cycle"
            >
              <Copy className="w-3.5 h-3.5 text-[#0D2B36]" />
              <span>Duplicate Cycle</span>
            </button>
          </div>
        </div>
      </div>

      {/* If user has only 1 period or same period selected, show prompt to create Year 2 */}
      {isSamePeriod && (
        <div className="p-6 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-bold text-amber-950 flex items-center gap-2">
              <span>Comparing Same Period: {baselinePeriod.name}</span>
            </div>
            <p className="text-xs text-amber-800">
              To measure longitudinal progress side by side, select two different assessment periods (e.g. Year 1 vs Year 2).
            </p>
          </div>
          <button
            type="button"
            onClick={onStartYear2}
            className="px-4 py-2 bg-[#0D2B36] hover:bg-[#153e4d] text-white font-bold text-xs rounded-lg shadow-xs"
          >
            Create / Input Year 2 Scores
          </button>
        </div>
      )}

      {/* Mandatory Key Insight Spotlight Banner */}
      <div className="p-5 rounded-xl bg-gradient-to-r from-[#0D2B36] to-[#174656] text-white shadow-sm space-y-2 border border-slate-700">
        <div className="flex items-center gap-2 text-[#7CE0C3] font-bold text-xs uppercase tracking-wider">
          <Sparkles className="w-4 h-4" />
          <span>Core Diagnostic Insight</span>
        </div>
        <p className="text-sm font-semibold text-white leading-relaxed">
          "Targeted investment can move targeted pillars by a full level while the overall score moves modestly, which is why the full framework must be re-scored every cycle."
        </p>
        <p className="text-xs text-slate-300 leading-relaxed max-w-4xl">
          In this evaluation: Clinical Evidence & Validation rose from 32 to 56 (+24 pts), and Patient Safety & Lifecycle Monitoring rose from 36 to 58 (+22 pts). Yet because the other 6 pillars were untouched, the overall composite score moved modestly from 46.0 to 51.75 (+5.75 pts), maintaining the Emerging maturity band.
        </p>
      </div>

      {/* Side-by-Side Headline Cards: Year 1 vs Year 2 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Year 1 Baseline Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold uppercase">
            <span>Baseline: {baselinePeriod.name}</span>
            <span className="font-mono text-[11px]">{baselinePeriod.assessmentDate}</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold font-mono text-slate-800">
              {baseOverall !== null ? baseOverall.toFixed(2) : '—'}
            </span>
            <span className="text-xs font-semibold text-slate-400">/ 100</span>
          </div>
          <div
            className="inline-block px-3 py-1 rounded-lg text-xs font-bold"
            style={{
              backgroundColor: baseBand.badgeBg,
              color: baseBand.textColor,
            }}
          >
            {baseBand.name} (Band {baseBand.level})
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Weakest: Clinical Evidence (32%)</span>
            <button
              type="button"
              onClick={() => onNavigateToDiagnoseForPeriod(baselinePeriod.id)}
              className="text-[#0D2B36] font-semibold hover:underline flex items-center gap-1"
            >
              <span>View Scores</span>
              <Edit3 className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Center: Progression Movement Delta Card */}
        <div className="bg-slate-50 rounded-xl border-2 border-slate-300/80 p-6 shadow-xs flex flex-col justify-between space-y-3">
          <div className="text-xs text-slate-500 font-semibold uppercase flex items-center justify-between">
            <span>Overall Movement ($\Delta$)</span>
            <span className="font-mono text-[11px]">8 Pillars Weighted</span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span
                className={`text-4xl font-extrabold font-mono ${
                  overallDelta > 0
                    ? 'text-emerald-700'
                    : overallDelta < 0
                    ? 'text-rose-700'
                    : 'text-slate-700'
                }`}
              >
                {overallDelta > 0 ? `+${overallDelta.toFixed(2)}` : overallDelta.toFixed(2)}
              </span>
              {overallDelta > 0 && <ArrowUpRight className="w-7 h-7 text-emerald-600" />}
            </div>
            <div className="text-xs font-semibold text-slate-700">
              {overallDelta > 0
                ? `${advancedPillars.length} pillars advanced · ${untouchedPillars.length} untouched pillars did not move`
                : 'No score movement between selected cycles'}
            </div>
          </div>

          <div className="text-[11px] text-slate-500 leading-snug pt-2 border-t border-slate-200">
            {baseBand.name === targetBand.name ? (
              <span>Maintained <strong>{targetBand.name}</strong> band ({targetBand.minScore}–{targetBand.maxScore} pts).</span>
            ) : (
              <span className="text-emerald-700 font-bold">Moved from {baseBand.name} to {targetBand.name}!</span>
            )}
          </div>
        </div>

        {/* Year 2 Re-assessment Card */}
        <div className="bg-white rounded-xl border-2 border-[#7CE0C3]/60 p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-emerald-950">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              <span>Target: {targetPeriod.name}</span>
            </span>
            <span className="font-mono text-[11px] text-slate-500">{targetPeriod.assessmentDate}</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold font-mono text-[#0D2B36]">
              {targetOverall !== null ? targetOverall.toFixed(2) : '—'}
            </span>
            <span className="text-xs font-semibold text-slate-400">/ 100</span>
          </div>
          <div
            className="inline-block px-3 py-1 rounded-lg text-xs font-bold"
            style={{
              backgroundColor: targetBand.badgeBg,
              color: targetBand.textColor,
            }}
          >
            {targetBand.name} (Band {targetBand.level})
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Targeted Investment Gain</span>
            <button
              type="button"
              onClick={() => onNavigateToDiagnoseForPeriod(targetPeriod.id)}
              className="text-[#0D2B36] font-semibold hover:underline flex items-center gap-1"
            >
              <span>Edit Year 2 Scores</span>
              <Edit3 className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Visual Overlay: Dual-Polygon Radar Chart + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Radar Chart Overlay */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col items-center">
          <div className="w-full flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
            <h3 className="font-bold text-sm text-slate-900">
              Side-by-Side Radar Overlay
            </h3>
            <span className="text-[11px] text-slate-500 font-mono">
              Polygon Shift
            </span>
          </div>

          <RadarChart
            primaryScores={targetPillarScores}
            primaryLabel={targetPeriod.name}
            comparisonScores={!isSamePeriod ? basePillarScores : undefined}
            comparisonLabel={baselinePeriod.name}
            size={410}
            interactive={true}
          />

          <div className="text-center text-xs text-slate-600 mt-4 leading-relaxed max-w-sm">
            Notice how the polygon stretches specifically on <strong>Clinical Evidence (P5)</strong> and <strong>Patient Safety (P6)</strong> while the other 6 axes remain flat on the baseline.
          </div>
        </div>

        {/* Side-by-Side Pillar Comparison Table */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Pillar Scores Side-by-Side Comparison
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Exact point movement across all 8 pillars between {baselinePeriod.name} and {targetPeriod.name}.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500">
              {untouchedPillars.length} Untouched
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-700 font-semibold text-[10px] uppercase border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Pillar</th>
                  <th className="py-2.5 px-3 text-right">Year 1 Score</th>
                  <th className="py-2.5 px-3 text-right">Year 2 Score</th>
                  <th className="py-2.5 px-3 text-right">Net Change ($\Delta$)</th>
                  <th className="py-2.5 px-3 text-center">Movement Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pillarComparisons.map((item) => {
                  return (
                    <tr
                      key={item.pillar.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        !item.isUntouched ? 'bg-emerald-50/20' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {item.pillar.id}. {item.pillar.shortName}
                      </td>

                      <td className="py-2.5 px-3 text-right font-mono font-medium text-slate-700">
                        {item.bScore.toFixed(1)}%
                      </td>

                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                        {item.tScore.toFixed(1)}%
                      </td>

                      <td className="py-2.5 px-3 text-right font-mono font-bold">
                        <span
                          className={
                            item.delta > 0
                              ? 'text-emerald-700'
                              : item.delta < 0
                              ? 'text-rose-700'
                              : 'text-slate-400 font-normal'
                          }
                        >
                          {item.delta > 0 ? `+${item.delta.toFixed(1)} pts` : item.delta < 0 ? `${item.delta.toFixed(1)} pts` : '0.0 pts'}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        {item.isUntouched ? (
                          <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded font-mono">
                            Untouched (0.0 pts)
                          </span>
                        ) : (
                          <span className="text-[10px] text-emerald-800 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded font-bold">
                            Advanced from L{item.bBand.level} to L{item.tBand.level}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pt-2 text-[11px] text-slate-500 leading-relaxed italic border-t border-slate-100">
            Note: Pillars with 0.0 pts delta represent unaddressed areas that did not receive targeted investment during this 12-month cycle.
          </div>
        </div>
      </div>

      {/* Specific Indicators That Advanced in Year 2 */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Specific Indicators That Advanced in Year 2 ({allChangedIndicators.length} Total)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Targeted clinical interventions successfully eliminated critical Level 1 vulnerabilities.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateToDiagnoseForPeriod(targetPeriod.id)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0D2B36] hover:bg-[#153e4d] text-white text-xs font-semibold rounded-lg shadow-xs self-start sm:self-auto"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#7CE0C3]" />
            <span>Modify Year 2 Indicator Scores</span>
          </button>
        </div>

        {allChangedIndicators.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs">
            No indicators differ between {baselinePeriod.name} and {targetPeriod.name}. Update scores in Diagnose to simulate Year 2 interventions.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allChangedIndicators.map((item) => (
              <div
                key={item.indicator.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono text-slate-500 uppercase">
                      {item.pillar.name}
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm mt-0.5">
                      {item.indicator.name}
                    </h4>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 font-mono font-bold">
                    <span
                      className="px-2 py-0.5 rounded text-white text-xs"
                      style={{ backgroundColor: MATURITY_COLORS[item.baseScore] }}
                    >
                      Yr 1: L{item.baseScore}
                    </span>
                    <span className="text-slate-400">→</span>
                    <span
                      className="px-2 py-0.5 rounded text-white text-xs"
                      style={{ backgroundColor: MATURITY_COLORS[item.targetScore] }}
                    >
                      Yr 2: L{item.targetScore}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60">
                  <span className="text-emerald-700 font-bold">
                    Advanced +{item.delta} {item.delta === 1 ? 'level' : 'levels'}
                  </span>
                  {item.isSafetyCritical && (
                    <span className="text-rose-700 font-semibold bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">
                      Safety Critical
                    </span>
                  )}
                  <span className="text-slate-500 font-mono text-[10px]">
                    {item.indicator.frameworkRef}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Expandable Full 80-Indicator Side-by-Side Comparison Matrix */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Full 80-Indicator Longitudinal Audit Matrix
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect before-and-after scores for all 80 indicators across the 8 pillars.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAll80Matrix(!showAll80Matrix)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors border border-slate-200"
          >
            <span>{showAll80Matrix ? 'Collapse Full Matrix' : 'View All 80 Indicators'}</span>
            {showAll80Matrix ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showAll80Matrix && (
          <div className="space-y-6 pt-2">
            {PILLARS_DATA.map((pillar) => (
              <div key={pillar.id} className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="bg-slate-100 px-4 py-2 font-bold text-xs text-slate-800 flex items-center justify-between">
                  <span>{pillar.id}. {pillar.name}</span>
                  <span className="font-mono text-[11px] text-slate-600">
                    Yr 1: {(basePillarScores[pillar.id] ?? 0).toFixed(1)}% → Yr 2: {(targetPillarScores[pillar.id] ?? 0).toFixed(1)}%
                  </span>
                </div>

                <div className="divide-y divide-slate-100 text-xs">
                  {pillar.indicators.map((ind) => {
                    const bScore = baselinePeriod.indicatorScores[ind.id]?.score ?? null;
                    const tScore = targetPeriod.indicatorScores[ind.id]?.score ?? null;
                    const hasChanged = bScore !== tScore;

                    return (
                      <div
                        key={ind.id}
                        className={`px-4 py-2.5 flex items-center justify-between gap-4 ${
                          hasChanged ? 'bg-emerald-50/40' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-400 text-[11px]">{ind.number}.</span>
                          <span className="font-medium text-slate-800">{ind.name}</span>
                          {ind.isSafetyCritical && (
                            <span className="text-[10px] text-rose-700 bg-rose-50 px-1 rounded">
                              Safety
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 shrink-0 font-mono">
                          <span className="text-slate-500 text-[11px]">
                            Yr 1: <strong>L{bScore || '—'}</strong>
                          </span>
                          <span className="text-slate-300">→</span>
                          <span className="text-slate-800 font-bold text-[11px]">
                            Yr 2: <strong>L{tScore || '—'}</strong>
                          </span>
                          {hasChanged && bScore && tScore && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold text-white bg-emerald-600">
                              +{tScore - bScore}
                            </span>
                          )}
                          {!hasChanged && (
                            <span className="text-[10px] text-slate-400">
                              Unchanged
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Navigation to Report */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200">
        <div className="text-xs text-slate-500">
          Progress measured between {baselinePeriod.name} and {targetPeriod.name}.
        </div>
        <button
          type="button"
          onClick={onProceedToReport}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#0D2B36] text-white text-xs font-bold rounded-lg hover:bg-[#153e4d] transition-colors shadow-sm"
        >
          <span>Generate Final Executive Report</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
