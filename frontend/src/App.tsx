import React, { useState, useCallback, useEffect, useRef } from 'react';
import axios from 'axios';
import { QuestionForm } from './components/QuestionForm';
import { DebateView } from './components/DebateView';
import { ConsensusCard } from './components/ConsensusCard';
import { DebateState, ConsensusResult, AIAgent, DebateMessage } from './types';

const API_BASE = '/api';

type AppState = 'idle' | 'loading' | 'debating' | 'consensus' | 'error';

function App() {
  const [appState, setAppState] = useState<AppState>('idle');
  const [debate, setDebate] = useState<DebateState | null>(null);
  const [consensus, setConsensus] = useState<ConsensusResult | null>(null);
  const [activeAgent, setActiveAgent] = useState<AIAgent | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const pollingRef = useRef<number | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  const submitQuestion = useCallback(async (question: string) => {
    setAppState('loading');
    setError(null);
    setDebate(null);
    setConsensus(null);

    try {
      const response = await axios.post(`${API_BASE}/question`, { question });
      const debateId = response.data.debate_id || response.data.id;

      // Initialize debate state
      const initialDebate: DebateState = {
        id: debateId,
        question: question,
        status: 'debating',
        messages: [],
        currentRound: 1,
        maxRounds: 3,
      };

      setDebate(initialDebate);
      setAppState('debating');

      // Start polling for updates or use SSE
      startPolling(debateId);
    } catch (err) {
      console.error('Failed to submit question:', err);
      setError(err instanceof Error ? err.message : 'Failed to submit question');
      setAppState('error');
    }
  }, []);

  const startPolling = useCallback((debateId: string) => {
    // Try SSE first, fall back to polling
    try {
      const eventSource = new EventSource(`${API_BASE}/debate/${debateId}/stream`);
      eventSourceRef.current = eventSource;

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          handleDebateUpdate(data);
        } catch (e) {
          console.error('Failed to parse SSE message:', e);
        }
      };

      eventSource.onerror = () => {
        // Fall back to polling if SSE fails
        eventSource.close();
        startFallbackPolling(debateId);
      };
    } catch {
      startFallbackPolling(debateId);
    }
  }, []);

  const startFallbackPolling = useCallback((debateId: string) => {
    const poll = async () => {
      try {
        const [debateRes, consensusRes] = await Promise.allSettled([
          axios.get(`${API_BASE}/debate/${debateId}`),
          axios.get(`${API_BASE}/consensus/${debateId}`),
        ]);

        // Handle debate updates
        if (debateRes.status === 'fulfilled') {
          handleDebateUpdate(debateRes.value.data);
        }

        // Handle consensus if available
        if (consensusRes.status === 'fulfilled' && consensusRes.value.data?.answer) {
          handleConsensusReached(consensusRes.value.data);
        }
      } catch (err) {
        console.error('Polling error:', err);
      }
    };

    // Poll every 2 seconds
    pollingRef.current = window.setInterval(poll, 2000);
    poll(); // Initial poll
  }, []);

  const handleDebateUpdate = useCallback((data: any) => {
    setDebate((prev) => {
      if (!prev) return prev;

      // Parse messages from response
      const messages: DebateMessage[] = (data.messages || data.transcript || []).map(
        (msg: any, index: number) => ({
          id: msg.id || `msg-${index}`,
          agent: msg.agent?.toLowerCase() as AIAgent,
          content: msg.content || msg.message,
          timestamp: msg.timestamp || new Date().toISOString(),
          round: msg.round || Math.ceil((index + 1) / 3),
          isAgreement: msg.is_agreement || msg.agrees,
          isDisagreement: msg.is_disagreement || msg.disagrees,
        })
      );

      // Determine active agent
      const agentOrder: AIAgent[] = ['claude', 'codex', 'gemini'];
      const activeIndex = messages.length % 3;
      setActiveAgent(data.status === 'debating' ? agentOrder[activeIndex] : undefined);

      return {
        ...prev,
        messages,
        status: data.status || prev.status,
        currentRound: data.current_round || Math.ceil(messages.length / 3) || 1,
        maxRounds: data.max_rounds || prev.maxRounds,
      };
    });

    // Check if consensus reached
    if (data.status === 'consensus' || data.status === 'deadlock') {
      fetchConsensus(data.id || debate?.id);
    }
  }, [debate?.id]);

  const handleConsensusReached = useCallback((data: any) => {
    // Stop polling
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    const consensusResult: ConsensusResult = {
      id: data.id || debate?.id || 'unknown',
      question: data.question || debate?.question || '',
      answer: data.answer || data.final_answer,
      confidence: data.confidence || 'MEDIUM',
      reasoning: data.reasoning || data.rationale || '',
      agentPositions: {
        claude: data.agent_positions?.claude || data.positions?.claude || 'Position not available',
        codex: data.agent_positions?.codex || data.positions?.codex || 'Position not available',
        gemini: data.agent_positions?.gemini || data.positions?.gemini || 'Position not available',
      },
      agreementScore: data.agreement_score || data.consensus_score || 0.8,
      dissent: data.dissent || data.dissenting_opinion,
      timestamp: data.timestamp || new Date().toISOString(),
    };

    setConsensus(consensusResult);
    setActiveAgent(undefined);
    setAppState('consensus');
  }, [debate?.id, debate?.question]);

  const fetchConsensus = useCallback(async (debateId: string | undefined) => {
    if (!debateId) return;

    try {
      const response = await axios.get(`${API_BASE}/consensus/${debateId}`);
      if (response.data?.answer) {
        handleConsensusReached(response.data);
      }
    } catch (err) {
      console.error('Failed to fetch consensus:', err);
    }
  }, [handleConsensusReached]);

  const resetDebate = useCallback(() => {
    // Stop polling
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    setAppState('idle');
    setDebate(null);
    setConsensus(null);
    setActiveAgent(undefined);
    setError(null);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/50 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Logo />
              <div>
                <h1 className="text-2xl font-bold gradient-text from-purple-400 via-blue-400 to-green-400">
                  CONSENSUS
                </h1>
                <p className="text-xs text-slate-400">Multi-AI Debate Oracle</p>
              </div>
            </div>

            {appState !== 'idle' && (
              <button
                onClick={resetDebate}
                className="px-4 py-2 text-sm text-slate-300 hover:text-white
                           bg-slate-800 hover:bg-slate-700 rounded-lg
                           transition-colors duration-200"
              >
                New Debate
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Idle State - Show Question Form */}
        {appState === 'idle' && (
          <div className="animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-white mb-3">
                Ask the AI Council
              </h2>
              <p className="text-slate-400 max-w-2xl mx-auto">
                Submit a question and watch as Claude, Codex, and Gemini debate to reach consensus.
                Each AI brings unique perspectives, and together they deliver a well-reasoned answer.
              </p>
            </div>

            <QuestionForm
              onSubmit={submitQuestion}
              isLoading={appState === 'loading'}
            />

            {/* Feature Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-12">
              <FeatureCard
                icon={<ClaudeIcon />}
                title="Claude"
                description="Deep reasoning and nuanced analysis"
                color="purple"
              />
              <FeatureCard
                icon={<CodexIcon />}
                title="Codex"
                description="Technical expertise and code insights"
                color="green"
              />
              <FeatureCard
                icon={<GeminiIcon />}
                title="Gemini"
                description="Broad knowledge and creative solutions"
                color="blue"
              />
            </div>
          </div>
        )}

        {/* Loading State */}
        {appState === 'loading' && (
          <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
            <LoadingOrb />
            <p className="text-slate-300 mt-6 text-lg">Initializing debate...</p>
            <p className="text-slate-500 mt-2 text-sm">Gathering the AI council</p>
          </div>
        )}

        {/* Debating State */}
        {appState === 'debating' && debate && (
          <DebateView debate={debate} activeAgent={activeAgent} />
        )}

        {/* Consensus State */}
        {appState === 'consensus' && consensus && (
          <ConsensusCard consensus={consensus} />
        )}

        {/* Error State */}
        {appState === 'error' && (
          <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
            <div className="p-4 bg-red-500/20 rounded-full mb-4">
              <ErrorIcon className="w-12 h-12 text-red-400" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Something went wrong</h2>
            <p className="text-slate-400 mb-6">{error || 'An unexpected error occurred'}</p>
            <button onClick={resetDebate} className="btn-primary">
              Try Again
            </button>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-700/50 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>CONSENSUS Multi-AI Debate Oracle</span>
            <span>Powered by Claude, Codex, and Gemini</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Logo Component
function Logo() {
  return (
    <div className="relative w-10 h-10">
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500 via-blue-500 to-green-500 rounded-lg opacity-75 blur-sm" />
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500 via-blue-500 to-green-500 rounded-lg flex items-center justify-center">
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      </div>
    </div>
  );
}

// Feature Card Component
interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: 'purple' | 'green' | 'blue';
}

function FeatureCard({ icon, title, description, color }: FeatureCardProps) {
  const colorClasses = {
    purple: 'from-purple-500/20 to-purple-500/5 border-purple-500/30',
    green: 'from-green-500/20 to-green-500/5 border-green-500/30',
    blue: 'from-blue-500/20 to-blue-500/5 border-blue-500/30',
  };

  return (
    <div className={`p-6 rounded-xl bg-gradient-to-br ${colorClasses[color]} border`}>
      <div className="mb-4">{icon}</div>
      <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
      <p className="text-sm text-slate-400">{description}</p>
    </div>
  );
}

// Loading Orb Component
function LoadingOrb() {
  return (
    <div className="relative w-24 h-24">
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-purple-500 via-blue-500 to-green-500 animate-spin" style={{ animationDuration: '3s' }} />
      <div className="absolute inset-2 rounded-full bg-slate-900" />
      <div className="absolute inset-4 rounded-full bg-gradient-to-br from-purple-400 via-blue-400 to-green-400 opacity-50 animate-pulse" />
    </div>
  );
}

// Icon Components
function ClaudeIcon() {
  return (
    <div className="w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center">
      <span className="text-2xl font-bold text-purple-400">C</span>
    </div>
  );
}

function CodexIcon() {
  return (
    <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center">
      <span className="text-2xl font-bold text-green-400">X</span>
    </div>
  );
}

function GeminiIcon() {
  return (
    <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center">
      <span className="text-2xl font-bold text-blue-400">G</span>
    </div>
  );
}

function ErrorIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

export default App;
