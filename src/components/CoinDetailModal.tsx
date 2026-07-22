import React, { useState } from 'react';
import { TradeOpportunity, Timeframe } from '../types/crypto';
import { TradingViewChart } from './TradingViewChart';
import { coinSwitchService, CoinSwitchOrderResponse } from '../services/coinswitchApi';
import { 
  X, 
  Sparkles, 
  ArrowUpRight, 
  ArrowDownRight, 
  Target, 
  ShieldAlert, 
  Scale, 
  Clock, 
  DollarSign, 
  Percent, 
  CheckCircle2, 
  Info,
  TrendingUp,
  BarChart2,
  Flame,
  Zap,
  Send,
  Loader2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';

interface CoinDetailModalProps {
  opportunity: TradeOpportunity;
  onClose: () => void;
  onExecutePaperTrade: (opp: TradeOpportunity) => void;
}

export const CoinDetailModal: React.FC<CoinDetailModalProps> = ({
  opportunity,
  onClose,
  onExecutePaperTrade,
}) => {
  const [timeframe, setTimeframe] = useState<Timeframe>(opportunity.timeframe || '15m');
  const isLong = opportunity.recommendation === 'LONG';
  const breakdown = opportunity.aiBreakdown;

  // CoinSwitch Order Dialog State
  const [showOrderDialog, setShowOrderDialog] = useState(false);
  const [orderSide, setOrderSide] = useState<'BUY' | 'SELL'>(isLong ? 'BUY' : 'SELL');
  const [orderType, setOrderType] = useState<'LIMIT' | 'MARKET'>('LIMIT');
  const [orderPrice, setOrderPrice] = useState<number>(opportunity.entryPrice);
  const [orderQuantity, setOrderQuantity] = useState<number>(
    Math.round((500 / opportunity.entryPrice) * 1000) / 1000 || 0.01
  );
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderResult, setOrderResult] = useState<CoinSwitchOrderResponse | null>(null);

  const handlePlaceCoinSwitchOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPlacingOrder(true);
    setOrderResult(null);

    const res = await coinSwitchService.placeOrder({
      symbol: opportunity.symbol,
      side: orderSide,
      type: orderType,
      price: orderPrice,
      quantity: orderQuantity,
    });

    setIsPlacingOrder(false);
    setOrderResult(res);
  };

  const handleSwitchToDemoMode = () => {
    localStorage.removeItem('coinswitch_creds');
    setOrderResult({
      success: true,
      orderId: `DEMO-${Math.floor(100000 + Math.random() * 900000)}`,
      status: 'EXECUTED',
      message: 'Switched to Demo Mode! Order submitted successfully in simulated execution.',
      timestamp: new Date().toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="bg-[#0B1220] border border-slate-700/80 rounded-2xl w-full max-w-6xl max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col my-auto">
        
        {/* Modal Header */}
        <div className="sticky top-0 z-20 bg-[#151E2D] px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-2xl font-bold text-white shadow">
              {opportunity.icon}
            </div>

            <div>
              <div className="flex items-center space-x-3">
                <h2 className="text-xl font-extrabold text-white tracking-wide font-sans">
                  {opportunity.coinName}
                </h2>
                <span className="text-sm font-mono text-slate-400 font-bold">{opportunity.symbol}</span>
                
                <span className={`px-3 py-1 rounded-md text-xs font-mono font-bold flex items-center space-x-1 ${
                  isLong ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'bg-red-500/20 text-red-400 border border-red-500/40'
                }`}>
                  {isLong ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                  <span>RECOMMENDATION: {opportunity.recommendation}</span>
                </span>
              </div>

              <div className="flex items-center space-x-4 mt-1 text-xs text-slate-400 font-mono">
                <span>Current Price: <strong className="text-white">${opportunity.currentPrice.toLocaleString()}</strong></span>
                <span className={opportunity.change24h >= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                  24h: {opportunity.change24h >= 0 ? '+' : ''}{opportunity.change24h}%
                </span>
                <span>Strategy: <strong className="text-blue-400">{opportunity.strategyName}</strong></span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowOrderDialog(!showOrderDialog)}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-lg font-bold text-xs flex items-center space-x-2 shadow-lg shadow-blue-600/20 transition-transform active:scale-95 border border-blue-400/30"
            >
              <Send className="w-4 h-4 text-emerald-300" />
              <span>Place Order on CoinSwitch</span>
            </button>

            <button
              onClick={() => onExecutePaperTrade(opportunity)}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg font-semibold text-xs flex items-center space-x-2 transition-colors"
            >
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Simulate Paper Trade</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* CoinSwitch Order Execution Modal / Dialog */}
        {showOrderDialog && (
          <div className="bg-[#151E2D] p-5 border-b border-blue-500/40 animate-fade-in space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-white font-bold text-sm font-sans">
                <Send className="w-4 h-4 text-blue-400" />
                <span>COINSWITCH PRO ORDER EXECUTION PROTOCOL</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 font-mono border border-blue-500/30">
                  {coinSwitchService.hasCredentials() ? 'LINKED API KEY' : 'DEMO EXECUTION MODE'}
                </span>
              </div>
              <button
                onClick={() => setShowOrderDialog(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
            </div>

            <form onSubmit={handlePlaceCoinSwitchOrder} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
              <div>
                <label className="text-[11px] text-slate-400 font-semibold mb-1 block">ORDER SIDE</label>
                <select
                  value={orderSide}
                  onChange={(e) => setOrderSide(e.target.value as any)}
                  className={`w-full bg-[#0B1220] border rounded-lg px-3 py-2 font-mono font-bold ${
                    orderSide === 'BUY' ? 'border-emerald-500/50 text-emerald-400' : 'border-red-500/50 text-red-400'
                  }`}
                >
                  <option value="BUY">BUY / LONG</option>
                  <option value="SELL">SELL / SHORT</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-semibold mb-1 block">ORDER TYPE</label>
                <select
                  value={orderType}
                  onChange={(e) => setOrderType(e.target.value as any)}
                  className="w-full bg-[#0B1220] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                >
                  <option value="LIMIT">LIMIT ORDER</option>
                  <option value="MARKET">MARKET ORDER</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-semibold mb-1 block">PRICE ($ USD)</label>
                <input
                  type="number"
                  step="any"
                  value={orderPrice}
                  onChange={(e) => setOrderPrice(Number(e.target.value))}
                  disabled={orderType === 'MARKET'}
                  className="w-full bg-[#0B1220] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-semibold mb-1 block">QUANTITY</label>
                <input
                  type="number"
                  step="any"
                  value={orderQuantity}
                  onChange={(e) => setOrderQuantity(Number(e.target.value))}
                  className="w-full bg-[#0B1220] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={isPlacingOrder}
                  className={`w-full py-2 rounded-lg font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-md active:scale-95 ${
                    orderSide === 'BUY'
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-red-600 hover:bg-red-500 text-white'
                  }`}
                >
                  {isPlacingOrder ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Signing HMAC...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Order</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Order Result Banner */}
            {orderResult && (
              <div className={`p-4 rounded-xl border text-xs font-mono space-y-2 ${
                orderResult.success ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}>
                <div className="flex items-start space-x-2">
                  {orderResult.success ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />}
                  <div>
                    <div className="font-bold text-sm">{orderResult.message}</div>
                    {orderResult.orderId && (
                      <div className="text-[11px] opacity-80 mt-1">
                        Order ID: <strong>{orderResult.orderId}</strong> • Status: {orderResult.status} • Time: {orderResult.timestamp}
                      </div>
                    )}
                  </div>
                </div>

                {/* Quick Action when 403 Forbidden happens */}
                {orderResult.errorCode === 403 && (
                  <div className="pt-2 border-t border-red-500/20 flex items-center justify-between">
                    <span className="text-[11px] text-slate-300 font-sans">
                      Want to test paper trading while your IP Whitelist is updated in CoinSwitch?
                    </span>
                    <button
                      onClick={handleSwitchToDemoMode}
                      className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded text-xs transition-colors flex items-center space-x-1"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Switch to Demo Mode</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Main Content Body */}
        <div className="p-6 space-y-6">
          
          {/* Top Row: Interactive Trading Chart */}
          <div className="w-full">
            <TradingViewChart
              symbol={opportunity.symbol}
              candles={opportunity.candles || []}
              timeframe={timeframe}
              onTimeframeChange={setTimeframe}
              indicators={opportunity.indicators!}
              opportunity={opportunity}
            />
          </div>

          {/* Middle Row: Trade Details Cards Grid */}
          <div>
            <h3 className="text-sm font-bold text-slate-300 mb-3 flex items-center space-x-2 font-mono">
              <Target className="w-4 h-4 text-blue-400" />
              <span>TRADE EXECUTION PARAMETERS</span>
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              <div className="bloomberg-card p-3">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Entry Price</div>
                <div className="text-base font-extrabold font-mono text-blue-400 mt-1">
                  ${opportunity.entryPrice.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">Optimal Limit / Market</div>
              </div>

              <div className="bloomberg-card p-3">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Target 1 (Scalp)</div>
                <div className="text-base font-extrabold font-mono text-emerald-400 mt-1">
                  ${opportunity.target1.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">30% Position Exit</div>
              </div>

              <div className="bloomberg-card p-3">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Target 2 (Main)</div>
                <div className="text-base font-extrabold font-mono text-emerald-400 mt-1">
                  ${opportunity.target2.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">50% Position Exit</div>
              </div>

              <div className="bloomberg-card p-3">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Target 3 (Runner)</div>
                <div className="text-base font-extrabold font-mono text-emerald-400 mt-1">
                  ${opportunity.target3.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">20% Runner Target</div>
              </div>

              <div className="bloomberg-card p-3 border-red-500/30 bg-red-500/5">
                <div className="text-[10px] text-red-400 font-semibold uppercase">Stop Loss</div>
                <div className="text-base font-extrabold font-mono text-red-400 mt-1">
                  ${opportunity.stopLoss.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">Invalidation Point</div>
              </div>

              <div className="bloomberg-card p-3">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Risk : Reward</div>
                <div className="text-base font-extrabold font-mono text-amber-400 mt-1">
                  1 : {opportunity.riskRewardRatio}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">Positive Expectancy</div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
              <div className="bg-[#151E2D] p-3 rounded-lg border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold">SUGGESTED POSITION SIZE</div>
                  <div className="text-sm font-bold font-mono text-white">{opportunity.suggestedPositionSizePct}% of Capital</div>
                </div>
                <Percent className="w-5 h-5 text-blue-400" />
              </div>

              <div className="bg-[#151E2D] p-3 rounded-lg border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold">MAXIMUM ACCOUNT RISK</div>
                  <div className="text-sm font-bold font-mono text-red-400">{opportunity.maxRiskPct}% Portfolio Risk</div>
                </div>
                <ShieldAlert className="w-5 h-5 text-red-400" />
              </div>

              <div className="bg-[#151E2D] p-3 rounded-lg border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold">ESTIMATED HOLDING TIME</div>
                  <div className="text-sm font-bold font-mono text-slate-200">{opportunity.expectedHoldingTime}</div>
                </div>
                <Clock className="w-5 h-5 text-amber-400" />
              </div>

              <div className="bg-[#151E2D] p-3 rounded-lg border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold">EXPECTED PROFIT TARGET</div>
                  <div className="text-sm font-bold font-mono text-emerald-400">+{opportunity.expectedProfitPct}% Net Gain</div>
                </div>
                <DollarSign className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
          </div>

          {/* Bottom Row: Granular AI Explanation Matrix */}
          <div className="bg-[#151E2D] border border-blue-500/30 rounded-xl p-5 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>

            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white font-sans flex items-center space-x-2">
                    <span>AI REASONING & TECHNICAL EXPLANATION</span>
                    <span className="text-xs px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded font-mono border border-blue-500/30">
                      ML SCORE: {opportunity.aiBreakdown?.mlTotalScore ?? opportunity.confidenceScore}% | RAW: {opportunity.aiBreakdown?.rawTotalScore ?? opportunity.confidenceScore}% ({opportunity.starRating})
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Transparent 11-factor technical breakdown detailing why this setup was flagged.
                  </p>
                </div>
              </div>
            </div>

            {/* Plain English Bullets Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
              {breakdown.plainEnglishExplanation.map((explanation, i) => (
                <div 
                  key={i} 
                  className="bg-[#0B1220] p-3 rounded-lg border border-slate-800/90 flex items-start space-x-3"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="text-xs text-slate-200 leading-relaxed font-sans">
                    {explanation}
                  </span>
                </div>
              ))}
            </div>

            {/* 11-Factor Score Bar Breakdown */}
            <h4 className="text-xs font-bold text-slate-400 font-mono uppercase mb-3">
              Factor-by-Factor Weighting Matrix:
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {Object.entries(breakdown.factors).map(([key, factor]) => {
                const pct = Math.round((factor.score / factor.maxPoints) * 100);
                return (
                  <div key={key} className="bg-[#0B1220] p-2.5 rounded-lg border border-slate-800">
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-slate-300 font-semibold truncate">{factor.name}</span>
                      <span className="font-mono text-emerald-400 font-bold">
                        {factor.score}/{factor.maxPoints} pts
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-emerald-400 h-full rounded-full" 
                        style={{ width: `${pct}%` }} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
