import React from 'react';
import type { TranscriptSegment } from '../hooks/useTranslation';

interface TranslationPanelProps {
  language: string;
  segments: TranscriptSegment[];
  status: string;
  isSource?: boolean;
  isSpeaking?: boolean;
  microphoneEnabled?: boolean;
  activeSegmentId?: string | null;
}

const EmptyState: React.FC<{ isSource: boolean }> = ({ isSource }) => (
  <p className="text-xl text-gray-500 italic">
    {isSource ? 'Waiting for English speech…' : 'Waiting for translated audio…'}
  </p>
);

const SegmentBubble: React.FC<{ segment: TranscriptSegment; isActive: boolean }> = ({
  segment,
  isActive,
}) => (
  <div
    className={[
      'rounded-lg border px-4 py-3 transition-all duration-300',
      isActive
        ? 'border-green-400/70 bg-green-500/10 shadow-[0_0_0_1px_rgba(74,222,128,0.2)]'
        : segment.status === 'completed'
        ? 'border-white/10 bg-white/5'
        : 'border-indigo-400/50 bg-indigo-500/10',
    ].join(' ')}
  >
    <p className="text-2xl text-white leading-relaxed">{segment.text}</p>
  </div>
);

export const TranslationPanel: React.FC<TranslationPanelProps> = ({
  language,
  segments,
  status,
  isSource = false,
  isSpeaking = false,
  microphoneEnabled = false,
  activeSegmentId = null,
}) => {
  const bgGradient = isSource ? 'from-blue-900 to-slate-950' : 'from-purple-900 to-gray-950';

  return (
    <div className={`flex flex-col h-full bg-gradient-to-br ${bgGradient} p-8`}>
      <header className="mb-6">
        <h2 className="text-3xl font-semibold text-white mb-2">
          {isSource ? 'Source' : 'Target'} Language
        </h2>
        <div className="flex flex-wrap items-center gap-3 text-gray-300">
          <span className="text-xl">{language}</span>

          {isSource && (
            <div className="flex items-center gap-2">
              {microphoneEnabled ? (
                <>
                  <span
                    className={`inline-flex h-2 w-2 rounded-full ${
                      isSpeaking ? 'bg-red-500 animate-pulse' : 'bg-green-400'
                    }`}
                  />
                  <span className={isSpeaking ? 'text-red-300 font-semibold' : 'text-green-400'}>
                    {isSpeaking ? 'Listening…' : 'Ready'}
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex h-2 w-2 rounded-full bg-gray-500" />
                  <span className="text-gray-500">Mic Off</span>
                </>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            <span
              className={[
                'inline-flex h-2 w-2 rounded-full',
                status === 'speaking'
                  ? 'bg-green-400 animate-pulse'
                  : status === 'queued'
                  ? 'bg-yellow-400 animate-pulse'
                  : 'bg-gray-500',
              ].join(' ')}
            />
            <span className="text-sm text-gray-400 capitalize">{status}</span>
          </div>
        </div>
      </header>

      <div className="flex-1 bg-black/25 rounded-lg p-6 overflow-y-auto space-y-4 border border-white/5">
        {segments.length === 0 ? (
          <EmptyState isSource={isSource} />
        ) : (
          segments.map((segment) => (
            <SegmentBubble
              key={segment.id}
              segment={segment}
              isActive={segment.id === activeSegmentId || segment.status === 'speaking'}
            />
          ))
        )}
      </div>

      {status === 'speaking' && !isSource && (
        <div className="mt-4 flex items-center justify-center gap-2">
          {[0, 120, 240, 360, 480].map((delay) => (
            <span
              key={delay}
              className="w-2 rounded bg-green-400 animate-pulse"
              style={{ height: `${16 + (delay % 3) * 8}px`, animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
      )}
    </div>
  );
};
