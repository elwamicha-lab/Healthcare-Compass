import React, { useMemo } from 'react';
import {
  Printer,
  Download,
  Building,
  Calendar,
  UserCheck,
  CheckCircle2,
  ShieldAlert,
  Award,
  Layers,
  FileSpreadsheet,
} from 'lucide-react';
import { AssessmentPeriod, MaturityLevel } from '../types/diagnostic';
import {
  PILLARS_DATA,
  MATURITY_COLORS,
  FRAMEWORK_REFERENCES,
  EVIDENCE_SOURCE_LABELS,
} from '../data/diagnosticData';
import {
  calculatePillarScore,
  calculateOverallScore,
  getMaturityBand,
  calculateGaps,
} from '../utils/scoring';
import { RadarChart } from './RadarChart';

interface ReportViewProps {
  period: AssessmentPeriod;
}

export const ReportView: React.FC<ReportViewProps> = ({ period }) => {
  // 1. Calculate scores
  const pillarScores = useMemo(() => {
    const scores: Record<number, number | null> = {};
    for (const p of PILLARS_DATA) {
      scores[p.id] = calculatePillarScore(p.id, period.indicatorScores);
    }
    return scores;
  }, [period.indicatorScores]);

  const { overallScore } = useMemo(() => {
    return calculateOverallScore(
      pillarScores,
      period.pillarWeights,
      period.scopedPillars
    );
  }, [pillarScores, period.pillarWeights, period.scopedPillars]);

  const maturityBand = getMaturityBand(overallScore);

  // 2. Gaps analysis
  const { withinPillarGaps, criticalCount, majorCount } = useMemo(() => {
    return calculateGaps(pillarScores, period.indicatorScores, 4, period.scopedPillars);
  }, [pillarScores, period.indicatorScores, period.scopedPillars]);

  // Top critical gaps (Level 1 and 2)
  const topVulnerabilities = useMemo(() => {
    return withinPillarGaps.slice(0, 8);
  }, [withinPillarGaps]);

  // 3. Framework alignment mapping
  const frameworkAlignment = useMemo(() => {
    const map: Record<string, { count: number; indicators: string[] }> = {};

    for (const pillar of PILLARS_DATA) {
      for (const ind of pillar.indicators) {
        const ref = ind.frameworkRef.split(' ')[0] + ' ' + (ind.frameworkRef.split(' ')[1] || '');
        if (!map[ref]) {
          map[ref] = { count: 0, indicators: [] };
        }
        map[ref].count++;
        map[ref].indicators.push(ind.name);
      }
    }

    return map;
  }, []);

  // Print Handler
  const handlePrint = () => {
    window.print();
  };

  // CSV Export Handler
  const handleExportCSV = () => {
    const rows: string[][] = [
      ['Healthcare AI Readiness Diagnostic - Assessment Export'],
      ['Institution', period.institutionName],
      ['Facility / Service Line', period.facilityOrServiceLine],
      ['Institution Type', period.institutionType],
      ['Assessor', period.assessorName],
      ['Assessor Role', period.assessorRole],
      ['Assessment Period', period.name],
      ['Assessment Date', period.assessmentDate],
      ['Overall Score (out of 100)', overallScore !== null ? overallScore.toFixed(2) : 'Unrated'],
      ['Maturity Band', maturityBand.name],
      [],
      ['PILLAR SCORES SUMMARY'],
      ['Pillar ID', 'Pillar Name', 'Weight (%)', 'Score (0-100)', 'Maturity Band'],
    ];

    for (const pillar of PILLARS_DATA) {
      const score = pillarScores[pillar.id];
      const band = getMaturityBand(score);
      const weight = period.pillarWeights[pillar.id] ?? 12.5;
      rows.push([
        pillar.id.toString(),
        `"${pillar.name}"`,
        weight.toString(),
        score !== null ? score.toFixed(1) : 'Unrated',
        band.name,
      ]);
    }

    rows.push([]);
    rows.push(['DETAILED 80-INDICATOR RATINGS & EVIDENCE']);
    rows.push([
      'Pillar ID',
      'Pillar Name',
      'Indicator Number',
      'Indicator Name',
      'Score (1-5)',
      'Maturity Level',
      'Evidence Sources Inspected',
      'Framework Reference',
      'Notes & Clinical Findings',
      'Intervention Pathway (Next Step)',
    ]);

    for (const pillar of PILLARS_DATA) {
      for (const ind of pillar.indicators) {
        const state = period.indicatorScores[ind.id] || { score: null, evidenceSources: [], notes: '' };
        const score = state.score;
        const levelName = score ? getMaturityBand(score * 20).name : 'Unrated';
        const evidenceStr = (state.evidenceSources || [])
          .map((src) => EVIDENCE_SOURCE_LABELS[src] || src)
          .join('; ');
        const pathway = score ? ind.pathways[score] : ind.pathways[1];

        rows.push([
          pillar.id.toString(),
          `"${pillar.name}"`,
          ind.number.toString(),
          `"${ind.name}"`,
          score ? score.toString() : 'Unrated',
          levelName,
          `"${evidenceStr}"`,
          `"${ind.frameworkRef}"`,
          `"${(state.notes || '').replace(/"/g, '""')}"`,
          `"${pathway.replace(/"/g, '""')}"`,
        ]);
      }
    }

    rows.push([]);
    rows.push(['YEAR-1 ACTION PLAN']);
    rows.push(['Priority', 'Action Description', 'Associated Indicator', 'Pillar', 'Owner', 'Timeline', 'Budget', 'Status']);

    for (const act of period.actionPlan || []) {
      rows.push([
        (act.priorityOrder || 1).toString(),
        `"${act.actionText.replace(/"/g, '""')}"`,
        `"${act.indicatorName}"`,
        `"${act.pillarName}"`,
        `"${act.owner}"`,
        `"${act.startDate} - ${act.endDate}"`,
        `"${act.budget}"`,
        act.status,
      ]);
    }

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `AI_Readiness_Diagnostic_${period.institutionName.replace(/\s+/g, '_')}_${period.name}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 space-y-8">
      {/* Action Bar (Hidden in Print) */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Governance & Regulatory Dossier
          </span>
          <h2 className="text-base font-bold text-slate-900">
            Board & Regulator-Ready Executive Summary
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors border border-slate-200"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>Export CSV Dataset</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-[#0D2B36] hover:bg-[#153e4d] text-white text-xs font-bold rounded-lg transition-colors shadow-xs"
          >
            <Printer className="w-3.5 h-3.5 text-[#7CE0C3]" />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </div>

      {/* Official Executive Dossier Document (Styled for Screen and Print) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 shadow-sm space-y-8 print:border-none print:shadow-none print:p-0">
        {/* Document Header & Institution Masthead */}
        <div className="border-b-2 border-[#0D2B36] pb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-widest text-[#0D2B36] uppercase">
              <span>Healthcare AI Readiness Diagnostic</span>
              <span>·</span>
              <span>Executive Briefing</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D2B36] tracking-tight">
              {period.institutionName || 'Healthcare Institution'}
            </h1>
            <div className="text-xs text-slate-600 flex flex-wrap items-center gap-3">
              <span>Facility: <strong>{period.facilityOrServiceLine}</strong></span>
              <span>·</span>
              <span>Type: <strong>{period.institutionType}</strong></span>
              <span>·</span>
              <span>Cycle: <strong>{period.name}</strong></span>
            </div>
          </div>

          <div className="text-right shrink-0 space-y-1 border-t sm:border-t-0 sm:border-l border-slate-200 pt-3 sm:pt-0 sm:pl-6 text-xs text-slate-600">
            <div><strong>Assessment Date:</strong> {period.assessmentDate}</div>
            <div><strong>Lead Assessor:</strong> {period.assessorName}</div>
            <div><strong>Review Body:</strong> {period.assessorRole}</div>
            <div className="text-[10px] text-slate-500 font-mono mt-1">Status: Formal Regulatory Review</div>
          </div>
        </div>

        {/* Section 1: Executive Readiness Summary */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center bg-slate-50/80 p-6 rounded-xl border border-slate-200">
          <div className="md:col-span-4 text-center md:text-left space-y-1.5 border-b md:border-b-0 md:border-r border-slate-200 pb-4 md:pb-0 md:pr-6">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Composite Readiness Score
            </span>
            <div className="flex items-baseline justify-center md:justify-start gap-1">
              <span className="text-5xl font-extrabold font-mono text-[#0D2B36]">
                {overallScore !== null ? overallScore.toFixed(1) : '—'}
              </span>
              <span className="text-base text-slate-400 font-semibold">/ 100</span>
            </div>
            <div
              className="inline-block px-3 py-1 rounded text-xs font-bold"
              style={{
                backgroundColor: maturityBand.badgeBg,
                color: maturityBand.textColor,
              }}
            >
              {maturityBand.name} (Level {maturityBand.level})
            </div>
          </div>

          <div className="md:col-span-8 text-xs text-slate-700 space-y-2 leading-relaxed">
            <p>
              This institutional diagnostic establishes an evidence-grounded baseline evaluated against international standards (WHO Ethics & Governance of AI for Health, FDA SaMD Action Plan, EU AI Act, NHS DTAC).
            </p>
            <p>
              <strong>Maturity Characterization:</strong> {maturityBand.description}
            </p>
            <div className="flex items-center gap-4 text-[11px] text-slate-500 pt-1 font-mono">
              <span>Critical Gaps: <strong>{criticalCount}</strong></span>
              <span>·</span>
              <span>Major Gaps: <strong>{majorCount}</strong></span>
              <span>·</span>
              <span>Scoped Pillars: <strong>{period.scopedPillars.length} of 8</strong></span>
            </div>
          </div>
        </div>

        {/* Section 2: Radar Profile & Pillar Table */}
        <div className="space-y-4 break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-2">
            Pillar Maturity Profile & Benchmarks
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-5 flex justify-center">
              <RadarChart primaryScores={pillarScores} size={360} interactive={false} />
            </div>

            <div className="md:col-span-7">
              <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 text-slate-700 font-semibold text-[10px] uppercase">
                  <tr>
                    <th className="py-2.5 px-3">Pillar</th>
                    <th className="py-2.5 px-3 text-right">Score</th>
                    <th className="py-2.5 px-3">Band</th>
                    <th className="py-2.5 px-3 text-right">Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {PILLARS_DATA.map((p) => {
                    const score = pillarScores[p.id];
                    const band = getMaturityBand(score);
                    const weight = period.pillarWeights[p.id] ?? 12.5;

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/50">
                        <td className="py-2 px-3 font-medium text-slate-900">
                          {p.id}. {p.name}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                          {score !== null ? `${score.toFixed(1)}%` : '—'}
                        </td>
                        <td className="py-2 px-3">
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.2 rounded"
                            style={{
                              backgroundColor: band.badgeBg,
                              color: band.textColor,
                            }}
                          >
                            {band.name}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-500 text-[11px]">
                          {weight}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Section 3: High-Priority Safety Gaps & Vulnerabilities */}
        <div className="space-y-4 break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-2">
            Top Clinical Safety Gaps & Institutional Deficiencies
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {topVulnerabilities.map((gap) => (
              <div
                key={gap.indicatorId}
                className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">
                    {gap.indicatorName}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                      gap.severity === 'Critical'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    Level {gap.currentScore} ({gap.severity})
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 font-mono">
                  {gap.pillarName} · Ref: {gap.frameworkRef}
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">
                  {gap.whatItMeasures}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Prioritised Year-1 Action Plan */}
        <div className="space-y-4 break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-2">
            Prioritised Year-1 Clinical Governance Action Plan
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border border-slate-200">
              <thead className="bg-slate-100 text-slate-700 font-semibold text-[10px] uppercase">
                <tr>
                  <th className="py-2 px-2 w-12 text-center">Pri.</th>
                  <th className="py-2 px-3">Intervention Action</th>
                  <th className="py-2 px-3">Responsible Lead</th>
                  <th className="py-2 px-3 w-24">Timeline</th>
                  <th className="py-2 px-3 w-24">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(period.actionPlan || []).slice(0, 10).map((act, index) => (
                  <tr key={act.id}>
                    <td className="py-2 px-2 text-center font-mono font-bold text-slate-700">
                      #{act.priorityOrder || index + 1}
                    </td>
                    <td className="py-2 px-3">
                      <div className="font-medium text-slate-900 leading-snug">
                        {act.actionText}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {act.indicatorName} ({act.pillarName})
                      </div>
                    </td>
                    <td className="py-2 px-3 text-slate-700 font-medium">
                      {act.owner}
                    </td>
                    <td className="py-2 px-3 text-slate-600 font-mono text-[11px]">
                      {act.startDate}–{act.endDate}
                    </td>
                    <td className="py-2 px-3 font-semibold text-[11px]">
                      {act.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 5: Global Framework Alignment & Citations */}
        <div className="space-y-4 break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-2">
            Global Framework Alignment & Regulatory References
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {Object.values(FRAMEWORK_REFERENCES).map((ref) => (
              <div key={ref.code} className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900 flex items-center justify-between">
                  <span>{ref.code}</span>
                  <span className="text-[10px] text-slate-500 font-mono">{ref.year}</span>
                </div>
                <div className="text-[11px] text-slate-700 font-medium">{ref.name}</div>
                <div className="text-[10px] text-slate-500 leading-relaxed italic">{ref.citation}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 6: Governance Sign-Off Block */}
        <div className="space-y-4 pt-4 border-t-2 border-slate-200 break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Institutional Endorsement & Regulatory Sign-Off
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 text-xs">
            <div className="space-y-4 border-t border-slate-400 pt-2">
              <div className="font-semibold text-slate-900">Lead Assessor Sign-Off</div>
              <div className="text-[11px] text-slate-500">
                Signature: __________________________
              </div>
              <div className="text-[11px] text-slate-500">
                Name: {period.assessorName}
              </div>
              <div className="text-[11px] text-slate-500">
                Date: {period.assessmentDate}
              </div>
            </div>

            <div className="space-y-4 border-t border-slate-400 pt-2">
              <div className="font-semibold text-slate-900">Chief Medical Officer / Clinical Director</div>
              <div className="text-[11px] text-slate-500">
                Signature: __________________________
              </div>
              <div className="text-[11px] text-slate-500">
                Name: _______________________________
              </div>
              <div className="text-[11px] text-slate-500">
                Date: _______________________________
              </div>
            </div>

            <div className="space-y-4 border-t border-slate-400 pt-2">
              <div className="font-semibold text-slate-900">Board Quality & Safety Sponsor</div>
              <div className="text-[11px] text-slate-500">
                Signature: __________________________
              </div>
              <div className="text-[11px] text-slate-500">
                Name: _______________________________
              </div>
              <div className="text-[11px] text-slate-500">
                Date: _______________________________
              </div>
            </div>
          </div>

          <div className="pt-4 text-[10px] text-slate-400 text-center leading-relaxed">
            Healthcare AI Readiness Diagnostic Framework · Version 2026.1 · Benchmarked against WHO, FDA, EU AI Act, and NHS DTAC Guidelines. This diagnostic assessment serves organizational capability planning and does not substitute for certified clinical or statutory legal counsel.
          </div>
        </div>
      </div>
    </div>
  );
};
