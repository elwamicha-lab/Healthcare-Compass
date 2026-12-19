export type MaturityLevel = 1 | 2 | 3 | 4 | 5;

export type InstitutionType =
  | 'Public Referral Hospital'
  | 'Academic Medical Centre'
  | 'Private Hospital Network'
  | 'Community / Primary Care Clinic Network'
  | 'Specialist Diagnostic / Imaging Centre'
  | 'Pathology & Genomics Laboratory'
  | 'Health Insurer / Payer System'
  | 'Other Healthcare Institution';

export type ActionStatus = 'Not started' | 'In progress' | 'In review' | 'Completed';

export interface FrameworkReference {
  code: string;
  name: string;
  authority: string;
  year: string;
  citation: string;
  url?: string;
}

export type EvidenceSourceType =
  | 'policy_document'
  | 'governance_record'
  | 'clinical_hr_data'
  | 'validation_study'
  | 'consultation'
  | 'other';

export interface IndicatorData {
  id: string;
  pillarId: number;
  pillarName: string;
  number: number;
  name: string;
  whatItMeasures: string;
  frameworkRef: string;
  isSafetyCritical?: boolean;
  pathways: {
    1: string; // Interventions to start moving from Level 1
    2: string; // Interventions to advance from Level 2 to Level 3
    3: string; // Interventions to advance from Level 3 to Level 4
    4: string; // Interventions to advance from Level 4 to Level 5
    5: string; // Frontier leadership & continuous optimization
  };
}

export interface PillarData {
  id: number;
  name: string;
  shortName: string;
  description: string;
  iconName: string;
  indicators: IndicatorData[];
}

export interface IndicatorScoreState {
  score: MaturityLevel | null;
  evidenceSources: EvidenceSourceType[];
  notes: string;
}

export interface ActionPlanItem {
  id: string;
  indicatorId?: string;
  indicatorName: string;
  pillarId: number;
  pillarName: string;
  actionText: string;
  owner: string;
  startDate: string;
  endDate: string;
  budget: string;
  successMetric: string;
  status: ActionStatus;
  priorityOrder: number;
  isSafetyCritical?: boolean;
  isCustom?: boolean;
}

export interface AssessmentPeriod {
  id: string;
  name: string; // e.g. "Baseline", "Year 1", "Year 2", "Q1 2026"
  createdAt: string;
  updatedAt: string;
  institutionName: string;
  facilityOrServiceLine: string;
  institutionType: InstitutionType;
  assessorName: string;
  assessorRole: string;
  assessmentDate: string;
  pillarWeights: Record<number, number>; // pillarId -> percentage (default 12.5)
  scopedPillars: number[]; // Array of active pillar IDs (default [1,2,3,4,5,6,7,8])
  indicatorScores: Record<string, IndicatorScoreState>; // indicatorId -> state
  actionPlan: ActionPlanItem[];
}

export interface MaturityBandInfo {
  name: string;
  level: MaturityLevel;
  minScore: number;
  maxScore: number;
  color: string;
  textColor: string;
  badgeBg: string;
  description: string;
}

export type SeverityTier = 'Critical' | 'Major' | 'Minor' | 'Target met';

export interface GapAnalysisItem {
  indicatorId: string;
  indicatorName: string;
  pillarId: number;
  pillarName: string;
  currentScore: MaturityLevel;
  targetLevel: MaturityLevel;
  gapLevels: number;
  severity: SeverityTier;
  isSafetyCritical: boolean;
  whatItMeasures: string;
  frameworkRef: string;
}

export interface PillarGapItem {
  pillarId: number;
  pillarName: string;
  currentScore: number; // 0 - 100
  targetScore: number; // e.g. 80
  gapPoints: number;
  averageLevel: number;
  lowestIndicatorScore: MaturityLevel | null;
  hasCriticalFlag: boolean; // has any indicator scored 1
}
