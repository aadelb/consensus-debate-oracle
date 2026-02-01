import React, { useState } from 'react';

interface QuestionFormProps {
  onSubmit: (question: string) => void;
  isLoading: boolean;
}

export function QuestionForm({ onSubmit, isLoading }: QuestionFormProps) {
  const [question, setQuestion] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (question.trim() && !isLoading) {
      onSubmit(question.trim());
    }
  };

  const exampleQuestions = [
    'Is JavaScript better than TypeScript for large projects?',
    'Should I use microservices or monolith architecture?',
    'What is the best way to handle authentication in a web app?',
    'Is AI going to replace software developers?',
  ];

  return (
    <div className="w-full max-w-4xl mx-auto">
      <form onSubmit={handleSubmit} className="glass-card p-6">
        <div className="mb-4">
          <label htmlFor="question" className="block text-sm font-medium text-slate-300 mb-2">
            Ask a question for the AI council to debate
          </label>
          <textarea
            id="question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Enter your question here..."
            className="input-field min-h-[120px] resize-y"
            disabled={isLoading}
            rows={4}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="text-sm text-slate-400">
            {question.length > 0 && (
              <span>{question.length} characters</span>
            )}
          </div>
          <button
            type="submit"
            disabled={!question.trim() || isLoading}
            className="btn-primary flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <LoadingSpinner />
                <span>Initiating Debate...</span>
              </>
            ) : (
              <>
                <DebateIcon />
                <span>Start Debate</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Example Questions */}
      <div className="mt-6">
        <h3 className="text-sm font-medium text-slate-400 mb-3">Try an example question:</h3>
        <div className="flex flex-wrap gap-2">
          {exampleQuestions.map((example, index) => (
            <button
              key={index}
              onClick={() => setQuestion(example)}
              disabled={isLoading}
              className="px-3 py-1.5 text-sm bg-slate-800/50 border border-slate-700 rounded-full
                         text-slate-300 hover:bg-slate-700/50 hover:text-white
                         transition-all duration-200 disabled:opacity-50"
            >
              {example.length > 50 ? example.slice(0, 50) + '...' : example}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function LoadingSpinner() {
  return (
    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  );
}

function DebateIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
    </svg>
  );
}

export default QuestionForm;
