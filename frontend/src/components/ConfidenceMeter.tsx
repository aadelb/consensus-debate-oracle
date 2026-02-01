import React from 'react';
import { ConfidenceLevel } from '../types';

interface ConfidenceMeterProps {
  confidence: ConfidenceLevel;
  animated?: boolean;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function ConfidenceMeter({
  confidence,
  animated = true,
  showLabel = true,
  size = 'md',
}: ConfidenceMeterProps) {
  const config = getConfidenceConfig(confidence);
  const sizeClasses = getSizeClasses(size);

  return (
    <div className={`${sizeClasses.container}`}>
      {showLabel && (
        <div className="flex items-center justify-between mb-2">
          <span className={`font-medium ${sizeClasses.label} text-slate-300`}>
            Confidence Level
          </span>
          <span className={`font-bold ${sizeClasses.label} ${config.textColor}`}>
            {confidence}
          </span>
        </div>
      )}

      {/* Main Progress Bar */}
      <div className={`relative ${sizeClasses.barHeight} bg-slate-700 rounded-full overflow-hidden`}>
        <div
          className={`absolute inset-y-0 left-0 ${config.barColor} rounded-full transition-all duration-1000 ease-out ${animated ? config.animation : ''}`}
          style={{ width: `${config.percentage}%` }}
        >
          {/* Glow effect */}
          <div className={`absolute inset-0 ${config.glowColor} blur-sm`} />
        </div>

        {/* Segment markers */}
        <div className="absolute inset-0 flex">
          <div className="flex-1 border-r border-slate-600/50" />
          <div className="flex-1 border-r border-slate-600/50" />
          <div className="flex-1" />
        </div>
      </div>

      {/* Segment Labels */}
      <div className={`flex justify-between mt-1 ${sizeClasses.segmentLabel} text-slate-500`}>
        <span>UNCERTAIN</span>
        <span>MEDIUM</span>
        <span>HIGH</span>
      </div>

      {/* Additional Info for UNCERTAIN */}
      {confidence === 'UNCERTAIN' && (
        <UncertainIndicator size={size} />
      )}
    </div>
  );
}

interface UncertainIndicatorProps {
  size: 'sm' | 'md' | 'lg';
}

function UncertainIndicator({ size }: UncertainIndicatorProps) {
  const sizeClasses = getSizeClasses(size);

  return (
    <div className={`mt-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg ${sizeClasses.uncertain}`}>
      <div className="flex items-start gap-2">
        <div className="flex-shrink-0">
          <WarningIcon className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <p className="font-medium text-amber-300">The AI council is uncertain</p>
          <p className="text-sm text-amber-200/70 mt-1">
            The models could not reach a confident consensus. Consider rephrasing your question
            or consulting additional sources.
          </p>
        </div>
      </div>
    </div>
  );
}

interface ConfidenceConfig {
  percentage: number;
  barColor: string;
  textColor: string;
  glowColor: string;
  animation: string;
}

function getConfidenceConfig(confidence: ConfidenceLevel): ConfidenceConfig {
  switch (confidence) {
    case 'HIGH':
      return {
        percentage: 100,
        barColor: 'bg-gradient-to-r from-green-400 to-emerald-500',
        textColor: 'text-green-400',
        glowColor: 'bg-green-400/30',
        animation: 'animate-pulse-slow',
      };
    case 'MEDIUM':
      return {
        percentage: 66,
        barColor: 'bg-gradient-to-r from-yellow-400 to-amber-500',
        textColor: 'text-yellow-400',
        glowColor: 'bg-yellow-400/30',
        animation: '',
      };
    case 'UNCERTAIN':
      return {
        percentage: 33,
        barColor: 'bg-gradient-to-r from-red-400 to-orange-500',
        textColor: 'text-red-400',
        glowColor: 'bg-red-400/30',
        animation: 'animate-pulse',
      };
  }
}

interface SizeClasses {
  container: string;
  label: string;
  barHeight: string;
  segmentLabel: string;
  uncertain: string;
}

function getSizeClasses(size: 'sm' | 'md' | 'lg'): SizeClasses {
  switch (size) {
    case 'sm':
      return {
        container: 'w-full max-w-xs',
        label: 'text-xs',
        barHeight: 'h-2',
        segmentLabel: 'text-[10px]',
        uncertain: 'text-xs',
      };
    case 'md':
      return {
        container: 'w-full max-w-md',
        label: 'text-sm',
        barHeight: 'h-3',
        segmentLabel: 'text-xs',
        uncertain: 'text-sm',
      };
    case 'lg':
      return {
        container: 'w-full max-w-lg',
        label: 'text-base',
        barHeight: 'h-4',
        segmentLabel: 'text-sm',
        uncertain: 'text-base',
      };
  }
}

function WarningIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
      />
    </svg>
  );
}

export default ConfidenceMeter;
