import React, { useState, useMemo } from 'react';
import {
  ListOrdered,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Calendar,
  DollarSign,
  UserCheck,
  CheckCircle,
  Clock,
  ArrowRight,
  Eye,
  ShieldCheck,
  Sparkles,
  BarChart2,
} from 'lucide-react';
import {
  AssessmentPeriod,
  ActionPlanItem,
  ActionStatus,
  MaturityLevel,
} from '../types/diagnostic';
import { PILLARS_DATA, MATURITY_COLORS } from '../data/diagnosticData';
import { buildPrioritisedActionList } from '../utils/scoring';

interface PathwaysViewProps {
  period: AssessmentPeriod;
  onUpdatePeriod: (updated: Partial<AssessmentPeriod>) => void;
  onProceedToProgress: () => void;
}

export const PathwaysView: React.FC<PathwaysViewProps> = ({
  period,
  onUpdatePeriod,
  onProceedToProgress,
}) => {
  const [activeTab, setActiveTab] = useState<'plan' | 'timeline' | 'pathway_explorer'>('plan');
  const [selectedPillarFilter, setSelectedPillarFilter] = useState<number | 'all'>('all');
  const [showAddCustomModal, setShowAddCustomModal] = useState(false);

  // Custom action form state
  const [customTitle, setCustomTitle] = useState('');
  const [customPillarId, setCustomPillarId] = useState<number>(1);
  const [customOwner, setCustomOwner] = useState('');
  const [customStartDate, setCustomStartDate] = useState('Month 1');
  const [customEndDate, setCustomEndDate] = useState('Month 6');
  const [customBudget, setCustomBudget] = useState('$10,000');
  const [customMetric, setCustomMetric] = useState('');

  const actions = period.actionPlan || [];

  // Generate / reset prioritised plan if empty
  const handleAutoGeneratePlan = () => {
    const generated = buildPrioritisedActionList(
      period.indicatorScores,
      period.pillarWeights
    );
    onUpdatePeriod({ actionPlan: generated });
  };

  const handleStatusChange = (actionId: string, status: ActionStatus) => {
    const updated = actions.map((item) =>
      item.id === actionId ? { ...item, status } : item
    );
    onUpdatePeriod({ actionPlan: updated });
  };

  const handleMoveAction = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= actions.length) return;

    const newActions = [...actions];
    const [moved] = newActions.splice(index, 1);
    newActions.splice(targetIndex, 0, moved);

    // Update priorityOrder numbers
    const reordered = newActions.map((item, idx) => ({
      ...item,
      priorityOrder: idx + 1,
    }));
    onUpdatePeriod({ actionPlan: reordered });
  };

  const handleDeleteAction = (actionId: string) => {
    const filtered = actions
      .filter((item) => item.id !== actionId)
      .map((item, idx) => ({ ...item, priorityOrder: idx + 1 }));
    onUpdatePeriod({ actionPlan: filtered });
  };

  const handleAddCustomAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;

    const pillar = PILLARS_DATA.find((p) => p.id === customPillarId)!;
    const newAction: ActionPlanItem = {
      id: `custom_${Date.now()}`,
      indicatorName: 'Custom Strategic Action',
      pillarId: pillar.id,
      pillarName: pillar.name,
      actionText: customTitle,
      owner: customOwner || 'Executive Sponsor',
      startDate: customStartDate,
      endDate: customEndDate,
      budget: customBudget || '$0',
      successMetric: customMetric || 'Documented completion and governance sign-off',
      status: 'Not started',
      priorityOrder: actions.length + 1,
      isCustom: true,
      isSafetyCritical: pillar.id === 5 || pillar.id === 6,
    };

    onUpdatePeriod({ actionPlan: [...actions, newAction] });
    setCustomTitle('');
    setCustomOwner('');
    setCustomMetric('');
    setShowAddCustomModal(false);
  };

  // Scored indicators with next step and preview for Explorer
  const explorerIndicators = useMemo(() => {
    const list: {
      ind: typeof PILLARS_DATA[0]['indicators'][0];
      pillar: typeof PILLARS_DATA[0];
      currentScore: MaturityLevel | null;
      currentStep: string;
      nextStepPreview: string | null;
    }[] = [];

    for (const pillar of PILLARS_DATA) {
      if (selectedPillarFilter !== 'all' && pillar.id !== selectedPillarFilter) continue;
      for (const ind of pillar.indicators) {
        const score = period.indicatorScores[ind.id]?.score ?? null;
        if (score !== null) {
          const currentStep = ind.pathways[score];
          const nextScore = Math.min(5, score + 1) as MaturityLevel;
          const nextStepPreview = score < 5 ? ind.pathways[nextScore] : null;

          list.push({
            ind,
            pillar,
            currentScore: score,
            currentStep,
            nextStepPreview,
          });
        }
      }
    }

    return list;
  }, [period.indicatorScores, selectedPillarFilter]);

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Title & Action Plan Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            <span>Step 4 of 5</span>
            <span>·</span>
            <span>Intervention Pathways & Roadmap</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0D2B36] tracking-tight">
            Prioritised Year-1 Action Plan
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Automated prioritization: lowest scores first, ties broken by pillar weight, and patient-safety critical indicators in Evidence & Safety.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleAutoGeneratePlan}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors border border-slate-200"
            title="Regenerate prioritized action plan from current scores"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#0D2B36]" />
            <span>Auto-Prioritise from Scores</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddCustomModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#0D2B36] hover:bg-[#153e4d] text-white text-xs font-semibold rounded-lg transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5 text-[#7CE0C3]" />
            <span>Add Custom Action</span>
          </button>
        </div>
      </div>

      {/* View Mode Switcher */}
      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 w-fit text-xs">
        <button
          type="button"
          onClick={() => setActiveTab('plan')}
          className={`px-4 py-1.5 rounded-md font-bold transition-all ${
            activeTab === 'plan' ? 'bg-white text-[#0D2B36] shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Action Plan Table ({actions.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('timeline')}
          className={`px-4 py-1.5 rounded-md font-bold transition-all ${
            activeTab === 'timeline' ? 'bg-white text-[#0D2B36] shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Roadmap Timeline
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pathway_explorer')}
          className={`px-4 py-1.5 rounded-md font-bold transition-all ${
            activeTab === 'pathway_explorer' ? 'bg-white text-[#0D2B36] shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Pathways Explorer (Current & Next Previews)
        </button>
      </div>

      {/* VIEW 1: Action Plan Table */}
      {activeTab === 'plan' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs space-y-4">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Institutional Year-1 AI Implementation Actions
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Ordered by highest clinical safety impact and institutional deficiency. You can reorder, edit statuses, or delete actions.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-slate-500">
                Completed: <strong className="text-emerald-700 font-mono">{actions.filter((a) => a.status === 'Completed').length}</strong> / {actions.length}
              </span>
            </div>
          </div>

          {actions.length === 0 ? (
            <div className="p-12 text-center text-slate-500 space-y-3">
              <p className="text-sm font-medium">No actions generated yet.</p>
              <button
                type="button"
                onClick={handleAutoGeneratePlan}
                className="px-4 py-2 bg-[#0D2B36] text-white text-xs font-semibold rounded-lg"
              >
                Auto-Generate Prioritised Actions
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-700 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-3 w-16 text-center">Priority</th>
                    <th className="py-3 px-4">Intervention Action & Indicator</th>
                    <th className="py-3 px-4 w-48">Assigned Owner</th>
                    <th className="py-3 px-3 w-28">Timeline</th>
                    <th className="py-3 px-3 w-28">Budget</th>
                    <th className="py-3 px-4 w-36">Status</th>
                    <th className="py-3 px-3 w-20 text-center">Order</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {actions.map((act, index) => {
                    const statusColors: Record<ActionStatus, string> = {
                      'Not started': 'bg-slate-100 text-slate-700 border-slate-300',
                      'In progress': 'bg-amber-50 text-amber-800 border-amber-300',
                      'In review': 'bg-blue-50 text-blue-800 border-blue-300',
                      Completed: 'bg-emerald-50 text-emerald-800 border-emerald-300',
                    };

                    return (
                      <tr key={act.id} className="hover:bg-slate-50/80 transition-colors">
                        {/* Priority number */}
                        <td className="py-3 px-3 text-center">
                          <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded">
                            #{act.priorityOrder || index + 1}
                          </span>
                        </td>

                        {/* Action Text & Indicator */}
                        <td className="py-3 px-4 space-y-1 max-w-md">
                          <div className="font-medium text-slate-900 leading-snug">
                            {act.actionText}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[10px]">
                            <span className="text-slate-500 font-semibold">{act.indicatorName}</span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-500">{act.pillarName}</span>
                            {act.isSafetyCritical && (
                              <span className="text-rose-700 font-bold bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded">
                                Safety Critical
                              </span>
                            )}
                          </div>
                          {act.successMetric && (
                            <div className="text-[11px] text-slate-500 italic mt-0.5">
                              Metric: {act.successMetric}
                            </div>
                          )}
                        </td>

                        {/* Owner */}
                        <td className="py-3 px-4 text-slate-700 font-medium">
                          {act.owner}
                        </td>

                        {/* Timeline */}
                        <td className="py-3 px-3 text-slate-600 font-mono text-[11px] whitespace-nowrap">
                          {act.startDate} – {act.endDate}
                        </td>

                        {/* Budget */}
                        <td className="py-3 px-3 text-slate-600 font-mono text-[11px] whitespace-nowrap">
                          {act.budget}
                        </td>

                        {/* Status Select */}
                        <td className="py-3 px-4">
                          <select
                            value={act.status}
                            onChange={(e) => handleStatusChange(act.id, e.target.value as ActionStatus)}
                            className={`text-[11px] font-semibold px-2 py-1 rounded border outline-none cursor-pointer ${
                              statusColors[act.status]
                            }`}
                          >
                            <option value="Not started">Not started</option>
                            <option value="In progress">In progress</option>
                            <option value="In review">In review</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </td>

                        {/* Move & Delete */}
                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => handleMoveAction(index, 'up')}
                              className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-20"
                              title="Move action up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={index === actions.length - 1}
                              onClick={() => handleMoveAction(index, 'down')}
                              className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-20"
                              title="Move action down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAction(act.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 ml-1"
                              title="Delete action"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: Roadmap Timeline View */}
      {activeTab === 'timeline' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-sm font-bold text-slate-900">
              Year-1 Quarterly Implementation Roadmap
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Gantt-style phased timeline of clinical safety interventions, data audits, and governance policies.
            </p>
          </div>

          <div className="space-y-4">
            {/* Header Quarters */}
            <div className="grid grid-cols-12 gap-2 text-xs font-mono font-bold text-slate-500 border-b border-slate-200 pb-2">
              <div className="col-span-5 text-slate-700">Intervention / Action</div>
              <div className="col-span-2 text-center bg-slate-50 py-1 rounded">Q1: Months 1–3</div>
              <div className="col-span-2 text-center bg-slate-50 py-1 rounded">Q2: Months 4–6</div>
              <div className="col-span-2 text-center bg-slate-50 py-1 rounded">Q3: Months 7–9</div>
              <div className="col-span-1 text-center bg-slate-50 py-1 rounded">Q4</div>
            </div>

            {/* Action rows */}
            {actions.slice(0, 15).map((act, idx) => {
              // Approximate quarter placement based on index / timeline text
              const startsQ1 = act.startDate.includes('Month 1') || act.startDate.includes('Q1');
              const startsQ2 = act.startDate.includes('Month 4') || act.startDate.includes('Q2') || idx >= 4;
              const endsLate = act.endDate.includes('Month 6') || act.endDate.includes('Q2') || act.endDate.includes('Q3');

              return (
                <div key={act.id} className="grid grid-cols-12 gap-2 text-xs items-center py-2 border-b border-slate-50">
                  <div className="col-span-5 space-y-0.5 pr-2">
                    <div className="font-semibold text-slate-900 truncate">
                      #{act.priorityOrder}. {act.indicatorName}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {act.owner}
                    </div>
                  </div>

                  {/* Quarter Bar Visualization */}
                  <div className="col-span-7 flex items-center h-6">
                    <div
                      className={`h-full rounded-md text-[10px] font-bold text-white px-2 flex items-center justify-between shadow-xs truncate ${
                        act.status === 'Completed'
                          ? 'bg-emerald-600'
                          : act.isSafetyCritical
                          ? 'bg-rose-600'
                          : 'bg-[#0D2B36]'
                      }`}
                      style={{
                        width: idx < 3 ? '45%' : idx < 7 ? '60%' : '75%',
                        marginLeft: idx < 3 ? '0%' : idx < 7 ? '20%' : '35%',
                      }}
                    >
                      <span className="truncate">{act.status}</span>
                      <span className="font-mono text-[9px] opacity-80">{act.budget}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 3: Pathways Explorer (Current Next-Step + Next-Level Preview) */}
      {activeTab === 'pathway_explorer' && (
        <div className="space-y-6">
          {/* Pillar Filter Bar */}
          <div className="flex flex-wrap items-center gap-2 bg-white p-3 rounded-xl border border-slate-200">
            <span className="text-xs font-semibold text-slate-500 mr-2">Filter Pillar:</span>
            <button
              type="button"
              onClick={() => setSelectedPillarFilter('all')}
              className={`px-3 py-1 text-xs rounded-lg font-medium transition-colors ${
                selectedPillarFilter === 'all'
                  ? 'bg-[#0D2B36] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Pillars
            </button>
            {PILLARS_DATA.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPillarFilter(p.id)}
                className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors ${
                  selectedPillarFilter === p.id
                    ? 'bg-[#0D2B36] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                P{p.id}: {p.shortName}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {explorerIndicators.map(({ ind, pillar, currentScore, currentStep, nextStepPreview }) => (
              <div
                key={ind.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 uppercase">
                      {pillar.name}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                      {ind.name}
                    </h4>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className="px-2 py-0.5 rounded text-xs font-bold text-white font-mono"
                      style={{ backgroundColor: MATURITY_COLORS[currentScore || 1] }}
                    >
                      Current: L{currentScore}
                    </span>
                  </div>
                </div>

                {/* Current Next Step */}
                <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg space-y-1">
                  <div className="text-[11px] font-bold text-amber-900 flex items-center justify-between">
                    <span>Current Intervention Pathway (Level {currentScore}):</span>
                    <span className="text-[10px] font-normal uppercase text-amber-700">Immediate Step</span>
                  </div>
                  <p className="text-xs text-amber-950 leading-relaxed">
                    {currentStep}
                  </p>
                </div>

                {/* Next Level Preview */}
                {nextStepPreview && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                    <div className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-slate-500" />
                        <span>Next Level Preview (Level {Math.min(5, (currentScore || 1) + 1)}):</span>
                      </span>
                      <span className="text-[10px] font-normal uppercase text-slate-500">Future Milestone</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {nextStepPreview}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Navigation to next step */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200">
        <div className="text-xs text-slate-500">
          Action plan configured. Proceed to measure multi-period progress and evaluate targeted investment impacts.
        </div>
        <button
          type="button"
          onClick={onProceedToProgress}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#0D2B36] text-white text-xs font-bold rounded-lg hover:bg-[#153e4d] transition-colors shadow-sm"
        >
          <span>Proceed to Step 5: MEASURE PROGRESS</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Custom Action Modal */}
      {showAddCustomModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Add Custom Institutional Action
                </h3>
                <p className="text-xs text-slate-500">
                  Create a bespoke governance or clinical milestone for your Year-1 plan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddCustomModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCustomAction} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Action Description *
                </label>
                <textarea
                  required
                  rows={2}
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. Conduct simulated EHR network failure drill and verify manual radiology triage fallback..."
                  className="w-full p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Associated Pillar
                  </label>
                  <select
                    value={customPillarId}
                    onChange={(e) => setCustomPillarId(Number(e.target.value))}
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none bg-white"
                  >
                    {PILLARS_DATA.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.id}. {p.shortName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Assigned Owner
                  </label>
                  <input
                    type="text"
                    value={customOwner}
                    onChange={(e) => setCustomOwner(e.target.value)}
                    placeholder="e.g. Head of Patient Safety"
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Start Timeline
                  </label>
                  <input
                    type="text"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    placeholder="e.g. Month 1 or Q1"
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    End Timeline
                  </label>
                  <input
                    type="text"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    placeholder="e.g. Month 6 or Q2"
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Estimated Budget
                  </label>
                  <input
                    type="text"
                    value={customBudget}
                    onChange={(e) => setCustomBudget(e.target.value)}
                    placeholder="e.g. $15,000"
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Success Metric
                  </label>
                  <input
                    type="text"
                    value={customMetric}
                    onChange={(e) => setCustomMetric(e.target.value)}
                    placeholder="e.g. 100% staff attendance"
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#7CE0C3] focus:border-[#0D2B36] outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddCustomModal(false)}
                  className="px-3 py-1.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#0D2B36] text-white font-semibold rounded-lg hover:bg-[#153e4d]"
                >
                  Add Action
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
