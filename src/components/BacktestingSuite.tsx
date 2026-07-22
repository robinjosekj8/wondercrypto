import React, { useState, useEffect } from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';
import { Timeframe } from '../types/crypto';
import { runLiveBacktest, BacktestResultData, trainMLFromBacktest } from '../services/backtestEngine';
import { 
  Activity, 
  Play, 
  TrendingUp, 
  BarChart2, 
  Calendar,
  Layers,
  DollarSign,
  Zap,
  RefreshCw,
  Award
} from 'lucide-react';

export const BacktestingSuite: React.FC = () => {
  const [symbol, setSymbol] = useState('SOLUSDT');
  const [timeframe, setTimeframe] = useState<Timeframe>('15m');
  const [strategy, setStrategy] = useState('EMA Pullback & FVG Fill');
  const [candleCount, setCandleCount] = useState<number>(250);
  const [initialCapital, setInitialCapital] = useState<number>(10000);

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [result, setResult] = useState<BacktestResultData | null>(null);
  const [isOptimizing, setIsOptimizing] = useState<boolean>(false);
  const [optimizeMessage, setOptimizeMessage] = useState<string | null>(null);

  // Auto-run backtest on initial load and when symbol/timeframe changes
  const executeBacktest = async () => {
    setIsRunning(true);
    try {
      const data = await runLiveBacktest(symbol, timeframe, strategy, initialCapital, candleCount);
      setResult(data);
    } catch (e) {
      console.error('[Backtest] Execution error', e);
    } finally {
      setIsRunning(false);
    }
  };

  const handleOptimizeML = () => {
    if (!result || result.tradesLog.length === 0) return;
    setIsOptimizing(true);
    setOptimizeMessage(null);
    try {
      trainMLFromBacktest(result.tradesLog);
      setOptimizeMessage(`Successfully trained ML Ranking Engine on ${result.tradesLog.length} historical trades!`);
      setTimeout(() => setOptimizeMessage(null), 5000);
    } catch (e) {
      console.error(e);
      setOptimizeMessage('Failed to train ML Engine.');
    } finally {
      setIsOptimizing(false);
    }
  };

  useEffect(() => {
    executeBacktest();
  }, [symbol, timeframe, strategy]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Control Configuration Panel */}
      <div className="bloomberg-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
              <Activity className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2 font-sans">
                <span>LIVE STRATEGY BACKTESTING ENGINE</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono border border-emerald-500/30 flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>BINANCE LIVE OHLCV FEED</span>
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Execute real historical strategy simulations against live Binance candlestick data.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 font-mono text-xs">
            <span className="text-slate-400">Backtest Period:</span>
            <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-200 border border-slate-700 font-bold">
              Last {candleCount} Candles ({timeframe})
            </span>
          </div>
        </div>

        {/* Form Inputs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs font-mono">
          <div>
            <label className="text-[11px] text-slate-400 font-semibold mb-1 block">TARGET PAIR</label>
            <select
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="w-full bg-[#0B1220] border border-slate-700 rounded-xl px-3 py-2.5 text-white font-bold focus:border-blue-500 focus:outline-none"
            >
              <option value="BTCUSDT">BTCUSDT (Bitcoin)</option>
              <option value="ETHUSDT">ETHUSDT (Ethereum)</option>
              <option value="SOLUSDT">SOLUSDT (Solana)</option>
              <option value="AVAXUSDT">AVAXUSDT (Avalanche)</option>
              <option value="NEARUSDT">NEARUSDT (NEAR Protocol)</option>
              <option value="BNBUSDT">BNBUSDT (BNB)</option>
              <option value="DOGEUSDT">DOGEUSDT (Dogecoin)</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] text-slate-400 font-semibold mb-1 block">TIMEFRAME</label>
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as Timeframe)}
              className="w-full bg-[#0B1220] border border-slate-700 rounded-xl px-3 py-2.5 text-white font-bold focus:border-blue-500 focus:outline-none"
            >
              <option value="5m">5 Minute (Intraday Scalp)</option>
              <option value="15m">15 Minute (Swing Day Trade)</option>
              <option value="1H">1 Hour (Macro Swing)</option>
              <option value="4H">4 Hour (Position Trend)</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] text-slate-400 font-semibold mb-1 block">STRATEGY ALGORITHM</label>
            <select
              value={strategy}
              onChange={(e) => setStrategy(e.target.value)}
              className="w-full bg-[#0B1220] border border-slate-700 rounded-xl px-3 py-2.5 text-white font-bold focus:border-blue-500 focus:outline-none"
            >
              <option value="EMA Pullback & FVG Fill">EMA Pullback & FVG Fill</option>
              <option value="VWAP Institutional Bounce">VWAP Institutional Bounce</option>
              <option value="Smart Money Concepts (SMC)">Smart Money Concepts (SMC)</option>
              <option value="Liquidity Sweep Reversal">Liquidity Sweep Reversal</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] text-slate-400 font-semibold mb-1 block">HISTORICAL CANDLES</label>
            <select
              value={candleCount}
              onChange={(e) => setCandleCount(parseInt(e.target.value))}
              className="w-full bg-[#0B1220] border border-slate-700 rounded-xl px-3 py-2.5 text-white font-bold focus:border-blue-500 focus:outline-none"
            >
              <option value={100}>100 Candles (~25 Hours)</option>
              <option value={250}>250 Candles (~3 Days)</option>
              <option value={500}>500 Candles (~6 Days)</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={executeBacktest}
              disabled={isRunning}
              className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-lg shadow-blue-600/20 active:scale-95 disabled:opacity-50"
            >
              <Play className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
              <span>{isRunning ? 'Running Live Simulation...' : 'Execute Live Backtest'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Backtest Performance Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 font-mono">
        <div className="bloomberg-card p-4 text-center">
          <div className="text-[10px] text-slate-400 font-semibold">NET PROFIT</div>
          <div className={`text-xl font-extrabold mt-1 ${result && result.netProfitPct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {result ? `${result.netProfitPct >= 0 ? '+' : ''}${result.netProfitPct}%` : '...'}
          </div>
        </div>

        <div className="bloomberg-card p-4 text-center">
          <div className="text-[10px] text-slate-400 font-semibold">WIN RATE</div>
          <div className="text-xl font-extrabold text-emerald-400 mt-1">
            {result ? `${result.winRatePct}%` : '...'}
          </div>
        </div>

        <div className="bloomberg-card p-4 text-center">
          <div className="text-[10px] text-slate-400 font-semibold">PROFIT FACTOR</div>
          <div className="text-xl font-extrabold text-amber-400 mt-1">
            {result ? result.profitFactor : '...'}
          </div>
        </div>

        <div className="bloomberg-card p-4 text-center">
          <div className="text-[10px] text-slate-400 font-semibold">MAX DRAWDOWN</div>
          <div className="text-xl font-extrabold text-red-400 mt-1">
            {result ? `-${result.maxDrawdownPct}%` : '...'}
          </div>
        </div>

        <div className="bloomberg-card p-4 text-center col-span-2 md:col-span-1">
          <div className="text-[10px] text-slate-400 font-semibold">TOTAL TRADES</div>
          <div className="text-xl font-extrabold text-white mt-1">
            {result ? `${result.totalTrades} Trades` : '...'}
          </div>
        </div>
      </div>

      {/* Equity Curve Chart */}
      <div className="bloomberg-card p-5">
        <div className="flex items-center justify-between mb-4 font-mono">
          <h3 className="text-sm font-bold text-slate-300 flex items-center space-x-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span>REAL CUMULATIVE EQUITY CURVE ($10,000 INITIAL CAPITAL)</span>
          </h3>
          {result && (
            <div className="text-xs text-slate-400">
              Final Equity: <strong className="text-emerald-400">${result.finalEquity.toLocaleString()}</strong>
            </div>
          )}
        </div>

        <div className="h-[280px] w-full">
          {result && result.equityCurve.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={result.equityCurve} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22C55E" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22C55E" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="date" stroke="#64748B" fontSize={11} />
                <YAxis domain={['auto', 'auto']} stroke="#64748B" fontSize={11} orientation="right" tickFormatter={(val) => `$${val.toLocaleString()}`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0B1220', borderColor: '#334155', borderRadius: '8px', color: '#F8FAFC' }}
                  formatter={(val: any) => [`$${val.toLocaleString()}`, 'Portfolio Value']}
                />
                <Area type="monotone" dataKey="equity" stroke="#22C55E" strokeWidth={2.5} fill="url(#equityGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-500 text-xs font-mono">
              Running live simulation against Binance OHLCV candles...
            </div>
          )}
        </div>
      </div>

      {/* Executed Trade Log Table */}
      <div className="bloomberg-card p-5">
        <div className="flex items-center justify-between mb-3 font-mono">
          <h3 className="text-sm font-bold text-slate-300">HISTORICAL LIVE TRADE EXECUTIONS</h3>
          <div className="flex items-center space-x-4">
            {result && result.tradesLog.length > 0 && (
              <button
                onClick={handleOptimizeML}
                disabled={isOptimizing}
                className="px-3 py-1.5 bg-purple-600/20 hover:bg-purple-600/40 text-purple-400 border border-purple-500/30 rounded font-bold text-[10px] flex items-center space-x-1.5 transition-colors shadow-sm"
              >
                <Zap className="w-3 h-3" />
                <span>{isOptimizing ? 'Optimizing...' : 'Optimize AI Weights (ML)'}</span>
              </button>
            )}
            {result && (
              <span className="text-xs text-slate-400">
                Wins: <strong className="text-emerald-400">{result.winningTradesCount}</strong> | Losses: <strong className="text-red-400">{result.losingTradesCount}</strong>
              </span>
            )}
          </div>
        </div>

        {optimizeMessage && (
          <div className="mb-3 p-2 rounded bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-mono font-bold flex items-center justify-center">
            <Award className="w-4 h-4 mr-2" />
            {optimizeMessage}
          </div>
        )}

        {!result || result.tradesLog.length === 0 ? (
          <div className="bg-[#0B1220] p-8 rounded-xl border border-slate-800 text-center font-mono text-xs text-slate-400">
            {isRunning ? 'Calculating strategy signals on live candle data...' : 'No historical trades generated for this strategy configuration. Try adjusting timeframe or coin pair!'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#0B1220] text-slate-400 font-mono text-[11px] border-b border-slate-800">
                  <th className="py-2.5 px-3">DATE / TIME</th>
                  <th className="py-2.5 px-3">DIRECTION</th>
                  <th className="py-2.5 px-3">ENTRY PRICE</th>
                  <th className="py-2.5 px-3">EXIT PRICE</th>
                  <th className="py-2.5 px-3">PNL %</th>
                  <th className="py-2.5 px-3">PNL ($)</th>
                  <th className="py-2.5 px-3">OUTCOME</th>
                  <th className="py-2.5 px-3 text-right">HOLDING TIME</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono">
                {result.tradesLog.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 text-slate-300">{t.date}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${t.type === 'LONG' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                        {t.type}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-200">${t.entry.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-slate-200">${t.exit.toLocaleString()}</td>
                    <td className={`py-2.5 px-3 font-bold ${t.pnlPct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {t.pnlPct >= 0 ? '+' : ''}{t.pnlPct}%
                    </td>
                    <td className={`py-2.5 px-3 font-bold ${t.pnlUsd >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {t.pnlUsd >= 0 ? '+' : ''}${t.pnlUsd.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${t.result === 'WIN' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                        {t.result}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-400">{t.holding}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
