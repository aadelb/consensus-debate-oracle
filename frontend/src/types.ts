export type AIAgent = 'claude' | 'codex' | 'gemini';

export type ConfidenceLevel = 'HIGH' | 'MEDIUM' | 'UNCERTAIN';

export interface DebateMessage {
  id: string;
  agent: AIAgent;
  content: string;
  timestamp: string;
  round: number;
  isAgreement?: boolean;
  isDisagreement?: boolean;
}

export interface DebateState {
  id: string;
  question: string;
  status: 'pending' | 'debating' | 'consensus' | 'deadlock' | 'error';
  messages: DebateMessage[];
  currentRound: number;
  maxRounds: number;
}

export interface ConsensusResult {
  id: string;
  question: string;
  answer: string;
  confidence: ConfidenceLevel;
  reasoning: string;
  agentPositions: {
    claude: string;
    codex: string;
    gemini: string;
  };
  agreementScore: number;
  dissent?: string;
  timestamp: string;
}

export interface QuestionSubmission {
  question: string;
}

export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export const AGENT_COLORS: Record<AIAgent, { bg: string; text: string; border: string; gradient: string }> = {
  claude: {
    bg: 'bg-claude-100',
    text: 'text-claude-700',
    border: 'border-claude-500',
    gradient: 'from-claude-500 to-claude-700',
  },
  codex: {
    bg: 'bg-codex-100',
    text: 'text-codex-700',
    border: 'border-codex-500',
    gradient: 'from-codex-500 to-codex-700',
  },
  gemini: {
    bg: 'bg-gemini-100',
    text: 'text-gemini-700',
    border: 'border-gemini-500',
    gradient: 'from-gemini-500 to-gemini-700',
  },
};

export const AGENT_NAMES: Record<AIAgent, string> = {
  claude: 'Claude',
  codex: 'Codex',
  gemini: 'Gemini',
};

export const AGENT_ICONS: Record<AIAgent, string> = {
  claude: 'C',
  codex: 'X',
  gemini: 'G',
};
