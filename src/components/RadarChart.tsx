import React, { useState } from 'react';
import { PILLARS_DATA, MATURITY_COLORS, BRAND_COLORS } from '../data/diagnosticData';
import { getMaturityBand } from '../utils/scoring';

interface RadarChartProps {
  primaryScores: Record<number, number | null>;
  primaryLabel?: string;
  comparisonScores?: Record<number, number | null>;
  comparisonLabel?: string;
  size?: number;
  interactive?: boolean;
}

export const RadarChart: React.FC<RadarChartProps> = ({
  primaryScores,
  primaryLabel = 'Current Assessment',
  comparisonScores,
  comparisonLabel = 'Previous Period',
  size = 460,
  interactive = true,
}) => {
  const [hoveredPillar, setHoveredPillar] = useState<number | null>(null);

  const center = size / 2;
  const radius = (size / 2) - 64; // Margin for pillar labels
  const totalAxes = PILLARS_DATA.length; // 8
  const angleStep = (Math.PI * 2) / totalAxes;

  // Levels: 20 (L1), 40 (L2), 60 (L3), 80 (L4), 100 (L5)
  const levels = [20, 40, 60, 80, 100];

  // Helper to compute (x, y) given an angle and normalized distance (0 - 100)
  const getCoordinates = (index: number, score: number) => {
    // Start from top (-PI/2) and go clockwise
    const angle = (index * angleStep) - (Math.PI / 2);
    const r = (score / 100) * radius;
    const x = center + r * Math.cos(angle);
    const y = center + r * Math.sin(angle);
    return { x, y, angle };
  };

  // Build SVG polygon points string
  const buildPolygonPoints = (scoresMap: Record<number, number | null>) => {
    return PILLARS_DATA.map((pillar, idx) => {
      const score = scoresMap[pillar.id] ?? 0;
      const { x, y } = getCoordinates(idx, score);
      return `${x},${y}`;
    }).join(' ');
  };

  const primaryPoints = buildPolygonPoints(primaryScores);
  const comparisonPoints = comparisonScores ? buildPolygonPoints(comparisonScores) : null;

  return (
    <div className="relative flex flex-col items-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible select-none"
      >
        <defs>
          <radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7CE0C3" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#0D2B36" stopOpacity="0.02" />
          </radialGradient>
          <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.15" />
          </filter>
        </defs>

        {/* Concentric grid webs */}
        {levels.map((lvl) => {
          const gridPoints = PILLARS_DATA.map((_, idx) => {
            const { x, y } = getCoordinates(idx, lvl);
            return `${x},${y}`;
          }).join(' ');

          const isTargetLvl = lvl === 80;

          return (
            <g key={`level-${lvl}`}>
              <polygon
                points={gridPoints}
                fill={lvl === 100 ? '#F8FAFB' : 'none'}
                stroke={isTargetLvl ? '#5E9E5E' : '#E2E8F0'}
                strokeWidth={isTargetLvl ? '1.75' : '1'}
                strokeDasharray={isTargetLvl ? '4 2' : undefined}
                className="transition-all duration-300"
              />
              {/* Level percentage label on the top vertical axis */}
              <text
                x={center + 5}
                y={center - (lvl / 100) * radius + 4}
                className="text-[10px] font-mono tabular-nums fill-slate-400"
              >
                {lvl}%
              </text>
            </g>
          );
        })}

        {/* Radial axes from center */}
        {PILLARS_DATA.map((pillar, idx) => {
          const { x, y } = getCoordinates(idx, 100);
          const isHovered = hoveredPillar === pillar.id;

          return (
            <line
              key={`axis-${pillar.id}`}
              x1={center}
              y1={center}
              x2={x}
              y2={y}
              stroke={isHovered ? BRAND_COLORS.primary : '#E2E8F0'}
              strokeWidth={isHovered ? '2' : '1'}
              className="transition-colors duration-200"
            />
          );
        })}

        {/* Comparison period polygon (if provided) */}
        {comparisonPoints && (
          <g>
            <polygon
              points={comparisonPoints}
              fill="#94A3B8"
              fillOpacity="0.2"
              stroke="#64748B"
              strokeWidth="2"
              strokeDasharray="5 3"
            />
            {PILLARS_DATA.map((pillar, idx) => {
              const score = comparisonScores![pillar.id] ?? 0;
              const { x, y } = getCoordinates(idx, score);
              return (
                <circle
                  key={`comp-dot-${pillar.id}`}
                  cx={x}
                  cy={y}
                  r="3.5"
                  fill="#64748B"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              );
            })}
          </g>
        )}

        {/* Primary period polygon */}
        <polygon
          points={primaryPoints}
          fill="url(#radarGlow)"
          stroke="#0D2B36"
          strokeWidth="2.5"
          filter="url(#shadow)"
          className="transition-all duration-500 ease-out"
        />

        {/* Data points & interactive anchors */}
        {PILLARS_DATA.map((pillar, idx) => {
          const score = primaryScores[pillar.id] ?? 0;
          const { x, y } = getCoordinates(idx, score);
          const band = getMaturityBand(score);
          const isHovered = hoveredPillar === pillar.id;

          return (
            <g
              key={`point-${pillar.id}`}
              className="cursor-pointer"
              onMouseEnter={() => interactive && setHoveredPillar(pillar.id)}
              onMouseLeave={() => interactive && setHoveredPillar(null)}
            >
              {/* Outer halo on hover */}
              {isHovered && (
                <circle
                  cx={x}
                  cy={y}
                  r="12"
                  fill={band.color}
                  fillOpacity="0.25"
                  className="animate-pulse"
                />
              )}
              {/* Point circle */}
              <circle
                cx={x}
                cy={y}
                r={isHovered ? '6' : '4.5'}
                fill={band.color}
                stroke="#FFFFFF"
                strokeWidth="2"
                className="transition-all duration-200"
              />
            </g>
          );
        })}

        {/* Perimeter Axis Labels */}
        {PILLARS_DATA.map((pillar, idx) => {
          // Push text slightly beyond the 100% boundary
          const labelDist = 118;
          const { x, y, angle } = getCoordinates(idx, labelDist);
          const score = primaryScores[pillar.id];
          const isHovered = hoveredPillar === pillar.id;

          // Text anchor based on horizontal position
          let textAnchor: 'middle' | 'start' | 'end' = 'middle';
          if (Math.cos(angle) > 0.3) textAnchor = 'start';
          else if (Math.cos(angle) < -0.3) textAnchor = 'end';

          return (
            <g
              key={`label-${pillar.id}`}
              className="cursor-pointer transition-opacity duration-200"
              onMouseEnter={() => interactive && setHoveredPillar(pillar.id)}
              onMouseLeave={() => interactive && setHoveredPillar(null)}
            >
              <text
                x={x}
                y={y}
                textAnchor={textAnchor}
                className={`text-xs transition-colors duration-200 ${
                  isHovered ? 'fill-[#0D2B36] font-semibold' : 'fill-slate-600 font-medium'
                }`}
              >
                {pillar.shortName}
              </text>
              <text
                x={x}
                y={y + 13}
                textAnchor={textAnchor}
                className="text-[11px] font-mono tabular-nums fill-slate-500 font-semibold"
              >
                {score !== null ? `${Math.round(score)}%` : '—'}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Floating Tooltip when hovering a pillar */}
      {hoveredPillar !== null && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 pointer-events-none bg-slate-900 text-white text-xs px-3 py-2 rounded-lg shadow-xl z-20 whitespace-nowrap border border-slate-700">
          {(() => {
            const p = PILLARS_DATA.find((item) => item.id === hoveredPillar)!;
            const score = primaryScores[hoveredPillar] ?? 0;
            const band = getMaturityBand(score);
            const compScore = comparisonScores ? comparisonScores[hoveredPillar] : null;

            return (
              <div className="space-y-0.5">
                <div className="font-semibold text-white">{p.name}</div>
                <div className="flex items-center gap-2 text-slate-300">
                  <span>Score: <strong className="text-white font-mono tabular-nums">{score}%</strong></span>
                  <span>·</span>
                  <span style={{ color: band.color }}>{band.name}</span>
                </div>
                {compScore !== null && compScore !== undefined && (
                  <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                    Change from {comparisonLabel}: {score - compScore >= 0 ? '+' : ''}{(score - compScore).toFixed(1)} pts
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* Legend */}
      <div className="mt-3 flex items-center gap-6 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#0D2B36] inline-block" />
          <span className="font-medium text-slate-800">{primaryLabel}</span>
        </div>
        {comparisonScores && (
          <div className="flex items-center gap-2">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-slate-500 inline-block" />
            <span className="font-medium text-slate-700">{comparisonLabel}</span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <span className="w-3 h-0.5 border-t-2 border-dashed border-[#5E9E5E] inline-block" />
          <span className="text-slate-500">Target (80% / Level 4)</span>
        </div>
      </div>
    </div>
  );
};
