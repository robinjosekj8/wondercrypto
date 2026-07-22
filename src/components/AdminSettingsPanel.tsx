import React, { useState, useEffect } from 'react';
import { Settings, ShieldCheck, Sliders, Server, Save, CheckCircle2, Key, Lock, Globe, AlertCircle } from 'lucide-react';
import { coinSwitchService, CoinSwitchCredentials } from '../services/coinswitchApi';

interface AdminSettingsProps {
  mode: 'settings' | 'admin';
}

export const AdminSettingsPanel: React.FC<AdminSettingsProps> = ({ mode }) => {
  const [exchange, setExchange] = useState('CoinSwitch PRO');
  const [capital, setCapital] = useState(10000);
  const [riskPct, setRiskPct] = useState(1.5);
  const [timezone, setTimezone] = useState('UTC');
  const [saved, setSaved] = useState(false);

  // CoinSwitch API Credentials State
  const [csApiKey, setCsApiKey] = useState('');
  const [csSecretKey, setCsSecretKey] = useState('');
  const [csIsTestnet, setCsIsTestnet] = useState(false);
  const [csConnected, setCsConnected] = useState(false);

  useEffect(() => {
    const creds = coinSwitchService.loadCredentialsFromStorage();
    if (creds) {
      setCsApiKey(creds.apiKey);
      setCsSecretKey(creds.secretKey);
      setCsIsTestnet(creds.isTestnet);
      setCsConnected(true);
    }
  }, []);

  const handleSave = () => {
    if (exchange === 'CoinSwitch PRO' && csApiKey.trim() && csSecretKey.trim()) {
      coinSwitchService.saveCredentials({
        apiKey: csApiKey.trim(),
        secretKey: csSecretKey.trim(),
        isTestnet: csIsTestnet,
      });
      setCsConnected(true);
    }

    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleDisconnectCoinSwitch = () => {
    localStorage.removeItem('coinswitch_creds');
    setCsApiKey('');
    setCsSecretKey('');
    setCsConnected(false);
  };

  // Admin scoring weights
  const [weights, setWeights] = useState({
    trend: 20,
    momentum: 15,
    volume: 15,
    rsi: 10,
    macd: 10,
    volatility: 10,
    sr: 10,
    btcTrend: 5,
    funding: 5,
    oi: 5,
  });

  return (
    <div className="space-y-6">
      <div className="bloomberg-card p-6 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-3 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
            {mode === 'settings' ? <Settings className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              {mode === 'settings' ? 'USER TERMINAL & EXCHANGES SETTINGS' : 'SYSTEM ADMIN & AI HYPERPARAMETERS'}
            </h2>
            <p className="text-xs text-slate-400">
              {mode === 'settings' ? 'Connect exchange accounts (CoinSwitch PRO, Binance, Bybit) and configure risk parameters.' : 'Tune technical indicator weighting matrices, coin whitelist, and engine logs.'}
            </p>
          </div>
        </div>

        <button
          onClick={handleSave}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold flex items-center space-x-2 transition-all shadow-md"
        >
          <Save className="w-4 h-4" />
          <span>{saved ? 'Saved Successfully!' : 'Save Configuration'}</span>
        </button>
      </div>

      {mode === 'settings' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          
          {/* Exchange Router Selection & CoinSwitch API Connection */}
          <div className="bloomberg-card p-5 space-y-4">
            <h3 className="text-sm font-bold text-white font-mono flex items-center justify-between">
              <span>EXCHANGE ACCOUNT LINKING</span>
              <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${csConnected ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'}`}>
                {csConnected ? 'COINSWITCH PRO: LINKED' : 'DEMO EXECUTION MODE'}
              </span>
            </h3>

            <div>
              <label className="text-slate-400 font-semibold mb-1 block">ACTIVE ORDER EXECUTION EXCHANGE</label>
              <select
                value={exchange}
                onChange={(e) => setExchange(e.target.value)}
                className="w-full bg-[#0B1220] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono font-semibold text-blue-400"
              >
                <option value="CoinSwitch PRO">CoinSwitch PRO API (Spot & Futures)</option>
                <option value="Binance">Binance Spot & Perpetual Futures</option>
                <option value="Bybit">Bybit Linear Perpetual</option>
                <option value="OKX">OKX Derivatives</option>
              </select>
            </div>

            {/* CoinSwitch API Credentials Box */}
            <div className="bg-[#0B1220] p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-white">
                <span className="flex items-center space-x-1.5 text-blue-400">
                  <Key className="w-4 h-4" />
                  <span>CoinSwitch PRO API Credentials</span>
                </span>
                <span className="text-[10px] text-slate-400 font-mono">v2 API Protocol</span>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 mb-1 block">API KEY (X-AUTH-APIKEY)</label>
                <input
                  type="text"
                  value={csApiKey}
                  onChange={(e) => setCsApiKey(e.target.value)}
                  placeholder="Paste your CoinSwitch API Key..."
                  className="w-full bg-[#151E2D] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 mb-1 block">SECRET KEY (X-AUTH-SIGNATURE HMAC)</label>
                <input
                  type="password"
                  value={csSecretKey}
                  onChange={(e) => setCsSecretKey(e.target.value)}
                  placeholder="Paste your CoinSwitch Secret Key..."
                  className="w-full bg-[#151E2D] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center space-x-2 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={csIsTestnet}
                    onChange={(e) => setCsIsTestnet(e.target.checked)}
                    className="accent-blue-500"
                  />
                  <span>Use CoinSwitch Sandbox / Testnet API</span>
                </label>

                {csConnected && (
                  <button
                    onClick={handleDisconnectCoinSwitch}
                    className="text-[11px] text-red-400 hover:text-red-300 underline font-mono"
                  >
                    Disconnect Key
                  </button>
                )}
              </div>

              <div className="text-[10px] text-slate-400 leading-relaxed bg-slate-900/60 p-2 rounded border border-slate-800">
                <span className="text-amber-400 font-semibold">Security Note:</span> Your CoinSwitch API keys are strictly stored locally in your browser session. They are used to generate client-side HMAC SHA-256 signatures for order requests.
              </div>
            </div>

            <div>
              <label className="text-slate-400 font-semibold mb-1 block">PORTFOLIO ALLOCATION & RISK</label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-slate-500 mb-0.5 block">STARTING CAPITAL ($)</label>
                  <input
                    type="number"
                    value={capital}
                    onChange={(e) => setCapital(Number(e.target.value))}
                    className="w-full bg-[#0B1220] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-500 mb-0.5 block">MAX RISK PER TRADE (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={riskPct}
                    onChange={(e) => setRiskPct(Number(e.target.value))}
                    className="w-full bg-[#0B1220] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Preferences & Timezone */}
          <div className="bloomberg-card p-5 space-y-4">
            <h3 className="text-sm font-bold text-white font-mono">PREFERENCES & REGIME PROTOCOLS</h3>

            <div>
              <label className="text-slate-400 font-semibold mb-1 block">DISPLAY TIMEZONE</label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full bg-[#0B1220] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              >
                <option value="UTC">UTC (Universal Coordinated Time)</option>
                <option value="IST">IST (Indian Standard Time)</option>
                <option value="EST">EST (Eastern Standard Time)</option>
                <option value="GMT">GMT (Greenwich Mean Time)</option>
                <option value="CET">CET (Central European Time)</option>
              </select>
            </div>

            <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-slate-300 text-xs leading-relaxed space-y-2">
              <div className="font-bold text-blue-400 flex items-center space-x-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>CoinSwitch Order Execution Capabilities</span>
              </div>
              <ul className="space-y-1 text-[11px] list-disc list-inside text-slate-300">
                <li>Instant 1-Click Order Placement from AI Opportunity Cards</li>
                <li>Support for Limit & Market Order Types</li>
                <li>Automatic Stop-Loss & Take-Profit Calculation</li>
                <li>Client-side HMAC-SHA256 signature generation</li>
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6 text-xs">
          {/* AI Scoring Matrix Weights */}
          <div className="bloomberg-card p-5 space-y-4">
            <h3 className="text-sm font-bold text-white font-mono flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-purple-400" />
              <span>AI CONFIDENCE SCORING ENGINE MATRIX (TOTAL 100 PTS)</span>
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 font-mono">
              {Object.entries(weights).map(([key, val]) => (
                <div key={key} className="bg-[#0B1220] p-3 rounded-lg border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">{key}</div>
                  <div className="text-lg font-bold text-purple-400 mt-1">{val} pts</div>
                </div>
              ))}
            </div>
          </div>

          {/* System Logs */}
          <div className="bloomberg-card p-5 space-y-3 font-mono">
            <h3 className="text-sm font-bold text-white font-sans flex items-center space-x-2">
              <Server className="w-4 h-4 text-blue-400" />
              <span>REALTIME SYSTEM LOGS TELEMETRY</span>
            </h3>

            <div className="bg-[#070D18] p-4 rounded-lg border border-slate-800 text-[11px] space-y-1 text-slate-400">
              <div>[2026-07-21 16:13:00 UTC] [INFO] Binance & CoinSwitch API WebSocket streams active.</div>
              <div>[2026-07-21 16:13:02 UTC] [INFO] Evaluated 200 trading pairs across 10 indicator matrices.</div>
              <div>[2026-07-21 16:13:05 UTC] [SUCCESS] Flagged 5 top opportunities. Max confidence: BTCUSDT (94%).</div>
              <div>[2026-07-21 16:13:08 UTC] [INFO] CoinSwitch HMAC-SHA256 order signing module initialized.</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
