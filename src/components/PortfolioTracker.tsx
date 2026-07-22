import React, { useState, useRef } from 'react';
import { Position, TradeOpportunity } from '../types/crypto';
import { 
  exportPaperDataJSON, 
  parsePaperDataJSON, 
  clearPaperTradeStorage,
  DEFAULT_INITIAL_CAPITAL
} from '../services/paperTradeService';
import { 
  Briefcase, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Percent, 
  BarChart2, 
  Zap,
  Download,
  Upload,
  RotateCcw,
  CheckCircle2,
  Clock,
  History,
  HardDrive,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';

interface PortfolioTrackerProps {
  positions: Position[];
  startingCapital: number;
  onClosePosition: (id: string) => void;
  onExecuteTrade?: (opp: TradeOpportunity) => void;
  onUpdatePositions: (positions: Position[]) => void;
  onUpdateCapital: (capital: number) => void;
}

export const PortfolioTracker: React.FC<PortfolioTrackerProps> = ({
  positions,
  startingCapital,
  onClosePosition,
  onUpdatePositions,
  onUpdateCapital,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'open' | 'history'>('open');
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);
  const [resetCapitalInput, setResetCapitalInput] = useState<number>(startingCapital);
  const [notification, setNotification] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openPositions = positions.filter((p) => p.status === 'OPEN');
  const closedPositions = positions.filter((p) => p.status === 'CLOSED');

  // Metrics
  const totalUnrealizedPnl = openPositions.reduce((acc, p) => acc + p.pnl, 0);
  const totalRealizedPnl = closedPositions.reduce((acc, p) => acc + p.pnl, 0);
  const totalPnl = totalUnrealizedPnl + totalRealizedPnl;

  const totalMarginAllocated = openPositions.reduce((acc, p) => acc + p.amount, 0);
  const currentEquity = startingCapital + totalRealizedPnl + totalUnrealizedPnl;
  const availableBalance = startingCapital + totalRealizedPnl - totalMarginAllocated;

  const totalTrades = closedPositions.length;
  const winningTrades = closedPositions.filter((p) => p.pnl > 0).length;
  const losingTrades = closedPositions.filter((p) => p.pnl < 0).length;
  const winRate = totalTrades > 0 ? Math.round((winningTrades / totalTrades) * 100) : 0;

  const grossProfit = closedPositions.filter(p => p.pnl > 0).reduce((a, b) => a + b.pnl, 0);
  const grossLoss = Math.abs(closedPositions.filter(p => p.pnl < 0).reduce((a, b) => a + b.pnl, 0));
  
  const avgProfit = winningTrades > 0 ? Math.round(grossProfit / winningTrades) : 0;
  const avgLoss = losingTrades > 0 ? Math.round(grossLoss / losingTrades) : 0;
  const profitFactor = grossLoss > 0 ? (grossProfit / grossLoss).toFixed(2) : grossProfit > 0 ? '10.00' : '0.00';

  // Helper notice toast
  const triggerNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  // Export JSON
  const handleExportJSON = () => {
    exportPaperDataJSON(positions, startingCapital);
    triggerNotification('Paper trade data exported successfully as JSON!');
  };

  // Import JSON File
  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const parsed = parsePaperDataJSON(content);
        if (parsed) {
          onUpdatePositions(parsed.positions);
          onUpdateCapital(parsed.startingCapital);
          triggerNotification(`Successfully imported ${parsed.positions.length} paper trades!`);
        } else {
          alert('Failed to parse paper trade JSON file. Please ensure it is a valid export file.');
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Reset Portfolio
  const handleExecuteReset = () => {
    clearPaperTradeStorage();
    onUpdateCapital(resetCapitalInput || DEFAULT_INITIAL_CAPITAL);
    onUpdatePositions([]);
    setShowResetConfirm(false);
    triggerNotification('Portfolio reset to initial state.');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Toast Notification Banner */}
      {notification && (
        <div className="p-3.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-xs flex items-center space-x-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Persistence & Control Toolbar */}
      <div className="bloomberg-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-white flex items-center space-x-2 font-mono">
              <span>PAPER TRADING ENGINE & PERSISTENCE</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center space-x-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>SAVED TO LOCALSTORAGE</span>
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Live updates via Binance WebSocket API • All positions & data persist across browser refreshes
            </p>
          </div>
        </div>

        {/* Export / Import / Reset Buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportJSON}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-mono font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>Export Data</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-mono font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-purple-400" />
            <span>Import Data</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportFileChange}
            accept=".json"
            className="hidden"
          />

          <button
            onClick={() => setShowResetConfirm(true)}
            className="px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 rounded-xl text-xs font-mono font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Portfolio</span>
          </button>
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-[#0F172A] border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 font-sans">
            <div className="flex items-center space-x-3 text-red-400 font-bold font-mono">
              <AlertCircle className="w-6 h-6" />
              <span>RESET PAPER TRADING PORTFOLIO</span>
            </div>
            <p className="text-xs text-slate-300">
              Are you sure you want to reset all open/closed paper trade positions and reset your portfolio capital?
            </p>

            <div className="space-y-1">
              <label className="text-xs text-slate-400 font-mono font-semibold">SET STARTING CAPITAL ($ USD):</label>
              <input
                type="number"
                value={resetCapitalInput}
                onChange={(e) => setResetCapitalInput(parseFloat(e.target.value) || 10000)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-2">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-mono rounded-xl font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteReset}
                className="px-4 py-2 bg-red-600 text-white text-xs font-mono rounded-xl font-bold hover:bg-red-500"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Portfolio Financial Header Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Equity & PnL */}
        <div className="bloomberg-card p-5 space-y-1">
          <div className="text-xs text-slate-400 font-semibold flex items-center justify-between font-mono">
            <span>PORTFOLIO EQUITY</span>
            <Briefcase className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-white">
            ${currentEquity.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] font-mono flex items-center justify-between pt-1">
            <span className="text-slate-400">Total PnL:</span>
            <span className={`font-bold ${totalPnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Realized vs Unrealized */}
        <div className="bloomberg-card p-5 space-y-1">
          <div className="text-xs text-slate-400 font-semibold flex items-center justify-between font-mono">
            <span>UNREALIZED / REALIZED</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-white flex items-baseline space-x-2">
            <span className={totalUnrealizedPnl >= 0 ? 'text-emerald-400' : 'text-red-400'}>
              {totalUnrealizedPnl >= 0 ? '+' : ''}${totalUnrealizedPnl.toFixed(2)}
            </span>
          </div>
          <div className="text-[11px] font-mono flex items-center justify-between pt-1">
            <span className="text-slate-400">Realized PnL:</span>
            <span className={`font-bold ${totalRealizedPnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {totalRealizedPnl >= 0 ? '+' : ''}${totalRealizedPnl.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Performance & Win Rate */}
        <div className="bloomberg-card p-5 space-y-1">
          <div className="text-xs text-slate-400 font-semibold flex items-center justify-between font-mono">
            <span>WIN RATE & TRADES</span>
            <Percent className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-emerald-400">
            {winRate}%
          </div>
          <div className="text-[11px] font-mono flex justify-between text-slate-400 pt-1">
            <span>Wins: <strong className="text-emerald-400">{winningTrades}</strong></span>
            <span>Losses: <strong className="text-red-400">{losingTrades}</strong></span>
            <span>Total: <strong className="text-white">{totalTrades}</strong></span>
          </div>
        </div>

        {/* Profit Factor & Risk */}
        <div className="bloomberg-card p-5 space-y-1">
          <div className="text-xs text-slate-400 font-semibold flex items-center justify-between font-mono">
            <span>PROFIT FACTOR & MARGIN</span>
            <BarChart2 className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-amber-400">
            {profitFactor}
          </div>
          <div className="text-[11px] font-mono flex justify-between text-slate-400 pt-1">
            <span>Avail Margin: <strong className="text-white">${Math.max(0, availableBalance).toLocaleString()}</strong></span>
          </div>
        </div>
      </div>

      {/* Sub Tab Switcher: Open Positions vs Closed History */}
      <div className="bloomberg-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-3">
          <div className="flex items-center space-x-3 font-mono">
            <button
              onClick={() => setActiveSubTab('open')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
                activeSubTab === 'open'
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/40 shadow-lg shadow-blue-500/10'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Zap className="w-4 h-4 text-emerald-400" />
              <span>ACTIVE OPEN POSITIONS ({openPositions.length})</span>
            </button>

            <button
              onClick={() => setActiveSubTab('history')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
                activeSubTab === 'history'
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/40 shadow-lg shadow-blue-500/10'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <History className="w-4 h-4 text-purple-400" />
              <span>CLOSED TRADE HISTORY ({closedPositions.length})</span>
            </button>
          </div>

          <div className="text-xs text-slate-400 font-mono flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Binance WS Live Feed Active</span>
          </div>
        </div>

        {/* Tab 1: Active Open Positions Table */}
        {activeSubTab === 'open' && (
          <div className="mt-4">
            {openPositions.length === 0 ? (
              <div className="bg-[#0B1220] p-10 rounded-xl border border-slate-800/80 text-center space-y-3">
                <Briefcase className="w-12 h-12 text-slate-600 mx-auto" />
                <p className="text-base font-semibold text-slate-300 font-mono">No Open Paper Positions</p>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Select any AI Opportunity card from the Dashboard or Scanner and click "Simulate Paper Trade" to test execution with live price updates!
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#0B1220] text-slate-400 font-mono text-[11px] border-b border-slate-800">
                      <th className="py-3 px-3">SYMBOL</th>
                      <th className="py-3 px-3">DIRECTION & LEV</th>
                      <th className="py-3 px-3">ENTRY PRICE</th>
                      <th className="py-3 px-3">LIVE MARK PRICE</th>
                      <th className="py-3 px-3">MARGIN SIZE</th>
                      <th className="py-3 px-3">TP / SL</th>
                      <th className="py-3 px-3">UNREALIZED PNL</th>
                      <th className="py-3 px-3 text-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 font-mono">
                    {openPositions.map((pos) => {
                      const isLong = pos.type === 'LONG';
                      const isProfit = pos.pnl >= 0;
                      return (
                        <tr key={pos.id} className="hover:bg-slate-800/40 transition-colors">
                          <td className="py-3.5 px-3 font-bold text-white flex items-center space-x-2">
                            <span>{pos.symbol}</span>
                            <span className="text-[10px] text-slate-400 font-normal">({pos.strategyUsed})</span>
                          </td>
                          <td className="py-3.5 px-3">
                            <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              isLong ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                            }`}>
                              {pos.type} {pos.leverage}X
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-slate-300">${pos.entryPrice.toLocaleString()}</td>
                          <td className="py-3.5 px-3 text-white font-bold flex items-center space-x-1.5">
                            <span>${pos.currentPrice.toLocaleString()}</span>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          </td>
                          <td className="py-3.5 px-3 text-slate-300">${pos.amount.toLocaleString()}</td>
                          <td className="py-3.5 px-3">
                            <span className="text-emerald-400">${pos.tp}</span> / <span className="text-red-400">${pos.sl}</span>
                          </td>
                          <td className={`py-3.5 px-3 font-bold text-sm ${isProfit ? 'text-emerald-400' : 'text-red-400'}`}>
                            {isProfit ? '+' : ''}${pos.pnl.toLocaleString()} ({pos.pnlPct >= 0 ? '+' : ''}{pos.pnlPct.toFixed(2)}%)
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <button
                              onClick={() => onClosePosition(pos.id)}
                              className="px-3 py-1.5 bg-red-600/20 hover:bg-red-600/40 text-red-300 border border-red-500/40 rounded-lg font-semibold text-xs transition-all"
                            >
                              Close Position
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Closed Position History Table */}
        {activeSubTab === 'history' && (
          <div className="mt-4">
            {closedPositions.length === 0 ? (
              <div className="bg-[#0B1220] p-10 rounded-xl border border-slate-800/80 text-center space-y-2">
                <History className="w-10 h-10 text-slate-600 mx-auto" />
                <p className="text-sm font-semibold text-slate-300 font-mono">No Closed Trades Yet</p>
                <p className="text-xs text-slate-500">
                  When you close open paper trading positions, their execution record and realized PnL history will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#0B1220] text-slate-400 font-mono text-[11px] border-b border-slate-800">
                      <th className="py-3 px-3">SYMBOL</th>
                      <th className="py-3 px-3">TYPE</th>
                      <th className="py-3 px-3">ENTRY PRICE</th>
                      <th className="py-3 px-3">EXIT PRICE</th>
                      <th className="py-3 px-3">MARGIN SIZE</th>
                      <th className="py-3 px-3">REALIZED PNL</th>
                      <th className="py-3 px-3">CLOSED AT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 font-mono">
                    {closedPositions.map((pos) => {
                      const isProfit = pos.pnl >= 0;
                      return (
                        <tr key={pos.id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-3 px-3 font-bold text-white">{pos.symbol}</td>
                          <td className="py-3 px-3">
                            <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              pos.type === 'LONG' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                            }`}>
                              {pos.type} {pos.leverage}X
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-300">${pos.entryPrice.toLocaleString()}</td>
                          <td className="py-3 px-3 text-slate-200 font-bold">${pos.currentPrice.toLocaleString()}</td>
                          <td className="py-3 px-3 text-slate-400">${pos.amount.toLocaleString()}</td>
                          <td className={`py-3 px-3 font-bold ${isProfit ? 'text-emerald-400' : 'text-red-400'}`}>
                            {isProfit ? '+' : ''}${pos.pnl.toLocaleString()} ({pos.pnlPct >= 0 ? '+' : ''}{pos.pnlPct.toFixed(2)}%)
                          </td>
                          <td className="py-3 px-3 text-slate-400 text-[11px]">
                            {pos.closedAt || 'Just now'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
