import React, { useState } from 'react';
import { MOCK_ECONOMIC_EVENTS, MOCK_NEWS, MOCK_WHALE_TRANSACTIONS } from '../services/mockData';
import { Flame, Globe, Newspaper, Waves, Activity, Percent, ArrowUpRight, ArrowDownRight } from 'lucide-react';

export const MarketIntelligence: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'news' | 'economic' | 'whales' | 'heatmap'>('news');

  return (
    <div className="space-y-6">
      {/* Tab Switcher Bar */}
      <div className="bloomberg-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-amber-600/20 border border-amber-500/30 text-amber-400">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">MARKET INTELLIGENCE & ON-CHAIN HUB</h2>
            <p className="text-xs text-slate-400">Macroeconomic catalysts, sentiment news, whale movements, funding heatmaps.</p>
          </div>
        </div>

        <div className="flex space-x-2 bg-[#0B1220] p-1.5 rounded-lg border border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('news')}
            className={`px-3 py-1.5 rounded-md font-semibold flex items-center space-x-1.5 transition-all ${
              activeTab === 'news' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Newspaper className="w-3.5 h-3.5" />
            <span>Crypto News</span>
          </button>

          <button
            onClick={() => setActiveTab('economic')}
            className={`px-3 py-1.5 rounded-md font-semibold flex items-center space-x-1.5 transition-all ${
              activeTab === 'economic' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Economic Calendar</span>
          </button>

          <button
            onClick={() => setActiveTab('whales')}
            className={`px-3 py-1.5 rounded-md font-semibold flex items-center space-x-1.5 transition-all ${
              activeTab === 'whales' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Waves className="w-3.5 h-3.5" />
            <span>Whale Transactions</span>
          </button>

          <button
            onClick={() => setActiveTab('heatmap')}
            className={`px-3 py-1.5 rounded-md font-semibold flex items-center space-x-1.5 transition-all ${
              activeTab === 'heatmap' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Percent className="w-3.5 h-3.5" />
            <span>Funding Heatmap</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Crypto News */}
      {activeTab === 'news' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MOCK_NEWS.map((item) => (
            <div key={item.id} className="bloomberg-card p-5 hover:border-slate-600 transition-colors flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-blue-400 font-semibold">{item.source}</span>
                  <span className="text-slate-500 font-mono">{item.timeAgo}</span>
                </div>
                <h3 className="font-bold text-sm text-white hover:text-blue-400 transition-colors leading-snug">
                  {item.title}
                </h3>
              </div>

              <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-800">
                <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                  item.sentiment === 'BULLISH' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-300'
                }`}>
                  {item.sentiment} SENTIMENT
                </span>

                <div className="flex space-x-1 font-mono text-[11px] text-slate-400">
                  {item.relatedCoins.map((c: string) => <span key={c} className="bg-slate-800 px-1.5 py-0.5 rounded">{c}</span>)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Economic Calendar */}
      {activeTab === 'economic' && (
        <div className="bloomberg-card overflow-hidden">
          <div className="p-4 border-b border-slate-800 font-mono text-xs font-bold text-slate-300">
            UPCOMING MACRO ECONOMIC CATALYSTS (FED & INFLATION DATA)
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#0B1220] text-slate-400 font-mono text-[11px] border-b border-slate-800">
                <th className="py-3 px-4">DATE & TIME</th>
                <th className="py-3 px-4">EVENT</th>
                <th className="py-3 px-4">COUNTRY</th>
                <th className="py-3 px-4">IMPACT</th>
                <th className="py-3 px-4">FORECAST</th>
                <th className="py-3 px-4">PREVIOUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {MOCK_ECONOMIC_EVENTS.map((event) => (
                <tr key={event.id} className="hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono text-slate-300">{event.date} {event.time}</td>
                  <td className="py-3 px-4 font-bold text-white">{event.event}</td>
                  <td className="py-3 px-4 font-mono text-slate-400">{event.country}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30 text-[10px] font-bold font-mono">
                      {event.impact} IMPACT
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-emerald-400 font-bold">{event.forecast}</td>
                  <td className="py-3 px-4 font-mono text-slate-400">{event.previous}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Whale Transactions */}
      {activeTab === 'whales' && (
        <div className="bloomberg-card overflow-hidden">
          <div className="p-4 border-b border-slate-800 font-mono text-xs font-bold text-slate-300 flex items-center justify-between">
            <span>LARGE ON-CHAIN WHALE TRANSFERS (&gt;$10,000,000 USD)</span>
            <span className="text-emerald-400 font-normal">LIVE TELEMETRY</span>
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#0B1220] text-slate-400 font-mono text-[11px] border-b border-slate-800">
                <th className="py-3 px-4">TIMESTAMP</th>
                <th className="py-3 px-4">ASSET</th>
                <th className="py-3 px-4">AMOUNT</th>
                <th className="py-3 px-4">USD VALUE</th>
                <th className="py-3 px-4">FROM</th>
                <th className="py-3 px-4">TO</th>
                <th className="py-3 px-4">TYPE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {MOCK_WHALE_TRANSACTIONS.map((w) => (
                <tr key={w.id} className="hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono text-slate-400">{w.timestamp}</td>
                  <td className="py-3 px-4 font-mono font-bold text-white">{w.coin}</td>
                  <td className="py-3 px-4 font-mono text-slate-200">{w.amount.toLocaleString()} {w.coin}</td>
                  <td className="py-3 px-4 font-mono font-bold text-emerald-400">${(w.usdValue / 1e6).toFixed(1)} Million</td>
                  <td className="py-3 px-4 text-slate-400">{w.from}</td>
                  <td className="py-3 px-4 text-slate-400">{w.to}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30 text-[10px] font-mono font-bold">
                      {w.type}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 4: Funding Heatmap */}
      {activeTab === 'heatmap' && (
        <div className="bloomberg-card p-6 space-y-4">
          <h3 className="text-base font-bold text-white font-sans">PERPETUAL FUTURES FUNDING RATE HEATMAP</h3>
          <p className="text-xs text-slate-400">Green indicates positive funding (bulls paying longs). Extreme red/green flags liquidation risk.</p>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {[
              { symbol: 'BTCUSDT', rate: '+0.0100%', bias: 'Neutral' },
              { symbol: 'ETHUSDT', rate: '+0.0125%', bias: 'Neutral' },
              { symbol: 'SOLUSDT', rate: '+0.0450%', bias: 'Bullish Demand' },
              { symbol: 'AVAXUSDT', rate: '+0.0210%', bias: 'Neutral' },
              { symbol: 'NEARUSDT', rate: '+0.0180%', bias: 'Neutral' },
              { symbol: 'DOGEUSDT', rate: '-0.0080%', bias: 'Bearish Short' },
              { symbol: 'XRPUSDT', rate: '-0.0040%', bias: 'Bearish Short' },
              { symbol: 'SUIUSDT', rate: '+0.0320%', bias: 'Bullish' },
              { symbol: 'LINKUSDT', rate: '+0.0110%', bias: 'Neutral' },
              { symbol: 'BNBUSDT', rate: '+0.0090%', bias: 'Neutral' },
            ].map((item) => (
              <div key={item.symbol} className="bg-[#0B1220] p-3 rounded-lg border border-slate-800 text-center">
                <div className="font-mono font-bold text-white text-sm">{item.symbol.replace('USDT', '')}</div>
                <div className="text-xs font-mono font-bold text-emerald-400 mt-1">{item.rate}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">{item.bias}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
