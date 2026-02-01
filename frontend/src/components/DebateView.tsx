import React, { useEffect, useRef } from 'react';
import { AIAgent, DebateMessage, DebateState, AGENT_COLORS, AGENT_NAMES, AGENT_ICONS } from '../types';

interface DebateViewProps {
  debate: DebateState;
  activeAgent?: AIAgent;
}

export function DebateView({ debate, activeAgent }: DebateViewProps) {
  const agents: AIAgent[] = ['claude', 'codex', 'gemini'];

  const getAgentMessages = (agent: AIAgent): DebateMessage[] => {
    return debate.messages.filter((msg) => msg.agent === agent);
  };

  return (
    <div className="w-full">
      {/* Question Header */}
      <div className="glass-card p-4 mb-6">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-purple-500/20 rounded-lg">
            <QuestionIcon className="w-6 h-6 text-purple-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">{debate.question}</h2>
            <div className="flex items-center gap-4 mt-2 text-sm text-slate-400">
              <span>Round {debate.currentRound} of {debate.maxRounds}</span>
              <span className="flex items-center gap-1">
                <StatusDot status={debate.status} />
                {formatStatus(debate.status)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Three-Column Debate Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {agents.map((agent) => (
          <AgentColumn
            key={agent}
            agent={agent}
            messages={getAgentMessages(agent)}
            isActive={activeAgent === agent}
            totalMessages={debate.messages.length}
          />
        ))}
      </div>
    </div>
  );
}

interface AgentColumnProps {
  agent: AIAgent;
  messages: DebateMessage[];
  isActive: boolean;
  totalMessages: number;
}

function AgentColumn({ agent, messages, isActive, totalMessages }: AgentColumnProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const colors = AGENT_COLORS[agent];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div className={`debate-column ${isActive ? 'ring-2 ring-offset-2 ring-offset-slate-900 ' + colors.border.replace('border', 'ring') : ''}`}>
      {/* Agent Header */}
      <div className={`p-4 border-b border-slate-700/50 bg-gradient-to-r ${colors.gradient}`}>
        <div className="flex items-center gap-3">
          <div className={`agent-badge bg-white/20 text-white ${isActive ? 'agent-active' : ''}`}>
            {AGENT_ICONS[agent]}
          </div>
          <div>
            <h3 className="font-semibold text-white">{AGENT_NAMES[agent]}</h3>
            <p className="text-xs text-white/70">{messages.length} messages</p>
          </div>
          {isActive && (
            <div className="ml-auto flex items-center gap-1 text-xs text-white/90">
              <span className="thinking-dots">Thinking</span>
            </div>
          )}
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin min-h-[300px] max-h-[500px]"
      >
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-slate-500 text-sm">
            {totalMessages === 0 ? 'Waiting for debate to start...' : 'Waiting for response...'}
          </div>
        ) : (
          messages.map((message) => (
            <MessageBubble key={message.id} message={message} agent={agent} />
          ))
        )}
      </div>
    </div>
  );
}

interface MessageBubbleProps {
  message: DebateMessage;
  agent: AIAgent;
}

function MessageBubble({ message, agent }: MessageBubbleProps) {
  const colors = AGENT_COLORS[agent];

  return (
    <div
      className={`message-bubble ${colors.bg} ${colors.border.replace('border', 'border-l')}`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className={`text-xs font-medium ${colors.text}`}>
          Round {message.round}
        </span>
        {message.isAgreement && (
          <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">
            Agrees
          </span>
        )}
        {message.isDisagreement && (
          <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full">
            Disagrees
          </span>
        )}
      </div>
      <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
        {message.content}
      </p>
      <div className="mt-2 text-xs text-slate-500">
        {formatTimestamp(message.timestamp)}
      </div>
    </div>
  );
}

function StatusDot({ status }: { status: DebateState['status'] }) {
  const colorMap = {
    pending: 'bg-slate-400',
    debating: 'bg-yellow-400 animate-pulse',
    consensus: 'bg-green-400',
    deadlock: 'bg-red-400',
    error: 'bg-red-600',
  };

  return <span className={`w-2 h-2 rounded-full ${colorMap[status]}`} />;
}

function formatStatus(status: DebateState['status']): string {
  const labels = {
    pending: 'Pending',
    debating: 'Debating',
    consensus: 'Consensus Reached',
    deadlock: 'Deadlock',
    error: 'Error',
  };
  return labels[status];
}

function formatTimestamp(timestamp: string): string {
  try {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return timestamp;
  }
}

function QuestionIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

export default DebateView;
