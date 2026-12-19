import React, { useState } from 'react';
import { Info } from 'lucide-react';

interface FormulaTooltipProps {
  title: string;
  formula: string;
  explanation: string;
  children?: React.ReactNode;
}

export const FormulaTooltip: React.FC<FormulaTooltipProps> = ({
  title,
  formula,
  explanation,
  children,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
        className="text-slate-400 hover:text-slate-600 focus:outline-none transition-colors ml-1 p-0.5"
        title="View formula and scoring methodology"
        aria-label="Formula information"
      >
        {children || <Info className="w-3.5 h-3.5" />}
      </button>

      {isOpen && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-72 p-3 bg-slate-900 text-white text-xs rounded-lg shadow-xl z-50 pointer-events-none border border-slate-700">
          <div className="font-semibold text-white mb-1">{title}</div>
          <div className="font-mono bg-slate-800/90 text-[#7CE0C3] p-1.5 rounded text-[11px] mb-1.5 border border-slate-700">
            {formula}
          </div>
          <div className="text-slate-300 text-[11px] leading-relaxed">
            {explanation}
          </div>
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900" />
        </div>
      )}
    </div>
  );
};
