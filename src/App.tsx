import React, { useState, useEffect, useMemo } from 'react';
import { AssessmentPeriod, IndicatorScoreState } from './types/diagnostic';
import {
  getDemoBaselinePeriod,
  getDemoYear2Period,
  createDemoYear2Scores,
} from './data/demoData';
import { PILLARS_DATA } from './data/diagnosticData';
import {
  calculatePillarScore,
  calculateOverallScore,
  getDefaultPillarWeights,
  buildPrioritisedActionList,
} from './utils/scoring';
import { Header, ActiveTab } from './components/Header';
import { SetupView } from './components/SetupView';
import { DiagnoseView } from './components/DiagnoseView';
import { ScoreView } from './components/ScoreView';
import { GapsView } from './components/GapsView';
import { PathwaysView } from './components/PathwaysView';
import { MeasureProgressView } from './components/MeasureProgressView';
import { ReportView } from './components/ReportView';

const STORAGE_KEY = 'healthcare_ai_readiness_periods_v2';
const ACTIVE_PERIOD_KEY = 'healthcare_ai_readiness_active_id_v2';

export default function App() {
  // Initialize periods from localStorage or load demo datasets with Year 1 as primary
  const [periods, setPeriods] = useState<AssessmentPeriod[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load saved periods from localStorage', e);
    }
    // Default initial data: Kenyan Referral Hospital Year 1 and Year 2
    return [getDemoBaselinePeriod(), getDemoYear2Period()];
  });

  // Start with Year 1 active first
  const [activePeriodId, setActivePeriodId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_PERIOD_KEY);
      if (savedId) return savedId;
    } catch (e) {
      // Ignore
    }
    return 'period-yr1';
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('diagnose');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(periods));
    } catch (e) {
      console.error('Failed to save periods to localStorage', e);
    }
  }, [periods]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_PERIOD_KEY, activePeriodId);
    } catch (e) {
      // Ignore
    }
  }, [activePeriodId]);

  // Flash a notification toast
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // Find active period safely
  const activePeriod = useMemo(() => {
    const found = periods.find((p) => p.id === activePeriodId);
    return found || periods[0] || getDemoBaselinePeriod();
  }, [periods, activePeriodId]);

  // Baseline period for reference (Year 1)
  const year1Period = useMemo(() => {
    return (
      periods.find(
        (p) =>
          p.id === 'period-yr1' ||
          p.name.toLowerCase().includes('year 1') ||
          p.name.toLowerCase().includes('baseline')
      ) || periods[0]
    );
  }, [periods]);

  // Update current period
  const handleUpdatePeriod = (updated: Partial<AssessmentPeriod>) => {
    setPeriods((prev) =>
      prev.map((p) =>
        p.id === activePeriod.id
          ? {
              ...p,
              ...updated,
              updatedAt: new Date().toISOString(),
            }
          : p
      )
    );
  };

  // Update single indicator score
  const handleUpdateScore = (indicatorId: string, newState: Partial<IndicatorScoreState>) => {
    const currentScores = activePeriod.indicatorScores || {};
    const existing = currentScores[indicatorId] || {
      score: null,
      evidenceSources: [],
      notes: '',
    };

    const updatedScores = {
      ...currentScores,
      [indicatorId]: {
        ...existing,
        ...newState,
      },
    };

    handleUpdatePeriod({ indicatorScores: updatedScores });
  };

  // Transition from Year 1 to Year 2
  const handleStartYear2 = () => {
    const existingY2 = periods.find(
      (p) => p.id === 'period-yr2' || p.name.toLowerCase().includes('year 2')
    );

    if (existingY2) {
      setActivePeriodId(existingY2.id);
      setActiveTab('diagnose');
      showToast('Switched to Year 2 Re-assessment in Step 1: DIAGNOSE. Year 1 scores are shown for reference.');
    } else {
      // Create new Year 2 cycle copying Year 1 scores so user updates only what changed
      const newY2: AssessmentPeriod = {
        ...year1Period,
        id: 'period-yr2',
        name: 'Year 2 Re-assessment',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        assessmentDate: new Date().toISOString().split('T')[0],
        indicatorScores: JSON.parse(JSON.stringify(year1Period.indicatorScores || {})),
        actionPlan: JSON.parse(JSON.stringify(year1Period.actionPlan || [])),
      };

      setPeriods((prev) => [...prev, newY2]);
      setActivePeriodId(newY2.id);
      setActiveTab('diagnose');
      showToast('Created Year 2 Re-assessment cycle. Update scores in Diagnose, then go to Measure Progress!');
    }
  };

  // Quick apply Year 2 target investments
  const handleApplyYear2DemoInvestments = () => {
    const y2Scores = createDemoYear2Scores();
    handleUpdatePeriod({
      indicatorScores: y2Scores,
      actionPlan: getDemoYear2Period().actionPlan,
    });
    showToast('Applied Year 2 target investments (Clinical Evidence: 56%, Patient Safety: 58%). Now view Measure Progress to see both side by side!');
  };

  // Duplicate period action (e.g. for Year 3 or quarterly review)
  const handleDuplicatePeriod = (sourcePeriodId: string) => {
    const source = periods.find((p) => p.id === sourcePeriodId) || activePeriod;
    const newId = `period_${Date.now()}`;
    const newPeriod: AssessmentPeriod = {
      ...source,
      id: newId,
      name: `${source.name} (Copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      assessmentDate: new Date().toISOString().split('T')[0],
      indicatorScores: JSON.parse(JSON.stringify(source.indicatorScores || {})),
      actionPlan: JSON.parse(JSON.stringify(source.actionPlan || [])),
    };

    setPeriods((prev) => [...prev, newPeriod]);
    setActivePeriodId(newId);
    showToast(`Duplicated "${source.name}". You can now update only what changed.`);
  };

  // Reload Demo Data (Nakuru County Referral Hospital, Kenya)
  const handleLoadDemo = () => {
    const base = getDemoBaselinePeriod();
    const y2 = getDemoYear2Period();
    setPeriods([base, y2]);
    setActivePeriodId(base.id);
    setActiveTab('score');
    showToast('Loaded Kenya County Referral Hospital demo. Starting with Year 1 (Baseline).');
  };

  // Reset / Empty all data
  const handleResetData = () => {
    const emptyPeriod: AssessmentPeriod = {
      id: 'period-yr1',
      name: 'Year 1 (Baseline)',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      institutionName: '',
      facilityOrServiceLine: '',
      institutionType: 'Public Referral Hospital',
      assessorName: '',
      assessorRole: '',
      assessmentDate: new Date().toISOString().split('T')[0],
      pillarWeights: getDefaultPillarWeights(),
      scopedPillars: [1, 2, 3, 4, 5, 6, 7, 8],
      indicatorScores: {},
      actionPlan: [],
    };

    setPeriods([emptyPeriod]);
    setActivePeriodId(emptyPeriod.id);
    setActiveTab('setup');
    showToast('Reset all data. Ready for fresh Year 1 assessment.');
  };

  // Calculate high-level progress and overall score for header
  const { overallScore, ratedCount, totalIndicators } = useMemo(() => {
    const pillarScores: Record<number, number | null> = {};
    let rated = 0;
    let total = 0;

    for (const pillar of PILLARS_DATA) {
      if (activePeriod.scopedPillars.includes(pillar.id)) {
        pillarScores[pillar.id] = calculatePillarScore(pillar.id, activePeriod.indicatorScores);
        for (const ind of pillar.indicators) {
          total++;
          if (activePeriod.indicatorScores[ind.id]?.score) {
            rated++;
          }
        }
      }
    }

    const overallRes = calculateOverallScore(
      pillarScores,
      activePeriod.pillarWeights,
      activePeriod.scopedPillars
    );

    return {
      overallScore: overallRes.overallScore,
      ratedCount: rated,
      totalIndicators: total,
    };
  }, [activePeriod]);

  return (
    <div className="min-h-screen bg-[#F8FAFB] text-[#0D2B36] flex flex-col font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0D2B36] text-white text-xs px-4 py-3 rounded-xl shadow-2xl border border-[#7CE0C3]/40 flex items-center gap-3 animate-fade-in max-w-md">
          <span className="w-2 h-2 rounded-full bg-[#7CE0C3] animate-ping shrink-0" />
          <span className="leading-snug">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white font-bold ml-auto shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* Persistent 5-Step Bar Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        period={activePeriod}
        allPeriods={periods}
        onSelectPeriod={(id) => setActivePeriodId(id)}
        onStartYear2={handleStartYear2}
        onLoadDemo={handleLoadDemo}
        onResetData={handleResetData}
        overallScore={overallScore}
        ratedCount={ratedCount}
        totalIndicators={totalIndicators}
      />

      {/* Main View Area */}
      <main className="flex-1 pb-16">
        {activeTab === 'setup' && (
          <SetupView
            period={activePeriod}
            onUpdatePeriod={handleUpdatePeriod}
            onProceedToDiagnose={() => setActiveTab('diagnose')}
          />
        )}

        {activeTab === 'diagnose' && (
          <DiagnoseView
            period={activePeriod}
            baselinePeriod={activePeriod.id !== year1Period.id ? year1Period : undefined}
            onUpdateScore={handleUpdateScore}
            onProceedToScore={() => setActiveTab('score')}
            onApplyYear2DemoInvestments={
              activePeriod.id !== year1Period.id ? handleApplyYear2DemoInvestments : undefined
            }
          />
        )}

        {activeTab === 'score' && (
          <ScoreView
            period={activePeriod}
            onProceedToGaps={() => setActiveTab('gaps')}
            onStartYear2={handleStartYear2}
            onProceedToProgress={() => setActiveTab('progress')}
          />
        )}

        {activeTab === 'gaps' && (
          <GapsView
            period={activePeriod}
            onProceedToPathways={() => setActiveTab('pathways')}
          />
        )}

        {activeTab === 'pathways' && (
          <PathwaysView
            period={activePeriod}
            onUpdatePeriod={handleUpdatePeriod}
            onProceedToProgress={() => setActiveTab('progress')}
          />
        )}

        {activeTab === 'progress' && (
          <MeasureProgressView
            currentPeriod={activePeriod}
            allPeriods={periods}
            onDuplicatePeriod={handleDuplicatePeriod}
            onProceedToReport={() => setActiveTab('report')}
            onNavigateToDiagnoseForPeriod={(periodId) => {
              setActivePeriodId(periodId);
              setActiveTab('diagnose');
            }}
            onStartYear2={handleStartYear2}
          />
        )}

        {activeTab === 'report' && <ReportView period={activePeriod} />}
      </main>

      {/* Persistent Minimal Footer (Anti-Slop Restraint) */}
      <footer className="no-print bg-[#081B22] text-slate-400 text-xs py-6 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-300">
              Healthcare AI Readiness Diagnostic Framework
            </span>
            <span className="text-slate-600">·</span>
            <span>80 Indicators Across 8 Global Pillars</span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-slate-500">
            <button
              type="button"
              onClick={handleLoadDemo}
              className="hover:text-[#7CE0C3] transition-colors"
            >
              Reload Kenya Hospital Demo
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={handleResetData}
              className="hover:text-rose-400 transition-colors"
            >
              Reset Data
            </button>
            <span>·</span>
            <span>Organisational Assessment Only</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
