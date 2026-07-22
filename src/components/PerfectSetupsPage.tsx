import React from 'react';
import { TradeOpportunity } from '../types/crypto';
import { OpportunityCard } from './OpportunityCard';
import { Crown, Sparkles, Target, Zap, Globe, ExternalLink, ArrowRight, Activity, Loader2 } from 'lucide-react';
import { NewsIntelligence } from '../types/crypto';

interface PerfectSetupsPageProps {
  opportunities: TradeOpportunity[];
  onSelectCoin: (opp: TradeOpportunity) => void;
  onPaperTrade: (opp: TradeOpportunity) => void;
}

export const PerfectSetupsPage: React.FC<PerfectSetupsPageProps> = ({
  opportunities,
  onSelectCoin,
  onPaperTrade
}) => {
  // Define "Perfect" as Confidence Score >= 90%
  const perfectSetups = React.useMemo(() => {
    return opportunities
      .filter((opp) => opp.confidenceScore >= 90)
      .sort((a, b) => b.confidenceScore - a.confidenceScore);
  }, [opportunities]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-gradient-to-r from-amber-500/10 via-amber-600/5 to-[#0B1220] border border-amber-500/30 p-6 rounded-2xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex items-center space-x-4 mb-4">
          <div className="p-3 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 text-slate-900 shadow-lg shadow-amber-500/20">
            <Crown className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-amber-500 tracking-tight font-sans flex items-center space-x-2">
              <span>PERFECT SETUPS</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-mono border border-amber-500/30">
                AI SCORE &ge; 90%
              </span>
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Ultra-high conviction trades. These setups align perfectly across all technical predictability metrics, volume, and momentum.
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-6 text-xs font-mono text-amber-400/80">
          <div className="flex items-center space-x-1.5">
            <Target className="w-4 h-4" />
            <span>EXTREME PROBABILITY</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Sparkles className="w-4 h-4" />
            <span>ML VALIDATED</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Zap className="w-4 h-4" />
            <span>A+ CONFLUENCE</span>
          </div>
        </div>
      </div>

      {perfectSetups.length === 0 ? (
        <div className="bg-[#151E2D] p-12 rounded-xl border border-slate-800 text-center font-mono text-slate-400 flex flex-col items-center justify-center space-y-4">
          <Crown className="w-12 h-12 text-slate-600" />
          <div>
            <h3 className="text-lg font-bold text-slate-300">NO PERFECT SETUPS AVAILABLE</h3>
            <p className="text-xs mt-2 max-w-md mx-auto">
              The AI has not detected any trades meeting the strict 90%+ confidence threshold at this moment. We will notify you instantly when a golden setup appears.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {perfectSetups.map((opp, index) => {
            const news = opp.newsIntelligence;
            
            return (
              <div key={opp.id} className="grid grid-cols-1 xl:grid-cols-3 gap-6 bg-[#111827] border border-amber-500/30 rounded-2xl p-6 shadow-xl relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-amber-500 to-amber-600 rounded-2xl blur opacity-10 group-hover:opacity-20 transition duration-500 pointer-events-none"></div>
                
                {/* Left Column: Technical Opportunity Card */}
                <div className="xl:col-span-1 z-10">
                  <OpportunityCard
                    opportunity={opp}
                    rank={index + 1}
                    onViewAnalysis={onSelectCoin}
                    onOpenChart={onSelectCoin}
                    onPaperTrade={onPaperTrade}
                  />
                </div>

                {/* Right Column: Fundamental News Cross-Check */}
                <div className="xl:col-span-2 z-10 flex flex-col space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div className="flex items-center space-x-2">
                      <Globe className="w-5 h-5 text-blue-400" />
                      <h3 className="text-sm font-bold text-slate-200 font-sans tracking-wide uppercase">
                        LIVE FUNDAMENTAL CROSS-CHECK
                      </h3>
                    </div>
                    {news && (
                      <div className="flex items-center space-x-2 text-xs font-mono font-bold">
                        <span className="text-slate-400">REAL-TIME SENTIMENT:</span>
                        <span className={`px-2 py-0.5 rounded ${news.sentimentScore >= 60 ? 'bg-emerald-500/20 text-emerald-400' : news.sentimentScore <= 40 ? 'bg-red-500/20 text-red-400' : 'bg-slate-700 text-slate-300'}`}>
                          {news.sentimentScore}%
                        </span>
                      </div>
                    )}
                  </div>


                  {news && (
                    <div className="flex-1 flex flex-col space-y-4">
                      {/* AI Reasoning Block */}
                      <div className={`p-4 rounded-xl border ${news.sentimentScore >= 60 || news.sentimentScore <= 40 ? 'bg-blue-500/10 border-blue-500/30' : 'bg-amber-500/10 border-amber-500/30'} flex items-start space-x-3 shadow-inner`}>
                        <Activity className={`w-5 h-5 shrink-0 mt-0.5 ${news.sentimentScore >= 60 || news.sentimentScore <= 40 ? 'text-blue-400' : 'text-amber-400'}`} />
                        <p className="text-sm text-slate-300 leading-relaxed font-sans">
                          {news.aiCrossCheckReasoning}
                        </p>
                      </div>

                      {/* Live News Headlines Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                        {news.headlines.map((headline, i) => (
                          <a 
                            key={i} 
                            href={headline.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="bg-[#0B1220] p-3 rounded-lg border border-slate-800/80 hover:border-slate-600 transition-colors flex flex-col justify-between group/link"
                          >
                            <h4 className="text-xs text-slate-300 font-bold font-sans line-clamp-2 leading-tight group-hover/link:text-blue-400 transition-colors">
                              {headline.title}
                            </h4>
                            <div className="flex items-center justify-between mt-3">
                              <span className="text-[10px] text-slate-500 font-semibold uppercase">{headline.source}</span>
                              <div className="flex items-center space-x-2">
                                <span className="text-[10px] text-slate-600 font-mono">{headline.timeAgo}</span>
                                <ExternalLink className="w-3 h-3 text-slate-600 group-hover/link:text-blue-400" />
                              </div>
                            </div>
                          </a>
                        ))}
                      </div>
                      
                      {news.headlines.length === 0 && (
                        <div className="text-xs text-slate-500 italic p-4 text-center border border-dashed border-slate-800 rounded-lg">
                          No recent breaking news found for {opp.coinName} in the last 24 hours.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
