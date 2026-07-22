import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Search, 
  Activity, 
  Layers, 
  Briefcase, 
  Sliders, 
  Bell, 
  Settings, 
  ShieldCheck, 
  Zap,
  Globe,
  Clock,
  Flame,
  PieChart,
  Crown
} from 'lucide-react';
import { MarketOverview } from '../types/crypto';

export type ViewTab = 'dashboard' | 'perfect' | 'scanner' | 'strategies' | 'portfolio' | 'backtest' | 'intelligence' | 'alerts' | 'settings' | 'admin';

interface NavbarProps {
  activeTab: ViewTab;
  setActiveTab: (tab: ViewTab) => void;
  marketOverview: MarketOverview;
  onSearchSymbol: (symbol: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, marketOverview, onSearchSymbol }) => {
  const [currentTime, setCurrentTime] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('en-US', { hour12: false }) + ' UTC');
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      let sym = searchQuery.trim().toUpperCase();
      if (!sym.endsWith('USDT')) sym += 'USDT';
      onSearchSymbol(sym);
      setSearchQuery('');
    }
  };

  const navItems: { id: ViewTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'perfect', label: 'Perfect Setups', icon: <Crown className="w-4 h-4 text-amber-500" /> },
    { id: 'scanner', label: 'AI Scanner', icon: <Search className="w-4 h-4" /> },
    { id: 'strategies', label: 'Strategies', icon: <Layers className="w-4 h-4" /> },
    { id: 'portfolio', label: 'Portfolio', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'backtest', label: 'Backtest', icon: <Activity className="w-4 h-4" /> },
    { id: 'intelligence', label: 'Market Intel', icon: <Flame className="w-4 h-4" /> },
    { id: 'alerts', label: 'Alerts', icon: <Bell className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'admin', label: 'Admin', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#0B1220]/95 backdrop-blur-md border-b border-slate-800">
      {/* Top Ticker Bar */}
      <div className="bg-[#070D18] px-4 py-1.5 border-b border-slate-800/80 text-xs flex items-center justify-between text-slate-400 overflow-x-auto">
        <div className="flex items-center space-x-6 shrink-0">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="font-semibold text-slate-200">BINANCE WEBSOCKET:</span>
            <span className="text-emerald-400 font-mono">LIVE CONNECTED</span>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-slate-500">FEAR & GREED:</span>
            <span className="text-amber-400 font-bold font-mono">
              {marketOverview.fearAndGreedIndex.value} ({marketOverview.fearAndGreedIndex.classification})
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-slate-500">BTC DOM:</span>
            <span className="text-slate-200 font-mono">{marketOverview.btcDominance}%</span>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-slate-500">24H VOL:</span>
            <span className="text-slate-200 font-mono">
              ${(marketOverview.total24hVolume / 1e9).toFixed(2)}B
            </span>
          </div>
        </div>

        {/* Ticker Tape */}
        <div className="hidden lg:flex items-center space-x-4 font-mono text-xs overflow-hidden">
          {marketOverview.topGainers.map((coin) => (
            <div key={coin.symbol} className="flex items-center space-x-1 shrink-0">
              <span className="text-slate-300 font-semibold">{coin.symbol.replace('USDT', '')}:</span>
              <span className="text-slate-100">${coin.price}</span>
              <span className="text-emerald-400">+{coin.change24h}%</span>
            </div>
          ))}
        </div>

        <div className="flex items-center space-x-3 text-slate-400 font-mono text-xs shrink-0">
          <div className="flex items-center space-x-1">
            <Clock className="w-3.5 h-3.5 text-blue-400" />
            <span>{currentTime || '00:00:00 UTC'}</span>
          </div>
        </div>
      </div>

      {/* Main Header Bar */}
      <div className="px-4 lg:px-6 py-3 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <div 
          onClick={() => setActiveTab('dashboard')} 
          className="flex items-center space-x-3 cursor-pointer group shrink-0"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-emerald-500 p-0.5 shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
            <div className="w-full h-full bg-[#0B1220] rounded-[10px] flex items-center justify-center">
              <Zap className="w-5 h-5 text-blue-400 group-hover:text-emerald-400 transition-colors" />
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold tracking-tight text-white font-sans">
                AI CRYPTO <span className="text-blue-500">ADVISOR</span>
              </h1>
              <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded">
                PRO TERMINAL v2.5
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Continuous Market Scanner & Multi-Factor Technical Intelligence
            </p>
          </div>
        </div>

        {/* Quick Search */}
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block max-w-xs w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search coin (e.g. SOL, BTC, ETH)..."
            className="w-full bg-[#151E2D] border border-slate-700/80 rounded-lg pl-9 pr-4 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
          />
        </form>

        {/* Navigation Tabs */}
        <nav className="flex items-center space-x-1 overflow-x-auto py-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 ${
                  isActive
                    ? item.id === 'perfect' 
                      ? 'bg-amber-600/20 text-amber-400 border border-amber-500/40 shadow-sm shadow-amber-500/20'
                      : 'bg-blue-600/20 text-blue-400 border border-blue-500/40 shadow-sm shadow-blue-500/20'
                    : item.id === 'perfect'
                      ? 'text-amber-500/70 hover:text-amber-400 hover:bg-amber-900/20 border border-transparent'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
