import React, { useState, useMemo } from 'react';
import {
  Search,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  HelpCircle,
  FileText,
  Filter,
  ArrowRight,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';
import {
  MaturityLevel,
  EvidenceSourceType,
  IndicatorScoreState,
  AssessmentPeriod,
} from '../types/diagnostic';
import {
  PILLARS_DATA,
  MATURITY_COLORS,
  MATURITY_BANDS,
  FRAMEWORK_REFERENCES,
  EVIDENCE_SOURCE_LABELS,
} from '../data/diagnosticData';
import { getLevelLabel } from '../utils/scoring';

interface DiagnoseViewProps {
  period: AssessmentPeriod;
  baselinePeriod?: AssessmentPeriod;
  onUpdateScore: (indicatorId: string, newState: Partial<IndicatorScoreState>) => void;
  onProceedToScore: () => void;
  onApplyYear2DemoInvestments?: () => void;
}

export const DiagnoseView: React.FC<DiagnoseViewProps> = ({
  period,
  baselinePeriod,
  onUpdateScore,
  onProceedToScore,
  onApplyYear2DemoInvestments,
}) => {
  const [selectedPillarId, setSelectedPillarId] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'unrated' | 'rated' | 'safety'>('all');
  const [expandedLevels, setExpandedLevels] = useState<Record<string, boolean>>({});
  const [selectedFrameworkModal, setSelectedFrameworkModal] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedLevels((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleScoreClick = (indicatorId: string, level: MaturityLevel) => {
    const currentState = period.indicatorScores[indicatorId];
    const currentScore = currentState?.score;

    // "click the selected one again to clear"
    if (currentScore === level) {
      onUpdateScore(indicatorId, { score: null });
    } else {
      onUpdateScore(indicatorId, { score: level });
    }
  };

  const handleToggleEvidence = (indicatorId: string, evidenceType: EvidenceSourceType) => {
    const currentState = period.indicatorScores[indicatorId] || {
      score: null,
      evidenceSources: [],
      notes: '',
    };
    const currentSources = currentState.evidenceSources || [];
    const exists = currentSources.includes(evidenceType);
    const updated = exists
      ? currentSources.filter((t) => t !== evidenceType)
      : [...currentSources, evidenceType];

    onUpdateScore(indicatorId, { evidenceSources: updated });
  };

  const handleNotesChange = (indicatorId: string, notes: string) => {
    onUpdateScore(indicatorId, { notes });
  };

  // Compute overall and per-pillar progress
  const progressStats = useMemo(() => {
    let totalRated = 0;
    let totalAvailable = 0;
    const pillarRatedCounts: Record<number, number> = {};

    for (const pillar of PILLARS_DATA) {
      if (!period.scopedPillars.includes(pillar.id)) continue;
      let pRated = 0;
      for (const ind of pillar.indicators) {
        totalAvailable++;
        if (period.indicatorScores[ind.id]?.score) {
          pRated++;
          totalRated++;
        }
      }
      pillarRatedCounts[pillar.id] = pRated;
    }

    return { totalRated, totalAvailable, pillarRatedCounts };
  }, [period.indicatorScores, period.scopedPillars]);

  // Filter indicators for display
  const activePillar = PILLARS_DATA.find((p) => p.id === selectedPillarId) || PILLARS_DATA[0];

  const filteredIndicators = useMemo(() => {
    return activePillar.indicators.filter((ind) => {
      const state = period.indicatorScores[ind.id];
      const isRated = state && state.score !== null;

      if (filterMode === 'unrated' && isRated) return false;
      if (filterMode === 'rated' && !isRated) return false;
      if (filterMode === 'safety' && !ind.isSafetyCritical) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = ind.name.toLowerCase().includes(query);
        const matchesMeasure = ind.whatItMeasures.toLowerCase().includes(query);
        const matchesRef = ind.frameworkRef.toLowerCase().includes(query);
        return matchesName || matchesMeasure || matchesRef;
      }
      return true;
    });
  }, [activePillar, period.indicatorScores, filterMode, searchQuery]);

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Top Banner: Progress Bar & Pillar Selector */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              <span>Step 1 of 5</span>
              <span>·</span>
              <span>Baseline Scoring Diagnostic</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0D2B36] tracking-tight">
              Pillar Evaluation & Evidence Diagnostic
            </h1>
          </div>

          {/* Overall progress indicator */}
          <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 px-4 py-2 rounded-xl shrink-0">
            <div className="text-right">
              <div className="text-xs text-slate-500 font-medium">Scored Progress</div>
              <div className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                {progressStats.totalRated} / {progressStats.totalAvailable} indicators
              </div>
            </div>
            <div className="w-12 h-12 rounded-full border-4 border-slate-200 flex items-center justify-center font-mono text-xs font-bold text-[#0D2B36] relative">
              <span className="tabular-nums">
                {Math.round((progressStats.totalRated / Math.max(1, progressStats.totalAvailable)) * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Year 2 Active Comparison Banner */}
        {baselinePeriod && baselinePeriod.id !== period.id && (
          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <div className="font-bold text-emerald-950 flex items-center gap-2 text-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                <span>Active Cycle: {period.name}</span>
                <span className="text-emerald-700 font-normal">· Referencing {baselinePeriod.name}</span>
              </div>
              <p className="text-emerald-800 text-[11px] leading-relaxed">
                You are evaluating Year 2 re-assessment scores. Each card displays the previous Year 1 baseline score. Update what changed following targeted investments, or apply the benchmark scenario.
              </p>
            </div>

            {onApplyYear2DemoInvestments && (
              <button
                type="button"
                onClick={onApplyYear2DemoInvestments}
                className="px-3.5 py-1.5 bg-[#0D2B36] hover:bg-[#153e4d] text-white font-bold rounded-lg text-xs whitespace-nowrap shadow-xs shrink-0"
                title="Auto-apply Kenya referral hospital targeted validation & safety investments"
              >
                Apply Kenya Year 2 Targets
              </button>
            )}
          </div>
        )}

        {/* Global Evidence Reminder */}
        <div className="text-xs text-slate-600 bg-amber-50/70 border border-amber-200/80 p-3 rounded-lg flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong>Evidence-Based Scoring Reminder:</strong> Base each rating strictly on verifiable hospital documentation—written policies, clinical safety incident records, registered AI inventory files, EHR data quality metrics, prospective validation studies, and staff/patient consultations. Do not rely on self-perception alone.
          </div>
        </div>

        {/* Pillar Navigation Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-2">
          {PILLARS_DATA.map((pillar) => {
            const isScoped = period.scopedPillars.includes(pillar.id);
            const isCurrent = selectedPillarId === pillar.id;
            const ratedInPillar = progressStats.pillarRatedCounts[pillar.id] || 0;
            const isComplete = ratedInPillar === pillar.indicators.length;

            return (
              <button
                key={pillar.id}
                type="button"
                disabled={!isScoped}
                onClick={() => setSelectedPillarId(pillar.id)}
                className={`relative flex flex-col p-2.5 rounded-lg border text-left transition-all ${
                  isCurrent
                    ? 'bg-[#0D2B36] text-white border-[#0D2B36] shadow-sm ring-2 ring-[#7CE0C3]/50'
                    : isScoped
                    ? 'bg-slate-50 hover:bg-slate-100/80 text-slate-800 border-slate-200'
                    : 'opacity-40 bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.2 rounded font-mono ${
                      isCurrent ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    P{pillar.id}
                  </span>
                  {isComplete && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#7CE0C3]" />
                  )}
                </div>

                <div className="text-xs font-semibold truncate leading-snug">
                  {pillar.shortName}
                </div>

                <div
                  className={`text-[10px] font-mono tabular-nums mt-1 ${
                    isCurrent ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {ratedInPillar}/10 scored
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pillar Header & Search / Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
            Pillar {activePillar.id} of 8
          </div>
          <h2 className="text-lg font-bold text-slate-900 leading-tight">
            {activePillar.name}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {activePillar.description}
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search indicators or framework..."
              className="text-xs pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none w-52 sm:w-64"
            />
          </div>

          {/* Filter segment */}
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-2 py-1 rounded font-medium transition-colors ${
                filterMode === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All (10)
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('unrated')}
              className={`px-2 py-1 rounded font-medium transition-colors ${
                filterMode === 'unrated' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Unrated
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('rated')}
              className={`px-2 py-1 rounded font-medium transition-colors ${
                filterMode === 'rated' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Rated
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('safety')}
              className={`px-2 py-1 rounded font-medium transition-colors ${
                filterMode === 'safety' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Safety Critical
            </button>
          </div>
        </div>
      </div>

      {/* Indicator Cards List */}
      <div className="space-y-6">
        {filteredIndicators.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-slate-200 p-6 text-slate-500">
            No indicators match the selected filter criteria.
          </div>
        ) : (
          filteredIndicators.map((ind) => {
            const state = period.indicatorScores[ind.id] || {
              score: null,
              evidenceSources: [],
              notes: '',
            };
            const currentScore = state.score;
            const isExpanded = !!expandedLevels[ind.id];

            return (
              <div
                key={ind.id}
                className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden transition-all hover:border-slate-300"
              >
                {/* Header row of card */}
                <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {ind.number}. {ind.name}
                      </span>

                      {ind.isSafetyCritical && (
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded">
                          <ShieldCheck className="w-3 h-3 text-rose-600" />
                          <span>Patient-Safety Critical</span>
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedFrameworkModal(ind.frameworkRef)}
                        className="text-[11px] text-slate-600 hover:text-[#0D2B36] hover:underline flex items-center gap-1"
                        title="Click to view full global framework reference citation"
                      >
                        <BookOpen className="w-3 h-3 text-slate-400" />
                        <span>{ind.frameworkRef}</span>
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed pt-0.5">
                      <strong className="text-slate-800">What it measures:</strong> {ind.whatItMeasures}
                    </p>

                    {/* Year 1 Baseline Score Indicator */}
                    {baselinePeriod && baselinePeriod.id !== period.id && (() => {
                      const baseScore = baselinePeriod.indicatorScores[ind.id]?.score;
                      const hasChanged = baseScore !== null && currentScore !== null && baseScore !== currentScore;
                      return (
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                          <span className="text-slate-600 font-mono text-[11px] bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            Year 1 Baseline: <strong>Level {baseScore || '—'}</strong>
                          </span>
                          {hasChanged && (
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded text-white font-mono shadow-2xs ${
                                currentScore! > baseScore! ? 'bg-emerald-600' : 'bg-amber-600'
                              }`}
                            >
                              Year 2 Shift: {currentScore! > baseScore! ? `+${currentScore! - baseScore!}` : `${currentScore! - baseScore!}`} level ({baseScore} → {currentScore})
                            </span>
                          )}
                          {!hasChanged && currentScore && (
                            <span className="text-[10px] text-slate-400 font-medium italic">
                              Unchanged from Year 1
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* 5 Scoring Buttons */}
                  <div className="shrink-0 space-y-1">
                    <div className="text-[11px] text-slate-500 font-medium text-right mb-1">
                      Score (1–5) · Click to select / clear
                    </div>
                    <div className="flex items-center gap-1.5">
                      {([1, 2, 3, 4, 5] as MaturityLevel[]).map((level) => {
                        const isSelected = currentScore === level;
                        const levelColor = MATURITY_COLORS[level];

                        return (
                          <button
                            key={level}
                            type="button"
                            onClick={() => handleScoreClick(ind.id, level)}
                            style={{
                              backgroundColor: isSelected ? levelColor : undefined,
                              borderColor: isSelected ? levelColor : '#CBD5E1',
                              color: isSelected ? '#FFFFFF' : '#334155',
                            }}
                            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg text-xs font-bold font-mono transition-all flex flex-col items-center justify-center border ${
                              isSelected
                                ? 'shadow-sm scale-105'
                                : 'hover:border-slate-400 hover:bg-slate-50'
                            }`}
                            title={`${getLevelLabel(level)} (Click again to clear)`}
                          >
                            <span>{level}</span>
                            <span className="text-[8px] font-normal uppercase opacity-80 leading-none">
                              {level === 1 && 'None'}
                              {level === 2 && 'Emerg'}
                              {level === 3 && 'Dev'}
                              {level === 4 && 'Estab'}
                              {level === 5 && 'Lead'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {currentScore && (
                      <div className="text-right text-[11px] font-medium mt-1">
                        <span style={{ color: MATURITY_COLORS[currentScore] }}>
                          {getLevelLabel(currentScore)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Body: Current Next-Step Pathway & Toggle */}
                <div className="px-5 py-3.5 bg-slate-50/60 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex-1">
                    <span className="font-semibold text-slate-800">
                      {currentScore
                        ? `Intervention Pathway for Level ${currentScore}:`
                        : 'Level 1 Baseline Pathway (Action to start):'}
                    </span>{' '}
                    <span className="text-slate-600">
                      {ind.pathways[currentScore || 1]}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleExpand(ind.id)}
                    className="flex items-center gap-1 text-[11px] font-semibold text-[#0D2B36] hover:underline shrink-0"
                  >
                    <span>{isExpanded ? 'Hide all 5 levels' : 'View all 5 levels'}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Expanded Accordion: Full 5-Level Pathway */}
                {isExpanded && (
                  <div className="p-5 bg-slate-50/90 border-b border-slate-200 space-y-2.5">
                    <div className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">
                      Full 5-Level Maturity Pathway for {ind.name}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                      {([1, 2, 3, 4, 5] as MaturityLevel[]).map((lvl) => {
                        const isCurrentActive = currentScore === lvl;
                        return (
                          <div
                            key={lvl}
                            className={`p-3 rounded-lg border text-xs space-y-1.5 transition-all ${
                              isCurrentActive
                                ? 'bg-white border-[#0D2B36] shadow-xs ring-1 ring-[#0D2B36]'
                                : 'bg-white/80 border-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className="font-bold text-[11px]"
                                style={{ color: MATURITY_COLORS[lvl] }}
                              >
                                Level {lvl}
                              </span>
                              {isCurrentActive && (
                                <span className="text-[10px] bg-[#0D2B36] text-white px-1.5 py-0.2 rounded font-semibold">
                                  Current
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 font-medium">
                              {MATURITY_BANDS[lvl - 1].name}
                            </div>
                            <p className="text-[11px] text-slate-700 leading-snug">
                              {ind.pathways[lvl]}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Footer: Evidence Checklist & Clinical Notes */}
                <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Evidence Checklist */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-800 flex items-center justify-between">
                      <span>Evidence Source Checklist:</span>
                      <span className="text-[11px] text-slate-500 font-normal">
                        Select all sources inspected
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {(
                        [
                          'policy_document',
                          'governance_record',
                          'clinical_hr_data',
                          'validation_study',
                          'consultation',
                          'other',
                        ] as EvidenceSourceType[]
                      ).map((type) => {
                        const isChecked = state.evidenceSources?.includes(type);
                        return (
                          <label
                            key={type}
                            className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer select-none transition-colors ${
                              isChecked
                                ? 'bg-emerald-50/60 border-emerald-300 text-slate-900'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={!!isChecked}
                              onChange={() => handleToggleEvidence(ind.id, type)}
                              className="rounded border-slate-300 text-[#0D2B36] focus:ring-[#7CE0C3] w-3.5 h-3.5"
                            />
                            <span className="text-[11px] leading-tight font-medium">
                              {EVIDENCE_SOURCE_LABELS[type]}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Notes Field */}
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-800">
                      Audit Notes & Verification Findings:
                    </label>
                    <textarea
                      rows={3}
                      value={state.notes || ''}
                      onChange={(e) => handleNotesChange(ind.id, e.target.value)}
                      placeholder="Record specific policy document numbers, audit records, clinical meeting dates, or interview findings that justify this score..."
                      className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Navigation to next step */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-6 border-t border-slate-200">
        <div className="text-xs text-slate-500">
          Scored {progressStats.totalRated} of {progressStats.totalAvailable} indicators across active pillars.
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onProceedToScore}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#0D2B36] text-white text-xs font-bold rounded-lg hover:bg-[#153e4d] transition-colors shadow-sm"
          >
            <span>Proceed to Step 2: SCORE</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Framework Reference Citation Modal */}
      {selectedFrameworkModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Global Framework Citation
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  {selectedFrameworkModal}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFrameworkModal(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs text-slate-700 leading-relaxed font-mono">
              {(() => {
                // Find matching framework
                const key = Object.keys(FRAMEWORK_REFERENCES).find((k) =>
                  selectedFrameworkModal.toLowerCase().includes(k.toLowerCase())
                );
                const ref = key ? FRAMEWORK_REFERENCES[key] : null;
                return ref
                  ? ref.citation
                  : `Referenced standard: ${selectedFrameworkModal}. Benchmark standard in medical AI safety, clinical evaluation, and regulatory governance.`;
              })()}
            </div>

            <div className="text-right">
              <button
                type="button"
                onClick={() => setSelectedFrameworkModal(null)}
                className="px-4 py-1.5 bg-[#0D2B36] text-white text-xs font-medium rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
