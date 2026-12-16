import { PenLine } from 'lucide-react';
import { DailyPrompt } from '../types/storybox';

interface DailyPromptCardProps {
  prompt: DailyPrompt;
  submissionsCount: number;
  onWriteFromPrompt: () => void;
  onViewPromptStories: () => void;
}

export function DailyPromptCard({
  prompt,
  submissionsCount,
  onWriteFromPrompt,
  onViewPromptStories,
}: DailyPromptCardProps) {
  return (
    <section
      aria-label="La Caja del Día"
      className="bg-[#FFFFFF] dark:bg-[#24211E] border border-[#E6E2D8] dark:border-[#36312B] p-6 sm:p-8"
    >
      <div className="border border-[#E6E2D8]/80 dark:border-[#36312B]/90 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B645A] dark:text-[#A09688] mb-4">
          <div className="flex items-center gap-2">
            <span className="font-medium text-[#2C4A6E] dark:text-[#86ACD6]">
              {prompt.kicker}
            </span>
            <span aria-hidden="true">·</span>
            <span>{prompt.dateLabel}</span>
            <span aria-hidden="true">·</span>
            <span>Palabra guía: {prompt.keyword}</span>
          </div>
          <button
            type="button"
            onClick={onViewPromptStories}
            className="text-[#2C4A6E] dark:text-[#86ACD6] hover:underline underline-offset-4 transition-colors tabular-nums cursor-pointer"
          >
            {submissionsCount} {submissionsCount === 1 ? 'relato publicado' : 'relatos publicados'}
          </button>
        </div>

        <h1 className="font-literary text-xl sm:text-[26px] leading-[1.4] font-medium text-[#222222] dark:text-[#E0D8CC] [text-wrap:balance] mb-6">
          {prompt.promptText}
        </h1>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E6E2D8] dark:border-[#36312B]">
          <p className="text-xs sm:text-sm text-[#6B645A] dark:text-[#A09688]">
            Elige formato libre: Chispa, Microrrelato o Relato breve.
          </p>
          <button
            type="button"
            onClick={onWriteFromPrompt}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border border-[#2C4A6E] text-[#2C4A6E] hover:bg-[#2C4A6E] hover:text-[#FAF8F5] dark:border-[#86ACD6] dark:text-[#86ACD6] dark:hover:bg-[#86ACD6] dark:hover:text-[#1A1816] rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2C4A6E]"
          >
            <PenLine className="w-4 h-4" aria-hidden="true" />
            <span>Escribir sobre esta consigna</span>
          </button>
        </div>
      </div>
    </section>
  );
}
