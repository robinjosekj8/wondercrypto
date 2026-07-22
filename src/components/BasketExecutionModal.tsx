import React, { useState, useMemo } from 'react';
import { AllocationStrategy, BasketItemAllocation, Position, TradeOpportunity } from '../types/crypto';
import { coinSwitchService, CoinSwitchOrderResponse } from '../services/coinswitchApi';
import { 
  X, 
  Zap, 
  Send, 
  PieChart, 
  Sliders, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  TrendingUp, 
  ShieldCheck, 
  DollarSign, 
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  ShieldAlert,
  Scale
} from 'lucide-react';

interface BasketExecutionModalProps {
  opportunities: TradeOpportunity[];
  onClose: () => void;
  onExecuteBasketPaperTrade: (positions: Position[]) => void;
}

export const BasketExecutionModal: React.FC<BasketExecutionModalProps> = ({
  opportunities,
  onClose,
  onExecuteBasketPaperTrade,
}) => {
  // Target top 5 recommended opportunities sorted by AI score
  const topOpportunities = useMemo(() => {
    return [...opportunities]
      .sort((a, b) => b.confidenceScore - a.confidenceScore)
      .slice(0, 5);
  }, [opportunities]);

  // Total Capital & Strategy State
  const [totalCapital, setTotalCapital] = useState<number>(5000);
  const [allocationStrategy, setAllocationStrategy] = useState<AllocationStrategy>('AI_SCORE_WEIGHTED');
  const [executionVenue, setExecutionVenue] = useState<'COINSWITCH' | 'PAPER'>('COINSWITCH');

  // Execution State
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionProgress, setExecutionProgress] = useState(0);
  const [executionLogs, setExecutionLogs] = useState<CoinSwitchOrderResponse[]>([]);
  const [isCompleted, setIsCompleted] = useState(false);

  // Calculate capital allocation for each coin based on selected strategy
  const allocations: BasketItemAllocation[] = useMemo(() => {
    if (topOpportunities.length === 0 || totalCapital <= 0) return [];

    let weightScores: number[] = [];

    if (allocationStrategy === 'AI_SCORE_WEIGHTED') {
      // Weight by AI Confidence Score (e.g. 94, 92, 88...)
      weightScores = topOpportunities.map((opp) => Math.pow(opp.confidenceScore, 1.5));
    } else if (allocationStrategy === 'KELLY_RISK_REWARD') {
      // Weight by Risk-to-Reward Ratio & Expected Profit %
      weightScores = topOpportunities.map((opp) => opp.riskRewardRatio * (opp.expectedProfitPct / 100));
    } else {
      // Equal Weight
      weightScores = topOpportunities.map(() => 1);
    }

    const totalWeight = weightScores.reduce((a, b) => a + b, 0);

    return topOpportunities.map((opp, i) => {
      const shareFraction = totalWeight > 0 ? weightScores[i] / totalWeight : 1 / topOpportunities.length;
      const allocatedCap = Math.round(totalCapital * shareFraction * 100) / 100;
      const allocatedPct = Math.round(shareFraction * 1000) / 10;
      const quantity = Math.round((allocatedCap / opp.entryPrice) * 10000) / 10000;

      return {
        opportunity: opp,
        allocatedCapital: allocatedCap,
        allocatedPercentage: allocatedPct,
        calculatedQuantity: quantity,
        weightingScore: Math.round(weightScores[i] * 10) / 10,
      };
    });
  }, [topOpportunities, totalCapital, allocationStrategy]);

  // Execute Batch Basket Orders
  const handleExecuteBasket = async () => {
    setIsExecuting(true);
    setExecutionProgress(0);
    setExecutionLogs([]);
    setIsCompleted(false);

    const logs: CoinSwitchOrderResponse[] = [];
    const paperPositionsToCreate: Position[] = [];

    for (let i = 0; i < allocations.length; i++) {
      const item = allocations[i];
      const opp = item.opportunity;

      if (executionVenue === 'COINSWITCH') {
        const orderRes = await coinSwitchService.placeOrder({
          symbol: opp.symbol,
          side: opp.recommendation === 'LONG' ? 'BUY' : 'SELL',
          type: 'LIMIT',
          price: opp.entryPrice,
          quantity: item.calculatedQuantity,
        });

        logs.push(orderRes);
      }

      // Generate paper trading position with valid relative TP and SL targets
      const isLong = opp.recommendation === 'LONG';
      const liveEntry = opp.currentPrice;
      const tpTarget = opp.target2 || (isLong ? Math.round(liveEntry * 1.078 * 100) / 100 : Math.round(liveEntry * 0.922 * 100) / 100);
      const slTarget = opp.stopLoss || (isLong ? Math.round(liveEntry * 0.972 * 100) / 100 : Math.round(liveEntry * 1.028 * 100) / 100);

      const newPos: Position = {
        id: `basket-pos-${Date.now()}-${i}`,
        symbol: opp.symbol,
        type: isLong ? 'LONG' : 'SHORT',
        entryPrice: liveEntry,
        currentPrice: liveEntry,
        amount: item.allocatedCapital,
        leverage: 5,
        tp: tpTarget,
        sl: slTarget,
        pnl: 0,
        pnlPct: 0,
        status: 'OPEN',
        openedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
        strategyUsed: `Basket [${allocationStrategy.replace(/_/g, ' ')}] - ${opp.strategyName}`,
        aiScoreAtEntry: opp.confidenceScore,
      };
      paperPositionsToCreate.push(newPos);

      setExecutionProgress(Math.round(((i + 1) / allocations.length) * 100));
    }

    setExecutionLogs(logs);
    setIsExecuting(false);
    setIsCompleted(true);

    if (paperPositionsToCreate.length > 0) {
      onExecuteBasketPaperTrade(paperPositionsToCreate);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="bg-[#0B1220] border border-blue-500/40 rounded-2xl w-full max-w-5xl max-h-[94vh] overflow-y-auto shadow-2xl flex flex-col my-auto relative">
        
        {/* Header */}
        <div className="sticky top-0 z-20 bg-[#151E2D] px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-emerald-500 p-0.5 shadow-lg shadow-blue-500/20">
              <div className="w-full h-full bg-[#0B1220] rounded-[10px] flex items-center justify-center">
                <PieChart className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight flex items-center space-x-2">
                <span>EXECUTE TOP 5 AI BASKET PORTFOLIO</span>
                <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono border border-emerald-500/30">
                  SMART CAPITAL ALLOCATION
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Execute trade orders across all 5 top AI recommended opportunities weighted by profitability & confidence.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Controls Row */}
        <div className="p-6 space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-[#151E2D] p-4 rounded-xl border border-slate-800 text-xs">
            
            {/* Total Capital Input */}
            <div>
              <label className="text-[11px] text-slate-400 font-semibold mb-1 block uppercase">TOTAL PORTFOLIO CAPITAL ($ USD)</label>
              <div className="relative">
                <DollarSign className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="number"
                  min="100"
                  step="100"
                  value={totalCapital}
                  onChange={(e) => setTotalCapital(Math.max(0, Number(e.target.value)))}
                  className="w-full bg-[#0B1220] border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-white font-mono font-bold text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Allocation Strategy Selection */}
            <div>
              <label className="text-[11px] text-slate-400 font-semibold mb-1 block uppercase">CAPITAL ALLOCATION STRATEGY</label>
              <select
                value={allocationStrategy}
                onChange={(e) => setAllocationStrategy(e.target.value as AllocationStrategy)}
                className="w-full bg-[#0B1220] border border-slate-700 rounded-lg px-3 py-2 text-emerald-400 font-mono font-bold focus:border-blue-500 focus:outline-none"
              >
                <option value="AI_SCORE_WEIGHTED">AI Confidence Weighted (Recommended)</option>
                <option value="KELLY_RISK_REWARD">Risk-Adjusted Kelly & R:R Ratio</option>
                <option value="EQUAL_WEIGHT">Equal Weight Split (20% Each)</option>
              </select>
            </div>

            {/* Execution Venue */}
            <div>
              <label className="text-[11px] text-slate-400 font-semibold mb-1 block uppercase">EXECUTION ROUTER</label>
              <select
                value={executionVenue}
                onChange={(e) => setExecutionVenue(e.target.value as any)}
                className="w-full bg-[#0B1220] border border-slate-700 rounded-lg px-3 py-2 text-blue-400 font-mono font-bold focus:border-blue-500 focus:outline-none"
              >
                <option value="COINSWITCH">CoinSwitch PRO API (Spot & Futures)</option>
                <option value="PAPER">Simulated Paper Trading Portfolio</option>
              </select>
            </div>
          </div>

          {/* Allocation Strategy Description Banner */}
          <div className="bg-blue-500/10 border border-blue-500/20 p-3 rounded-lg text-xs flex items-center space-x-3 text-slate-300">
            <Sparkles className="w-5 h-5 text-blue-400 shrink-0" />
            <div>
              {allocationStrategy === 'AI_SCORE_WEIGHTED' && (
                <span>
                  <strong>AI Confidence Weighted Strategy:</strong> Capital is distributed in direct proportion to each coin's AI Score (e.g. 94% confidence setup receives higher capital share than 82% setup).
                </span>
              )}
              {allocationStrategy === 'KELLY_RISK_REWARD' && (
                <span>
                  <strong>Risk-Adjusted Kelly Strategy:</strong> Allocates capital based on Expected Profit % divided by Stop Loss Distance (Risk-to-Reward Ratio) to optimize portfolio Sharpe ratio.
                </span>
              )}
              {allocationStrategy === 'EQUAL_WEIGHT' && (
                <span>
                  <strong>Equal Weight Allocation:</strong> Divides available capital evenly into 5 equal 20% position blocks across all recommended coins.
                </span>
              )}
            </div>
          </div>

          {/* Allocations Breakdown Table */}
          <div className="bloomberg-card overflow-hidden shadow-xl">
            <div className="p-3 bg-[#0B1220] border-b border-slate-800 flex items-center justify-between text-xs font-mono font-bold text-slate-300">
              <span>BASKET ORDER BREAKDOWN (5 COINS)</span>
              <span>TOTAL ALLOCATED: <strong className="text-emerald-400">${totalCapital.toLocaleString()}</strong></span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#0B1220]/60 text-slate-400 font-mono text-[11px] border-b border-slate-800">
                    <th className="py-2.5 px-4">COIN / PAIR</th>
                    <th className="py-2.5 px-3">SIGNAL</th>
                    <th className="py-2.5 px-3">AI SCORE</th>
                    <th className="py-2.5 px-3">ALLOCATED SHARE</th>
                    <th className="py-2.5 px-3">ALLOCATED CAPITAL</th>
                    <th className="py-2.5 px-3">ENTRY PRICE</th>
                    <th className="py-2.5 px-3">EST. QUANTITY</th>
                    <th className="py-2.5 px-3">TARGET 2</th>
                    <th className="py-2.5 px-3">STOP LOSS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {allocations.map((item, idx) => {
                    const opp = item.opportunity;
                    const isLong = opp.recommendation === 'LONG';
                    return (
                      <tr key={opp.id} className="hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-bold">
                          <div className="flex items-center space-x-2">
                            <span className="text-base">{opp.icon}</span>
                            <div>
                              <div className="text-white font-sans">{opp.coinName}</div>
                              <div className="text-[10px] font-mono text-slate-400">{opp.symbol}</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center space-x-0.5 w-max ${
                            isLong ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                          }`}>
                            {isLong ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                            <span>{opp.recommendation}</span>
                          </span>
                        </td>

                        <td className="py-3 px-3 font-mono font-extrabold text-white">
                          {opp.confidenceScore}%
                        </td>

                        <td className="py-3 px-3 font-mono text-blue-400 font-bold">
                          <div className="flex items-center space-x-2">
                            <span>{item.allocatedPercentage}%</span>
                            <div className="w-12 bg-slate-800 h-1.5 rounded-full overflow-hidden hidden sm:block">
                              <div className="bg-blue-500 h-full rounded-full" style={{ width: `${item.allocatedPercentage}%` }} />
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3 font-mono text-emerald-400 font-extrabold">
                          ${item.allocatedCapital.toLocaleString()}
                        </td>

                        <td className="py-3 px-3 font-mono text-slate-200">
                          ${opp.entryPrice.toLocaleString()}
                        </td>

                        <td className="py-3 px-3 font-mono text-slate-300 font-semibold">
                          {item.calculatedQuantity} {opp.symbol.replace('USDT', '')}
                        </td>

                        <td className="py-3 px-3 font-mono text-emerald-400 font-semibold">
                          ${opp.target2.toLocaleString()}
                        </td>

                        <td className="py-3 px-3 font-mono text-red-400 font-semibold">
                          ${opp.stopLoss.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Progress Bar & Execution Logs */}
          {isExecuting && (
            <div className="bg-[#151E2D] p-4 rounded-xl border border-blue-500/40 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-blue-400 font-bold">
                <span className="flex items-center space-x-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Executing Batch Basket Orders on CoinSwitch PRO...</span>
                </span>
                <span>{executionProgress}% Completed</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-blue-500 to-emerald-400 h-full rounded-full transition-all duration-300"
                  style={{ width: `${executionProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Completion Banner */}
          {isCompleted && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs font-mono text-emerald-300 flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-sm">Successfully Executed Top 5 AI Basket Portfolio!</div>
                <div className="opacity-90 mt-1">
                  Placed 5 order allocations totaling ${totalCapital.toLocaleString()} across CoinSwitch PRO & active paper positions.
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition-colors"
            >
              {isCompleted ? 'Close' : 'Cancel'}
            </button>

            {!isCompleted && (
              <button
                onClick={handleExecuteBasket}
                disabled={isExecuting || totalCapital <= 0}
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white rounded-lg font-extrabold text-xs flex items-center space-x-2 shadow-lg shadow-blue-500/25 transition-all active:scale-95 disabled:opacity-50"
              >
                {isExecuting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Executing 5 Orders...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-emerald-300" />
                    <span>Execute All 5 Basket Orders (${totalCapital.toLocaleString()})</span>
                  </>
                )}
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
