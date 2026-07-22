import { Position } from '../types/crypto';
import { binanceService } from './binanceWs';

const POSITIONS_KEY = 'ai_crypto_paper_positions_v1';
const CAPITAL_KEY = 'ai_crypto_paper_capital_v1';

export const DEFAULT_INITIAL_CAPITAL = 10000;

export const INITIAL_DEFAULT_POSITIONS: Position[] = [];

export interface PaperDataExport {
  version: string;
  exportedAt: string;
  startingCapital: number;
  positions: Position[];
}

/**
 * Calculates updated PnL and PnL% for a given position based on latest market price.
 */
export function updatePositionPnL(pos: Position, currentMarketPrice: number): Position {
  if (pos.status === 'CLOSED') return pos;

  const priceDiff = pos.type === 'LONG'
    ? currentMarketPrice - pos.entryPrice
    : pos.entryPrice - currentMarketPrice;

  // PnL in USD = (priceDiff / entryPrice) * marginAmount * leverage
  const pnl = (priceDiff / pos.entryPrice) * pos.amount * pos.leverage;
  const pnlPct = (pnl / pos.amount) * 100;

  return {
    ...pos,
    currentPrice: currentMarketPrice,
    pnl: Math.round(pnl * 100) / 100,
    pnlPct: Math.round(pnlPct * 100) / 100,
  };
}

/**
 * Check open positions against historical Binance candle data to evaluate TP/SL hits while app was closed.
 * Only check candles that occurred AFTER position.openedAt timestamp!
 */
export async function checkOfflinePositionsExecution(positions: Position[]): Promise<{
  updatedPositions: Position[];
  closedAlerts: string[];
}> {
  const openPositions = positions.filter((p) => p.status === 'OPEN');
  if (openPositions.length === 0) return { updatedPositions: positions, closedAlerts: [] };

  const closedAlerts: string[] = [];
  const updatedMap = new Map<string, Position>();

  for (const pos of positions) {
    if (pos.status === 'CLOSED') {
      updatedMap.set(pos.id, pos);
      continue;
    }

    // Parse position openedAt timestamp into MS
    const openedTimeMs = pos.openedAt 
      ? new Date(pos.openedAt.replace(' ', 'T')).getTime() 
      : 0;

    const nowMs = Date.now();
    // Do not auto-close positions opened less than 10 seconds ago
    if (nowMs - openedTimeMs < 10000) {
      updatedMap.set(pos.id, pos);
      continue;
    }

    try {
      const klines = await binanceService.fetchHistoricalKlines(pos.symbol, '15m', 100);
      if (klines && klines.length > 0) {
        let triggered = false;
        let exitPrice = pos.currentPrice;
        let triggerType: 'TP' | 'SL' | null = null;
        let triggerTime = '';

        for (const k of klines) {
          const candleTimeMs = k.time * 1000;
          
          // DO NOT check candles that occurred BEFORE position was opened!
          if (openedTimeMs > 0 && candleTimeMs < openedTimeMs) {
            continue;
          }

          if (pos.type === 'LONG') {
            if (pos.tp > pos.entryPrice && k.high >= pos.tp) {
              triggered = true;
              triggerType = 'TP';
              exitPrice = pos.tp;
              triggerTime = new Date(candleTimeMs).toISOString().replace('T', ' ').slice(0, 16);
              break;
            } else if (pos.sl > 0 && pos.sl < pos.entryPrice && k.low <= pos.sl) {
              triggered = true;
              triggerType = 'SL';
              exitPrice = pos.sl;
              triggerTime = new Date(candleTimeMs).toISOString().replace('T', ' ').slice(0, 16);
              break;
            }
          } else {
            // SHORT
            if (pos.tp > 0 && pos.tp < pos.entryPrice && k.low <= pos.tp) {
              triggered = true;
              triggerType = 'TP';
              exitPrice = pos.tp;
              triggerTime = new Date(candleTimeMs).toISOString().replace('T', ' ').slice(0, 16);
              break;
            } else if (pos.sl > pos.entryPrice && k.high >= pos.sl) {
              triggered = true;
              triggerType = 'SL';
              exitPrice = pos.sl;
              triggerTime = new Date(candleTimeMs).toISOString().replace('T', ' ').slice(0, 16);
              break;
            }
          }
        }

        if (triggered && triggerType) {
          const finalPos = updatePositionPnL(
            {
              ...pos,
              status: 'CLOSED',
              closedAt: triggerTime || new Date().toISOString().replace('T', ' ').slice(0, 16),
            },
            exitPrice
          );
          updatedMap.set(pos.id, finalPos);
          closedAlerts.push(
            `Position ${pos.symbol} (${pos.type}) auto-closed at ${triggerType === 'TP' ? 'Take Profit 🎯' : 'Stop Loss 🛡️'} ($${exitPrice.toLocaleString()})!`
          );
        } else {
          updatedMap.set(pos.id, pos);
        }
      } else {
        updatedMap.set(pos.id, pos);
      }
    } catch (e) {
      console.warn(`Could not check offline klines for ${pos.symbol}`, e);
      updatedMap.set(pos.id, pos);
    }
  }

  const finalPositions = positions.map((p) => updatedMap.get(p.id) || p);
  return { updatedPositions: finalPositions, closedAlerts };
}

/**
 * Load paper trading positions from localStorage.
 */
export function loadPaperPositions(): Position[] {
  try {
    const raw = localStorage.getItem(POSITIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch (err) {
    console.error('Failed to load paper positions from localStorage', err);
  }
  return [];
}

/**
 * Save paper trading positions to localStorage.
 */
export function savePaperPositions(positions: Position[]): void {
  try {
    localStorage.setItem(POSITIONS_KEY, JSON.stringify(positions));
  } catch (err) {
    console.error('Failed to save paper positions to localStorage', err);
  }
}

/**
 * Load paper trading starting capital.
 */
export function loadPaperCapital(): number {
  try {
    const raw = localStorage.getItem(CAPITAL_KEY);
    if (raw) {
      const val = parseFloat(raw);
      if (!isNaN(val) && val > 0) return val;
    }
  } catch (err) {
    console.error('Failed to load starting capital from localStorage', err);
  }
  return DEFAULT_INITIAL_CAPITAL;
}

/**
 * Save paper trading starting capital.
 */
export function savePaperCapital(capital: number): void {
  try {
    localStorage.setItem(CAPITAL_KEY, capital.toString());
  } catch (err) {
    console.error('Failed to save starting capital to localStorage', err);
  }
}

/**
 * Export paper trading state to JSON file download.
 */
export function exportPaperDataJSON(positions: Position[], capital: number): void {
  const exportData: PaperDataExport = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    startingCapital: capital,
    positions,
  };

  const jsonStr = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `paper_trading_backup_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Parse and validate imported JSON file string.
 */
export function parsePaperDataJSON(jsonStr: string): PaperDataExport | null {
  try {
    const data = JSON.parse(jsonStr);
    if (data && Array.isArray(data.positions)) {
      return {
        version: data.version || '1.0',
        exportedAt: data.exportedAt || new Date().toISOString(),
        startingCapital: typeof data.startingCapital === 'number' ? data.startingCapital : DEFAULT_INITIAL_CAPITAL,
        positions: data.positions,
      };
    }
  } catch (err) {
    console.error('Invalid JSON file format', err);
  }
  return null;
}

/**
 * Clear localStorage paper trade data.
 */
export function clearPaperTradeStorage(): void {
  try {
    localStorage.removeItem(POSITIONS_KEY);
    localStorage.removeItem(CAPITAL_KEY);
  } catch (err) {
    console.error('Failed to clear paper trading storage', err);
  }
}
