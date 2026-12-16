import { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Feather,
  MessageSquare,
  Pencil,
  Trash2,
} from 'lucide-react';
import { formatReadingTime, formatRelativeSpanish } from '../lib/formatDate';
import {
  STORY_FORMATS,
  Story,
  VALIDATION_LIMITS,
} from '../types/storybox';
import { CommentSection } from './CommentSection';

interface StoryCardProps {
  story: Story;
  currentUserId: string | null;
  currentPenName: string;
  userApplauseCount: number;
  isBookmarked: boolean;
  onApplaud: (story: Story) => Promise<void>;
  onToggleBookmark: (story: Story) => Promise<void>;
  onOpenFocus: (story: Story) => void;
  onEditStory: (story: Story) => void;
  onDeleteStory: (story: Story) => Promise<void>;
  onRequestAuth: () => void;
  onNotify: (message: string) => void;
}

export function StoryCard({
  story,
  currentUserId,
  currentPenName,
  userApplauseCount,
  isBookmarked,
  onApplaud,
  onToggleBookmark,
  onOpenFocus,
  onEditStory,
  onDeleteStory,
  onRequestAuth,
  onNotify,
}: StoryCardProps) {
  const [showComments, setShowComments] = useState(false);
  const [expandedLongStory, setExpandedLongStory] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const [applauding, setApplauding] = useState(false);
  const [bookmarking, setBookmarking] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isAuthor =
    currentUserId !== null &&
    !story.isLocalPreview &&
    story.authorId === currentUserId;
  const formatRule = STORY_FORMATS[story.format] ?? STORY_FORMATS.microrrelato;
  const isLongBody = story.body.length > 900;
  const displayedBody =
    isLongBody && !expandedLongStory
      ? `${story.body.slice(0, 720).trimEnd()}...`
      : story.body;
  const reachedMaxApplause =
    userApplauseCount >= VALIDATION_LIMITS.MAX_USER_APPLAUSE_PER_STORY;

  const handleApplaudClick = async () => {
    if (applauding || reachedMaxApplause) return;
    setRippleKey((k) => k + 1);
    setApplauding(true);
    try {
      await onApplaud(story);
    } finally {
      setApplauding(false);
    }
  };

  const handleBookmarkClick = async () => {
    if (bookmarking) return;
    setBookmarking(true);
    try {
      await onToggleBookmark(story);
    } finally {
      setBookmarking(false);
    }
  };

  return (
    <article className="bg-[#FFFFFF] dark:bg-[#24211E] border border-[#E6E2D8] dark:border-[#36312B] p-6 sm:p-8 transition-colors duration-200">
      {/* Unboxed quiet literary metadata kicker */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B645A] dark:text-[#A09688] mb-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-medium text-[#3A3630] dark:text-[#D4CBC0]">
            {formatRule.label}
          </span>
          <span aria-hidden="true">·</span>
          <span>{story.genre}</span>
          {story.isDailyPrompt && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#2C4A6E] dark:text-[#86ACD6] font-medium">
                La Caja del Día
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{formatRelativeSpanish(story.createdAt)}</span>
        </div>

        <span className="text-[#8A8276] dark:text-[#857C70] hidden sm:inline">
          {formatReadingTime(story.body)}
        </span>
      </div>

      {/* Optional serif title */}
      {story.title.trim().length > 0 && (
        <h2 className="font-literary text-xl sm:text-[23px] leading-[1.35] font-semibold text-[#222222] dark:text-[#E0D8CC] [text-wrap:balance] mb-3.5">
          <button
            type="button"
            onClick={() => onOpenFocus(story)}
            className="text-left hover:text-[#B85D43] dark:hover:text-[#D0765C] transition-colors cursor-pointer"
          >
            {story.title}
          </button>
        </h2>
      )}

      {/* Literary serif prose */}
      <div className="font-literary text-[16px] sm:text-[17px] leading-[1.8] text-[#222222] dark:text-[#E0D8CC] dark:tracking-[0.006em] whitespace-pre-line break-words max-w-[68ch]">
        {displayedBody}
      </div>

      {isLongBody && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setExpandedLongStory((v) => !v)}
            className="text-xs font-medium text-[#2C4A6E] dark:text-[#86ACD6] hover:underline underline-offset-4 cursor-pointer"
          >
            {expandedLongStory ? 'Contraer relato' : 'Seguir leyendo'}
          </button>
        </div>
      )}

      {/* Author byline & owner controls */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B645A] dark:text-[#A09688]">
        <p>
          por{' '}
          <span className="font-medium text-[#222222] dark:text-[#E0D8CC]">
            {story.authorPenName || 'Anónimo'}
          </span>
        </p>

        {isAuthor && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onEditStory(story)}
              className="inline-flex items-center gap-1 hover:text-[#222222] dark:hover:text-[#E0D8CC] transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Editar</span>
            </button>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1 hover:text-[#9E2A2B] dark:hover:text-[#E58A8A] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Eliminar</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-2 text-[#9E2A2B] dark:text-[#E58A8A]">
                <button
                  type="button"
                  onClick={() => onDeleteStory(story)}
                  className="font-medium underline underline-offset-2 cursor-pointer"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="text-[#6B645A] dark:text-[#A09688] cursor-pointer"
                >
                  Cancelar
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Literary reaction toolbar */}
      <div className="mt-5 pt-4 border-t border-[#EFECE4] dark:border-[#2F2B26] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 sm:gap-5">
          {/* Applaud button with tactile ink-ripple */}
          <button
            type="button"
            onClick={handleApplaudClick}
            disabled={applauding || reachedMaxApplause}
            aria-label={`Aplaudir este relato (${story.applauseCount} aplausos)`}
            title={
              reachedMaxApplause
                ? 'Alcanzaste el máximo de 50 aplausos en este relato'
                : 'Aplaudir relato'
            }
            className={`relative inline-flex items-center gap-1.5 py-1.5 px-1 text-xs font-medium transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B85D43] ${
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
              <Feather
                className={`w-4 h-4 transition-transform duration-150 ${
                  applauding ? 'scale-110 -rotate-12' : ''
                }`}
                aria-hidden="true"
              />
            </span>
            <span>Aplaudir</span>
            <span className="tabular-nums text-[#6B645A] dark:text-[#A09688]">
              {story.applauseCount}
            </span>
            {userApplauseCount > 0 && (
              <span className="text-[11px] text-[#B85D43] dark:text-[#D87C61] tabular-nums">
                (+{userApplauseCount})
              </span>
            )}
          </button>

          {/* Comments toggle */}
          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            aria-expanded={showComments}
            className={`inline-flex items-center gap-1.5 py-1.5 px-1 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2C4A6E] ${
              showComments
                ? 'text-[#2C4A6E] dark:text-[#86ACD6]'
                : 'text-[#5C564D] dark:text-[#A89E90] hover:text-[#222222] dark:hover:text-[#E0D8CC]'
            }`}
          >
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
            <span>Comentarios</span>
            <span className="tabular-nums text-[#6B645A] dark:text-[#A09688]">
              {story.commentsCount}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          {/* Focus reading button */}
          <button
            type="button"
            onClick={() => onOpenFocus(story)}
            className="inline-flex items-center gap-1.5 py-1.5 px-1 text-xs text-[#6B645A] dark:text-[#A09688] hover:text-[#222222] dark:hover:text-[#E0D8CC] transition-colors cursor-pointer"
            title="Leer en modo enfoque"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Enfoque</span>
          </button>

          {/* Bookmark (Mi Estantería) */}
          <button
            type="button"
            onClick={handleBookmarkClick}
            disabled={bookmarking}
            aria-pressed={isBookmarked}
            className={`inline-flex items-center gap-1.5 py-1.5 px-1 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2C4A6E] ${
              isBookmarked
                ? 'text-[#2C4A6E] dark:text-[#86ACD6]'
                : 'text-[#5C564D] dark:text-[#A89E90] hover:text-[#2C4A6E] dark:hover:text-[#86ACD6]'
            }`}
            title={
              isBookmarked ? 'Quitar de Mi Estantería' : 'Guardar en Mi Estantería'
            }
          >
            <Bookmark
              className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span>{isBookmarked ? 'Guardado' : 'Estantería'}</span>
          </button>
        </div>
      </div>

      {/* Expandable constructive comments */}
      {showComments && (
        <CommentSection
          story={story}
          currentUserId={currentUserId}
          currentPenName={currentPenName}
          onRequestAuth={onRequestAuth}
          onNotify={onNotify}
        />
      )}
    </article>
  );
}
