import React, { useState } from 'react';
import { AlertRule } from '../types/crypto';
import { Bell, Plus, Trash2, CheckCircle2, Send, ShieldAlert, Sparkles } from 'lucide-react';

export const AlertsManager: React.FC = () => {
  const [alerts, setAlerts] = useState<AlertRule[]>([
    { id: 'a1', symbol: 'BTCUSDT', conditionType: 'CONFIDENCE_GREATER', targetValue: 90, enabled: true, notifyBrowser: true, notifyDiscord: true, createdAt: '2026-07-20', triggeredCount: 4 },
    { id: 'a2', symbol: 'SOLUSDT', conditionType: 'RSI_LESS', targetValue: 30, enabled: true, notifyBrowser: true, notifyDiscord: false, createdAt: '2026-07-21', triggeredCount: 1 },
    { id: 'a3', symbol: 'ETHUSDT', conditionType: 'EMA_CROSSOVER', targetValue: 0, enabled: true, notifyBrowser: true, notifyDiscord: true, createdAt: '2026-07-21', triggeredCount: 2 },
  ]);

  const [symbol, setSymbol] = useState('SOLUSDT');
  const [conditionType, setConditionType] = useState<AlertRule['conditionType']>('CONFIDENCE_GREATER');
  const [targetValue, setTargetValue] = useState(90);
  const [discordWebhookUrl, setDiscordWebhookUrl] = useState('');
  const [testSent, setTestSent] = useState(false);

  const handleCreateAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const newAlert: AlertRule = {
      id: `alert-${Date.now()}`,
      symbol,
      conditionType,
      targetValue,
      enabled: true,
      notifyBrowser: true,
      notifyDiscord: discordWebhookUrl.trim().length > 0,
      createdAt: new Date().toISOString().split('T')[0],
      triggeredCount: 0,
    };
    setAlerts([newAlert, ...alerts]);
  };

  const handleDeleteAlert = (id: string) => {
    setAlerts(alerts.filter((a) => a.id !== id));
  };

  const handleTestDiscord = () => {
    setTestSent(true);
    setTimeout(() => setTestSent(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="bloomberg-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-3 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
            <Bell className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">REALTIME ALERTS & NOTIFICATIONS</h2>
            <p className="text-xs text-slate-400">Get instant alerts when AI confidence breaches 90%+ or technical breakouts trigger.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create Alert Form */}
        <div className="bloomberg-card p-5 space-y-4">
          <h3 className="text-sm font-bold text-white font-mono flex items-center space-x-2">
            <Plus className="w-4 h-4 text-blue-400" />
            <span>CREATE NEW ALERT RULE</span>
          </h3>

          <form onSubmit={handleCreateAlert} className="space-y-3 text-xs">
            <div>
              <label className="text-slate-400 font-semibold mb-1 block">TARGET COIN</label>
              <select
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="w-full bg-[#0B1220] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              >
                <option value="BTCUSDT">BTCUSDT (Bitcoin)</option>
                <option value="ETHUSDT">ETHUSDT (Ethereum)</option>
                <option value="SOLUSDT">SOLUSDT (Solana)</option>
                <option value="AVAXUSDT">AVAXUSDT (Avalanche)</option>
              </select>
            </div>

            <div>
              <label className="text-slate-400 font-semibold mb-1 block">CONDITION TRIGGER</label>
              <select
                value={conditionType}
                onChange={(e) => setConditionType(e.target.value as any)}
                className="w-full bg-[#0B1220] border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                <option value="CONFIDENCE_GREATER">AI Confidence &gt; Threshold %</option>
                <option value="RSI_LESS">RSI Oversold &lt; Level</option>
                <option value="EMA_CROSSOVER">Golden / Death EMA Crossover</option>
                <option value="BREAKOUT">Resistance Level Breakout</option>
                <option value="VOLUME_SPIKE">24h Volume Spike &gt; +50%</option>
              </select>
            </div>

            <div>
              <label className="text-slate-400 font-semibold mb-1 block">THRESHOLD VALUE</label>
              <input
                type="number"
                value={targetValue}
                onChange={(e) => setTargetValue(Number(e.target.value))}
                className="w-full bg-[#0B1220] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs transition-all shadow-md"
            >
              Add Alert Rule
            </button>
          </form>

          {/* Discord Integration */}
          <div className="pt-4 border-t border-slate-800 space-y-2">
            <label className="text-[11px] text-slate-400 font-semibold block">DISCORD WEBHOOK INTEGRATION</label>
            <input
              type="text"
              value={discordWebhookUrl}
              onChange={(e) => setDiscordWebhookUrl(e.target.value)}
              placeholder="https://discord.com/api/webhooks/..."
              className="w-full bg-[#0B1220] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 font-mono"
            />
            <button
              onClick={handleTestDiscord}
              className="w-full py-1.5 bg-purple-600/20 hover:bg-purple-600/30 text-purple-400 border border-purple-500/40 rounded text-xs font-semibold flex items-center justify-center space-x-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{testSent ? 'Test Notification Pushed!' : 'Test Discord Webhook'}</span>
            </button>
          </div>
        </div>

        {/* Alerts List */}
        <div className="bloomberg-card p-5 lg:col-span-2 space-y-4">
          <h3 className="text-sm font-bold text-white font-mono">ACTIVE ALERT RULES ({alerts.length})</h3>

          <div className="space-y-2">
            {alerts.map((alert) => (
              <div key={alert.id} className="bg-[#0B1220] p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-white text-sm">{alert.symbol}</span>
                    <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 font-mono text-[10px] font-bold">
                      {alert.conditionType.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Target Threshold: <strong className="text-emerald-400 font-mono">{alert.targetValue}</strong> • Triggered {alert.triggeredCount} times
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => handleDeleteAlert(alert.id)}
                    className="p-2 text-slate-500 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
