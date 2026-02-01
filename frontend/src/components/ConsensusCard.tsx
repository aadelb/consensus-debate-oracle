import React from 'react';
import { ConsensusResult, AGENT_COLORS, AGENT_NAMES, AIAgent } from '../types';
import { ConfidenceMeter } from './ConfidenceMeter';

interface ConsensusCardProps {
  consensus: ConsensusResult;
}

export function ConsensusCard({ consensus }: ConsensusCardProps) {
  const agents: AIAgent[] = ['claude', 'codex', 'gemini'];

  return (
    <div className="w-full max-w-4xl mx-auto animate-fade-in">
      {/* Main Consensus Card */}
      <div className="glass-card overflow-hidden">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-purple-600/20 via-blue-600/20 to-green-600/20 border-b border-slate-700/50">
          <div className="flex items-center gap-3 mb-4">
            <ConsensusIcon className="w-8 h-8 text-purple-400" />
            <div>
              <h2 className="text-xl font-bold text-white">Consensus Reached</h2>
              <p className="text-sm text-slate-400">
                The AI council has deliberated and reached a conclusion
              </p>
            </div>
          </div>

          {/* Original Question */}
          <div className="mt-4 p-3 bg-slate-900/50 rounded-lg">
            <p className="text-sm text-slate-400 mb-1">Question</p>
            <p className="text-white font-medium">{consensus.question}</p>
          </div>
        </div>

        {/* Answer Section */}
        <div className="p-6">
          <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
            <AnswerIcon className="w-5 h-5 text-blue-400" />
            Final Answer
          </h3>
          <div className="p-4 bg-slate-900/50 rounded-lg border border-slate-700">
            <p className="text-lg text-white leading-relaxed">{consensus.answer}</p>
          </div>

          {/* Confidence Meter */}
          <div className="mt-6">
            <ConfidenceMeter confidence={consensus.confidence} size="lg" />
          </div>

          {/* Agreement Score */}
          <div className="mt-6 flex items-center gap-4">
            <div className="flex-1">
              <p className="text-sm text-slate-400 mb-2">Agreement Score</p>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-blue-500 rounded-full transition-all duration-1000"
                    style={{ width: `${consensus.agreementScore * 100}%` }}
                  />
                </div>
                <span className="text-white font-bold">
                  {Math.round(consensus.agreementScore * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* Reasoning */}
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
              <ReasoningIcon className="w-5 h-5 text-green-400" />
              Reasoning
            </h3>
            <div className="p-4 bg-slate-900/30 rounded-lg border border-slate-700/50">
              <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                {consensus.reasoning}
              </p>
            </div>
          </div>

          {/* Dissent (if any) */}
          {consensus.dissent && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold text-amber-400 mb-3 flex items-center gap-2">
                <DissentIcon className="w-5 h-5" />
                Dissenting Opinion
              </h3>
              <div className="p-4 bg-amber-500/10 rounded-lg border border-amber-500/30">
                <p className="text-amber-200/90 leading-relaxed whitespace-pre-wrap">
                  {consensus.dissent}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Agent Positions */}
        <div className="p-6 border-t border-slate-700/50 bg-slate-900/30">
          <h3 className="text-lg font-semibold text-white mb-4">Individual Positions</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {agents.map((agent) => (
              <AgentPositionCard
                key={agent}
                agent={agent}
                position={consensus.agentPositions[agent]}
              />
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-900/50 border-t border-slate-700/50">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Debate ID: {consensus.id}</span>
            <span>{formatTimestamp(consensus.timestamp)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

interface AgentPositionCardProps {
  agent: AIAgent;
  position: string;
}

function AgentPositionCard({ agent, position }: AgentPositionCardProps) {
  const colors = AGENT_COLORS[agent];

  return (
    <div className={`p-4 rounded-lg ${colors.bg} border-l-4 ${colors.border}`}>
      <div className="flex items-center gap-2 mb-2">
        <span className={`font-semibold ${colors.text}`}>{AGENT_NAMES[agent]}</span>
      </div>
      <p className="text-sm text-slate-700 leading-relaxed">{position}</p>
    </div>
  );
}

function formatTimestamp(timestamp: string): string {
  try {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return timestamp;
  }
}

function ConsensusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

function AnswerIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
      />
    </svg>
  );
}

function ReasoningIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
      />
    </svg>
  );
}

function DissentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

export default ConsensusCard;
