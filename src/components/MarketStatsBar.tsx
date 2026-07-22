import React from 'react';
import { MarketOverview } from '../types/crypto';
import { TrendingUp, TrendingDown, ShieldAlert, BarChart3, Activity, Gauge } from 'lucide-react';

interface MarketStatsBarProps {
  marketOverview: MarketOverview;
  onSelectCoin: (symbol: string) => void;
}

export const MarketStatsBar: React.FC<MarketStatsBarProps> = ({ marketOverview, onSelectCoin }) => {
  const fg = marketOverview.fearAndGreedIndex;
  
  // Color calculation for Fear & Greed
  let fgColor = 'text-emerald-400';
  let fgBg = 'bg-emerald-500/10 border-emerald-500/30';
  if (fg.value < 25) {
    fgColor = 'text-red-400';
    fgBg = 'bg-red-500/10 border-red-500/30';
  } else if (fg.value < 45) {
    fgColor = 'text-amber-400';
    fgBg = 'bg-amber-500/10 border-amber-500/30';
  } else if (fg.value < 60) {
    fgColor = 'text-blue-400';
    fgBg = 'bg-blue-500/10 border-blue-500/30';
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* 1. Fear & Greed Index */}
      <div className="bloomberg-card p-4 relative overflow-hidden flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 flex items-center space-x-1.5">
            <Gauge className="w-4 h-4 text-blue-400" />
            <span>FEAR & GREED INDEX</span>
          </span>
          <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${fgBg} ${fgColor}`}>
            {fg.classification}
          </span>
        </div>

        <div className="my-3 flex items-baseline justify-between">
          <div className="text-3xl font-extrabold font-mono text-white tracking-tight">
            {fg.value}<span className="text-sm text-slate-500 font-sans font-normal"> / 100</span>
          </div>
          <div className="w-28 h-2 bg-slate-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-500 transition-all duration-500" 
              style={{ width: `${fg.value}%` }} 
            />
          </div>
        </div>

        <div className="text-[11px] text-slate-400 flex justify-between">
          <span>0 (Extreme Fear)</span>
          <span>100 (Extreme Greed)</span>
        </div>
      </div>

      {/* 2. BTC & ETH Trends */}
      <div className="bloomberg-card p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 flex items-center space-x-1.5">
            <Activity className="w-4 h-4 text-indigo-400" />
            <span>MARKET MACRO TREND</span>
          </span>
          <span className="text-[10px] text-slate-500 font-mono">1D STRUCTURE</span>
        </div>

        <div className="grid grid-cols-2 gap-3 my-2">
          <div className="bg-[#0B1220] p-2.5 rounded-lg border border-slate-800">
            <div className="text-[10px] text-slate-400 font-semibold mb-1">BTC TREND</div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-white">BULLISH</span>
              <span className="p-1 rounded bg-emerald-500/20 text-emerald-400">
                <TrendingUp className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          <div className="bg-[#0B1220] p-2.5 rounded-lg border border-slate-800">
            <div className="text-[10px] text-slate-400 font-semibold mb-1">ETH TREND</div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-white">BULLISH</span>
              <span className="p-1 rounded bg-emerald-500/20 text-emerald-400">
                <TrendingUp className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-slate-400 flex items-center justify-between">
          <span>BTC Dominance: <strong className="text-slate-200">{marketOverview.btcDominance}%</strong></span>
          <span className="text-blue-400 font-medium">Uptrend Confirmed</span>
        </div>
      </div>

      {/* 3. Global Market Cap & Volume */}
      <div className="bloomberg-card p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 flex items-center space-x-1.5">
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            <span>CRYPTO LIQUIDITY</span>
          </span>
          <span className="text-[10px] text-emerald-400 font-mono font-semibold">+3.2% 24h</span>
        </div>

        <div className="my-2 space-y-2">
          <div>
            <div className="text-[11px] text-slate-400">TOTAL MARKET CAP</div>
            <div className="text-xl font-bold font-mono text-white">
              ${(marketOverview.totalMarketCap / 1e12).toFixed(2)} Trillion
            </div>
          </div>
          <div className="flex justify-between text-xs text-slate-400 pt-1 border-t border-slate-800">
            <span>24h Volume:</span>
            <span className="text-slate-200 font-mono">${(marketOverview.total24hVolume / 1e9).toFixed(1)}B</span>
          </div>
        </div>

        <div className="text-[11px] text-slate-400">
          Binance Futures Open Interest: <span className="text-slate-200 font-mono">$42.8B</span>
        </div>
      </div>

      {/* 4. Top Gainers & Trending Movers */}
      <div className="bloomberg-card p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 flex items-center space-x-1.5">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span>TOP MOVERS (24H)</span>
          </span>
          <span className="text-[10px] text-slate-500">REALTIME</span>
        </div>

        <div className="space-y-1.5 my-2">
          {marketOverview.topGainers.slice(0, 3).map((g) => (
            <div 
              key={g.symbol}
              onClick={() => onSelectCoin(g.symbol)}
              className="flex items-center justify-between text-xs p-1.5 rounded hover:bg-slate-800/60 cursor-pointer transition-colors"
            >
              <div className="flex items-center space-x-2">
                <span className="font-bold font-mono text-slate-200">{g.symbol.replace('USDT', '')}</span>
                <span className="text-[11px] text-slate-400">${g.price}</span>
              </div>
              <span className="font-mono font-semibold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded text-[11px]">
                +{g.change24h}%
              </span>
            </div>
          ))}
        </div>

        <div className="text-[11px] text-slate-400 flex items-center justify-between">
          <span>Active Signals: <strong className="text-emerald-400 font-mono">14 Longs / 3 Shorts</strong></span>
        </div>
      </div>
    </div>
  );
};
