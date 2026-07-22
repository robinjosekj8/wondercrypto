import React, { useState } from 'react';
import { STRATEGIES_CATALOG } from '../services/mockData';
import { Layers, CheckCircle2, ShieldAlert, Award, ArrowRight, Zap, Target, BookOpen } from 'lucide-react';

export const StrategyHub: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const categories = ['ALL', 'Trend', 'Institutional', 'Smart Money Concepts', 'Reversal', 'Breakout'];

  const filteredStrategies = selectedCategory === 'ALL'
    ? STRATEGIES_CATALOG
    : STRATEGIES_CATALOG.filter((s) => s.category === selectedCategory);

  return (
    <div className="space-y-6">
      {/* Strategy Header */}
      <div className="bloomberg-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-3 rounded-xl bg-purple-600/20 border border-purple-500/30 text-purple-400">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
              <span>ALGORITHMIC STRATEGY HUB</span>
              <span className="text-xs px-2 py-0.5 rounded bg-purple-500/20 text-purple-400 font-mono border border-purple-500/30">
                12 ACTIVE MODELS
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Institutional order flow mechanics, Smart Money Concepts (SMC), Wyckoff schematics, and technical setups.
            </p>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5 bg-[#0B1220] p-1.5 rounded-lg border border-slate-800">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                selectedCategory === cat
                  ? 'bg-purple-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Strategies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredStrategies.map((strategy) => {
          let riskBadge = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
          if (strategy.riskLevel === 'MEDIUM') riskBadge = 'bg-amber-500/20 text-amber-400 border-amber-500/30';
          if (strategy.riskLevel === 'HIGH') riskBadge = 'bg-red-500/20 text-red-400 border-red-500/30';

          return (
            <div key={strategy.id} className="bloomberg-card p-6 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-purple-400 uppercase tracking-wider bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                      {strategy.category}
                    </span>
                    <h3 className="text-lg font-bold text-white mt-1.5 font-sans">
                      {strategy.name}
                    </h3>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-mono font-extrabold text-emerald-400 flex items-center space-x-1">
                      <Award className="w-3.5 h-3.5" />
                      <span>{strategy.historicalWinRate}% Win Rate</span>
                    </div>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold mt-1 inline-block ${riskBadge}`}>
                      {strategy.riskLevel} RISK
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed mb-4">
                  {strategy.description}
                </p>

                {/* Entry & Exit Rules */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs mb-4">
                  <div className="bg-[#0B1220] p-3 rounded-lg border border-slate-800">
                    <div className="font-semibold text-emerald-400 flex items-center space-x-1.5 mb-2 font-mono text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>WHEN TO ENTER:</span>
                    </div>
                    <ul className="space-y-1 text-slate-300 text-[11px] list-disc list-inside">
                      {strategy.entryRules.map((rule: string, idx: number) => (
                        <li key={idx}>{rule}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-[#0B1220] p-3 rounded-lg border border-slate-800">
                    <div className="font-semibold text-red-400 flex items-center space-x-1.5 mb-2 font-mono text-[11px]">
                      <Target className="w-3.5 h-3.5" />
                      <span>WHEN TO EXIT:</span>
                    </div>
                    <ul className="space-y-1 text-slate-300 text-[11px] list-disc list-inside">
                      {strategy.exitRules.map((rule: string, idx: number) => (
                        <li key={idx}>{rule}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Why It Works */}
                <div className="bg-blue-500/10 border border-blue-500/20 p-3 rounded-lg text-xs">
                  <div className="font-semibold text-blue-400 flex items-center space-x-1.5 mb-1 font-mono text-[11px]">
                    <Zap className="w-3.5 h-3.5" />
                    <span>WHY THIS STRATEGY WORKS:</span>
                  </div>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    {strategy.whyItWorks}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <span>Ideal Conditions: <strong className="text-slate-200">{strategy.idealMarketConditions}</strong></span>
                <div className="flex space-x-1">
                  {strategy.keyIndicators.map((ind: string, i: number) => (
                    <span key={i} className="bg-slate-800 px-1.5 py-0.5 rounded text-slate-300 font-mono">
                      {ind}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
