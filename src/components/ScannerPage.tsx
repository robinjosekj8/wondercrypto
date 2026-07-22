import React, { useState, useMemo } from 'react';
import { TradeOpportunity, Timeframe } from '../types/crypto';
import { 
  Search, 
  Filter, 
  ArrowUpDown, 
  Sparkles, 
  TrendingUp, 
  TrendingDown, 
  ArrowUpRight, 
  ArrowDownRight, 
  Eye, 
  SlidersHorizontal,
  RefreshCw
} from 'lucide-react';

interface ScannerPageProps {
  opportunities: TradeOpportunity[];
  onSelectCoin: (opp: TradeOpportunity) => void;
}

export const ScannerPage: React.FC<ScannerPageProps> = ({ opportunities, onSelectCoin }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [minVolume, setMinVolume] = useState<number>(0);
  const [minScore, setMinScore] = useState<number>(70);
  const [trendFilter, setTrendFilter] = useState<'ALL' | 'LONG' | 'SHORT'>('ALL');
  const [timeframe, setTimeframe] = useState<Timeframe>('15m');
  const [sortBy, setSortBy] = useState<'confidence' | 'volume' | 'rr' | 'change24h'>('confidence');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 600);
  };

  const filteredOpportunities = useMemo(() => {
    return opportunities
      .filter((opp) => {
        if (searchQuery && !opp.symbol.toLowerCase().includes(searchQuery.toLowerCase()) && !opp.coinName.toLowerCase().includes(searchQuery.toLowerCase())) {
          return false;
        }
        if (opp.confidenceScore < minScore) return false;
        if (opp.volume24h < minVolume) return false;
        if (trendFilter !== 'ALL' && opp.recommendation !== trendFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'confidence') return b.confidenceScore - a.confidenceScore;
        if (sortBy === 'volume') return b.volume24h - a.volume24h;
        if (sortBy === 'rr') return b.riskRewardRatio - a.riskRewardRatio;
        if (sortBy === 'change24h') return Math.abs(b.change24h) - Math.abs(a.change24h);
        return 0;
      });
  }, [opportunities, searchQuery, minScore, minVolume, trendFilter, sortBy]);

  return (
    <div className="space-y-6">
      {/* Top Banner & Control Bar */}
      <div className="bloomberg-card p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
              <Search className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
                <span>BINANCE TOP 200 AI SCANNER</span>
                <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono border border-emerald-500/30">
                  REALTIME SCANNING
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Multi-pair technical engine screening Binance spot & perpetual futures pairs for high-probability setups.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3 w-full lg:w-auto">
          <button
            onClick={handleRefresh}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-2 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-blue-400 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Re-Scan Market</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bloomberg-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        {/* Search */}
        <div>
          <label className="text-[11px] text-slate-400 font-semibold mb-1 block">SEARCH COIN</label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter symbol..."
              className="w-full bg-[#0B1220] border border-slate-700/80 rounded-lg pl-8 pr-3 py-1.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Min AI Score Slider */}
        <div>
          <div className="flex justify-between text-[11px] text-slate-400 font-semibold mb-1">
            <span>MIN AI SCORE:</span>
            <span className="text-blue-400 font-mono font-bold">{minScore}%</span>
          </div>
          <input
            type="range"
            min="60"
            max="95"
            step="5"
            value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
            className="w-full accent-blue-500 cursor-pointer mt-1"
          />
        </div>

        {/* Signal Direction Filter */}
        <div>
          <label className="text-[11px] text-slate-400 font-semibold mb-1 block">DIRECTION</label>
          <select
            value={trendFilter}
            onChange={(e) => setTrendFilter(e.target.value as any)}
            className="w-full bg-[#0B1220] border border-slate-700/80 rounded-lg px-3 py-1.5 text-slate-100 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Signals (Long & Short)</option>
            <option value="LONG">Long Signals Only</option>
            <option value="SHORT">Short Signals Only</option>
          </select>
        </div>

        {/* Min Volume */}
        <div>
          <label className="text-[11px] text-slate-400 font-semibold mb-1 block">MIN 24H VOLUME</label>
          <select
            value={minVolume}
            onChange={(e) => setMinVolume(Number(e.target.value))}
            className="w-full bg-[#0B1220] border border-slate-700/80 rounded-lg px-3 py-1.5 text-slate-100 focus:outline-none focus:border-blue-500"
          >
            <option value={0}>Any Volume</option>
            <option value={500000000}>&gt; $500M</option>
            <option value={1000000000}>&gt; $1 Billion</option>
            <option value={5000000000}>&gt; $5 Billion</option>
          </select>
        </div>

        {/* Sort By */}
        <div>
          <label className="text-[11px] text-slate-400 font-semibold mb-1 block">SORT RESULTS BY</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="w-full bg-[#0B1220] border border-slate-700/80 rounded-lg px-3 py-1.5 text-slate-100 focus:outline-none focus:border-blue-500 font-semibold text-blue-400"
          >
            <option value="confidence">Highest AI Score</option>
            <option value="volume">Highest 24h Volume</option>
            <option value="rr">Best Risk : Reward</option>
            <option value="change24h">Highest Volatility %</option>
          </select>
        </div>
      </div>

      {/* Results Scanner Table */}
      <div className="bloomberg-card overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0B1220] border-b border-slate-800 text-slate-400 font-mono text-[11px]">
                <th className="py-3 px-4">COIN / PAIR</th>
                <th className="py-3 px-4">PRICE</th>
                <th className="py-3 px-4">24H CHANGE</th>
                <th className="py-3 px-4">SIGNAL</th>
                <th className="py-3 px-4">AI SCORE</th>
                <th className="py-3 px-4">STRATEGY</th>
                <th className="py-3 px-4">TARGET 2</th>
                <th className="py-3 px-4">STOP LOSS</th>
                <th className="py-3 px-4">R:R RATIO</th>
                <th className="py-3 px-4">24H VOLUME</th>
                <th className="py-3 px-4 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredOpportunities.map((opp) => {
                const isLong = opp.recommendation === 'LONG';
                return (
                  <tr
                    key={opp.id}
                    onClick={() => onSelectCoin(opp)}
                    className="hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-bold">
                      <div className="flex items-center space-x-2.5">
                        <span className="text-lg">{opp.icon}</span>
                        <div>
                          <div className="text-white font-sans">{opp.coinName}</div>
                          <div className="text-[10px] font-mono text-slate-400">{opp.symbol}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono font-semibold text-slate-100">
                      ${opp.currentPrice.toLocaleString()}
                    </td>

                    <td className={`py-3 px-4 font-mono font-semibold ${opp.change24h >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {opp.change24h >= 0 ? '+' : ''}{opp.change24h}%
                    </td>

                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold flex items-center space-x-1 w-max ${
                        isLong ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                      }`}>
                        {isLong ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                        <span>{opp.recommendation}</span>
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-1.5">
                        <span className="font-mono font-extrabold text-sm text-white">{opp.confidenceScore}%</span>
                        <span className="text-amber-400 text-[11px] font-bold">{opp.starRating}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-slate-300 font-medium">
                      {opp.strategyName}
                    </td>

                    <td className="py-3 px-4 font-mono text-emerald-400 font-semibold">
                      ${opp.target2.toLocaleString()}
                    </td>

                    <td className="py-3 px-4 font-mono text-red-400 font-semibold">
                      ${opp.stopLoss.toLocaleString()}
                    </td>

                    <td className="py-3 px-4 font-mono text-amber-400 font-bold">
                      1:{opp.riskRewardRatio}
                    </td>

                    <td className="py-3 px-4 font-mono text-slate-400">
                      ${(opp.volume24h / 1e9).toFixed(2)}B
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectCoin(opp);
                        }}
                        className="px-3 py-1 bg-blue-600/20 hover:bg-blue-600/40 text-blue-400 border border-blue-500/40 rounded text-xs font-semibold transition-colors"
                      >
                        Analyze
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
