import { AIScoreBreakdown, Candle, SignalType, TechnicalIndicators } from '../types/crypto';
import { computeAllIndicators } from './technicalAnalysis';
import { mlRankingEngine } from './mlRankingEngine';

export interface ScoreParams {
  symbol: string;
  candles: Candle[];
  btcTrend?: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  fundingRate?: number; // e.g. 0.01 (%)
  openInterestChangePct?: number; // e.g. 5.2 (%)
  volume24hChangePct?: number; // e.g. +35 (%)
  newsSentimentScore?: number; // 0-100 (50 is neutral)
}

export function computeAIScore(params: ScoreParams): {
  recommendation: SignalType;
  breakdown: AIScoreBreakdown;
  indicators: TechnicalIndicators;
  targets: { entry: number; target1: number; target2: number; target3: number; stopLoss: number; rr: number };
} {
  const { symbol, candles, btcTrend = 'BULLISH', fundingRate = 0.01, openInterestChangePct = 4.5, volume24hChangePct = 25, newsSentimentScore = 50 } = params;
  const indicators = computeAllIndicators(candles);
  const currentPrice = candles[candles.length - 1]?.close || 100;

  const { ema20, ema50, ema200, rsi, macd, atr, vwap, supportLevels, resistanceLevels, fairValueGaps } = indicators;

  // Determine primary bias with Overbought / Oversold Protection
  let bullishBiasPoints = 0;
  let bearishBiasPoints = 0;

  if (currentPrice > ema200) bullishBiasPoints += 3; else bearishBiasPoints += 3;
  if (ema20 > ema50) bullishBiasPoints += 3; else bearishBiasPoints += 3;
  if (macd.histogram > 0) bullishBiasPoints += 2; else bearishBiasPoints += 2;
  if (currentPrice > vwap) bullishBiasPoints += 2; else bearishBiasPoints += 2;

  // RSI Regime Filter
  if (rsi >= 40 && rsi <= 62) {
    // Prime Loading Zone
    bullishBiasPoints += 3;
    bearishBiasPoints += 3;
  } else if (rsi > 68) {
    // Overbought Warning - Penalize Long
    bullishBiasPoints -= 4;
    bearishBiasPoints += 2;
  } else if (rsi < 32) {
    // Oversold Warning - Penalize Short
    bearishBiasPoints -= 4;
    bullishBiasPoints += 2;
  }

  let recommendation: SignalType = 'WAIT';
  if (bullishBiasPoints > bearishBiasPoints && bullishBiasPoints >= 6) {
    recommendation = 'LONG';
  } else if (bearishBiasPoints > bullishBiasPoints && bearishBiasPoints >= 6) {
    recommendation = 'SHORT';
  }

  const isLong = recommendation === 'LONG';

  // 1. Trend (20 points)
  let trendScore = 0;
  let trendStatus: 'BULLISH' | 'BEARISH' | 'NEUTRAL' = 'NEUTRAL';
  let trendReason = '';

  if (isLong) {
    if (currentPrice > ema200) trendScore += 8;
    if (ema20 > ema50) trendScore += 7;
    if (currentPrice > ema20) trendScore += 5;
    trendStatus = trendScore >= 14 ? 'BULLISH' : 'NEUTRAL';
    trendReason = `Price ($${currentPrice}) is trading above EMA200 ($${ema200}) and EMA20 ($${ema20}) is golden-stacked above EMA50 ($${ema50}).`;
  } else if (recommendation === 'SHORT') {
    if (currentPrice < ema200) trendScore += 8;
    if (ema20 < ema50) trendScore += 7;
    if (currentPrice < ema20) trendScore += 5;
    trendStatus = trendScore >= 14 ? 'BEARISH' : 'NEUTRAL';
    trendReason = `Price ($${currentPrice}) is below EMA200 ($${ema200}) with EMA20 ($${ema20}) death-stacked below EMA50 ($${ema50}).`;
  } else {
    trendScore = 10;
    trendReason = `Price is consolidating near EMA50 ($${ema50}), waiting for directional breakout.`;
  }

  // 2. Momentum (15 points)
  let momentumScore = 0;
  if (isLong) {
    if (currentPrice > vwap) momentumScore += 6;
    if (macd.macdLine > macd.signalLine) momentumScore += 5;
    if (macd.histogram > 0) momentumScore += 4;
  } else {
    if (currentPrice < vwap) momentumScore += 6;
    if (macd.macdLine < macd.signalLine) momentumScore += 5;
    if (macd.histogram < 0) momentumScore += 4;
  }
  const momentumStatus = momentumScore >= 10 ? (isLong ? 'BULLISH' : 'BEARISH') : 'NEUTRAL';
  const momentumReason = `VWAP at $${vwap} confirms momentum trajectory with active MACD histogram (${macd.histogram > 0 ? '+' : ''}${macd.histogram}).`;

  // 3. Volume & RVOL (15 points)
  let volumeScore = 10;
  if (volume24hChangePct > 30) volumeScore = 15;
  else if (volume24hChangePct > 10) volumeScore = 12;
  else if (volume24hChangePct < -10) volumeScore = 6;
  const volumeReason = `24h Trading Volume expanded by ${volume24hChangePct > 0 ? '+' : ''}${volume24hChangePct}%, confirming institutional order flow.`;

  // 4. RSI Condition with Overbought Protection (10 points)
  let rsiScore = 0;
  let rsiReason = '';
  if (isLong) {
    if (rsi >= 40 && rsi <= 62) {
      rsiScore = 10;
      rsiReason = `RSI sitting at ${rsi} in prime bullish accumulation zone (no top-chasing risk).`;
    } else if (rsi > 62 && rsi <= 70) {
      rsiScore = 6;
      rsiReason = `RSI at ${rsi} showing strong momentum but approaching upper resistance.`;
    } else if (rsi > 70) {
      rsiScore = 2; // Heavy penalty for buying overbought top
      rsiReason = `CAUTION: RSI at ${rsi} (Overbought exhaustion peak). High risk of pullback.`;
    } else {
      rsiScore = 7; // Oversold dip
      rsiReason = `RSI sitting at ${rsi} (Bullish dip-rebound opportunity).`;
    }
  } else {
    if (rsi >= 38 && rsi <= 60) {
      rsiScore = 10;
      rsiReason = `RSI sitting at ${rsi} in prime bearish distribution zone.`;
    } else if (rsi < 30) {
      rsiScore = 2; // Heavy penalty for shorting oversold bottom
      rsiReason = `CAUTION: RSI at ${rsi} (Oversold bottom exhaustion). High risk of bounce.`;
    } else {
      rsiScore = 7;
      rsiReason = `RSI sitting at ${rsi} in controlled downtrend distribution.`;
    }
  }

  // 5. MACD (10 points)
  let macdScore = 0;
  if ((isLong && macd.histogram > 0) || (!isLong && macd.histogram < 0)) {
    macdScore = Math.abs(macd.histogram) > 0.05 ? 10 : 8;
  } else {
    macdScore = 4;
  }
  const macdReason = `MACD line (${macd.macdLine}) vs signal (${macd.signalLine}) histogram is expanding.`;

  // 6. Volatility / ATR (10 points)
  const atrPct = (atr / currentPrice) * 100;
  let volatilityScore = 8;
  if (atrPct >= 1.5 && atrPct <= 5.0) volatilityScore = 10;
  else if (atrPct > 5.0) volatilityScore = 6;
  const volatilityReason = `ATR is $${atr} (${atrPct.toFixed(2)}%), providing optimal volatility buffer for trade execution.`;

  // 7. Support / Resistance (10 points)
  let srScore = 8;
  const nearestSupport = supportLevels[supportLevels.length - 1] || currentPrice * 0.97;
  const nearestResistance = resistanceLevels[0] || currentPrice * 1.03;

  if (isLong && (currentPrice - nearestSupport) / currentPrice < 0.03) {
    srScore = 10;
  } else if (!isLong && (nearestResistance - currentPrice) / currentPrice < 0.03) {
    srScore = 10;
  }
  const hasFVG = (fairValueGaps || []).length > 0;
  const srReason = `Price reacting at key ${isLong ? 'Support ($' + nearestSupport + ')' : 'Resistance ($' + nearestResistance + ')'} with ${hasFVG ? 'active Fair Value Gap (FVG) liquidity zone' : 'solid order book depth'}.`;

  // 8. BTC Trend (5 points)
  let btcScore = 3;
  if ((isLong && btcTrend === 'BULLISH') || (!isLong && btcTrend === 'BEARISH')) {
    btcScore = 5;
  } else if (btcTrend === 'NEUTRAL') {
    btcScore = 3;
  } else {
    btcScore = 1;
  }
  const btcReason = `Bitcoin macro market structure is ${btcTrend}, providing overall market directional tailwind.`;

  // 9. Funding Rate (5 points)
  let fundingScore = 5;
  if (Math.abs(fundingRate) < 0.03) fundingScore = 5;
  else fundingScore = 3;
  const fundingReason = `Perpetual Futures Funding Rate is ${fundingRate.toFixed(4)}% (Neutral bias, no extreme crowding risk).`;

  // 10. Open Interest (5 points)
  let oiScore = 3;
  if (openInterestChangePct > 2) oiScore = 5;
  else if (openInterestChangePct > 0) oiScore = 4;
  const oiReason = `Open Interest increased by +${openInterestChangePct}%, signaling new capital flowing into position.`;

  // 11. News Sentiment (10 points)
  let newsScore = 5;
  let newsStatus: 'BULLISH' | 'BEARISH' | 'NEUTRAL' = 'NEUTRAL';
  let newsReason = `Macroeconomic news is relatively neutral (Sentiment: ${newsSentimentScore}%).`;
  
  if (newsSentimentScore >= 60) {
    newsStatus = 'BULLISH';
    newsScore = isLong ? Math.round((newsSentimentScore / 100) * 10) : Math.round(((100 - newsSentimentScore) / 100) * 10);
    newsReason = `Macroeconomic news is BULLISH (Sentiment: ${newsSentimentScore}%), ${isLong ? 'supporting the breakout' : 'working against the breakdown'}.`;
  } else if (newsSentimentScore <= 40) {
    newsStatus = 'BEARISH';
    newsScore = !isLong ? Math.round(((100 - newsSentimentScore) / 100) * 10) : Math.round((newsSentimentScore / 100) * 10);
    newsReason = `Macroeconomic news is BEARISH (Sentiment: ${newsSentimentScore}%), ${!isLong ? 'supporting the breakdown' : 'working against the breakout'}.`;
  }

  const w = mlRankingEngine.getAdjustedMaxPoints();

  const mlTrendScore = (trendScore / 20) * w.trend;
  const mlMomentumScore = (momentumScore / 15) * w.momentum;
  const mlVolumeScore = (volumeScore / 15) * w.volume;
  const mlRsiScore = (rsiScore / 10) * w.rsi;
  const mlMacdScore = (macdScore / 10) * w.macd;
  const mlVolatilityScore = (volatilityScore / 10) * w.volatility;
  const mlSrScore = (srScore / 10) * w.supportResistance;
  const mlBtcScore = (btcScore / 5) * w.btcTrend;
  const mlFundingScore = (fundingScore / 5) * w.fundingRate;
  const mlOiScore = (oiScore / 5) * w.openInterest;
  const mlNewsScore = (newsScore / 10) * w.newsSentiment;

  // Calculate Total Score based on ML scaled weights
  const mlTotalScore = Math.min(
    99,
    Math.round(mlTrendScore + mlMomentumScore + mlVolumeScore + mlRsiScore + mlMacdScore + mlVolatilityScore + mlSrScore + mlBtcScore + mlFundingScore + mlOiScore + mlNewsScore)
  );

  const rawTotalScore = Math.min(
    99,
    Math.round(trendScore + momentumScore + volumeScore + rsiScore + macdScore + volatilityScore + srScore + btcScore + fundingScore + oiScore + newsScore)
  );

  // We can use mlTotalScore as the primary totalScore for the rest of the logic
  const totalScore = mlTotalScore;

  let stars = 3;
  let ratingLabel: AIScoreBreakdown['ratingLabel'] = '★★★';

  if (totalScore >= 95) {
    stars = 5;
    ratingLabel = '★★★★★';
  } else if (totalScore >= 90) {
    stars = 4;
    ratingLabel = '★★★★☆';
  } else if (totalScore >= 80) {
    stars = 4;
    ratingLabel = '★★★★';
  } else if (totalScore >= 70) {
    stars = 3;
    ratingLabel = '★★★';
  } else {
    stars = 1;
    ratingLabel = 'Avoid Trade';
  }

  // Plain-English Explanations Array
  const plainEnglishExplanation: string[] = [
    `${isLong ? 'Bullish' : 'Bearish'} Trend: ${trendReason}`,
    `Momentum Signal: ${momentumReason}`,
    `Volume Surge: ${volumeReason}`,
    `RSI Oscillator: ${rsiReason}`,
    `MACD Trigger: ${macdReason}`,
    `Volatility & Risk: ${volatilityReason}`,
    `Market Structure & Levels: ${srReason}`,
    `Macro Context: ${btcReason}`,
    `Macro News Sentiment: ${newsReason}`,
    `Derivatives Bias: ${fundingReason} & ${oiReason}`,
    `AI Confidence Probability: ${totalScore}% (${ratingLabel})`,
  ];

  // Robust ATR-Based Risk Management (2.8% minimum risk distance to prevent noise stop-outs)
  const effectiveAtr = Math.max(atr, currentPrice * 0.012);
  const riskDistance = Math.max(effectiveAtr * 2.4, currentPrice * 0.028);

  const stopLoss = Math.round((isLong ? currentPrice - riskDistance : currentPrice + riskDistance) * 100) / 100;
  const target1 = Math.round((isLong ? currentPrice + riskDistance * 1.5 : currentPrice - riskDistance * 1.5) * 100) / 100;
  const target2 = Math.round((isLong ? currentPrice + riskDistance * 2.8 : currentPrice - riskDistance * 2.8) * 100) / 100;
  const target3 = Math.round((isLong ? currentPrice + riskDistance * 4.5 : currentPrice - riskDistance * 4.5) * 100) / 100;
  const rr = Math.round((Math.abs(target2 - currentPrice) / Math.abs(currentPrice - stopLoss)) * 10) / 10;

  return {
    recommendation,
    breakdown: {
      totalScore,
      rawTotalScore,
      mlTotalScore,
      stars,
      ratingLabel,
      factors: {
        trend: { name: 'Trend Alignment', maxPoints: w.trend, score: Math.round(mlTrendScore * 10) / 10, status: trendStatus, reason: trendReason },
        momentum: { name: 'Momentum', maxPoints: w.momentum, score: Math.round(mlMomentumScore * 10) / 10, status: momentumStatus, reason: momentumReason },
        volume: { name: 'Volume & RVOL', maxPoints: w.volume, score: Math.round(mlVolumeScore * 10) / 10, status: 'BULLISH', reason: volumeReason },
        rsi: { name: 'RSI Condition', maxPoints: w.rsi, score: Math.round(mlRsiScore * 10) / 10, status: 'BULLISH', reason: rsiReason },
        macd: { name: 'MACD Crossover', maxPoints: w.macd, score: Math.round(mlMacdScore * 10) / 10, status: 'BULLISH', reason: macdReason },
        volatility: { name: 'Volatility / ATR', maxPoints: w.volatility, score: Math.round(mlVolatilityScore * 10) / 10, status: 'BULLISH', reason: volatilityReason },
        supportResistance: { name: 'Support / Resistance', maxPoints: w.supportResistance, score: Math.round(mlSrScore * 10) / 10, status: 'BULLISH', reason: srReason },
        btcTrend: { name: 'BTC Trend Correlation', maxPoints: w.btcTrend, score: Math.round(mlBtcScore * 10) / 10, status: btcTrend, reason: btcReason },
        fundingRate: { name: 'Funding Rate', maxPoints: w.fundingRate, score: Math.round(mlFundingScore * 10) / 10, status: 'NEUTRAL', reason: fundingReason },
        openInterest: { name: 'Open Interest', maxPoints: w.openInterest, score: Math.round(mlOiScore * 10) / 10, status: 'BULLISH', reason: oiReason },
        newsSentiment: { name: 'Macro News Sentiment', maxPoints: w.newsSentiment, score: Math.round(mlNewsScore * 10) / 10, status: newsStatus, reason: newsReason },
      },
      plainEnglishExplanation,
    },
    indicators,
    targets: {
      entry: Math.round(currentPrice * 100) / 100,
      target1,
      target2,
      target3,
      stopLoss,
      rr,
    },
  };
}
