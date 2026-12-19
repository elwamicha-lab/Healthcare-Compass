import React from 'react';
import {
  Building,
  UserCheck,
  Calendar,
  Layers,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { AssessmentPeriod, InstitutionType } from '../types/diagnostic';
import { PILLARS_DATA } from '../data/diagnosticData';
import { DEFAULT_PILLAR_WEIGHT } from '../utils/scoring';

interface SetupViewProps {
  period: AssessmentPeriod;
  onUpdatePeriod: (updated: Partial<AssessmentPeriod>) => void;
  onProceedToDiagnose: () => void;
}

const INSTITUTION_TYPES: InstitutionType[] = [
  'Public Referral Hospital',
  'Academic Medical Centre',
  'Private Hospital Network',
  'Community / Primary Care Clinic Network',
  'Specialist Diagnostic / Imaging Centre',
  'Pathology & Genomics Laboratory',
  'Health Insurer / Payer System',
  'Other Healthcare Institution',
];

export const SetupView: React.FC<SetupViewProps> = ({
  period,
  onUpdatePeriod,
  onProceedToDiagnose,
}) => {
  const currentWeightsSum = Object.values(period.pillarWeights).reduce((a, b) => a + b, 0);
  const isWeightValid = Math.abs(currentWeightsSum - 100) < 0.05;

  const handleWeightChange = (pillarId: number, val: number) => {
    const updated = { ...period.pillarWeights, [pillarId]: Math.max(0, val) };
    onUpdatePeriod({ pillarWeights: updated });
  };

  const handleResetWeights = () => {
    const resetWeights: Record<number, number> = {};
    PILLARS_DATA.forEach((p) => {
      resetWeights[p.id] = DEFAULT_PILLAR_WEIGHT;
    });
    onUpdatePeriod({ pillarWeights: resetWeights });
  };

  const handleNormalizeWeights = () => {
    if (currentWeightsSum <= 0) return;
    const normalized: Record<number, number> = {};
    PILLARS_DATA.forEach((p) => {
      const current = period.pillarWeights[p.id] || 0;
      normalized[p.id] = Math.round((current / currentWeightsSum) * 100 * 10) / 10;
    });
    onUpdatePeriod({ pillarWeights: normalized });
  };

  const handleTogglePillarScope = (pillarId: number) => {
    const isScoped = period.scopedPillars.includes(pillarId);
    let updatedScoped: number[];
    if (isScoped) {
      if (period.scopedPillars.length <= 1) {
        return; // Don't allow deselecting all pillars
      }
      updatedScoped = period.scopedPillars.filter((id) => id !== pillarId);
    } else {
      updatedScoped = [...period.scopedPillars, pillarId].sort((a, b) => a - b);
    }
    onUpdatePeriod({ scopedPillars: updatedScoped });
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 space-y-8">
      {/* Title & Introduction */}
      <div className="border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
          <span>Assessment Configuration</span>
          <span>·</span>
          <span>Scope & Metadata</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0D2B36] tracking-tight">
          Diagnostic Setup & Institutional Scope
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-3xl leading-relaxed">
          Configure the institutional context, service line, multidisciplinary assessor details, and pillar weighting. You may also scope the assessment to specific pillars if conducting a targeted clinical audit.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (2 Cols): Institution & Assessor Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2 font-semibold text-slate-900 pb-2 border-b border-slate-100">
              <Building className="w-4 h-4 text-[#0D2B36]" />
              <span>Healthcare Institution Profile</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Institution Name *
                </label>
                <input
                  type="text"
                  value={period.institutionName}
                  onChange={(e) => onUpdatePeriod({ institutionName: e.target.value })}
                  placeholder="e.g. Nakuru County Referral Hospital"
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Facility or Service Line *
                </label>
                <input
                  type="text"
                  value={period.facilityOrServiceLine}
                  onChange={(e) => onUpdatePeriod({ facilityOrServiceLine: e.target.value })}
                  placeholder="e.g. Radiology & Outpatient Services"
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Institution Type *
                </label>
                <select
                  value={period.institutionType}
                  onChange={(e) => onUpdatePeriod({ institutionType: e.target.value as InstitutionType })}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none bg-white"
                >
                  {INSTITUTION_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Assessment Period Name *
                </label>
                <input
                  type="text"
                  value={period.name}
                  onChange={(e) => onUpdatePeriod({ name: e.target.value })}
                  placeholder="e.g. Baseline Assessment, Year 1, Year 2"
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2 font-semibold text-slate-900 pb-2 border-b border-slate-100">
              <UserCheck className="w-4 h-4 text-[#0D2B36]" />
              <span>Assessor & Multidisciplinary Review Team</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lead Assessor / Committee Name
                </label>
                <input
                  type="text"
                  value={period.assessorName}
                  onChange={(e) => onUpdatePeriod({ assessorName: e.target.value })}
                  placeholder="e.g. AI Readiness Working Group"
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Assessor Role / Department
                </label>
                <input
                  type="text"
                  value={period.assessorRole}
                  onChange={(e) => onUpdatePeriod({ assessorRole: e.target.value })}
                  placeholder="e.g. Clinical Governance, ICT & Patient Safety"
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Assessment Date
                </label>
                <input
                  type="date"
                  value={period.assessmentDate}
                  onChange={(e) => onUpdatePeriod({ assessmentDate: e.target.value })}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none bg-white"
                />
              </div>
            </div>
          </div>

          {/* Scope Selection */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <Layers className="w-4 h-4 text-[#0D2B36]" />
                <span>Pillar Scoping ({period.scopedPillars.length} of 8 active)</span>
              </div>
              <button
                type="button"
                onClick={() => onUpdatePeriod({ scopedPillars: [1, 2, 3, 4, 5, 6, 7, 8] })}
                className="text-xs text-[#0D2B36] font-medium hover:underline"
              >
                Select All 8 Pillars
              </button>
            </div>
            <p className="text-xs text-slate-500">
              By default, all 8 pillars are assessed. You can uncheck pillars if your organisation is conducting a focused pilot (e.g. Clinical Safety & Evidence only).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              {PILLARS_DATA.map((pillar) => {
                const isSelected = period.scopedPillars.includes(pillar.id);
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => handleTogglePillarScope(pillar.id)}
                    className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-all ${
                      isSelected
                        ? 'border-[#0D2B36] bg-[#0D2B36]/5 text-slate-900'
                        : 'border-slate-200 bg-slate-50 text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-[#0D2B36] border-[#0D2B36] text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold leading-tight">
                        {pillar.id}. {pillar.name}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        10 indicators
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Pillar Weighting & Navigation */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <Sliders className="w-4 h-4 text-[#0D2B36]" />
                <span>Pillar Weights</span>
              </div>
              <button
                type="button"
                onClick={handleResetWeights}
                className="text-[11px] flex items-center gap-1 text-slate-500 hover:text-slate-800"
                title="Reset all weights to 12.5%"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset (12.5%)</span>
              </button>
            </div>

            <div className="text-xs text-slate-500 leading-relaxed">
              Default weighting is equal (12.5% per pillar = 100%). You may adjust weights according to institutional priorities.
            </div>

            {/* Sum indicator */}
            <div
              className={`flex items-center justify-between p-3 rounded-lg text-xs font-semibold ${
                isWeightValid
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {!isWeightValid ? (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
                <span>Weights Total:</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono tabular-nums text-sm font-bold">
                  {currentWeightsSum.toFixed(1)}%
                </span>
                {!isWeightValid && (
                  <button
                    type="button"
                    onClick={handleNormalizeWeights}
                    className="text-[11px] underline font-normal text-amber-900 hover:text-amber-950"
                  >
                    Normalize
                  </button>
                )}
              </div>
            </div>

            {!isWeightValid && (
              <p className="text-[11px] text-amber-700">
                Warning: Weights must equal 100% for standard compliance. When scoring, active weights are proportionally normalized.
              </p>
            )}

            {/* Weight inputs */}
            <div className="space-y-2 pt-2">
              {PILLARS_DATA.map((pillar) => {
                const weight = period.pillarWeights[pillar.id] ?? DEFAULT_PILLAR_WEIGHT;
                const isScoped = period.scopedPillars.includes(pillar.id);

                return (
                  <div
                    key={pillar.id}
                    className={`flex items-center justify-between text-xs py-1.5 px-2 rounded ${
                      isScoped ? 'hover:bg-slate-50' : 'opacity-40'
                    }`}
                  >
                    <span className="truncate pr-2 text-slate-700 font-medium">
                      {pillar.id}. {pillar.shortName}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        disabled={!isScoped}
                        value={weight}
                        onChange={(e) => handleWeightChange(pillar.id, parseFloat(e.target.value) || 0)}
                        className="w-16 px-2 py-1 text-right text-xs font-mono tabular-nums border border-slate-300 rounded focus:ring-1 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none"
                      />
                      <span className="text-slate-500 font-mono text-xs">%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action to proceed */}
          <div className="bg-[#0D2B36] text-white rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="font-semibold text-sm text-white">
              Ready to begin diagnostic scoring?
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Step 1 guides you through all 80 indicators across the 8 pillars, with evidence checklists and full 5-level pathway descriptions.
            </p>
            <button
              type="button"
              onClick={onProceedToDiagnose}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#7CE0C3] text-[#0D2B36] font-bold text-xs rounded-lg hover:bg-[#68d1b3] transition-colors shadow-sm"
            >
              <span>Proceed to Step 1: DIAGNOSE</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
