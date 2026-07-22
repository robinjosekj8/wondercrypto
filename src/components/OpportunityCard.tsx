import React from 'react';
import { TradeOpportunity } from '../types/crypto';
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Star, 
  Clock, 
  Scale, 
  Target, 
  ShieldAlert, 
  ExternalLink, 
  BarChart2, 
  Sparkles,
  Zap
} from 'lucide-react';

interface OpportunityCardProps {
  opportunity: TradeOpportunity;
  rank: number;
  onViewAnalysis: (opp: TradeOpportunity) => void;
  onOpenChart: (opp: TradeOpportunity) => void;
  onPaperTrade?: (opp: TradeOpportunity) => void;
}

export const OpportunityCard: React.FC<OpportunityCardProps> = ({
  opportunity,
  rank,
  onViewAnalysis,
  onOpenChart,
  onPaperTrade,
}) => {
  const isLong = opportunity.recommendation === 'LONG';
  
  // Rating Colors
  let scoreBadgeColor = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40';
  if (opportunity.confidenceScore < 80) {
    scoreBadgeColor = 'bg-blue-500/15 text-blue-400 border-blue-500/40';
  }

  return (
    <div className="bloomberg-card p-5 relative overflow-hidden group hover:border-slate-600 transition-all duration-300 flex flex-col justify-between">
      {/* Top Rank Badge & Header */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <div className="w-12 h-12 rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-center text-xl font-bold text-slate-100 shadow-inner">
                {opportunity.icon}
              </div>
              <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-blue-600 border border-slate-900 text-white font-mono text-[10px] font-bold flex items-center justify-center shadow">
                #{rank}
              </span>
            </div>

            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-base text-white tracking-wide font-sans">
                  {opportunity.coinName}
                </h3>
                <span className="text-xs font-mono text-slate-400">{opportunity.symbol}</span>
              </div>

              <div className="flex items-center space-x-2 mt-0.5">
                <span className="text-xs font-mono font-extrabold text-white">
                  ${opportunity.currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
                <span className={`text-xs font-mono font-semibold flex items-center ${opportunity.change24h >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {opportunity.change24h >= 0 ? '+' : ''}{opportunity.change24h}%
                </span>
              </div>
            </div>
          </div>

          {/* LONG / SHORT Signal Badge */}
          <div className="flex flex-col items-end">
            <span
              className={`px-3 py-1 rounded-md font-mono font-bold text-xs tracking-wider flex items-center space-x-1 shadow-md ${
                isLong
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-emerald-500/10'
                  : 'bg-red-500/20 text-red-400 border border-red-500/40 shadow-red-500/10'
              }`}
            >
              {isLong ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
              <span>{opportunity.recommendation}</span>
            </span>

            <span className="text-[10px] text-slate-400 font-mono mt-1">
              Timeframe: <strong className="text-slate-200">{opportunity.timeframe}</strong>
            </span>
          </div>
        </div>

        {/* AI Score & Star Rating Section */}
        <div className="bg-[#0B1220] rounded-lg p-3 border border-slate-800 mb-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-semibold text-slate-400 tracking-wider">AI SCORE (ML vs RAW)</div>
              <div className="flex flex-col mt-0.5">
                <div className="flex items-baseline space-x-2">
                  <span className="text-xl font-extrabold font-mono text-white" title="Machine Learning Adjusted Score">
                    {opportunity.aiBreakdown?.mlTotalScore ?? opportunity.confidenceScore}%
                  </span>
                  <span className="text-slate-500 text-xs font-mono font-semibold" title="Original Raw Heuristic Score">
                    (Raw: {opportunity.aiBreakdown?.rawTotalScore ?? opportunity.confidenceScore}%)
                  </span>
                </div>
                <span className="text-amber-400 text-[10px] font-bold tracking-tight mt-0.5">
                  {opportunity.starRating}
                </span>
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[10px] text-slate-400 font-semibold">EXPECTED PROFIT</div>
            <div className="text-base font-extrabold font-mono text-emerald-400">
              +{opportunity.expectedProfitPct}%
            </div>
          </div>
        </div>

        {/* Key Trade Parameters Grid */}
        <div className="grid grid-cols-3 gap-2 text-xs mb-4">
          <div className="bg-[#0B1220]/60 p-2 rounded border border-slate-800/80">
            <div className="text-[10px] text-slate-400 font-semibold flex items-center space-x-1">
              <Target className="w-3 h-3 text-blue-400" />
              <span>TARGET 2</span>
            </div>
            <div className="font-mono font-semibold text-slate-200 mt-0.5">
              ${opportunity.target2.toLocaleString()}
            </div>
          </div>

          <div className="bg-[#0B1220]/60 p-2 rounded border border-slate-800/80">
            <div className="text-[10px] text-slate-400 font-semibold flex items-center space-x-1">
              <ShieldAlert className="w-3 h-3 text-red-400" />
              <span>STOP LOSS</span>
            </div>
            <div className="font-mono font-semibold text-red-400 mt-0.5">
              ${opportunity.stopLoss.toLocaleString()}
            </div>
          </div>

          <div className="bg-[#0B1220]/60 p-2 rounded border border-slate-800/80">
            <div className="text-[10px] text-slate-400 font-semibold flex items-center space-x-1">
              <Scale className="w-3 h-3 text-amber-400" />
              <span>RISK : REWARD</span>
            </div>
            <div className="font-mono font-semibold text-amber-400 mt-0.5">
              1 : {opportunity.riskRewardRatio}
            </div>
          </div>
        </div>

        {/* Strategy Tag & Holding Time */}
        <div className="flex items-center justify-between text-xs text-slate-400 mb-4 px-1">
          <div className="flex items-center space-x-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
            <span className="text-slate-300 font-medium">{opportunity.strategyName}</span>
          </div>
          <div className="flex items-center space-x-1 font-mono text-[11px]">
            <Clock className="w-3 h-3 text-slate-400" />
            <span>Est: {opportunity.expectedHoldingTime}</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-800/80">
        <button
          onClick={() => onViewAnalysis(opportunity)}
          className="w-full py-2 px-3 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/40 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>View Analysis</span>
        </button>

        <button
          onClick={() => onOpenChart(opportunity)}
          className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all"
        >
          <BarChart2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Open Chart</span>
        </button>
      </div>
    </div>
  );
};
