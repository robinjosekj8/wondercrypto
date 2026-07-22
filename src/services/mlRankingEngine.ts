export interface MLFeatures {
  trend: number;
  momentum: number;
  volume: number;
  rsi: number;
  macd: number;
  volatility: number;
  supportResistance: number;
  btcTrend: number;
  fundingRate: number;
  openInterest: number;
  newsSentiment: number;
}

export interface MLWeights {
  trend: number;
  momentum: number;
  volume: number;
  rsi: number;
  macd: number;
  volatility: number;
  supportResistance: number;
  btcTrend: number;
  fundingRate: number;
  openInterest: number;
  newsSentiment: number;
  bias: number;
}

const DEFAULT_WEIGHTS: MLWeights = {
  trend: 20.0,
  momentum: 15.0,
  volume: 15.0,
  rsi: 10.0,
  macd: 10.0,
  volatility: 10.0,
  supportResistance: 10.0,
  btcTrend: 5.0,
  fundingRate: 5.0,
  openInterest: 5.0,
  newsSentiment: 10.0,
  bias: -60.0,
};

const STORAGE_KEY = 'ai_crypto_ml_weights';
const LEARNING_RATE = 0.01;

class MLRankingEngine {
  private weights: MLWeights;

  constructor() {
    this.weights = this.loadWeights();
  }

  private loadWeights(): MLWeights {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          return JSON.parse(stored);
        }
      }
    } catch (e) {
      console.warn('Failed to load ML weights from localStorage', e);
    }
    return { ...DEFAULT_WEIGHTS };
  }

  public saveWeights(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.weights));
      }
    } catch (e) {
      console.warn('Failed to save ML weights to localStorage', e);
    }
  }

  public getWeights(): MLWeights {
    return { ...this.weights };
  }

  /**
   * Returns weights scaled to sum roughly to 115 (the original max points sum + news)
   * This is used by the aiEngine to display "Max Points".
   */
  public getAdjustedMaxPoints(): Omit<MLWeights, 'bias'> {
    const w = this.weights;
    // Discard negative weights for point allocation, set to min 1
    const getPositive = (val: number) => Math.max(1, val);
    
    let sum = 0;
    const positiveWeights: any = {};
    const keys = Object.keys(w).filter(k => k !== 'bias') as Array<keyof MLFeatures>;
    
    keys.forEach(k => {
      const val = getPositive(w[k]);
      positiveWeights[k] = val;
      sum += val;
    });

    const scale = 115 / sum;
    const scaled: any = {};
    keys.forEach(k => {
      scaled[k] = Math.round(positiveWeights[k] * scale * 10) / 10;
    });

    return scaled as Omit<MLWeights, 'bias'>;
  }

  /**
   * Predict probability [0, 1] of a successful trade given features.
   * Features should be the raw points awarded by the heuristics.
   */
  public predict(features: MLFeatures): number {
    const logit = this.computeLogit(features);
    return this.sigmoid(logit);
  }

  private computeLogit(features: MLFeatures): number {
    let logit = this.weights.bias;
    logit += features.trend * (this.weights.trend / 20.0);
    logit += features.momentum * (this.weights.momentum / 15.0);
    logit += features.volume * (this.weights.volume / 15.0);
    logit += features.rsi * (this.weights.rsi / 10.0);
    logit += features.macd * (this.weights.macd / 10.0);
    logit += features.volatility * (this.weights.volatility / 10.0);
    logit += features.supportResistance * (this.weights.supportResistance / 10.0);
    logit += features.btcTrend * (this.weights.btcTrend / 5.0);
    logit += features.fundingRate * (this.weights.fundingRate / 5.0);
    logit += features.openInterest * (this.weights.openInterest / 5.0);
    logit += features.newsSentiment * (this.weights.newsSentiment / 10.0);
    
    // Scale down logit to a reasonable range to prevent saturation
    return logit * 0.1; 
  }

  private sigmoid(z: number): number {
    return 1 / (1 + Math.exp(-z));
  }

  /**
   * Train model with a single trade result.
   * @param features the AI score points at entry
   * @param isWin 1 for win, 0 for loss
   */
  public train(features: MLFeatures, isWin: boolean): void {
    const y = isWin ? 1 : 0;
    const yHat = this.predict(features);
    const error = y - yHat;

    // We scale features so the updates are roughly uniform
    this.weights.trend += LEARNING_RATE * error * (features.trend / 20.0);
    this.weights.momentum += LEARNING_RATE * error * (features.momentum / 15.0);
    this.weights.volume += LEARNING_RATE * error * (features.volume / 15.0);
    this.weights.rsi += LEARNING_RATE * error * (features.rsi / 10.0);
    this.weights.macd += LEARNING_RATE * error * (features.macd / 10.0);
    this.weights.volatility += LEARNING_RATE * error * (features.volatility / 10.0);
    this.weights.supportResistance += LEARNING_RATE * error * (features.supportResistance / 10.0);
    this.weights.btcTrend += LEARNING_RATE * error * (features.btcTrend / 5.0);
    this.weights.fundingRate += LEARNING_RATE * error * (features.fundingRate / 5.0);
    this.weights.openInterest += LEARNING_RATE * error * (features.openInterest / 5.0);
    this.weights.newsSentiment += LEARNING_RATE * error * (features.newsSentiment / 10.0);
    
    this.weights.bias += LEARNING_RATE * error;
  }

  /**
   * Train on a batch of historical trades.
   */
  public batchTrain(data: { features: MLFeatures; isWin: boolean }[]): void {
    if (data.length === 0) return;
    
    // Run multiple epochs
    const epochs = 5;
    for (let e = 0; e < epochs; e++) {
      for (const item of data) {
        this.train(item.features, item.isWin);
      }
    }
    
    this.saveWeights();
  }
}

export const mlRankingEngine = new MLRankingEngine();
