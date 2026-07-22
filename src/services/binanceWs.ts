import { Candle } from '../types/crypto';
import { generateCandles } from './mockData';

export interface BinanceTickerData {
  symbol: string;
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  volume24h: number;
}

type TickerCallback = (data: Record<string, BinanceTickerData>) => void;
type KlineCallback = (candle: Candle) => void;

export function normalizeBinanceInterval(interval: string): string {
  const map: Record<string, string> = {
    '1m': '1m',
    '5m': '5m',
    '15m': '15m',
    '1H': '1h',
    '1h': '1h',
    '4H': '4h',
    '4h': '4h',
    '1D': '1d',
    '1d': '1d',
  };
  return map[interval] || interval.toLowerCase();
}

class BinanceService {
  private ws: WebSocket | null = null;
  private subscribers: Set<TickerCallback> = new Set();
  private tickerMap: Record<string, BinanceTickerData> = {};
  private isConnected: boolean = false;
  private fallbackInterval: any = null;
  private activeKlineWsMap: Map<string, WebSocket> = new Map();

  public subscribeTickers(callback: TickerCallback) {
    this.subscribers.add(callback);
    if (Object.keys(this.tickerMap).length > 0) {
      callback(this.tickerMap);
    }
    return () => {
      this.subscribers.delete(callback);
    };
  }

  public connect() {
    if (this.ws || this.fallbackInterval) return;

    try {
      // Connect to Binance Public MiniTicker Stream
      this.ws = new WebSocket('wss://stream.binance.com:9443/ws/!miniTicker@arr');

      this.ws.onopen = () => {
        this.isConnected = true;
        console.log('[Binance WS] Ticker stream connected');
      };

      this.ws.onmessage = (event) => {
        try {
          const rawList = JSON.parse(event.data);
          if (Array.isArray(rawList)) {
            rawList.forEach((item: any) => {
              const symbol = item.s;
              if (symbol.endsWith('USDT')) {
                const closePrice = parseFloat(item.c);
                const openPrice = parseFloat(item.o);
                const change24h = ((closePrice - openPrice) / openPrice) * 100;
                
                this.tickerMap[symbol] = {
                  symbol,
                  price: closePrice,
                  change24h: Math.round(change24h * 100) / 100,
                  high24h: parseFloat(item.h),
                  low24h: parseFloat(item.l),
                  volume24h: parseFloat(item.q),
                };
              }
            });

            this.notifySubscribers();
          }
        } catch (e) {
          console.error('[Binance WS] Parse error', e);
        }
      };

      this.ws.onerror = (err) => {
        console.warn('[Binance WS] WebSocket error, starting simulated live ticker fallback', err);
        this.startFallbackSimulation();
      };

      this.ws.onclose = () => {
        this.isConnected = false;
        this.ws = null;
        this.startFallbackSimulation();
      };
    } catch (err) {
      console.warn('[Binance WS] Failed to initiate WS connection', err);
      this.startFallbackSimulation();
    }
  }

  private startFallbackSimulation() {
    if (this.fallbackInterval) return;
    console.log('[Binance WS] Running simulated live market feed');

    this.fallbackInterval = setInterval(() => {
      Object.keys(this.tickerMap).forEach((sym) => {
        const item = this.tickerMap[sym];
        if (item) {
          const tick = (Math.random() - 0.48) * (item.price * 0.0015);
          item.price = Math.round((item.price + tick) * 100) / 100;
          this.notifySubscribers();
        }
      });
    }, 1500);
  }

  private notifySubscribers() {
    this.subscribers.forEach((cb) => cb({ ...this.tickerMap }));
  }

  /**
   * Subscribes to real-time live kline (candlestick) updates for a specific symbol & timeframe
   */
  public subscribeKline(symbol: string, interval: string, callback: KlineCallback): () => void {
    const binanceInterval = normalizeBinanceInterval(interval);
    const key = `${symbol.toLowerCase()}@kline_${binanceInterval}`;
    
    // Close existing connection if any for this key
    if (this.activeKlineWsMap.has(key)) {
      this.activeKlineWsMap.get(key)?.close();
      this.activeKlineWsMap.delete(key);
    }

    try {
      const wsUrl = `wss://stream.binance.com:9443/ws/${key}`;
      const klineWs = new WebSocket(wsUrl);

      klineWs.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data && data.k) {
            const k = data.k;
            const candle: Candle = {
              time: Math.floor(k.t / 1000), // candle start time in seconds
              open: parseFloat(k.o),
              high: parseFloat(k.h),
              low: parseFloat(k.l),
              close: parseFloat(k.c),
              volume: parseFloat(k.v),
            };
            callback(candle);
          }
        } catch (e) {
          console.error('[Binance Kline WS] Error parsing kline data', e);
        }
      };

      klineWs.onerror = (err) => {
        console.warn(`[Binance Kline WS] WebSocket error for ${key}`, err);
      };

      this.activeKlineWsMap.set(key, klineWs);

      return () => {
        klineWs.close();
        this.activeKlineWsMap.delete(key);
      };
    } catch (e) {
      console.warn(`[Binance Kline WS] Failed to connect for ${key}`, e);
      return () => {};
    }
  }

  /**
   * Fetches real historical OHLCV klines from Binance API via Vite proxy
   */
  public async fetchHistoricalKlines(symbol: string, interval: string = '15m', limit: number = 100): Promise<Candle[]> {
    const binanceInterval = normalizeBinanceInterval(interval);
    const endpoints = [
      `/api-binance/api/v3/klines?symbol=${symbol}&interval=${binanceInterval}&limit=${limit}`,
      `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${binanceInterval}&limit=${limit}`,
    ];

    for (const url of endpoints) {
      try {
        const response = await fetch(url);
        if (!response.ok) continue;
        const data = await response.json();

        if (Array.isArray(data) && data.length > 0) {
          return data.map((item: any) => ({
            time: Math.floor(item[0] / 1000),
            open: parseFloat(item[1]),
            high: parseFloat(item[2]),
            low: parseFloat(item[3]),
            close: parseFloat(item[4]),
            volume: parseFloat(item[5]),
          }));
        }
      } catch (e) {
        // Try next endpoint
      }
    }

    console.warn(`[Binance API] Could not fetch live klines for ${symbol} (${binanceInterval}), using fallback generator.`);
    const basePrice = this.tickerMap[symbol]?.price || 100;
    return generateCandles(basePrice, limit, 0.015, interval);
  }

  /**
   * Fetches the top pairs by 24h quote volume from Binance API
   */
  public async fetchTopPairs(limit: number = 20): Promise<{ symbol: string; change24h: number; volume24h: number; lastPrice: number }[]> {
    const endpoints = [
      `/api-binance/api/v3/ticker/24hr`,
      `https://api.binance.com/api/v3/ticker/24hr`,
    ];

    for (const url of endpoints) {
      try {
        const response = await fetch(url);
        if (!response.ok) continue;
        const data = await response.json();

        if (Array.isArray(data) && data.length > 0) {
          // Filter for USDT pairs, exclude stablecoins
          const usdtPairs = data
            .filter((item: any) => item.symbol.endsWith('USDT') && !['USDCUSDT', 'FDUSDUSDT', 'TUSDUSDT', 'EURUSDT'].includes(item.symbol))
            .sort((a: any, b: any) => parseFloat(b.quoteVolume) - parseFloat(a.quoteVolume));
          
          const top = usdtPairs.slice(0, limit);
          
          return top.map((item: any) => ({
            symbol: item.symbol,
            change24h: parseFloat(item.priceChangePercent),
            volume24h: parseFloat(item.quoteVolume),
            lastPrice: parseFloat(item.lastPrice),
          }));
        }
      } catch (e) {
        // Try next endpoint
      }
    }
    
    // Fallback if API fails
    return [];
  }

  public disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.fallbackInterval) {
      clearInterval(this.fallbackInterval);
      this.fallbackInterval = null;
    }
    this.activeKlineWsMap.forEach(ws => ws.close());
    this.activeKlineWsMap.clear();
  }
}

export const binanceService = new BinanceService();
