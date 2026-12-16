import { useEffect, useState } from 'react';
import { Bookmark, Feather, MessageSquare, Shuffle, X } from 'lucide-react';
import { formatReadingTime, formatRelativeSpanish } from '../lib/formatDate';
import { STORY_FORMATS, Story, VALIDATION_LIMITS } from '../types/storybox';
import { CommentSection } from './CommentSection';

interface FocusedReaderModalProps {
  story: Story | null;
  onClose: () => void;
  onShuffleAnother: () => void;
  canShuffle: boolean;
  currentUserId: string | null;
  currentPenName: string;
  userApplauseCount: number;
  isBookmarked: boolean;
  onApplaud: (story: Story) => Promise<void>;
  onToggleBookmark: (story: Story) => Promise<void>;
  onRequestAuth: () => void;
  onNotify: (message: string) => void;
}

export function FocusedReaderModal({
  story,
  onClose,
  onShuffleAnother,
  canShuffle,
  currentUserId,
  currentPenName,
  userApplauseCount,
  isBookmarked,
  onApplaud,
  onToggleBookmark,
  onRequestAuth,
  onNotify,
}: FocusedReaderModalProps) {
  const [showComments, setShowComments] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const [applauding, setApplauding] = useState(false);

  useEffect(() => {
    setShowComments(false);
  }, [story?.id]);

  useEffect(() => {
    if (!story) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [story, onClose]);

  if (!story) return null;

  const formatRule = STORY_FORMATS[story.format] ?? STORY_FORMATS.microrrelato;
  const reachedMaxApplause =
    userApplauseCount >= VALIDATION_LIMITS.MAX_USER_APPLAUSE_PER_STORY;

  const handleApplaud = async () => {
    if (applauding || reachedMaxApplause) return;
    setRippleKey((k) => k + 1);
    setApplauding(true);
    try {
      await onApplaud(story);
    } finally {
      setApplauding(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={story.title || 'Lectura enfocada'}
      className="fixed inset-0 z-50 bg-[#222222]/55 dark:bg-[#0D0C0B]/80 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[740px] max-h-[90vh] bg-[#FFFFFF] dark:bg-[#24211E] border border-[#E6E2D8] dark:border-[#36312B] flex flex-col overflow-hidden">
        {/* Modal top bar */}
        <div className="px-6 py-4 border-b border-[#E6E2D8] dark:border-[#36312B] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#6B645A] dark:text-[#A09688] truncate">
            <span className="font-medium text-[#222222] dark:text-[#E0D8CC]">
              {formatRule.label}
            </span>
            <span aria-hidden="true">·</span>
            <span>{story.genre}</span>
            {story.isDailyPrompt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#2C4A6E] dark:text-[#86ACD6]">La Caja del Día</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {canShuffle && (
              <button
                type="button"
                onClick={onShuffleAnother}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2C4A6E] dark:text-[#86ACD6] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Otro relato al azar</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar lectura enfocada"
              className="p-1.5 text-[#5C564D] dark:text-[#A89E90] hover:text-[#222222] dark:hover:text-[#E0D8CC] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Focused reading paper sheet */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-10 py-8 sm:py-10">
          {story.title.trim().length > 0 && (
            <h2 className="font-literary text-2xl sm:text-3xl leading-[1.3] font-semibold text-[#222222] dark:text-[#E0D8CC] [text-wrap:balance] mb-5">
              {story.title}
            </h2>
          )}

          <div className="font-literary text-[17px] sm:text-[18px] leading-[1.85] text-[#222222] dark:text-[#E0D8CC] whitespace-pre-line break-words max-w-[65ch]">
            {story.body}
          </div>

          <div className="mt-8 pt-4 border-t border-[#EFECE4] dark:border-[#2F2B26] flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B645A] dark:text-[#A09688]">
            <span>
              por{' '}
              <strong className="font-medium text-[#222222] dark:text-[#E0D8CC]">
                {story.authorPenName || 'Anónimo'}
              </strong>
            </span>
            <span>
              {formatRelativeSpanish(story.createdAt)} · {formatReadingTime(story.body)}
            </span>
          </div>

          {/* Reactions */}
          <div className="mt-5 pt-4 border-t border-[#EFECE4] dark:border-[#2F2B26] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={handleApplaud}
                disabled={applauding || reachedMaxApplause}
                className={`relative inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  userApplauseCount > 0
                    ? 'text-[#B85D43] dark:text-[#D87C61]'
                    : 'text-[#5C564D] dark:text-[#A89E90] hover:text-[#B85D43] dark:hover:text-[#D87C61]'
                }`}
              >
                <span className="relative inline-flex items-center justify-center w-5 h-5">
                  {rippleKey > 0 && (
                    <span
                      key={rippleKey}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-[#B85D43]/30 dark:bg-[#D87C61]/35 animate-ink-ripple pointer-events-none"
                    />
                  )}
                  <Feather className="w-4 h-4" aria-hidden="true" />
                </span>
                <span>Aplaudir</span>
                <span className="tabular-nums">{story.applauseCount}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowComments((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C564D] dark:text-[#A89E90] hover:text-[#2C4A6E] dark:hover:text-[#86ACD6] transition-colors cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                <span>Comentarios ({story.commentsCount})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleBookmark(story)}
              className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                isBookmarked
                  ? 'text-[#2C4A6E] dark:text-[#86ACD6]'
                  : 'text-[#5C564D] dark:text-[#A89E90] hover:text-[#2C4A6E] dark:hover:text-[#86ACD6]'
              }`}
            >
              <Bookmark
                className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{isBookmarked ? 'En Mi Estantería' : 'Guardar en Estantería'}</span>
            </button>
          </div>

          {showComments && (
            <CommentSection
              story={story}
              currentUserId={currentUserId}
              currentPenName={currentPenName}
              onRequestAuth={onRequestAuth}
              onNotify={onNotify}
            />
          )}
        </div>
      </div>
    </div>
  );
}
