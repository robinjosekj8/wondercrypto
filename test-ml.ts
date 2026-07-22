import { mlRankingEngine, MLFeatures } from './src/services/mlRankingEngine.js';

console.log("=== ML Ranking Engine Automated Verification ===\n");

// 1. Initial Weights
const initialWeights = mlRankingEngine.getWeights();
console.log("Initial Weights:");
console.log(initialWeights);
console.log("Adjusted Max Points (Initial):");
console.log(mlRankingEngine.getAdjustedMaxPoints());
console.log("\n");

// 2. Mock Training Data
// We'll create scenarios where 'RSI' is a great predictor (always high for WIN, low for LOSS)
// and 'Trend' is a terrible predictor (always low for WIN, high for LOSS).
const trainingData = [];

for (let i = 0; i < 50; i++) {
  // WIN scenarios: RSI is good (10), Trend is bad (2)
  trainingData.push({
    features: {
      trend: 2,
      momentum: 8,
      volume: 8,
      rsi: 10, // Perfect RSI
      macd: 5,
      volatility: 5,
      supportResistance: 5,
      btcTrend: 3,
      fundingRate: 3,
      openInterest: 3
    },
    isWin: true
  });

  // LOSS scenarios: RSI is bad (2), Trend is high (18)
  trainingData.push({
    features: {
      trend: 18, // High trend but it's a loss trap
      momentum: 5,
      volume: 5,
      rsi: 2, // Bad RSI
      macd: 5,
      volatility: 5,
      supportResistance: 5,
      btcTrend: 3,
      fundingRate: 3,
      openInterest: 3
    },
    isWin: false
  });
}

console.log("Training on 100 historical simulated trades...\n");

// 3. Train
mlRankingEngine.batchTrain(trainingData);

// 4. Verify new weights
const newWeights = mlRankingEngine.getWeights();
const newPoints = mlRankingEngine.getAdjustedMaxPoints();

console.log("Updated Weights:");
console.log(newWeights);
console.log("Adjusted Max Points (After Training):");
console.log(newPoints);

// 5. Verification Assertions
let passed = true;

// RSI weight should have increased because it's positively correlated with wins
if (newWeights.rsi > initialWeights.rsi) {
  console.log("✅ SUCCESS: RSI weight increased due to positive correlation.");
} else {
  console.log("❌ FAILED: RSI weight did not increase.");
  passed = false;
}

// Trend weight should have decreased because it's negatively correlated with wins
if (newWeights.trend < initialWeights.trend) {
  console.log("✅ SUCCESS: Trend weight decreased due to negative correlation.");
} else {
  console.log("❌ FAILED: Trend weight did not decrease.");
  passed = false;
}

if (passed) {
  console.log("\n🎉 All automated verification tests passed!");
} else {
  console.log("\n⚠️ Some automated verification tests failed.");
}
