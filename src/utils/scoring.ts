import {
  MaturityLevel,
  MaturityBandInfo,
  IndicatorScoreState,
  GapAnalysisItem,
  PillarGapItem,
  SeverityTier,
  ActionPlanItem,
} from '../types/diagnostic';
import { MATURITY_BANDS, PILLARS_DATA } from '../data/diagnosticData';

export const DEFAULT_PILLAR_WEIGHT = 12.5;

export function getDefaultPillarWeights(): Record<number, number> {
  const weights: Record<number, number> = {};
  for (let i = 1; i <= 8; i++) {
    weights[i] = DEFAULT_PILLAR_WEIGHT;
  }
  return weights;
}

/**
 * Calculates a pillar score (0 - 100):
 * (average of rated indicator scores in the pillar ÷ 5) × 100.
 * Unrated indicators are excluded from the average.
 * Returns null if no indicators in the pillar are rated.
 */
export function calculatePillarScore(
  pillarId: number,
  indicatorScores: Record<string, IndicatorScoreState>
): number | null {
  const pillar = PILLARS_DATA.find((p) => p.id === pillarId);
  if (!pillar) return null;

  const ratedScores: number[] = [];
  for (const indicator of pillar.indicators) {
    const state = indicatorScores[indicator.id];
    if (state && state.score !== null && state.score !== undefined) {
      ratedScores.push(state.score);
    }
  }

  if (ratedScores.length === 0) return null;

  const sum = ratedScores.reduce((acc, curr) => acc + curr, 0);
  const avg = sum / ratedScores.length;
  const score = (avg / 5) * 100;
  return Math.round(score * 100) / 100;
}

/**
 * Calculates overall score out of 100.
 * Weighted average of pillar scores. Default weight 12.5% per pillar.
 * Pillars with no ratings are left out until scored, normalizing active weights.
 */
export function calculateOverallScore(
  pillarScores: Record<number, number | null>,
  pillarWeights: Record<number, number>,
  scopedPillars: number[] = [1, 2, 3, 4, 5, 6, 7, 8]
): {
  overallScore: number | null;
  activePillarsCount: number;
  totalWeightsSum: number;
  weightWarning: boolean;
} {
  const allWeightsSum = Object.values(pillarWeights).reduce((a, b) => a + b, 0);
  const weightWarning = Math.abs(allWeightsSum - 100) > 0.05;

  const activePillarEntries: { pillarId: number; score: number; weight: number }[] = [];

  for (const pId of scopedPillars) {
    const score = pillarScores[pId];
    if (score !== null && score !== undefined) {
      const weight = pillarWeights[pId] ?? DEFAULT_PILLAR_WEIGHT;
      activePillarEntries.push({ pillarId: pId, score, weight });
    }
  }

  if (activePillarEntries.length === 0) {
    return {
      overallScore: null,
      activePillarsCount: 0,
      totalWeightsSum: allWeightsSum,
      weightWarning,
    };
  }

  const activeWeightTotal = activePillarEntries.reduce((sum, item) => sum + item.weight, 0);
  if (activeWeightTotal <= 0) {
    return {
      overallScore: null,
      activePillarsCount: activePillarEntries.length,
      totalWeightsSum: allWeightsSum,
      weightWarning,
    };
  }

  let weightedSum = 0;
  for (const item of activePillarEntries) {
    weightedSum += item.score * (item.weight / activeWeightTotal);
  }

  return {
    overallScore: Math.round(weightedSum * 100) / 100,
    activePillarsCount: activePillarEntries.length,
    totalWeightsSum: allWeightsSum,
    weightWarning,
  };
}

/**
 * Returns the matching maturity band for a score out of 100.
 * Not in place: below 36
 * Emerging: 36–51.99
 * Developing: 52–67.99
 * Established: 68–83.99
 * Leading practice: 84 and above
 */
export function getMaturityBand(score: number | null): MaturityBandInfo {
  if (score === null || isNaN(score)) {
    return {
      name: 'Unrated',
      level: 1,
      minScore: 0,
      maxScore: 0,
      color: '#94A3B8',
      textColor: '#475569',
      badgeBg: '#F1F5F9',
      description: 'Diagnostic assessment has not yet been started.',
    };
  }

  for (const band of MATURITY_BANDS) {
    if (score >= band.minScore && score <= band.maxScore) {
      return band;
    }
  }

  if (score >= 84) {
    return MATURITY_BANDS[4]; // Leading practice
  }

  return MATURITY_BANDS[0]; // Not in place fallback
}

/**
 * Returns the maturity level label (1 to 5)
 */
export function getLevelLabel(level: MaturityLevel): string {
  switch (level) {
    case 1:
      return 'Level 1: Not in place';
    case 2:
      return 'Level 2: Emerging';
    case 3:
      return 'Level 3: Developing';
    case 4:
      return 'Level 4: Established';
    case 5:
      return 'Level 5: Leading practice';
  }
}

export function getSeverityTier(gapLevels: number): SeverityTier {
  if (gapLevels <= 0) return 'Target met';
  if (gapLevels === 1) return 'Minor';
  if (gapLevels === 2) return 'Major';
  return 'Critical'; // 3+ levels below target
}

export function calculateGaps(
  pillarScores: Record<number, number | null>,
  indicatorScores: Record<string, IndicatorScoreState>,
  targetLevel: MaturityLevel = 4,
  scopedPillars: number[] = [1, 2, 3, 4, 5, 6, 7, 8]
): {
  crossPillarGaps: PillarGapItem[];
  withinPillarGaps: GapAnalysisItem[];
  criticalCount: number;
  majorCount: number;
  minorCount: number;
  targetMetCount: number;
} {
  const targetScore = (targetLevel / 5) * 100; // e.g. Level 4 = 80

  // 1. Cross-pillar gaps
  const crossPillarGaps: PillarGapItem[] = [];
  for (const pillar of PILLARS_DATA) {
    if (!scopedPillars.includes(pillar.id)) continue;
    const score = pillarScores[pillar.id] ?? 0;
    const gapPoints = Math.round((targetScore - score) * 100) / 100;
    const averageLevel = Math.round((score / 20) * 10) / 10;

    let lowestScore: MaturityLevel | null = null;
    let hasCriticalFlag = false;

    for (const ind of pillar.indicators) {
      const state = indicatorScores[ind.id];
      if (state && state.score !== null) {
        if (lowestScore === null || state.score < lowestScore) {
          lowestScore = state.score;
        }
        if (state.score === 1) {
          hasCriticalFlag = true;
        }
      }
    }

    crossPillarGaps.push({
      pillarId: pillar.id,
      pillarName: pillar.name,
      currentScore: score,
      targetScore,
      gapPoints,
      averageLevel,
      lowestIndicatorScore: lowestScore,
      hasCriticalFlag,
    });
  }

  // Rank from lowest to highest score (largest gap first)
  crossPillarGaps.sort((a, b) => a.currentScore - b.currentScore);

  // 2. Within-pillar gaps (all rated indicators)
  const withinPillarGaps: GapAnalysisItem[] = [];
  let criticalCount = 0;
  let majorCount = 0;
  let minorCount = 0;
  let targetMetCount = 0;

  for (const pillar of PILLARS_DATA) {
    if (!scopedPillars.includes(pillar.id)) continue;

    for (const ind of pillar.indicators) {
      const state = indicatorScores[ind.id];
      if (state && state.score !== null) {
        const gapLevels = targetLevel - state.score;
        const severity = getSeverityTier(gapLevels);

        if (severity === 'Critical') criticalCount++;
        else if (severity === 'Major') majorCount++;
        else if (severity === 'Minor') minorCount++;
        else targetMetCount++;

        withinPillarGaps.push({
          indicatorId: ind.id,
          indicatorName: ind.name,
          pillarId: pillar.id,
          pillarName: pillar.name,
          currentScore: state.score,
          targetLevel,
          gapLevels,
          severity,
          isSafetyCritical: !!ind.isSafetyCritical,
          whatItMeasures: ind.whatItMeasures,
          frameworkRef: ind.frameworkRef,
        });
      }
    }
  }

  // Sort within-pillar gaps: lowest score first, safety critical first
  withinPillarGaps.sort((a, b) => {
    if (a.currentScore !== b.currentScore) {
      return a.currentScore - b.currentScore;
    }
    if (a.isSafetyCritical !== b.isSafetyCritical) {
      return a.isSafetyCritical ? -1 : 1;
    }
    return 0;
  });

  return {
    crossPillarGaps,
    withinPillarGaps,
    criticalCount,
    majorCount,
    minorCount,
    targetMetCount,
  };
}

/**
 * Builds the prioritised Year-1 action plan:
 * Lowest scores first, ties broken by pillar weight, then by indicators in
 * Clinical Evidence & Validation (Pillar 5) and Patient Safety & Lifecycle Monitoring (Pillar 6) (patient-safety-critical).
 */
export function buildPrioritisedActionList(
  indicatorScores: Record<string, IndicatorScoreState>,
  pillarWeights: Record<number, number> = getDefaultPillarWeights()
): ActionPlanItem[] {
  const candidateItems: ActionPlanItem[] = [];

  for (const pillar of PILLARS_DATA) {
    for (const ind of pillar.indicators) {
      const state = indicatorScores[ind.id];
      if (state && state.score !== null && state.score < 5) {
        const currentScore = state.score as MaturityLevel;
        // Pathway for current level is the recommended next step
        const actionText = ind.pathways[currentScore];

        candidateItems.push({
          id: `act_${ind.id}`,
          indicatorId: ind.id,
          indicatorName: ind.name,
          pillarId: pillar.id,
          pillarName: pillar.name,
          actionText,
          owner: getSuggestedOwner(pillar.id, ind.isSafetyCritical),
          startDate: 'Month 1',
          endDate: 'Month 6',
          budget: currentScore <= 2 ? '$15,000 - $35,000' : '$5,000 - $15,000',
          successMetric: `Advance ${ind.name} from Level ${currentScore} to Level ${currentScore + 1}`,
          status: 'Not started',
          priorityOrder: 0,
          isSafetyCritical: !!ind.isSafetyCritical,
        });
      }
    }
  }

  // Sorting rule:
  // 1. Lowest scores first (ascending currentScore)
  // 2. Pillar weight (descending weight)
  // 3. Patient safety critical flag (Pillars 5 & 6) first
  // 4. Indicator ID stable order
  candidateItems.sort((a, b) => {
    const scoreA = (indicatorScores[a.indicatorId!]?.score ?? 5);
    const scoreB = (indicatorScores[b.indicatorId!]?.score ?? 5);
    if (scoreA !== scoreB) {
      return scoreA - scoreB;
    }

    const weightA = pillarWeights[a.pillarId] ?? DEFAULT_PILLAR_WEIGHT;
    const weightB = pillarWeights[b.pillarId] ?? DEFAULT_PILLAR_WEIGHT;
    if (Math.abs(weightA - weightB) > 0.01) {
      return weightB - weightA; // Higher weight first
    }

    if (a.isSafetyCritical !== b.isSafetyCritical) {
      return a.isSafetyCritical ? -1 : 1; // Safety critical first
    }

    return a.pillarId - b.pillarId;
  });

  // Assign priority numbers
  return candidateItems.map((item, index) => ({
    ...item,
    priorityOrder: index + 1,
  }));
}

function getSuggestedOwner(pillarId: number, isSafetyCritical?: boolean): string {
  if (isSafetyCritical) {
    return 'Head of Clinical Governance & Patient Safety';
  }
  switch (pillarId) {
    case 1:
      return 'Chief Medical Officer / CEO';
    case 2:
      return 'Chair, AI Governance Committee';
    case 3:
      return 'Legal Counsel & Data Protection Officer';
    case 4:
      return 'Director of Health Informatics & ICT';
    case 5:
      return 'Lead Clinical Investigator / Radiologist';
    case 6:
      return 'Director of Patient Safety & Risk';
    case 7:
      return 'Director of Medical Education & Nursing';
    case 8:
      return 'Director of Health Equity & Community Health';
    default:
      return 'Clinical Operations Lead';
  }
}
