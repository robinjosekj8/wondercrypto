import React, { useState, useEffect } from 'react';
import { 
  MarketOverview, 
  Position, 
  TradeOpportunity 
} from './types/crypto';
import { 
  buildInitialTradeOpportunities, 
  INITIAL_MARKET_OVERVIEW 
} from './services/mockData';
import { binanceService } from './services/binanceWs';
import { 
  loadPaperPositions, 
  savePaperPositions, 
  loadPaperCapital, 
  savePaperCapital, 
  updatePositionPnL,
  checkOfflinePositionsExecution,
  DEFAULT_INITIAL_CAPITAL
} from './services/paperTradeService';

import { Navbar, ViewTab } from './components/Navbar';
import { MarketStatsBar } from './components/MarketStatsBar';
import { OpportunityCard } from './components/OpportunityCard';
import { CoinDetailModal } from './components/CoinDetailModal';
import { ScannerPage } from './components/ScannerPage';
import { PerfectSetupsPage } from './components/PerfectSetupsPage';
import { StrategyHub } from './components/StrategyHub';
import { PortfolioTracker } from './components/PortfolioTracker';
import { BacktestingSuite } from './components/BacktestingSuite';
import { MarketIntelligence } from './components/MarketIntelligence';
import { AlertsManager } from './components/AlertsManager';
import { AdminSettingsPanel } from './components/AdminSettingsPanel';
import { PaperTradeModal } from './components/PaperTradeModal';
import { BasketExecutionModal } from './components/BasketExecutionModal';

import { Sparkles, ShieldCheck, Zap, PieChart, Crown, Activity } from 'lucide-react';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ViewTab>('dashboard');
  const [opportunities, setOpportunities] = useState<TradeOpportunity[]>([]);
  const [marketOverview, setMarketOverview] = useState<MarketOverview>(INITIAL_MARKET_OVERVIEW);
  const [selectedOpportunity, setSelectedOpportunity] = useState<TradeOpportunity | null>(null);
  
  // Perfect Setups Notification State
  const [notifiedSetups, setNotifiedSetups] = useState<Set<string>>(new Set());
  const [perfectToast, setPerfectToast] = useState<{ id: string; symbol: string; score: number; message: string } | null>(null);
  
  // Modal for setting up custom paper trade parameters
  const [tradeSetupOpportunity, setTradeSetupOpportunity] = useState<TradeOpportunity | null>(null);
  const [showBasketModal, setShowBasketModal] = useState<boolean>(false);
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(true);

  // Paper Trading State with LocalStorage Persistence
  const [positions, setPositions] = useState<Position[]>(() => loadPaperPositions());
  const [startingCapital, setStartingCapital] = useState<number>(() => loadPaperCapital());

  // Auto-save positions whenever state changes
  useEffect(() => {
    savePaperPositions(positions);
  }, [positions]);

  // Auto-save starting capital whenever state changes
  useEffect(() => {
    savePaperCapital(startingCapital);
  }, [startingCapital]);

  // Offline Historical Catch-Up Evaluation on Application Startup
  useEffect(() => {
    async function evaluateOfflineData() {
      const { updatedPositions, closedAlerts } = await checkOfflinePositionsExecution(positions);
      if (closedAlerts.length > 0) {
        setPositions(updatedPositions);
        setOfflineNotice(closedAlerts.join(' • '));
        setTimeout(() => setOfflineNotice(null), 10000);
      }
    }
    evaluateOfflineData();
  }, []);

  // Perfect Setups Notification Watcher
  useEffect(() => {
    opportunities.forEach((opp) => {
      if (opp.confidenceScore >= 90) {
        if (!notifiedSetups.has(opp.id)) {
          setPerfectToast({
            id: opp.id,
            symbol: opp.symbol,
            score: opp.confidenceScore,
            message: `A+ Perfect Setup Detected! ${opp.coinName} has reached ${opp.confidenceScore}% AI Confidence.`,
          });
          setNotifiedSetups((prev) => new Set(prev).add(opp.id));
          
          setTimeout(() => {
            setPerfectToast(null);
          }, 8000);
        }
      }
    });
  }, [opportunities, notifiedSetups]);

  // Initial Load & Binance WebSocket Connection
  useEffect(() => {
    const init = async () => {
      setIsScanning(true);
      const initialOpps = await buildInitialTradeOpportunities();
      setOpportunities(initialOpps);
      setIsScanning(false);
    };
    init();

    // Connect WebSocket
    binanceService.connect();

    const unsubscribe = binanceService.subscribeTickers((tickerMap) => {
      // 1. Update Market Opportunities Live Prices and Targets
      setOpportunities((prev) =>
        prev.map((opp) => {
          const liveData = tickerMap[opp.symbol];
          if (liveData) {
            const livePrice = liveData.price;
            const isLong = opp.recommendation === 'LONG';
            
            // Dynamically calculate valid targets relative to live market price using ATR risk buffer
            const atrVal = opp.indicators?.atr || livePrice * 0.015;
            const riskDist = Math.max(atrVal * 2.4, livePrice * 0.028);

            const target1 = Math.round((isLong ? livePrice + riskDist * 1.5 : livePrice - riskDist * 1.5) * 100) / 100;
            const target2 = Math.round((isLong ? livePrice + riskDist * 2.8 : livePrice - riskDist * 2.8) * 100) / 100;
            const target3 = Math.round((isLong ? livePrice + riskDist * 4.5 : livePrice - riskDist * 4.5) * 100) / 100;
            const stopLoss = Math.round((isLong ? livePrice - riskDist : livePrice + riskDist) * 100) / 100;

            return {
              ...opp,
              currentPrice: livePrice,
              change24h: liveData.change24h,
              entryPrice: livePrice,
              target1,
              target2,
              target3,
              stopLoss,
              riskRewardRatio: 2.8,
            };
          }
          return opp;
        })
      );

      // 2. Update Paper Trading Open Positions Live Prices, PnL & TP/SL Auto-Close
      const nowMs = Date.now();

      setPositions((prevPositions) => {
        let hasChanges = false;
        const updatedPositions = prevPositions.map((pos) => {
          if (pos.status === 'OPEN') {
            const liveData = tickerMap[pos.symbol];
            if (liveData) {
              const livePrice = liveData.price;
              const openedTimeMs = pos.openedAt ? new Date(pos.openedAt.replace(' ', 'T')).getTime() : 0;
              
              // Grace period: Do not evaluate TP/SL auto-close within 3 seconds of position creation
              let isTp = false;
              let isSl = false;

              if (nowMs - openedTimeMs > 3000) {
                if (pos.type === 'LONG') {
                  if (pos.tp > pos.entryPrice && livePrice >= pos.tp) isTp = true;
                  else if (pos.sl < pos.entryPrice && pos.sl > 0 && livePrice <= pos.sl) isSl = true;
                } else {
                  // SHORT
                  if (pos.tp < pos.entryPrice && pos.tp > 0 && livePrice <= pos.tp) isTp = true;
                  else if (pos.sl > pos.entryPrice && livePrice >= pos.sl) isSl = true;
                }
              }

              if (isTp || isSl) {
                hasChanges = true;
                const exitPrice = isTp ? pos.tp : pos.sl;
                return updatePositionPnL(
                  {
                    ...pos,
                    status: 'CLOSED',
                    closedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
                  },
                  exitPrice
                );
              }

              if (livePrice !== pos.currentPrice) {
                hasChanges = true;
                return updatePositionPnL(pos, livePrice);
              }
            }
          }
          return pos;
        });
        return hasChanges ? updatedPositions : prevPositions;
      });
    });

    return () => {
      unsubscribe();
      binanceService.disconnect();
    };
  }, []);

  // Handlers
  const handleOpenAnalysis = (opp: TradeOpportunity) => {
    setSelectedOpportunity(opp);
  };

  const handleSearchSymbol = async (sym: string) => {
    const match = opportunities.find((o) => o.symbol === sym || o.symbol.replace('USDT', '') === sym);
    if (match) {
      setSelectedOpportunity(match);
    } else {
      setIsScanning(true);
      const initialOpps = await buildInitialTradeOpportunities();
      setOpportunities(initialOpps);
      const newOpp = initialOpps.find(o => o.symbol === sym) || initialOpps[0];
      newOpp.symbol = sym;
      newOpp.coinName = sym.replace('USDT', '');
      setSelectedOpportunity(newOpp);
      setIsScanning(false);
    }
  };

  // Open Paper Trade modal setup
  const handleInitiatePaperTrade = (opp: TradeOpportunity) => {
    setTradeSetupOpportunity(opp);
  };

  // Confirm paper trade execution with customized parameters
  const handleConfirmPaperTrade = (config: {
    symbol: string;
    type: 'LONG' | 'SHORT';
    amount: number;
    leverage: number;
    tp: number;
    sl: number;
    entryPrice: number;
    strategyUsed: string;
    aiScoreAtEntry: number;
  }) => {
    const newPos: Position = {
      id: `pos-${Date.now()}`,
      symbol: config.symbol,
      type: config.type,
      entryPrice: config.entryPrice,
      currentPrice: config.entryPrice,
      amount: config.amount,
      leverage: config.leverage,
      tp: config.tp,
      sl: config.sl,
      pnl: 0,
      pnlPct: 0,
      status: 'OPEN',
      openedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
      strategyUsed: config.strategyUsed,
      aiScoreAtEntry: config.aiScoreAtEntry,
    };

    setPositions((prev) => [newPos, ...prev]);
    setTradeSetupOpportunity(null);
    if (selectedOpportunity) setSelectedOpportunity(null);
    setActiveTab('portfolio');
  };

  // Handle Multi-Coin Basket Batch Execution
  const handleExecuteBasketPaperTrade = (newPositions: Position[]) => {
    setPositions((prev) => [...newPositions, ...prev]);
    setShowBasketModal(false);
    setActiveTab('portfolio');
  };

  const handleClosePosition = (id: string) => {
    setPositions((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              status: 'CLOSED',
              closedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
            }
          : p
      )
    );
  };

  const handleUpdatePositionsState = (newPositions: Position[]) => {
    setPositions(newPositions);
  };

  const handleUpdateCapital = (newCapital: number) => {
    setStartingCapital(newCapital);
  };

  // Top 5 AI Opportunities sorted by confidence score
  const top5Opportunities = [...opportunities]
    .sort((a, b) => b.confidenceScore - a.confidenceScore)
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-[#060D1A] text-slate-200 font-sans flex flex-col overflow-x-hidden selection:bg-blue-500/30">
      
      {/* Fullscreen Loading Overlay for Initial Market Scan */}
      {isScanning && (
        <div className="fixed inset-0 z-[100] bg-[#060D1A] flex flex-col items-center justify-center">
          <div className="relative">
            {/* Outer spinning ring */}
            <div className="w-24 h-24 rounded-full border-4 border-slate-800 border-t-blue-500 animate-spin"></div>
            {/* Inner pulsing element */}
            <div className="absolute inset-0 flex items-center justify-center">
              <Activity className="w-8 h-8 text-blue-400 animate-pulse" />
            </div>
            {/* Background glow */}
            <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full"></div>
          </div>
          
          <h2 className="mt-8 text-xl font-extrabold text-white font-sans tracking-tight">
            SCANNING LIVE MARKETS
          </h2>
          <p className="mt-3 text-sm text-slate-400 max-w-md text-center font-mono animate-pulse">
            Fetching Top 20 USDT pairs by volume...<br/>
            Aggregating historical klines and macroeconomic data...<br/>
            Computing AI Confidence Scores...
          </p>
        </div>
      )}

      {/* Navbar Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        marketOverview={marketOverview}
        onSearchSymbol={handleSearchSymbol}
      />

      {/* Offline Historical Catch-Up Execution Banner */}
      {offlineNotice && (
        <div className="bg-purple-600/20 border-b border-purple-500/40 text-purple-200 px-4 py-2.5 text-xs font-mono flex items-center justify-between animate-pulse">
          <div className="flex items-center space-x-2">
            <Zap className="w-4 h-4 text-purple-400 flex-shrink-0" />
            <span><strong>OFFLINE EXECUTION CATCH-UP:</strong> {offlineNotice}</span>
          </div>
          <button
            onClick={() => setOfflineNotice(null)}
            className="text-purple-400 hover:text-white font-bold ml-4"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-6 py-6">
        
        {/* Tab 1: Home Dashboard */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-fade-in">
            {/* Global Market Overview Bar */}
            <MarketStatsBar
              marketOverview={marketOverview}
              onSelectCoin={handleSearchSymbol}
            />

            {/* 1-Click Multi-Coin Basket Banner */}
            <div className="bg-[#151E2D] border border-blue-500/40 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-emerald-500 text-white shadow-md">
                  <PieChart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white font-sans flex items-center space-x-2">
                    <span>SMART 1-CLICK AI PORTFOLIO BASKET</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono border border-emerald-500/30">
                      AUTO CAPITAL ALLOCATION
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Take trades on all Top 5 recommended coins simultaneously with smart capital weighting based on AI Confidence Score or Risk-Adjusted Kelly strategy.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowBasketModal(true)}
                className="px-5 py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white rounded-lg font-extrabold text-xs flex items-center space-x-2 shadow-lg shadow-blue-600/25 transition-all shrink-0 active:scale-95 border border-blue-400/30"
              >
                <Zap className="w-4 h-4 text-emerald-300" />
                <span>1-Click Execute Top 5 Basket</span>
              </button>
            </div>

            {/* TOP 5 AI TRADE OPPORTUNITIES SECTION */}
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 rounded-xl bg-gradient-to-tr from-blue-600 to-emerald-500 text-white shadow-lg shadow-blue-500/20">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-white tracking-tight font-sans flex items-center space-x-2">
                      <span>TOP 5 AI TRADE OPPORTUNITIES</span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono border border-emerald-500/30">
                        LIVE SCANNED
                      </span>
                    </h2>
                    <p className="text-xs text-slate-400">
                      Highest probability setups identified by multi-factor technical analysis, momentum, and volume algorithms.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setActiveTab('scanner')}
                  className="text-xs font-semibold text-blue-400 hover:text-blue-300 font-mono flex items-center space-x-1"
                >
                  <span>View All 200+ Scanned Pairs</span>
                  <span>&rarr;</span>
                </button>
              </div>

              {/* Grid of Top 5 Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {top5Opportunities.map((opp, index) => (
                  <OpportunityCard
                    key={opp.id}
                    opportunity={opp}
                    rank={index + 1}
                    onViewAnalysis={handleOpenAnalysis}
                    onOpenChart={handleOpenAnalysis}
                    onPaperTrade={handleInitiatePaperTrade}
                  />
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Tab 2: Scanner Page */}
        {activeTab === 'scanner' && (
          <ScannerPage
            opportunities={opportunities}
            onSelectCoin={handleOpenAnalysis}
          />
        )}

        {/* Tab Perfect: Perfect Setups */}
        {activeTab === 'perfect' && (
          <PerfectSetupsPage
            opportunities={opportunities}
            onSelectCoin={handleOpenAnalysis}
            onPaperTrade={handleInitiatePaperTrade}
          />
        )}

        {/* Tab 3: Strategy Hub */}
        {activeTab === 'strategies' && <StrategyHub />}

        {/* Tab 4: Portfolio Tracker */}
        {activeTab === 'portfolio' && (
          <PortfolioTracker
            positions={positions}
            startingCapital={startingCapital}
            onClosePosition={handleClosePosition}
            onExecuteTrade={handleInitiatePaperTrade}
            onUpdatePositions={handleUpdatePositionsState}
            onUpdateCapital={handleUpdateCapital}
          />
        )}

        {/* Tab 5: Backtesting Suite */}
        {activeTab === 'backtest' && <BacktestingSuite />}

        {/* Tab 6: Market Intelligence */}
        {activeTab === 'intelligence' && <MarketIntelligence />}

        {/* Tab 7: Alerts */}
        {activeTab === 'alerts' && <AlertsManager />}

        {/* Tab 8 & 9: Settings & Admin */}
        {activeTab === 'settings' && <AdminSettingsPanel mode="settings" />}
        {activeTab === 'admin' && <AdminSettingsPanel mode="admin" />}

      </main>

      {/* Coin Detail Modal */}
      {selectedOpportunity && (
        <CoinDetailModal
          opportunity={selectedOpportunity}
          onClose={() => setSelectedOpportunity(null)}
          onExecutePaperTrade={handleInitiatePaperTrade}
        />
      )}

      {/* Interactive Paper Trade Order Modal */}
      {tradeSetupOpportunity && (
        <PaperTradeModal
          opportunity={tradeSetupOpportunity}
          onClose={() => setTradeSetupOpportunity(null)}
          onConfirm={handleConfirmPaperTrade}
        />
      )}

      {/* 1-Click Multi-Coin Basket Execution Modal */}
      {showBasketModal && (
        <BasketExecutionModal
          opportunities={opportunities}
          onClose={() => setShowBasketModal(false)}
          onExecuteBasketPaperTrade={handleExecuteBasketPaperTrade}
        />
      )}

      {/* Perfect Setup Live Toast Notification */}
      {perfectToast && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce-in max-w-sm">
          <div className="bg-[#151E2D] border border-amber-500/40 p-4 rounded-xl shadow-2xl shadow-amber-500/20 flex flex-col cursor-pointer hover:border-amber-500 transition-colors"
               onClick={() => {
                 setActiveTab('perfect');
                 setPerfectToast(null);
               }}>
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 rounded-full bg-amber-500/20 text-amber-400">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-amber-500 font-bold font-sans text-sm tracking-wide">PERFECT SETUP DETECTED</h4>
                <div className="text-[10px] text-amber-400/80 font-mono">Live Scanner Alert</div>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed font-sans mb-3">
              {perfectToast.message}
            </p>
            <div className="flex items-center justify-between mt-auto">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setPerfectToast(null);
                }}
                className="text-[10px] text-slate-500 hover:text-slate-400 transition-colors"
              >
                Dismiss
              </button>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTab('perfect');
                  setPerfectToast(null);
                }}
                className="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 text-[10px] font-bold rounded flex items-center space-x-1 transition-colors"
              >
                <span>View Setup</span>
                <span>&rarr;</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer Disclaimer */}
      <footer className="bg-[#070D18] border-t border-slate-800/80 py-6 px-4 text-center text-xs text-slate-500">
        <div className="max-w-5xl mx-auto space-y-2">
          <div className="flex items-center justify-center space-x-2 text-slate-400 font-semibold">
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>RESPONSIBLE TRADING & TRANSPARENCY DISCLAIMER</span>
          </div>
          <p className="leading-relaxed text-[11px] max-w-3xl mx-auto text-slate-400">
            AI Crypto Trade Advisor identifies high-probability trading opportunities using transparent multi-factor technical analysis (EMA, VWAP, MACD, RSI, ATR, S/R, SMC Order Blocks, Fair Value Gaps). 
            <strong> The application strictly NEVER guarantees profits or claims fixed daily returns.</strong> Cryptocurrency trading involves significant financial risk.
          </p>
          <div className="text-[10px] text-slate-600 font-mono">
            © 2026 AI Crypto Trade Advisor Terminal • Powered by Binance WebSocket API
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
