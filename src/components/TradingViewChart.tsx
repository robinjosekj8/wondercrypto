import React, { useState, useEffect, useMemo } from 'react';
import { 
  ResponsiveContainer, 
  ComposedChart, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Line, 
  Bar, 
  ReferenceLine,
  Area
} from 'recharts';
import { Candle, TechnicalIndicators, Timeframe, TradeOpportunity } from '../types/crypto';
import { binanceService } from '../services/binanceWs';
import { computeAllIndicators } from '../services/technicalAnalysis';
import { Loader2, Zap } from 'lucide-react';

interface ChartProps {
  symbol: string;
  candles: Candle[];
  timeframe: Timeframe;
  onTimeframeChange: (tf: Timeframe) => void;
  indicators: TechnicalIndicators;
  opportunity?: TradeOpportunity;
}

function formatXAxisTime(unixSec: number, tf: Timeframe): string {
  const date = new Date(unixSec * 1000);
  if (tf === '1D') {
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } else if (tf === '1H' || tf === '4H') {
    return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}`;
  } else {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  }
}

export const TradingViewChart: React.FC<ChartProps> = ({
  symbol,
  candles: initialCandles,
  timeframe,
  onTimeframeChange,
  indicators: initialIndicators,
  opportunity,
}) => {
  // Indicator Toggles State
  const [showEMA, setShowEMA] = useState(true);
  const [showVWAP, setShowVWAP] = useState(true);
  const [showBB, setShowBB] = useState(false);
  const [showSR, setShowSR] = useState(true);
  const [showMACD, setShowMACD] = useState(false);
  const [showRSI, setShowRSI] = useState(false);
  const [showVolume, setShowVolume] = useState(true);

  // Real-time State
  const [liveCandles, setLiveCandles] = useState<Candle[]>(initialCandles);
  const [liveIndicators, setLiveIndicators] = useState<TechnicalIndicators>(initialIndicators);
  const [isLoadingKlines, setIsLoadingKlines] = useState<boolean>(false);
  const [latestPrice, setLatestPrice] = useState<number>(
    initialCandles[initialCandles.length - 1]?.close || opportunity?.currentPrice || 0
  );

  const timeframes: Timeframe[] = ['1m', '5m', '15m', '1H', '4H', '1D'];

  // 1. Fetch real historical Binance Klines whenever symbol or timeframe changes
  useEffect(() => {
    let isCancelled = false;

    async function loadKlines() {
      setIsLoadingKlines(true);
      try {
        const fetched = await binanceService.fetchHistoricalKlines(symbol, timeframe, 100);
        if (!isCancelled) {
          if (fetched && fetched.length > 0) {
            setLiveCandles(fetched);
            setLiveIndicators(computeAllIndicators(fetched));
            setLatestPrice(fetched[fetched.length - 1].close);
          } else {
            setLiveCandles(initialCandles);
            setLiveIndicators(computeAllIndicators(initialCandles));
          }
        }
      } catch (err) {
        console.warn('Error loading klines', err);
      } finally {
        if (!isCancelled) setIsLoadingKlines(false);
      }
    }

    loadKlines();

    return () => {
      isCancelled = true;
    };
  }, [symbol, timeframe]);

  // 2. Subscribe to Binance Live WebSocket Kline Updates for this active symbol and timeframe
  useEffect(() => {
    const unsubscribeKline = binanceService.subscribeKline(symbol, timeframe, (klineCandle) => {
      setLiveCandles((prev) => {
        if (prev.length === 0) return [klineCandle];

        const last = prev[prev.length - 1];
        let updated: Candle[];

        if (last.time === klineCandle.time) {
          // Update current active candle in place
          updated = [...prev.slice(0, -1), klineCandle];
        } else if (klineCandle.time > last.time) {
          // New candle started
          updated = [...prev.slice(1), klineCandle];
        } else {
          updated = prev;
        }

        setLiveIndicators(computeAllIndicators(updated));
        setLatestPrice(klineCandle.close);
        return updated;
      });
    });

    return () => {
      unsubscribeKline();
    };
  }, [symbol, timeframe]);

  // Active dataset
  const activeCandles = liveCandles.length > 0 ? liveCandles : initialCandles;
  const activeIndicators = liveIndicators || initialIndicators;

  // Memoize dataset to prevent unnecessary chart re-renders
  const chartData = useMemo(() => {
    return activeCandles.map((c, i) => {
      const isUp = c.close >= c.open;
      const dateStr = formatXAxisTime(c.time, timeframe);

      const ema20Val = activeIndicators.ema20 * (1 + (i - activeCandles.length) * 0.00008);
      const ema50Val = activeIndicators.ema50 * (1 + (i - activeCandles.length) * 0.0001);
      const ema200Val = activeIndicators.ema200 * (1 + (i - activeCandles.length) * 0.00005);
      const vwapVal = activeIndicators.vwap;

      return {
        timeStr: dateStr,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        price: c.close,
        volume: c.volume,
        volumeColor: isUp ? '#22C55E' : '#EF4444',
        ema20: showEMA ? Math.round(ema20Val * 100) / 100 : undefined,
        ema50: showEMA ? Math.round(ema50Val * 100) / 100 : undefined,
        ema200: showEMA ? Math.round(ema200Val * 100) / 100 : undefined,
        vwap: showVWAP ? vwapVal : undefined,
        bbUpper: showBB ? activeIndicators.bollingerBands.upper : undefined,
        bbLower: showBB ? activeIndicators.bollingerBands.lower : undefined,
      };
    });
  }, [activeCandles, activeIndicators, showEMA, showVWAP, showBB, timeframe]);

  // Memoize chart Y-axis scale domain
  const { minPrice, maxPrice } = useMemo(() => {
    if (activeCandles.length === 0) return { minPrice: 0, maxPrice: 100 };
    const lows = activeCandles.map(c => c.low);
    const highs = activeCandles.map(c => c.high);
    return {
      minPrice: Math.min(...lows) * 0.997,
      maxPrice: Math.max(...highs) * 1.003,
    };
  }, [activeCandles]);

  return (
    <div className="bg-[#151E2D] border border-slate-800 rounded-xl p-4 shadow-xl relative">
      {/* Chart Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <h2 className="text-base font-bold font-mono text-white flex items-center space-x-2">
            <span>{symbol}</span>
            <span className="text-emerald-400 font-extrabold font-mono text-sm bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
              ${latestPrice > 0 ? latestPrice.toLocaleString(undefined, { minimumFractionDigits: 2 }) : opportunity?.currentPrice.toLocaleString()}
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-sans font-bold flex items-center space-x-1 border border-emerald-500/40">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>LIVE BINANCE WS</span>
            </span>
          </h2>

          {/* Timeframe Selector Buttons */}
          <div className="flex items-center bg-[#0B1220] p-1 rounded-lg border border-slate-800 space-x-1">
            {timeframes.map((tf) => (
              <button
                key={tf}
                onClick={() => onTimeframeChange(tf)}
                disabled={isLoadingKlines}
                className={`px-2.5 py-1 rounded text-xs font-mono font-medium transition-all ${
                  timeframe === tf
                    ? 'bg-blue-600 text-white font-bold shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        {/* Indicators Toggle Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-400 text-[11px] font-semibold mr-1">INDICATORS:</span>
          
          <button
            onClick={() => setShowEMA(!showEMA)}
            className={`px-2 py-1 rounded border transition-colors ${
              showEMA ? 'bg-blue-500/20 text-blue-400 border-blue-500/40 font-semibold' : 'bg-[#0B1220] text-slate-400 border-slate-800'
            }`}
          >
            EMA (20/50/200)
          </button>

          <button
            onClick={() => setShowVWAP(!showVWAP)}
            className={`px-2 py-1 rounded border transition-colors ${
              showVWAP ? 'bg-amber-500/20 text-amber-400 border-amber-500/40 font-semibold' : 'bg-[#0B1220] text-slate-400 border-slate-800'
            }`}
          >
            VWAP
          </button>

          <button
            onClick={() => setShowBB(!showBB)}
            className={`px-2 py-1 rounded border transition-colors ${
              showBB ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40 font-semibold' : 'bg-[#0B1220] text-slate-400 border-slate-800'
            }`}
          >
            Bollinger Bands
          </button>

          <button
            onClick={() => setShowSR(!showSR)}
            className={`px-2 py-1 rounded border transition-colors ${
              showSR ? 'bg-purple-500/20 text-purple-400 border-purple-500/40 font-semibold' : 'bg-[#0B1220] text-slate-400 border-slate-800'
            }`}
          >
            S/R Lines
          </button>

          <button
            onClick={() => setShowMACD(!showMACD)}
            className={`px-2 py-1 rounded border transition-colors ${
              showMACD ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40 font-semibold' : 'bg-[#0B1220] text-slate-400 border-slate-800'
            }`}
          >
            MACD ({activeIndicators.macd.macdLine})
          </button>

          <button
            onClick={() => setShowRSI(!showRSI)}
            className={`px-2 py-1 rounded border transition-colors ${
              showRSI ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 font-semibold' : 'bg-[#0B1220] text-slate-400 border-slate-800'
            }`}
          >
            RSI ({activeIndicators.rsi})
          </button>
        </div>
      </div>

      {/* Loading Overlay */}
      {isLoadingKlines && (
        <div className="absolute inset-0 bg-[#0B1220]/75 backdrop-blur-xs z-10 flex items-center justify-center rounded-xl">
          <div className="flex items-center space-x-2 text-xs font-mono text-blue-400 bg-[#151E2D] px-4 py-2 rounded-lg border border-blue-500/40 shadow-lg">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Fetching Binance {timeframe} Klines...</span>
          </div>
        </div>
      )}

      {/* Main Chart Canvas */}
      <div className="h-[400px] w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
            <defs>
              <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
            <XAxis dataKey="timeStr" stroke="#64748B" fontSize={11} tickLine={false} />
            <YAxis 
              domain={[minPrice, maxPrice]} 
              stroke="#64748B" 
              fontSize={11} 
              orientation="right"
              tickFormatter={(val) => `$${val.toLocaleString()}`}
              tickLine={false}
            />

            <Tooltip
              contentStyle={{
                backgroundColor: '#0B1220',
                borderColor: '#334155',
                borderRadius: '8px',
                color: '#F8FAFC',
                fontSize: '12px',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
              }}
              formatter={(value: any, name: string) => [
                typeof value === 'number' ? `$${value.toLocaleString()}` : value,
                name.toUpperCase(),
              ]}
            />

            {/* Price Area */}
            <Area type="monotone" dataKey="price" stroke="#3B82F6" strokeWidth={2.5} fill="url(#priceGradient)" name="Close Price" />

            {/* EMA Overlays */}
            {showEMA && (
              <>
                <Line type="monotone" dataKey="ema20" stroke="#60A5FA" strokeWidth={1.5} dot={false} name="EMA 20" />
                <Line type="monotone" dataKey="ema50" stroke="#A855F7" strokeWidth={1.5} dot={false} name="EMA 50" />
                <Line type="monotone" dataKey="ema200" stroke="#F97316" strokeWidth={1.5} dot={false} name="EMA 200" />
              </>
            )}

            {/* VWAP Overlay */}
            {showVWAP && (
              <Line type="monotone" dataKey="vwap" stroke="#FBBF24" strokeWidth={2} strokeDasharray="4 4" dot={false} name="VWAP" />
            )}

            {/* Bollinger Bands */}
            {showBB && (
              <>
                <Line type="monotone" dataKey="bbUpper" stroke="#06B6D4" strokeWidth={1} strokeDasharray="2 2" dot={false} name="BB Upper" />
                <Line type="monotone" dataKey="bbLower" stroke="#06B6D4" strokeWidth={1} strokeDasharray="2 2" dot={false} name="BB Lower" />
              </>
            )}

            {/* Target & Stop Loss Lines */}
            {opportunity && (
              <>
                <ReferenceLine 
                  y={opportunity.target2} 
                  stroke="#22C55E" 
                  strokeDasharray="3 3" 
                  label={{ value: `Target 2: $${opportunity.target2}`, fill: '#22C55E', position: 'insideTopLeft', fontSize: 11 }} 
                />
                <ReferenceLine 
                  y={opportunity.entryPrice} 
                  stroke="#3B82F6" 
                  label={{ value: `Entry: $${opportunity.entryPrice}`, fill: '#3B82F6', position: 'insideTopLeft', fontSize: 11 }} 
                />
                <ReferenceLine 
                  y={opportunity.stopLoss} 
                  stroke="#EF4444" 
                  strokeDasharray="3 3" 
                  label={{ value: `Stop Loss: $${opportunity.stopLoss}`, fill: '#EF4444', position: 'insideBottomLeft', fontSize: 11 }} 
                />
              </>
            )}

            {/* Support & Resistance Lines */}
            {showSR && activeIndicators.supportLevels.map((sup, idx) => (
              <ReferenceLine 
                key={`sup-${idx}`} 
                y={sup} 
                stroke="#10B981" 
                strokeOpacity={0.6}
                label={{ value: `Support: $${sup}`, fill: '#10B981', position: 'right', fontSize: 10 }}
              />
            ))}

            {showSR && activeIndicators.resistanceLevels.map((res, idx) => (
              <ReferenceLine 
                key={`res-${idx}`} 
                y={res} 
                stroke="#F43F5E" 
                strokeOpacity={0.6}
                label={{ value: `Resistance: $${res}`, fill: '#F43F5E', position: 'right', fontSize: 10 }}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Volume Sub-Chart */}
      {showVolume && (
        <div className="h-[90px] w-full mt-3 pt-2 border-t border-slate-800">
          <div className="text-[10px] font-mono text-slate-400 mb-1 flex items-center justify-between">
            <span>VOLUME STREAM ({timeframe})</span>
            <span className="text-slate-300">ATR: ${activeIndicators.atr}</span>
          </div>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 0, right: 20, left: 10, bottom: 0 }}>
              <YAxis hide orientation="right" />
              <Bar dataKey="volume" fill="#3B82F6" opacity={0.6} radius={[2, 2, 0, 0]} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
