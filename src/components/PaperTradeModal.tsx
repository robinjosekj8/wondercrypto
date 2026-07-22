import React, { useState } from 'react';
import { TradeOpportunity } from '../types/crypto';
import { 
  X, 
  Zap, 
  TrendingUp, 
  TrendingDown, 
  ShieldAlert, 
  Target, 
  DollarSign, 
  Sliders, 
  CheckCircle
} from 'lucide-react';

interface PaperTradeModalProps {
  opportunity: TradeOpportunity;
  onClose: () => void;
  onConfirm: (config: {
    symbol: string;
    type: 'LONG' | 'SHORT';
    amount: number;
    leverage: number;
    tp: number;
    sl: number;
    entryPrice: number;
    strategyUsed: string;
    aiScoreAtEntry: number;
  }) => void;
}

export const PaperTradeModal: React.FC<PaperTradeModalProps> = ({
  opportunity,
  onClose,
  onConfirm,
}) => {
  const initialType = opportunity.recommendation === 'SHORT' ? 'SHORT' : 'LONG';
  const [tradeType, setTradeType] = useState<'LONG' | 'SHORT'>(initialType);

  const calculateDefaultTp = (type: 'LONG' | 'SHORT') => {
    if (type === 'LONG') {
      return opportunity.target2 && opportunity.target2 > opportunity.currentPrice
        ? opportunity.target2
        : Math.round(opportunity.currentPrice * 1.08 * 100) / 100;
    } else {
      return opportunity.target2 && opportunity.target2 < opportunity.currentPrice
        ? opportunity.target2
        : Math.round(opportunity.currentPrice * 0.92 * 100) / 100;
    }
  };

  const calculateDefaultSl = (type: 'LONG' | 'SHORT') => {
    if (type === 'LONG') {
      return opportunity.stopLoss && opportunity.stopLoss < opportunity.currentPrice
        ? opportunity.stopLoss
        : Math.round(opportunity.currentPrice * 0.96 * 100) / 100;
    } else {
      return opportunity.stopLoss && opportunity.stopLoss > opportunity.currentPrice
        ? opportunity.stopLoss
        : Math.round(opportunity.currentPrice * 1.04 * 100) / 100;
    }
  };

  const [amount, setAmount] = useState<number>(1000);
  const [leverage, setLeverage] = useState<number>(5);
  const [tp, setTp] = useState<number>(calculateDefaultTp(initialType));
  const [sl, setSl] = useState<number>(calculateDefaultSl(initialType));

  const totalPositionSize = amount * leverage;
  
  // Calculate Risk / Reward
  const tpDiff = Math.abs(tp - opportunity.currentPrice);
  const slDiff = Math.abs(opportunity.currentPrice - sl);
  const riskReward = slDiff > 0 ? (tpDiff / slDiff).toFixed(2) : '1.00';

  // Projected Profit & Loss at TP/SL
  const projectedProfit = ((tpDiff / opportunity.currentPrice) * totalPositionSize).toFixed(2);
  const projectedLoss = ((slDiff / opportunity.currentPrice) * totalPositionSize).toFixed(2);

  const handleSelectDirection = (type: 'LONG' | 'SHORT') => {
    setTradeType(type);
    setTp(calculateDefaultTp(type));
    setSl(calculateDefaultSl(type));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({
      symbol: opportunity.symbol,
      type: tradeType,
      amount,
      leverage,
      tp,
      sl,
      entryPrice: opportunity.currentPrice,
      strategyUsed: opportunity.strategyName || 'AI Signals',
      aiScoreAtEntry: opportunity.confidenceScore || 85,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0F172A] border border-slate-700/80 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#0B1220] border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <Zap className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight flex items-center space-x-2 font-mono">
                <span>SIMULATE PAPER TRADE</span>
                <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {opportunity.symbol}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Execute virtual trade with live market price tracking
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Order Direction Selector */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleSelectDirection('LONG')}
              className={`py-3 px-4 rounded-xl border font-mono font-bold flex items-center justify-center space-x-2 transition-all ${
                tradeType === 'LONG'
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-lg shadow-emerald-500/10'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>LONG (BUY)</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectDirection('SHORT')}
              className={`py-3 px-4 rounded-xl border font-mono font-bold flex items-center justify-center space-x-2 transition-all ${
                tradeType === 'SHORT'
                  ? 'bg-red-500/20 border-red-500 text-red-400 shadow-lg shadow-red-500/10'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <TrendingDown className="w-4 h-4" />
              <span>SHORT (SELL)</span>
            </button>
          </div>

          {/* Current Entry Price Display */}
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between font-mono">
            <span className="text-xs text-slate-400">ENTRY MARK PRICE:</span>
            <span className="text-lg font-bold text-white">
              ${opportunity.currentPrice.toLocaleString()}
            </span>
          </div>

          {/* Position Amount (Margin) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label className="text-slate-300 font-semibold font-mono">MARGIN AMOUNT (USD):</label>
              <span className="text-slate-400 font-mono">Position Exposure: <strong className="text-emerald-400">${totalPositionSize.toLocaleString()}</strong></span>
            </div>
            <div className="relative">
              <DollarSign className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
              <input
                type="number"
                min="10"
                max="50000"
                value={amount}
                onChange={(e) => setAmount(Math.max(10, parseFloat(e.target.value) || 0))}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white font-mono focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              {[250, 500, 1000, 2500, 5000].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(val)}
                  className={`flex-1 py-1 rounded bg-slate-800/80 hover:bg-slate-700 text-[11px] font-mono transition-colors ${
                    amount === val ? 'text-blue-400 border border-blue-500/40' : 'text-slate-400'
                  }`}
                >
                  ${val}
                </button>
              ))}
            </div>
          </div>

          {/* Leverage Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label className="text-slate-300 font-semibold font-mono flex items-center space-x-1">
                <Sliders className="w-3.5 h-3.5 text-purple-400" />
                <span>LEVERAGE MULTIPLIER:</span>
              </label>
              <span className="text-purple-400 font-mono font-bold text-sm">{leverage}X</span>
            </div>
            <input
              type="range"
              min="1"
              max="50"
              value={leverage}
              onChange={(e) => setLeverage(parseInt(e.target.value))}
              className="w-full accent-purple-500 bg-slate-800 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between gap-1">
              {[1, 3, 5, 10, 20, 50].map((lev) => (
                <button
                  key={lev}
                  type="button"
                  onClick={() => setLeverage(lev)}
                  className={`px-2 py-1 rounded text-[10px] font-mono border transition-all ${
                    leverage === lev
                      ? 'bg-purple-500/20 text-purple-300 border-purple-500/50'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {lev}X
                </button>
              ))}
            </div>
          </div>

          {/* TP & SL Targets */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[11px] text-emerald-400 font-semibold font-mono flex items-center space-x-1">
                <Target className="w-3 h-3" />
                <span>TAKE PROFIT (TP):</span>
              </label>
              <input
                type="number"
                step="any"
                value={tp}
                onChange={(e) => setTp(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-emerald-400 font-mono focus:border-emerald-500 focus:outline-none"
              />
              <div className="text-[10px] text-slate-400 font-mono">
                Est Profit: <span className="text-emerald-400">+${projectedProfit}</span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-red-400 font-semibold font-mono flex items-center space-x-1">
                <ShieldAlert className="w-3 h-3" />
                <span>STOP LOSS (SL):</span>
              </label>
              <input
                type="number"
                step="any"
                value={sl}
                onChange={(e) => setSl(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-red-400 font-mono focus:border-red-500 focus:outline-none"
              />
              <div className="text-[10px] text-slate-400 font-mono">
                Est Risk: <span className="text-red-400">-${projectedLoss}</span>
              </div>
            </div>
          </div>

          {/* Trade Summary Bar */}
          <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400">RISK / REWARD RATIO:</span>
            <span className="text-amber-400 font-bold">1 : {riskReward}</span>
          </div>

          {/* Submit Action Button */}
          <button
            type="submit"
            className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 text-white font-bold font-mono rounded-xl shadow-lg shadow-blue-500/25 flex items-center justify-center space-x-2 transition-all transform active:scale-[0.99]"
          >
            <CheckCircle className="w-5 h-5" />
            <span>CONFIRM & PLACE PAPER TRADE</span>
          </button>
        </form>
      </div>
    </div>
  );
};
