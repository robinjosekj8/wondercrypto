export type Timeframe = '1m' | '5m' | '15m' | '1H' | '4H' | '1D';

export type SignalType = 'LONG' | 'SHORT' | 'WAIT';

export interface Candle {
  time: number; // Unix timestamp in seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TechnicalIndicators {
  ema20: number;
  ema50: number;
  ema200: number;
  vwap: number;
  rsi: number;
  macd: {
    macdLine: number;
    signalLine: number;
    histogram: number;
  };
  atr: number;
  bollingerBands: {
    upper: number;
    middle: number;
    lower: number;
  };
  supportLevels: number[];
  resistanceLevels: number[];
  orderBlocks?: {
    type: 'BULLISH' | 'BEARISH';
    priceHigh: number;
    priceLow: number;
  }[];
  fairValueGaps?: {
    type: 'BULLISH' | 'BEARISH';
    top: number;
    bottom: number;
  }[];
}

export interface AIScoreFactor {
  name: string;
  maxPoints: number;
  score: number;
  status: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  reason: string;
}

export interface AIScoreBreakdown {
  totalScore: number; // out of 100
  rawTotalScore?: number; // original heuristics score
  mlTotalScore?: number; // ml adjusted score
  stars: number; // 1 to 5
  ratingLabel: '★★★★★' | '★★★★☆' | '★★★★' | '★★★' | 'Avoid Trade';
  factors: {
    trend: AIScoreFactor;
    momentum: AIScoreFactor;
    volume: AIScoreFactor;
    rsi: AIScoreFactor;
    macd: AIScoreFactor;
    volatility: AIScoreFactor;
    supportResistance: AIScoreFactor;
    btcTrend: AIScoreFactor;
    fundingRate: AIScoreFactor;
    openInterest: AIScoreFactor;
    newsSentiment: AIScoreFactor;
  };
  plainEnglishExplanation: string[];
}

export interface TradeOpportunity {
  id: string;
  symbol: string; // e.g. "BTCUSDT"
  coinName: string; // "Bitcoin"
  icon: string;
  currentPrice: number;
  change24h: number;
  volume24h: number;
  recommendation: SignalType;
  confidenceScore: number; // 0 - 100
  starRating: string;
  expectedProfitPct: number;
  expectedHoldingTime: string; // e.g., "4h - 12h"
  riskRewardRatio: number; // e.g. 2.8 (1:2.8)
  strategyName: string; // e.g., "EMA Pullback", "Liquidity Sweep"
  entryPrice: number;
  target1: number;
  target2: number;
  target3: number;
  stopLoss: number;
  suggestedPositionSizePct: number;
  maxRiskPct: number;
  timeframe: Timeframe;
  aiBreakdown: AIScoreBreakdown;
  candles?: Candle[];
  indicators?: TechnicalIndicators;
  newsIntelligence?: NewsIntelligence;
}

export interface MarketOverview {
  fearAndGreedIndex: {
    value: number;
    classification: 'Extreme Fear' | 'Fear' | 'Neutral' | 'Greed' | 'Extreme Greed';
  };
  btcTrend: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  ethTrend: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  btcDominance: number; // e.g. 54.2%
  totalMarketCap: number; // in USD
  total24hVolume: number; // in USD
  topGainers: { symbol: string; coinName: string; price: number; change24h: number }[];
  topLosers: { symbol: string; coinName: string; price: number; change24h: number }[];
  trendingCoins: { symbol: string; coinName: string; price: number; change24h: number }[];
}

export interface StrategyDetail {
  id: string;
  name: string;
  category: 'Trend' | 'Breakout' | 'Reversal' | 'Smart Money Concepts' | 'Institutional';
  description: string;
  entryRules: string[];
  exitRules: string[];
  whyItWorks: string;
  historicalWinRate: number; // percentage
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY HIGH';
  idealMarketConditions: string;
  keyIndicators: string[];
}

export interface Position {
  id: string;
  symbol: string;
  type: 'LONG' | 'SHORT';
  entryPrice: number;
  currentPrice: number;
  amount: number;
  leverage: number;
  tp: number;
  sl: number;
  pnl: number;
  pnlPct: number;
  status: 'OPEN' | 'CLOSED';
  openedAt: string;
  closedAt?: string;
  lastUpdatedAt?: string;
  strategyUsed: string;
  aiScoreAtEntry: number;
}

export interface BacktestResult {
  symbol: string;
  timeframe: Timeframe;
  strategyName: string;
  dateRange: string;
  netProfitPct: number;
  totalTrades: number;
  winRatePct: number;
  avgTradePct: number;
  maxDrawdownPct: number;
  losingTradesCount: number;
  equityCurve: { time: string; equity: number }[];
  tradesLog: {
    id: number;
    date: string;
    type: 'LONG' | 'SHORT';
    entry: number;
    exit: number;
    pnlPct: number;
    result: 'WIN' | 'LOSS';
    holdingPeriod: string;
  }[];
}

export interface AlertRule {
  id: string;
  symbol: string;
  conditionType: 'CONFIDENCE_GREATER' | 'RSI_LESS' | 'EMA_CROSSOVER' | 'BREAKOUT' | 'VOLUME_SPIKE';
  targetValue: number;
  enabled: boolean;
  notifyBrowser: boolean;
  notifyDiscord: boolean;
  createdAt: string;
  triggeredCount: number;
}

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  timeAgo: string;
  url: string;
  sentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  relatedCoins: string[];
}

export interface EconomicEvent {
  id: string;
  date: string;
  time: string;
  event: string;
  country: string;
  impact: 'HIGH' | 'MEDIUM' | 'LOW';
  actual?: string;
  forecast?: string;
  previous?: string;
}

export interface WhaleTransaction {
  id: string;
  timestamp: string;
  coin: string;
  amount: number;
  usdValue: number;
  from: string;
  to: string;
  type: 'EXCHANGE_DEPOSIT' | 'EXCHANGE_WITHDRAWAL' | 'WALLET_TRANSFER';
}

export type AllocationStrategy = 'AI_SCORE_WEIGHTED' | 'KELLY_RISK_REWARD' | 'EQUAL_WEIGHT';

export interface BasketItemAllocation {
  opportunity: TradeOpportunity;
  allocatedCapital: number;
  allocatedPercentage: number;
  calculatedQuantity: number;
  weightingScore: number;
}

export interface NewsHeadline {
  source: string;
  timeAgo: string;
  title: string;
  url: string;
  sentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
}

export interface NewsIntelligence {
  symbol: string;
  sentimentScore: number; // 0-100
  aiCrossCheckReasoning: string;
  headlines: NewsHeadline[];
}
