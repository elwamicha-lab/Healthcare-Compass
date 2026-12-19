import React from 'react';
import {
  FileText,
  Settings,
  Sparkles,
  ChevronRight,
  ShieldAlert,
  Building2,
  Calendar,
  PlusCircle,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { AssessmentPeriod } from '../types/diagnostic';
import { getMaturityBand } from '../utils/scoring';

export type ActiveTab =
  | 'diagnose'
  | 'score'
  | 'gaps'
  | 'pathways'
  | 'progress'
  | 'setup'
  | 'report';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  period: AssessmentPeriod;
  allPeriods: AssessmentPeriod[];
  onSelectPeriod: (id: string) => void;
  onStartYear2: () => void;
  onLoadDemo: () => void;
  onResetData: () => void;
  overallScore: number | null;
  ratedCount: number;
  totalIndicators: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  period,
  allPeriods,
  onSelectPeriod,
  onStartYear2,
  onLoadDemo,
  onResetData,
  overallScore,
  ratedCount,
  totalIndicators,
}) => {
  const currentBand = getMaturityBand(overallScore);

  const steps: { id: ActiveTab; label: string; number: number }[] = [
    { id: 'diagnose', label: 'DIAGNOSE', number: 1 },
    { id: 'score', label: 'SCORE', number: 2 },
    { id: 'gaps', label: 'IDENTIFY GAPS', number: 3 },
    { id: 'pathways', label: 'SELECT PATHWAYS', number: 4 },
    { id: 'progress', label: 'MEASURE PROGRESS', number: 5 },
  ];

  const hasYear2 = allPeriods.some(
    (p) => p.id === 'period-yr2' || p.name.toLowerCase().includes('year 2')
  );
  const isYear1 = period.id === 'period-yr1' || period.name.toLowerCase().includes('year 1') || period.name.toLowerCase().includes('baseline');
  const isYear2 = period.id === 'period-yr2' || period.name.toLowerCase().includes('year 2');

  return (
    <header className="sticky top-0 z-40 bg-[#0D2B36] text-white shadow-md no-print">
      {/* Top Bar: Brand, 5-Step Bar, Utility Actions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Zone 1: Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#7CE0C3] flex items-center justify-center text-[#0D2B36] font-bold text-base shadow-sm">
              AI
            </div>
            <div className="flex flex-col">
              <span className="font-bold tracking-tight text-white text-base leading-tight">
                Healthcare AI Readiness
              </span>
              <span className="text-[11px] text-[#7CE0C3] font-medium leading-none">
                Diagnostic & Benchmarking
              </span>
            </div>
          </div>

          {/* Zone 2: 5-Step Improvement Cycle Bar */}
          <nav
            aria-label="5-step improvement cycle"
            className="hidden md:flex items-center gap-1 lg:gap-2 px-2 py-1.5 bg-[#081B22]/80 rounded-xl border border-white/10"
          >
            {steps.map((step, idx) => {
              const isActive = activeTab === step.id;
              return (
                <React.Fragment key={step.id}>
                  <button
                    type="button"
                    onClick={() => setActiveTab(step.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                      isActive
                        ? 'bg-[#7CE0C3] text-[#0D2B36] shadow-sm font-bold'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                        isActive
                          ? 'bg-[#0D2B36] text-[#7CE0C3]'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {step.number}
                    </span>
                    <span>{step.label}</span>
                  </button>

                  {idx < steps.length - 1 && (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          {/* Zone 3: Setup, Report & Demo Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('setup')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors border ${
                activeTab === 'setup'
                  ? 'bg-white/15 text-white border-white/30'
                  : 'text-slate-300 border-white/10 hover:bg-white/5 hover:text-white'
              }`}
              title="Configure institution details and weights"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Setup</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors border ${
                activeTab === 'report'
                  ? 'bg-[#7CE0C3] text-[#0D2B36] border-[#7CE0C3] font-semibold'
                  : 'text-slate-300 border-white/10 hover:bg-white/5 hover:text-white'
              }`}
              title="Executive report and export"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Report</span>
            </button>

            <button
              type="button"
              onClick={onLoadDemo}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#7CE0C3]/15 text-[#7CE0C3] hover:bg-[#7CE0C3]/25 border border-[#7CE0C3]/30 transition-colors"
              title="Reload Kenyan referral hospital benchmark demo dataset"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Reload Demo</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Header: Active Period Switcher & Step Workflow */}
      <div className="border-t border-white/10 bg-[#0A222B] text-xs py-2 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Institution & Period Segmented Tabs */}
          <div className="flex flex-wrap items-center gap-3 text-slate-300">
            <div className="flex items-center gap-1.5 font-medium text-white truncate max-w-xs">
              <Building2 className="w-3.5 h-3.5 text-[#7CE0C3] shrink-0" />
              <span className="truncate">{period.institutionName || 'Healthcare Institution'}</span>
            </div>

            <span className="text-slate-600 hidden sm:inline">|</span>

            {/* Segmented Period Switcher */}
            <div className="flex items-center gap-1.5 bg-[#081B22] p-1 rounded-lg border border-white/15">
              <span className="text-[10px] text-slate-400 font-semibold uppercase px-1 hidden sm:inline">
                Assessment Cycle:
              </span>

              {allPeriods.slice(0, 3).map((p) => {
                const isSelected = p.id === period.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPeriod(p.id)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded transition-all flex items-center gap-1 ${
                      isSelected
                        ? 'bg-[#7CE0C3] text-[#0D2B36] font-bold shadow-xs'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <span>{p.name}</span>
                    {isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0D2B36]" />
                    )}
                  </button>
                );
              })}

              {allPeriods.length > 3 && (
                <select
                  value={period.id}
                  onChange={(e) => onSelectPeriod(e.target.value)}
                  className="bg-[#081B22] text-white text-xs border-0 rounded px-1.5 py-1 focus:outline-none"
                >
                  {allPeriods.slice(3).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Direct Button to Input Year 2 if on Year 1 */}
            {isYear1 && (
              <button
                type="button"
                onClick={onStartYear2}
                className="flex items-center gap-1.5 px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-colors shadow-sm ml-1"
                title="Input Year 2 scores to track organizational progress"
              >
                <span>Input Year 2 Scores</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {isYear2 && (
              <button
                type="button"
                onClick={() => setActiveTab('progress')}
                className="flex items-center gap-1.5 px-3 py-1 bg-[#7CE0C3] hover:bg-[#68d1b3] text-[#0D2B36] font-bold text-xs rounded-lg transition-colors shadow-sm ml-1"
                title="Compare Year 1 vs Year 2 side by side in Measure Progress"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>View Side-by-Side Comparison</span>
              </button>
            )}
          </div>

          {/* Quick Score & Progress readout */}
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Scored:</span>
              <span className="font-mono tabular-nums text-white font-semibold">
                {ratedCount} / {totalIndicators}
              </span>
            </div>

            {overallScore !== null && (
              <div className="flex items-center gap-2 pl-3 border-l border-white/10">
                <span className="text-slate-400">{period.name.includes('Year 2') ? 'Yr 2 Score:' : 'Yr 1 Score:'}</span>
                <span className="font-mono tabular-nums text-lg font-bold text-white">
                  {overallScore.toFixed(1)}
                </span>
                <span
                  className="px-2 py-0.5 rounded text-[11px] font-semibold"
                  style={{
                    backgroundColor: currentBand.badgeBg,
                    color: currentBand.textColor,
                  }}
                >
                  {currentBand.name}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Persistent Evidence Reminder Callout */}
      <div className="bg-[#123644] text-[11px] text-slate-300 py-1.5 px-4 sm:px-6 lg:px-8 border-t border-white/5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 truncate">
            <ShieldAlert className="w-3.5 h-3.5 text-[#7CE0C3] shrink-0" />
            <span className="truncate">
              <strong>Workflow:</strong> 1. Inspect Year 1 Baseline scores → 2. Input Year 2 Re-assessment changes in Diagnose → 3. Measure Progress to view both side by side.
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-3 text-slate-400 shrink-0 text-[10px]">
            <span>Organisational diagnostic only</span>
            <span>·</span>
            <span>Does not constitute clinical or legal advice</span>
          </div>
        </div>
      </div>
    </header>
  );
};
