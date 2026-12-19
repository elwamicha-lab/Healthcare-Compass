import { AssessmentPeriod, IndicatorScoreState, ActionPlanItem } from '../types/diagnostic';
import { getDefaultPillarWeights, buildPrioritisedActionList } from '../utils/scoring';

export const DEMO_BASELINE_NOTES: Record<string, { notes: string; evidence: ('policy_document' | 'governance_record' | 'clinical_hr_data' | 'validation_study' | 'consultation' | 'other')[] }> = {
  strat_1: {
    notes: 'Draft hospital digital roadmap drafted in 2024; AI goals currently embedded within general hospital IT strategy without standalone health AI governance.',
    evidence: ['policy_document', 'consultation'],
  },
  strat_4: {
    notes: 'Radiology triage and AI scribe were selected based on vendor presentation and departmental champion interest rather than institutional multi-criteria scoring.',
    evidence: ['governance_record'],
  },
  gov_1: {
    notes: 'Ad-hoc multidisciplinary working group formed for diagnostic review; no permanent standing AI governance committee formally chartered by the Board.',
    evidence: ['governance_record'],
  },
  reg_1: {
    notes: 'Hospital registered with the Office of the Data Protection Commissioner (ODPC) Kenya. DPIA completed for EHR but not yet for the cloud radiology AI tool.',
    evidence: ['policy_document', 'governance_record'],
  },
  reg_7: {
    notes: 'AI scribe processes audio queries on foreign cloud servers; no Standard Contractual Clauses (SCCs) or formal cross-border transfer approval documented.',
    evidence: ['policy_document', 'other'],
  },
  data_1: {
    notes: 'KenyaEMR deployed across outpatient and inpatient wards; laboratory and radiology systems linked via basic HL7 messaging with stable local uptime.',
    evidence: ['clinical_hr_data', 'policy_document'],
  },
  evid_3: {
    notes: 'CRITICAL VULNERABILITY: Radiology AI model was trained on US/European datasets and deployed directly without local validation on county hospital x-ray equipment or patient pathology.',
    evidence: ['validation_study', 'governance_record'],
  },
  evid_4: {
    notes: 'CRITICAL VULNERABILITY: No performance breakdown conducted for paediatric cases, severe TB lesions, or HIV-coinfected clinical presentations.',
    evidence: ['validation_study'],
  },
  safe_2: {
    notes: 'CRITICAL VULNERABILITY: Clinical incident reporting form has no category for AI software errors or false-negative triage discrepancies; zero AI incidents reported despite clinician near-misses.',
    evidence: ['clinical_hr_data', 'consultation'],
  },
  work_1: {
    notes: 'Radiology technicians received 2 hours of vendor training; medical officers and casualty nurses received no formal orientation on AI accuracy or false-negative risks.',
    evidence: ['consultation', 'clinical_hr_data'],
  },
  eq_3: {
    notes: 'AI scribe pilot struggles with Swahili medical dialogue and local Kenyan English pronunciations, causing frequent transcription transcription errors in clinic notes.',
    evidence: ['consultation', 'clinical_hr_data'],
  },
};

export function createDemoBaselineScores(): Record<string, IndicatorScoreState> {
  const scores: Record<string, IndicatorScoreState> = {};

  // 1. Strategy: [3, 3, 3, 3, 2, 3, 3, 3, 2, 3] = 28 -> 56%
  const p1 = [3, 3, 3, 3, 2, 3, 3, 3, 2, 3];
  p1.forEach((val, idx) => {
    const id = `strat_${idx + 1}`;
    scores[id] = {
      score: val as any,
      evidenceSources: DEMO_BASELINE_NOTES[id]?.evidence || ['policy_document', 'governance_record'],
      notes: DEMO_BASELINE_NOTES[id]?.notes || 'Assessed through departmental policy review and stakeholder interviews.',
    };
  });

  // 2. Governance: [2, 2, 2, 2, 2, 3, 2, 2, 3, 2] = 22 -> 44%
  const p2 = [2, 2, 2, 2, 2, 3, 2, 2, 3, 2];
  p2.forEach((val, idx) => {
    const id = `gov_${idx + 1}`;
    scores[id] = {
      score: val as any,
      evidenceSources: DEMO_BASELINE_NOTES[id]?.evidence || ['governance_record'],
      notes: DEMO_BASELINE_NOTES[id]?.notes || 'Initial awareness present; informal practices not yet codified in hospital SOPs.',
    };
  });

  // 3. Regulation: [3, 3, 2, 2, 3, 3, 2, 2, 2, 2] = 24 -> 48%
  const p3 = [3, 3, 2, 2, 3, 3, 2, 2, 2, 2];
  p3.forEach((val, idx) => {
    const id = `reg_${idx + 1}`;
    scores[id] = {
      score: val as any,
      evidenceSources: DEMO_BASELINE_NOTES[id]?.evidence || ['policy_document'],
      notes: DEMO_BASELINE_NOTES[id]?.notes || 'Compliance with baseline statutory requirements with gaps in SaMD and cross-border controls.',
    };
  });

  // 4. Data & Infra: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3] = 30 -> 60%
  const p4 = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3];
  p4.forEach((val, idx) => {
    const id = `data_${idx + 1}`;
    scores[id] = {
      score: val as any,
      evidenceSources: DEMO_BASELINE_NOTES[id]?.evidence || ['clinical_hr_data'],
      notes: DEMO_BASELINE_NOTES[id]?.notes || 'Solid foundational EHR systems and PACS repository with redundant backup generators.',
    };
  });

  // 5. Clinical Evidence: [2, 2, 1, 1, 1, 2, 1, 2, 2, 2] = 16 -> 32% (Local Validation=1, Subgroup=1)
  const p5 = [2, 2, 1, 1, 1, 2, 1, 2, 2, 2];
  p5.forEach((val, idx) => {
    const id = `evid_${idx + 1}`;
    scores[id] = {
      score: val as any,
      evidenceSources: DEMO_BASELINE_NOTES[id]?.evidence || ['validation_study'],
      notes: DEMO_BASELINE_NOTES[id]?.notes || 'Heavy reliance on vendor marketing literature with absence of local clinical validation.',
    };
  });

  // 6. Patient Safety: [2, 1, 2, 2, 2, 1, 2, 2, 2, 2] = 18 -> 36% (Incident Reporting=1)
  const p6 = [2, 1, 2, 2, 2, 1, 2, 2, 2, 2];
  p6.forEach((val, idx) => {
    const id = `safe_${idx + 1}`;
    scores[id] = {
      score: val as any,
      evidenceSources: DEMO_BASELINE_NOTES[id]?.evidence || ['clinical_hr_data', 'governance_record'],
      notes: DEMO_BASELINE_NOTES[id]?.notes || 'No active algorithmic surveillance or drift detection; incidents go untracked.',
    };
  });

  // 7. Workforce: [3, 2, 3, 3, 3, 2, 2, 3, 2, 3] = 26 -> 52%
  const p7 = [3, 2, 3, 3, 3, 2, 2, 3, 2, 3];
  p7.forEach((val, idx) => {
    const id = `work_${idx + 1}`;
    scores[id] = {
      score: val as any,
      evidenceSources: DEMO_BASELINE_NOTES[id]?.evidence || ['consultation'],
      notes: DEMO_BASELINE_NOTES[id]?.notes || 'Clinical champions in place; structured role-based training not yet formalized.',
    };
  });

  // 8. Equity & Value: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2] = 20 -> 40%
  const p8 = [2, 2, 2, 2, 2, 2, 2, 2, 2, 2];
  p8.forEach((val, idx) => {
    const id = `eq_${idx + 1}`;
    scores[id] = {
      score: val as any,
      evidenceSources: DEMO_BASELINE_NOTES[id]?.evidence || ['consultation'],
      notes: DEMO_BASELINE_NOTES[id]?.notes || 'Initial pilot focus on central hospital; community and equity metrics unmonitored.',
    };
  });

  return scores;
}

export function createDemoYear2Scores(): Record<string, IndicatorScoreState> {
  const baseScores = createDemoBaselineScores();

  // Clinical Evidence rises to 56: [3, 3, 3, 3, 2, 3, 2, 3, 3, 3] = 28 -> 56%
  const p5Year2 = [3, 3, 3, 3, 2, 3, 2, 3, 3, 3];
  p5Year2.forEach((val, idx) => {
    const id = `evid_${idx + 1}`;
    baseScores[id] = {
      score: val as any,
      evidenceSources: ['validation_study', 'governance_record'],
      notes: `Year 2 Re-assessment: Targeted multi-disciplinary clinical validation study completed on 650 local Kenyan patient records. Local sensitivity verified at 91.4%; subgroup testing ratified by IRB.`,
    };
  });

  // Patient Safety rises to 58: [4, 3, 3, 3, 3, 3, 3, 3, 2, 3] = 29 -> 58%
  const p6Year2 = [4, 3, 3, 3, 3, 3, 3, 3, 2, 3];
  p6Year2.forEach((val, idx) => {
    const id = `safe_${idx + 1}`;
    baseScores[id] = {
      score: val as any,
      evidenceSources: ['clinical_hr_data', 'governance_record', 'policy_document'],
      notes: `Year 2 Re-assessment: Hospital incident reporting system updated with mandatory AI incident categories. Quarterly performance reviews implemented with drift alarms.`,
    };
  });

  return baseScores;
}

export function getDemoBaselinePeriod(): AssessmentPeriod {
  const scores = createDemoBaselineScores();
  const prioritisedActions = buildPrioritisedActionList(scores, getDefaultPillarWeights());

  // Enhance top actions with realistic dates and ownership for the Kenya hospital
  const enhancedActions: ActionPlanItem[] = prioritisedActions.slice(0, 12).map((item, index) => {
    if (item.indicatorId === 'evid_3') {
      return {
        ...item,
        owner: 'Dr. A. Omondi (Lead Radiologist) & Dr. K. Maina (Clinical Governance)',
        startDate: 'Q1 Month 1',
        endDate: 'Q2 Month 4',
        budget: '$18,500',
        successMetric: 'Assemble 500-case local verification cohort; establish sensitivity ≥ 90% on local x-ray equipment.',
        status: 'In progress',
      };
    }
    if (item.indicatorId === 'safe_2') {
      return {
        ...item,
        owner: 'Sister N. Wanjiru (Director of Quality & Patient Safety)',
        startDate: 'Q1 Month 1',
        endDate: 'Q1 Month 2',
        budget: '$4,200',
        successMetric: 'Update hospital incident portal with AI failure category; train 140 clinical and nursing staff.',
        status: 'In progress',
      };
    }
    if (item.indicatorId === 'evid_4') {
      return {
        ...item,
        owner: 'Dr. F. Mutiso (Head of Paediatrics) & Biostatistics Unit',
        startDate: 'Q2 Month 3',
        endDate: 'Q3 Month 6',
        budget: '$12,000',
        successMetric: 'Complete stratified accuracy analysis across pediatric, TB, and HIV-positive sub-cohorts.',
        status: 'Not started',
      };
    }
    return {
      ...item,
      startDate: index < 4 ? 'Q1' : index < 8 ? 'Q2' : 'Q3',
      endDate: index < 4 ? 'Q2' : index < 8 ? 'Q3' : 'Q4',
    };
  });

  return {
    id: 'period-yr1',
    name: 'Year 1 (Baseline)',
    createdAt: '2026-04-15T09:00:00Z',
    updatedAt: '2026-05-28T16:30:00Z',
    institutionName: 'Nakuru County Referral Hospital',
    facilityOrServiceLine: 'Main Hospital & Outpatient Diagnostic Center',
    institutionType: 'Public Referral Hospital',
    assessorName: 'Multidisciplinary AI Diagnostic Working Group',
    assessorRole: 'Clinical, Nursing, ICT, Quality/Safety & Legal Consortium',
    assessmentDate: '2026-05-28',
    pillarWeights: getDefaultPillarWeights(),
    scopedPillars: [1, 2, 3, 4, 5, 6, 7, 8],
    indicatorScores: scores,
    actionPlan: enhancedActions,
  };
}

export function getDemoYear2Period(): AssessmentPeriod {
  const scores = createDemoYear2Scores();
  const prioritisedActions = buildPrioritisedActionList(scores, getDefaultPillarWeights());

  return {
    id: 'period-yr2',
    name: 'Year 2 Re-assessment',
    createdAt: '2026-10-02T10:00:00Z',
    updatedAt: '2026-10-03T11:45:00Z',
    institutionName: 'Nakuru County Referral Hospital',
    facilityOrServiceLine: 'Main Hospital & Outpatient Diagnostic Center',
    institutionType: 'Public Referral Hospital',
    assessorName: 'Clinical Governance & AI Oversight Committee',
    assessorRole: 'Chief Medical Officer & Patient Safety Directorate',
    assessmentDate: '2026-10-02',
    pillarWeights: getDefaultPillarWeights(),
    scopedPillars: [1, 2, 3, 4, 5, 6, 7, 8],
    indicatorScores: scores,
    actionPlan: prioritisedActions.slice(0, 10).map((act) => ({
      ...act,
      status: act.indicatorId === 'evid_3' || act.indicatorId === 'safe_2' ? 'Completed' : 'In progress',
    })),
  };
}
