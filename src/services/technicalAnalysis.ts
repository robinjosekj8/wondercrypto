import { Candle, TechnicalIndicators } from '../types/crypto';

export function calculateEMA(prices: number[], period: number): number[] {
  if (prices.length === 0) return [];
  const k = 2 / (period + 1);
  const ema: number[] = new Array(prices.length);
  
  // First point is SMA
  let sum = 0;
  const initialPeriod = Math.min(period, prices.length);
  for (let i = 0; i < initialPeriod; i++) {
    sum += prices[i];
  }
  ema[initialPeriod - 1] = sum / initialPeriod;

  for (let i = initialPeriod; i < prices.length; i++) {
    ema[i] = prices[i] * k + ema[i - 1] * (1 - k);
  }

  // Backfill starting elements
  for (let i = 0; i < initialPeriod - 1; i++) {
    ema[i] = prices[i];
  }
  return ema;
}

export function calculateRSI(closes: number[], period: number = 14): number {
  if (closes.length < period + 1) return 50;

  let gains = 0;
  let losses = 0;

  for (let i = closes.length - period; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) {
      gains += diff;
    } else {
      losses -= diff;
    }
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return Math.round((100 - (100 / (1 + rs))) * 10) / 10;
}

export function calculateMACD(closes: number[]): { macdLine: number; signalLine: number; histogram: number } {
  if (closes.length < 26) {
    return { macdLine: 0, signalLine: 0, histogram: 0 };
  }

  const ema12 = calculateEMA(closes, 12);
  const ema26 = calculateEMA(closes, 26);
  const macdSeries: number[] = [];

  for (let i = 0; i < closes.length; i++) {
    macdSeries.push(ema12[i] - ema26[i]);
  }

  const signalSeries = calculateEMA(macdSeries, 9);

  const lastMacd = macdSeries[macdSeries.length - 1];
  const lastSignal = signalSeries[signalSeries.length - 1];
  const histogram = lastMacd - lastSignal;

  return {
    macdLine: Math.round(lastMacd * 100) / 100,
    signalLine: Math.round(lastSignal * 100) / 100,
    histogram: Math.round(histogram * 100) / 100,
  };
}

export function calculateVWAP(candles: Candle[]): number {
  if (candles.length === 0) return 0;
  let cumulativeTypicalPriceVolume = 0;
  let cumulativeVolume = 0;

  for (const c of candles) {
    const typicalPrice = (c.high + c.low + c.close) / 3;
    cumulativeTypicalPriceVolume += typicalPrice * c.volume;
    cumulativeVolume += c.volume;
  }

  if (cumulativeVolume === 0) return candles[candles.length - 1].close;
  return Math.round((cumulativeTypicalPriceVolume / cumulativeVolume) * 100) / 100;
}

export function calculateATR(candles: Candle[], period: number = 14): number {
  if (candles.length < 2) return 0;
  const trs: number[] = [];

  for (let i = 1; i < candles.length; i++) {
    const high = candles[i].high;
    const low = candles[i].low;
    const prevClose = candles[i - 1].close;

    const tr = Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose)
    );
    trs.push(tr);
  }

  const recentTrs = trs.slice(-period);
  const avgTr = recentTrs.reduce((a, b) => a + b, 0) / recentTrs.length;
  return Math.round(avgTr * 100) / 100;
}

export function calculateBollingerBands(closes: number[], period: number = 20, multiplier: number = 2) {
  if (closes.length < period) {
    const last = closes[closes.length - 1] || 0;
    return { upper: last * 1.02, middle: last, lower: last * 0.98 };
  }

  const slice = closes.slice(-period);
  const middle = slice.reduce((a, b) => a + b, 0) / period;
  const variance = slice.reduce((sum, val) => sum + Math.pow(val - middle, 2), 0) / period;
  const stdDev = Math.sqrt(variance);

  return {
    upper: Math.round((middle + multiplier * stdDev) * 100) / 100,
    middle: Math.round(middle * 100) / 100,
    lower: Math.round((middle - multiplier * stdDev) * 100) / 100,
  };
}

export function findSupportResistance(candles: Candle[]): { support: number[]; resistance: number[] } {
  if (candles.length < 10) return { support: [], resistance: [] };

  const supports: number[] = [];
  const resistances: number[] = [];

  // Pivot high / pivot low search
  for (let i = 2; i < candles.length - 2; i++) {
    const currentHigh = candles[i].high;
    const currentLow = candles[i].low;

    // Local Maxima (Resistance)
    if (
      currentHigh > candles[i - 1].high &&
      currentHigh > candles[i - 2].high &&
      currentHigh > candles[i + 1].high &&
      currentHigh > candles[i + 2].high
    ) {
      resistances.push(Math.round(currentHigh * 100) / 100);
    }

    // Local Minima (Support)
    if (
      currentLow < candles[i - 1].low &&
      currentLow < candles[i - 2].low &&
      currentLow < candles[i + 1].low &&
      currentLow < candles[i + 2].low
    ) {
      supports.push(Math.round(currentLow * 100) / 100);
    }
  }

  // Deduplicate and filter levels close to current price
  const uniqueSupports = Array.from(new Set(supports)).slice(-3);
  const uniqueResistances = Array.from(new Set(resistances)).slice(-3);

  return {
    support: uniqueSupports.length ? uniqueSupports : [candles[candles.length - 1].close * 0.97],
    resistance: uniqueResistances.length ? uniqueResistances : [candles[candles.length - 1].close * 1.03],
  };
}

export function findFairValueGaps(candles: Candle[]): { type: 'BULLISH' | 'BEARISH'; top: number; bottom: number }[] {
  const fvgs: { type: 'BULLISH' | 'BEARISH'; top: number; bottom: number }[] = [];
  if (candles.length < 4) return fvgs;

  for (let i = 2; i < candles.length; i++) {
    const prev2 = candles[i - 2];
    const curr = candles[i];

    // Bullish FVG: Low of candle 3 is greater than High of candle 1
    if (curr.low > prev2.high) {
      fvgs.push({
        type: 'BULLISH',
        top: Math.round(curr.low * 100) / 100,
        bottom: Math.round(prev2.high * 100) / 100,
      });
    }

    // Bearish FVG: High of candle 3 is less than Low of candle 1
    if (curr.high < prev2.low) {
      fvgs.push({
        type: 'BEARISH',
        top: Math.round(prev2.low * 100) / 100,
        bottom: Math.round(curr.high * 100) / 100,
      });
    }
  }

  return fvgs.slice(-2); // return latest 2 FVGs
}

export function computeAllIndicators(candles: Candle[]): TechnicalIndicators {
  const closes = candles.map(c => c.close);
  const ema20Series = calculateEMA(closes, 20);
  const ema50Series = calculateEMA(closes, 50);
  const ema200Series = calculateEMA(closes, 200);

  const currentClose = closes[closes.length - 1] || 0;
  const ema20 = ema20Series[ema20Series.length - 1] || currentClose;
  const ema50 = ema50Series[ema50Series.length - 1] || currentClose;
  const ema200 = ema200Series[ema200Series.length - 1] || currentClose;

  const rsi = calculateRSI(closes, 14);
  const macd = calculateMACD(closes);
  const vwap = calculateVWAP(candles);
  const atr = calculateATR(candles);
  const bb = calculateBollingerBands(closes);
  const sr = findSupportResistance(candles);
  const fvgs = findFairValueGaps(candles);

  return {
    ema20: Math.round(ema20 * 100) / 100,
    ema50: Math.round(ema50 * 100) / 100,
    ema200: Math.round(ema200 * 100) / 100,
    vwap,
    rsi,
    macd,
    atr,
    bollingerBands: bb,
    supportLevels: sr.support,
    resistanceLevels: sr.resistance,
    fairValueGaps: fvgs,
  };
}
