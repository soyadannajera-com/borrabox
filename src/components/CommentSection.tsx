import React, { useEffect, useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { formatRelativeSpanish } from '../lib/formatDate';
import {
  addStoryCommentAtomic,
  deleteStoryCommentAtomic,
  loadStoryComments,
} from '../lib/storyService';
import { Story, StoryComment, VALIDATION_LIMITS } from '../types/storybox';

interface CommentSectionProps {
  story: Story;
  currentUserId: string | null;
  currentPenName: string;
  onRequestAuth: () => void;
  onNotify: (message: string) => void;
}

export function CommentSection({
  story,
  currentUserId,
  currentPenName,
  onRequestAuth,
  onNotify,
}: CommentSectionProps) {
  const [comments, setComments] = useState<StoryComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (story.isLocalPreview) {
      setComments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    loadStoryComments(story.id)
      .then((loaded) => {
        if (active) {
          setComments(loaded);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setErrorMsg('No se pudieron cargar los comentarios.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [story.id, story.isLocalPreview]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (story.isLocalPreview || !currentUserId) {
      onRequestAuth();
      return;
    }

    const clean = draft.trim();
    if (!clean || clean.length > VALIDATION_LIMITS.COMMENT_MAX) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const created = await addStoryCommentAtomic(story, clean, currentPenName);
      setComments((prev) => [...prev, created]);
      setDraft('');
      onNotify('Comentario publicado.');
    } catch {
      setErrorMsg('No se pudo publicar tu comentario. Inténtalo de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!currentUserId || story.isLocalPreview) return;
    setDeletingId(commentId);
    try {
      await deleteStoryCommentAtomic(story, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      onNotify('Comentario eliminado.');
    } catch {
      setErrorMsg('No se pudo eliminar el comentario.');
    } finally {
      setDeletingId(null);
    }
  };

  const remaining = VALIDATION_LIMITS.COMMENT_MAX - draft.length;

  return (
    <div className="mt-5 pt-5 border-t border-[#E6E2D8] dark:border-[#36312B]">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-medium text-[#6B645A] dark:text-[#A09688]">
          Comentarios constructivos
        </h3>
        <span className="text-xs text-[#7A7267] dark:text-[#8E8477] tabular-nums">
          {comments.length} {comments.length === 1 ? 'nota' : 'notas'}
        </span>
      </div>

      {loading ? (
        <p className="text-xs text-[#7A7267] dark:text-[#8E8477] py-2">
          Cargando comentarios...
        </p>
      ) : comments.length === 0 ? (
        <p className="text-xs text-[#7A7267] dark:text-[#8E8477] italic py-1 mb-4">
          Aún no hay comentarios. Sé el primero en dejar una lectura respetuosa.
        </p>
      ) : (
        <ul className="space-y-3.5 mb-5">
          {comments.map((comment) => {
            const isOwn = currentUserId !== null && comment.authorId === currentUserId;
            return (
              <li
                key={comment.id}
                className="pb-3.5 border-b border-[#EFECE4] dark:border-[#2E2A25] last:border-b-0 last:pb-0"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#6B645A] dark:text-[#A09688] mb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-medium text-[#222222] dark:text-[#E0D8CC] truncate">
                      {comment.authorPenName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0">
                      {formatRelativeSpanish(comment.createdAt)}
                    </span>
                  </div>
                  {isOwn && (
                    <button
                      type="button"
                      onClick={() => handleDelete(comment.id)}
                      disabled={deletingId === comment.id}
                      className="text-[#8A8276] hover:text-[#9E2A2B] dark:hover:text-[#E07A7A] p-1 transition-colors cursor-pointer"
                      title="Eliminar mi comentario"
                      aria-label="Eliminar mi comentario"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-sm leading-relaxed text-[#33302B] dark:text-[#D4CBC0] whitespace-pre-wrap break-words">
                  {comment.body}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {errorMsg && (
        <p className="text-xs text-[#9E2A2B] dark:text-[#E58A8A] mb-3" role="alert">
          {errorMsg}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-2">
        <label htmlFor={`comment-input-${story.id}`} className="sr-only">
          Escribe un comentario breve y respetuoso
        </label>
        <textarea
          id={`comment-input-${story.id}`}
          rows={2}
          maxLength={VALIDATION_LIMITS.COMMENT_MAX}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Comparte una impresión breve y respetuosa sobre este relato..."
          className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] dark:bg-[#1A1816] border border-[#E6E2D8] dark:border-[#36312B] text-[#222222] dark:text-[#E0D8CC] placeholder:text-[#8A8276] dark:placeholder:text-[#787065] rounded-sm focus:outline-none focus:border-[#2C4A6E] dark:focus:border-[#86ACD6] resize-none transition-colors"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-[#7A7267] dark:text-[#8E8477] tabular-nums">
            Firmando como <strong className="font-medium text-[#3A3630] dark:text-[#D4CBC0]">{currentPenName}</strong> · {remaining} restantes
          </span>
          <button
            type="submit"
            disabled={submitting || draft.trim().length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#2C4A6E] text-[#FAF8F5] hover:bg-[#223A57] dark:bg-[#7CA2CC] dark:text-[#1A1816] dark:hover:bg-[#93B5DB] disabled:opacity-40 rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{submitting ? 'Enviando...' : 'Comentar'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
