import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Sparkles, X } from 'lucide-react';
import { TODAY_PROMPT } from '../data/seedStories';
import {
  STORY_FORMATS,
  STORY_FORMAT_LIST,
  STORY_GENRES,
  Story,
  StoryDraftInput,
  StoryFormat,
  StoryGenre,
  VALIDATION_LIMITS,
} from '../types/storybox';

interface EditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (draft: StoryDraftInput, editingStoryId?: string) => Promise<void>;
  defaultPenName: string;
  initialDailyPrompt?: boolean;
  editingStory?: Story | null;
}

export function EditorModal({
  isOpen,
  onClose,
  onSubmit,
  defaultPenName,
  initialDailyPrompt = false,
  editingStory = null,
}: EditorModalProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [format, setFormat] = useState<StoryFormat>('microrrelato');
  const [genre, setGenre] = useState<StoryGenre>('Ficción');
  const [isDailyPrompt, setIsDailyPrompt] = useState(initialDailyPrompt);
  const [penName, setPenName] = useState(defaultPenName);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingStory) {
      setTitle(editingStory.title);
      setBody(editingStory.body);
      setFormat(editingStory.format);
      setGenre(editingStory.genre);
      setIsDailyPrompt(editingStory.isDailyPrompt);
      setPenName(editingStory.authorPenName || defaultPenName);
    } else {
      setTitle('');
      setBody('');
      setFormat('microrrelato');
      setGenre('Ficción');
      setIsDailyPrompt(initialDailyPrompt);
      setPenName(defaultPenName);
    }
    setErrorMsg(null);
  }, [isOpen, editingStory, initialDailyPrompt, defaultPenName]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const activeRule = STORY_FORMATS[format];
  const charCount = body.length;
  const maxChars = activeRule.maxChars;
  const ratio = charCount / maxChars;
  const isOverLimit = charCount > maxChars;
  const isAtLimit = charCount === maxChars;
  const isNearLimit = !isOverLimit && ratio >= 0.85;

  const handleBodyChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextVal = e.target.value;
    // Strictly enforce format character limit when typing/pasting
    if (nextVal.length <= maxChars) {
      setBody(nextVal);
    } else if (body.length <= maxChars) {
      setBody(nextVal.slice(0, maxChars));
    } else {
      // Allow deleting if user switched to a shorter format while text was longer
      if (nextVal.length < body.length) {
        setBody(nextVal);
      }
    }
    setErrorMsg(null);
  };

  const handleInsertOpeningLine = () => {
    const opening = `${TODAY_PROMPT.openingLine} `;
    if (body.trim().length === 0) {
      setBody(opening.slice(0, maxChars));
    } else if (!body.startsWith(TODAY_PROMPT.openingLine)) {
      const combined = `${opening}${body}`;
      setBody(combined.slice(0, maxChars));
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (body.trim().length === 0) {
      setErrorMsg('Escribe tu historia antes de publicarla.');
      return;
    }
    if (isOverLimit) {
      setErrorMsg(
        `Tu texto excede los ${maxChars.toLocaleString('es-ES')} caracteres permitidos para ${activeRule.label}. Recorta ${charCount - maxChars} caracteres o elige un formato más amplio.`
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmit(
        {
          title,
          body,
          format,
          genre,
          isDailyPrompt,
          promptId: isDailyPrompt ? TODAY_PROMPT.id : '',
          authorPenName: penName.trim() || 'Anónimo',
        },
        editingStory?.id
      );
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo publicar el relato. Inténtalo nuevamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-modal-title"
      className="fixed inset-0 z-50 bg-[#FAF8F5] dark:bg-[#1A1816] flex flex-col overflow-hidden"
    >
      {/* Calm distraction-free top sheet bar */}
      <div className="border-b border-[#E6E2D8] dark:border-[#36312B] bg-[#FAF8F5] dark:bg-[#1A1816] shrink-0">
        <div className="max-w-[820px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 text-sm text-[#5C564D] dark:text-[#A89E90] hover:text-[#222222] dark:hover:text-[#E0D8CC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Cerrar</span>
          </button>

          <h2
            id="editor-modal-title"
            className="font-literary text-base font-medium text-[#222222] dark:text-[#E0D8CC] truncate"
          >
            {editingStory ? 'Editar relato' : 'Hoja en blanco'}
          </h2>

          <button
            type="button"
            onClick={handlePublish}
            disabled={submitting || body.trim().length === 0 || isOverLimit}
            className="px-4 py-2 text-sm font-medium bg-[#B85D43] text-[#FAF8F5] hover:bg-[#9F4D36] dark:bg-[#C46A4F] dark:text-[#1A1816] dark:hover:bg-[#D47A5F] disabled:opacity-40 rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {submitting
              ? 'Guardando...'
              : editingStory
                ? 'Guardar cambios'
                : 'Publicar relato'}
          </button>
        </div>
      </div>

      {/* Scrollable full-height paper writing canvas */}
      <form
        onSubmit={handlePublish}
        className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 sm:py-10"
      >
        <div className="max-w-[740px] mx-auto bg-[#FFFFFF] dark:bg-[#24211E] border border-[#E6E2D8] dark:border-[#36312B] p-6 sm:p-10 space-y-6">
          {/* Format selector (Strict Borrabox Rules) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#6B645A] dark:text-[#A09688]">
                Formato de extensión estricta
              </span>
              <span className="text-xs text-[#7A7267] dark:text-[#8E8477]">
                {activeRule.description}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Formato del relato"
              className="grid grid-cols-3 gap-2 p-1 bg-[#FAF8F5] dark:bg-[#1A1816] border border-[#E6E2D8] dark:border-[#36312B]"
            >
              {STORY_FORMAT_LIST.map((rule) => {
                const selected = format === rule.id;
                return (
                  <button
                    key={rule.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setFormat(rule.id)}
                    className={`py-2 px-3 text-xs font-medium transition-colors cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-1 whitespace-nowrap ${
                      selected
                        ? 'bg-[#FFFFFF] dark:bg-[#2E2A25] text-[#222222] dark:text-[#E0D8CC] border border-[#DFD9CC] dark:border-[#443E37]'
                        : 'text-[#6B645A] dark:text-[#A09688] hover:text-[#222222] dark:hover:text-[#E0D8CC] border border-transparent'
                    }`}
                  >
                    <span>{rule.label}</span>
                    <span className="text-[11px] text-[#7A7267] dark:text-[#8E8477] tabular-nums">
                      {rule.maxChars.toLocaleString('es-ES')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daily prompt toggle */}
          {!editingStory && (
            <div className="py-3.5 px-4 bg-[#FAF8F5] dark:bg-[#1A1816] border border-[#E6E2D8] dark:border-[#36312B] space-y-2.5">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="daily-prompt-toggle"
                  className="flex items-center gap-2.5 text-xs sm:text-sm text-[#222222] dark:text-[#E0D8CC] cursor-pointer select-none"
                >
                  <input
                    id="daily-prompt-toggle"
                    type="checkbox"
                    checked={isDailyPrompt}
                    onChange={(e) => setIsDailyPrompt(e.target.checked)}
                    className="w-4 h-4 accent-[#2C4A6E] cursor-pointer"
                  />
                  <span>Vincular a «La Caja del Día»</span>
                </label>

                {isDailyPrompt && (
                  <button
                    type="button"
                    onClick={handleInsertOpeningLine}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2C4A6E] dark:text-[#86ACD6] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Insertar frase inicial</span>
                  </button>
                )}
              </div>

              {isDailyPrompt && (
                <p className="font-literary text-xs sm:text-sm italic text-[#5C564D] dark:text-[#A89E90] pl-6">
                  {TODAY_PROMPT.promptText}
                </p>
              )}
            </div>
          )}

          {/* Optional Story Title */}
          <div>
            <label htmlFor="story-title-input" className="sr-only">
              Título del relato (opcional)
            </label>
            <input
              id="story-title-input"
              type="text"
              maxLength={VALIDATION_LIMITS.TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título (opcional)"
              className="w-full font-literary text-2xl sm:text-[28px] font-semibold bg-transparent border-0 border-b border-[#EFECE4] dark:border-[#2F2B26] pb-3 text-[#222222] dark:text-[#E0D8CC] placeholder:text-[#A39B8F] dark:placeholder:text-[#665F56] focus:outline-none focus:border-[#B85D43] dark:focus:border-[#D0765C] transition-colors"
            />
          </div>

          {/* Distraction-Free Prose Area */}
          <div>
            <label htmlFor="story-body-input" className="sr-only">
              Texto de tu historia
            </label>
            <textarea
              id="story-body-input"
              rows={format === 'chispa' ? 5 : format === 'microrrelato' ? 10 : 14}
              value={body}
              onChange={handleBodyChange}
              placeholder="Empieza a escribir aquí..."
              className="w-full font-literary text-[17px] leading-[1.85] bg-transparent border-0 text-[#222222] dark:text-[#E0D8CC] placeholder:text-[#A39B8F] dark:placeholder:text-[#665F56] focus:outline-none resize-y min-h-[160px]"
            />

            {/* Live color-coded + text-labeled character counter */}
            <div className="mt-3 pt-3 border-t border-[#EFECE4] dark:border-[#2F2B26] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                {isOverLimit ? (
                  <span className="inline-flex items-center gap-1 font-medium text-[#9E2A2B] dark:text-[#E58A8A]">
                    <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    Excede el límite por {(charCount - maxChars).toLocaleString('es-ES')} caracteres
                  </span>
                ) : isAtLimit ? (
                  <span className="inline-flex items-center gap-1 font-medium text-[#B85D43] dark:text-[#D87C61]">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Límite exacto alcanzado
                  </span>
                ) : isNearLimit ? (
                  <span className="font-medium text-[#B85D43] dark:text-[#D87C61]">
                    Cerca del límite ({(maxChars - charCount).toLocaleString('es-ES')} restantes)
                  </span>
                ) : (
                  <span className="text-[#7A7267] dark:text-[#8E8477]">
                    {(maxChars - charCount).toLocaleString('es-ES')} caracteres disponibles
                  </span>
                )}
              </div>

              <span
                className={`font-medium tabular-nums ${
                  isOverLimit
                    ? 'text-[#9E2A2B] dark:text-[#E58A8A]'
                    : isNearLimit || isAtLimit
                      ? 'text-[#B85D43] dark:text-[#D87C61]'
                      : 'text-[#5C564D] dark:text-[#A89E90]'
                }`}
              >
                {charCount.toLocaleString('es-ES')} / {maxChars.toLocaleString('es-ES')}
              </span>
            </div>
          </div>

          {/* Genre + Pen Name metadata row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-[#E6E2D8] dark:border-[#36312B]">
            <div className="space-y-1.5">
              <label
                htmlFor="story-genre-select"
                className="block text-xs font-medium text-[#6B645A] dark:text-[#A09688]"
              >
                Género literario
              </label>
              <select
                id="story-genre-select"
                value={genre}
                onChange={(e) => setGenre(e.target.value as StoryGenre)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] dark:bg-[#1A1816] border border-[#E6E2D8] dark:border-[#36312B] text-[#222222] dark:text-[#E0D8CC] rounded-sm focus:outline-none focus:border-[#2C4A6E] dark:focus:border-[#86ACD6]"
              >
                {STORY_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="story-penname-input"
                className="block text-xs font-medium text-[#6B645A] dark:text-[#A09688]"
              >
                Seudónimo de autor
              </label>
              <input
                id="story-penname-input"
                type="text"
                maxLength={VALIDATION_LIMITS.AUTHOR_PEN_NAME_MAX}
                value={penName}
                onChange={(e) => setPenName(e.target.value)}
                placeholder="Anónimo"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] dark:bg-[#1A1816] border border-[#E6E2D8] dark:border-[#36312B] text-[#222222] dark:text-[#E0D8CC] placeholder:text-[#8A8276] rounded-sm focus:outline-none focus:border-[#2C4A6E] dark:focus:border-[#86ACD6]"
              />
            </div>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="text-xs sm:text-sm text-[#9E2A2B] dark:text-[#E58A8A] bg-[#9E2A2B]/5 dark:bg-[#E58A8A]/10 border border-[#9E2A2B]/25 dark:border-[#E58A8A]/25 px-4 py-3"
            >
              {errorMsg}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
