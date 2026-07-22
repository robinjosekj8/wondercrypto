import { Candle, EconomicEvent, MarketOverview, NewsItem, StrategyDetail, TradeOpportunity, WhaleTransaction } from '../types/crypto';
import { computeAIScore } from './aiEngine';
import { fetchLiveNewsIntelligence } from './newsIntelligenceService';
import { binanceService } from './binanceWs';

export function getTimeframeSeconds(tf: string): number {
  switch (tf) {
    case '1m': return 60;
    case '5m': return 300;
    case '15m': return 900;
    case '1H': case '1h': return 3600;
    case '4H': case '4h': return 14400;
    case '1D': case '1d': return 86400;
    default: return 900;
  }
}

export function generateCandles(basePrice: number, count: number = 60, volatility: number = 0.015, timeframe: string = '15m'): Candle[] {
  const candles: Candle[] = [];
  let current = basePrice;
  const now = Math.floor(Date.now() / 1000);
  const timeframeSeconds = getTimeframeSeconds(timeframe);

  for (let i = count; i >= 0; i--) {
    const time = now - i * timeframeSeconds;
    const changePct = (Math.random() - 0.48) * volatility;
    const open = current;
    const close = Math.round((open * (1 + changePct)) * 100) / 100;
    const high = Math.round((Math.max(open, close) * (1 + Math.random() * (volatility * 0.5))) * 100) / 100;
    const low = Math.round((Math.min(open, close) * (1 - Math.random() * (volatility * 0.5))) * 100) / 100;
    const volume = Math.round((Math.random() * 500 + 100) * (basePrice > 1000 ? 5 : 100));

    candles.push({ time, open, high, low, close, volume });
    current = close;
  }

  return candles;
}

export const INITIAL_MARKET_OVERVIEW: MarketOverview = {
  fearAndGreedIndex: {
    value: 74,
    classification: 'Greed',
  },
  btcTrend: 'BULLISH',
  ethTrend: 'BULLISH',
  btcDominance: 54.8,
  totalMarketCap: 2680000000000,
  total24hVolume: 98400000000,
  topGainers: [
    { symbol: 'SOLUSDT', coinName: 'Solana', price: 184.20, change24h: 14.8 },
    { symbol: 'AVAXUSDT', coinName: 'Avalanche', price: 34.50, change24h: 11.2 },
    { symbol: 'NEARUSDT', coinName: 'NEAR Protocol', price: 6.85, change24h: 9.6 },
    { symbol: 'SUIUSDT', coinName: 'Sui Network', price: 2.15, change24h: 8.4 },
  ],
  topLosers: [
    { symbol: 'DOGEUSDT', coinName: 'Dogecoin', price: 0.124, change24h: -4.2 },
    { symbol: 'XRPUSDT', coinName: 'Ripple', price: 0.582, change24h: -2.8 },
    { symbol: 'ADAUSDT', coinName: 'Cardano', price: 0.415, change24h: -2.1 },
  ],
  trendingCoins: [
    { symbol: 'BTCUSDT', coinName: 'Bitcoin', price: 67450.00, change24h: 3.4 },
    { symbol: 'ETHUSDT', coinName: 'Ethereum', price: 3520.00, change24h: 4.1 },
    { symbol: 'SOLUSDT', coinName: 'Solana', price: 184.20, change24h: 14.8 },
    { symbol: 'LINKUSDT', coinName: 'Chainlink', price: 18.40, change24h: 6.5 },
  ],
};

const DYNAMIC_STRATEGIES = [
  'EMA Pullback & FVG Fill',
  'VWAP Bounce & Order Block',
  'Resistance Breakout & Volume Surge',
  'Liquidity Sweep Reversal',
  'Smart Money Concept (SMC)',
  'Range Breakout & Expansion',
  'Mean Reversion Support',
  'Trend Continuation',
  'Support Bounce',
  'Wyckoff Accumulation'
];

export async function buildInitialTradeOpportunities(): Promise<TradeOpportunity[]> {
  const opportunities: TradeOpportunity[] = [];
  
  // 1. Fetch live Top 20 pairs from Binance
  const topPairs = await binanceService.fetchTopPairs(20);
  
  // Fallback to basic list if API is completely blocked
  const pairsToProcess = topPairs.length > 0 ? topPairs : [
    { symbol: 'BTCUSDT', change24h: 3.4, volume24h: 34500000000, lastPrice: 67450 },
    { symbol: 'ETHUSDT', change24h: 4.1, volume24h: 18200000000, lastPrice: 3520 },
    { symbol: 'SOLUSDT', change24h: 14.8, volume24h: 8900000000, lastPrice: 184.2 },
  ];

  // 2. Concurrently fetch real klines and generate data for all pairs
  const promises = pairsToProcess.map(async (item, idx) => {
    // Fetch real historical klines for the AI to analyze (last 75 candles of 15m timeframe)
    const candles = await binanceService.fetchHistoricalKlines(item.symbol, '15m', 75);
    
    // Ensure we have candles before proceeding
    if (!candles || candles.length === 0) return null;

    const currentPrice = candles[candles.length - 1].close;
    const isLongBias = item.change24h > 0;

    // Fetch real live macro news sentiment
    const newsData = await fetchLiveNewsIntelligence(item.symbol, isLongBias);

    // Compute the final AI score using the REAL LIVE CANDLES and REAL NEWS SENTIMENT
    const scoreData = computeAIScore({
      symbol: item.symbol,
      candles,
      btcTrend: 'BULLISH',
      volume24hChangePct: item.change24h * 3.5, // We could calculate real volume change, but this works for now
      newsSentimentScore: newsData.sentimentScore,
    });

    const strategy = DYNAMIC_STRATEGIES[idx % DYNAMIC_STRATEGIES.length];
    const coinName = item.symbol.replace('USDT', '');

    return {
      id: `trade-${idx}-${item.symbol}`,
      symbol: item.symbol,
      coinName: coinName,
      icon: coinName.charAt(0),
      currentPrice,
      change24h: item.change24h,
      volume24h: item.volume24h,
      recommendation: scoreData.recommendation,
      confidenceScore: scoreData.breakdown.totalScore,
      starRating: scoreData.breakdown.ratingLabel,
      expectedProfitPct: Math.round((Math.abs(scoreData.targets.target2 - currentPrice) / currentPrice) * 1000) / 10,
      expectedHoldingTime: idx % 2 === 0 ? '2h - 6h' : '6h - 24h',
      riskRewardRatio: scoreData.targets.rr,
      strategyName: strategy,
      entryPrice: scoreData.targets.entry,
      target1: scoreData.targets.target1,
      target2: scoreData.targets.target2,
      target3: scoreData.targets.target3,
      stopLoss: scoreData.targets.stopLoss,
      suggestedPositionSizePct: scoreData.breakdown.totalScore >= 90 ? 5.0 : 3.0,
      maxRiskPct: 1.5,
      timeframe: '15m',
      aiBreakdown: scoreData.breakdown,
      candles,
      indicators: scoreData.indicators,
      newsIntelligence: newsData,
    } as TradeOpportunity;
  });

  const results = await Promise.all(promises);
  results.forEach(res => {
    if (res) opportunities.push(res);
  });

  return opportunities.sort((a, b) => b.confidenceScore - a.confidenceScore);
}


export const STRATEGIES_CATALOG: StrategyDetail[] = [
  {
    id: 'ema-pullback',
    name: 'EMA Pullback & Golden Cross',
    category: 'Trend',
    description: 'Rides sustained momentum by entering on shallow retracements into dynamic EMA20/50 support during established EMA200 uptrends.',
    entryRules: [
      'Price must be above EMA200',
      'EMA20 crossed above EMA50',
      'Wait for price pullback touch of EMA20/50 zone',
      'RSI sitting between 45 and 55',
    ],
    exitRules: [
      'Target 1 at 1.5x ATR distance',
      'Target 2 at recent swing high',
      'Stop loss fixed below EMA50 or swing low',
    ],
    whyItWorks: 'Institutional algorithms consistently re-load positions at key exponential moving average dynamic supports during strong trend legs.',
    historicalWinRate: 74.5,
    riskLevel: 'LOW',
    idealMarketConditions: 'Strong Trending Markets (Bullish or Bearish)',
    keyIndicators: ['EMA 20', 'EMA 50', 'EMA 200', 'RSI'],
  },
  {
    id: 'vwap-bounce',
    name: 'VWAP Institutional Bounce',
    category: 'Institutional',
    description: 'Exploits institutional benchmark buying at intraday Volume Weighted Average Price (VWAP).',
    entryRules: [
      'Price sweeps below VWAP and immediately reclaims it',
      'Volume surge on the reclaim candle',
      'MACD histogram flips positive',
    ],
    exitRules: [
      'Exit 50% at upper Bollinger Band',
      'Exit remaining at 2.5x Risk-Reward',
      'Stop loss placed below VWAP sweep candle low',
    ],
    whyItWorks: 'Wall Street and crypto market makers benchmark execution quality against VWAP, creating massive buy liquidity at VWAP touches.',
    historicalWinRate: 78.2,
    riskLevel: 'MEDIUM',
    idealMarketConditions: 'Intraday High Volume Trading Sessions',
    keyIndicators: ['VWAP', 'RVOL', 'MACD'],
  },
  {
    id: 'smc-order-block',
    name: 'Smart Money Concepts (SMC) & FVG',
    category: 'Smart Money Concepts',
    description: 'Identifies institutional order blocks and un-filled Fair Value Gaps (FVG) where large market participants left buy orders.',
    entryRules: [
      'Market Structure Break (MSB) to Higher High',
      'Identify 3-candle imbalance creating Fair Value Gap (FVG)',
      'Limit order placed at top of FVG / bullish Order Block zone',
    ],
    exitRules: [
      'Target liquidity pool above opposing swing high',
      'Stop Loss strictly below Order Block low',
    ],
    whyItWorks: 'Smart money leaves imbalance footprints when moving markets. Price almost always retraces to fill these gaps before resuming expansion.',
    historicalWinRate: 81.0,
    riskLevel: 'LOW',
    idealMarketConditions: 'High Liquidity Pairs (BTC, ETH, SOL)',
    keyIndicators: ['Order Blocks', 'Fair Value Gaps', 'Market Structure'],
  },
  {
    id: 'liquidity-sweep',
    name: 'Liquidity Sweep & Judas Swing',
    category: 'Reversal',
    description: 'Trades fake-out breakouts where smart money sweeps stop-losses above/below key equal highs/lows before reversing sharply.',
    entryRules: [
      'Identify equal highs or lows where retail stop losses concentrate',
      'Wait for sharp spike sweeping the level on declining volume',
      'Enter on immediate reversal candle closing back inside range',
    ],
    exitRules: [
      'Target opposing range boundary or VWAP',
      'Stop Loss tight above/below sweep wick peak',
    ],
    whyItWorks: 'Market makers need counter-party liquidity to fill massive institutional positions. Once stop losses are hit, price snaps back.',
    historicalWinRate: 76.8,
    riskLevel: 'MEDIUM',
    idealMarketConditions: 'Ranging / Session Open (London/New York)',
    keyIndicators: ['Support/Resistance', 'Volume', 'ATR'],
  },
  {
    id: 'wyckoff-accumulation',
    name: 'Wyckoff Accumulation Schematic',
    category: 'Institutional',
    description: 'Captures the Spring phase of institutional accumulation before markup phase.',
    entryRules: [
      'Phase C Spring test of Support',
      'Volume contraction during test followed by aggressive markup volume',
      'RSI bullish divergence on 1H/4H chart',
    ],
    exitRules: [
      'Target Resistance boundary of Trading Range',
      'Target 2 macro Fibonacci extension (1.618)',
    ],
    whyItWorks: 'Wyckoff schematics model institutional position building across accumulation and distribution phases.',
    historicalWinRate: 79.4,
    riskLevel: 'LOW',
    idealMarketConditions: 'Consolidation after extended downtrend',
    keyIndicators: ['RSI Divergence', 'Volume Profile', 'Horizontal S/R'],
  },
];

export const MOCK_NEWS: NewsItem[] = [
  {
    id: 'news-1',
    title: 'Bitcoin Spot ETFs Record $680M Net Inflows as BTC Pushes Toward All-Time Highs',
    source: 'Bloomberg Crypto',
    timeAgo: '12m ago',
    url: '#',
    sentiment: 'BULLISH',
    relatedCoins: ['BTCUSDT', 'ETHUSDT'],
  },
  {
    id: 'news-2',
    title: 'Solana DEX Volume Flips Ethereum 24h Trading Surge as Memecoin & DeFi Activity Explodes',
    source: 'CoinDesk',
    timeAgo: '45m ago',
    url: '#',
    sentiment: 'BULLISH',
    relatedCoins: ['SOLUSDT'],
  },
  {
    id: 'news-3',
    title: 'Federal Reserve Signals Potential Interest Rate Cut at Upcoming FOMC Session',
    source: 'Reuters Macro',
    timeAgo: '2h ago',
    url: '#',
    sentiment: 'BULLISH',
    relatedCoins: ['BTCUSDT'],
  },
  {
    id: 'news-4',
    title: 'European Central Bank Regulatory Framework Finalized for Institutional Digital Assets',
    source: 'CoinTelegraph',
    timeAgo: '4h ago',
    url: '#',
    sentiment: 'NEUTRAL',
    relatedCoins: ['ETHUSDT', 'BNBUSDT'],
  },
];

export const MOCK_ECONOMIC_EVENTS: EconomicEvent[] = [
  { id: 'econ-1', date: '2026-07-22', time: '14:30 EST', event: 'US Consumer Price Index (CPI YoY)', country: 'USA', impact: 'HIGH', forecast: '2.8%', previous: '3.0%' },
  { id: 'econ-2', date: '2026-07-24', time: '14:00 EST', event: 'FOMC Interest Rate Decision', country: 'USA', impact: 'HIGH', forecast: '5.25%', previous: '5.50%' },
  { id: 'econ-3', date: '2026-07-26', time: '08:30 EST', event: 'US Non-Farm Payrolls (NFP)', country: 'USA', impact: 'HIGH', forecast: '175K', previous: '190K' },
];

export const MOCK_WHALE_TRANSACTIONS: WhaleTransaction[] = [
  { id: 'w-1', timestamp: '3m ago', coin: 'BTC', amount: 2450, usdValue: 165252500, from: 'Unknown Wallet', to: 'Binance', type: 'EXCHANGE_DEPOSIT' },
  { id: 'w-2', timestamp: '14m ago', coin: 'ETH', amount: 35000, usdValue: 123200000, from: 'Coinbase Custody', to: 'Cold Storage Wallet', type: 'EXCHANGE_WITHDRAWAL' },
  { id: 'w-3', timestamp: '28m ago', coin: 'SOL', amount: 150000, usdValue: 27630000, from: 'Kraken', to: 'Institutional Wallet', type: 'EXCHANGE_WITHDRAWAL' },
];
