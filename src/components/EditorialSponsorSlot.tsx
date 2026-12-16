interface EditorialSponsorSlotProps {
  slotIndex: number;
  onOpenEditor: () => void;
}

/**
 * Clean, unobtrusive native slot placed between every 5 story cards
 * (never interrupting the interior of a story). Designed for future
 * literary sponsorships or native ads while honoring Classic Paper Mode.
 */
export function EditorialSponsorSlot({ slotIndex, onOpenEditor }: EditorialSponsorSlotProps) {
  return (
    <aside
      aria-label={`Espacio editorial ${slotIndex}`}
      data-ad-slot={`borrabox-feed-native-${slotIndex}`}
      className="py-5 px-6 border-y border-dashed border-[#DFD9CC] dark:border-[#36312B] bg-[#F5F2EB]/60 dark:bg-[#1F1C19]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="space-y-1">
        <p className="text-xs text-[#7A7267] dark:text-[#968C7E]">
          Espacio editorial · Patrocinio literario
        </p>
        <p className="font-literary text-sm sm:text-[15px] text-[#3A3630] dark:text-[#CFC6B8]">
          Un respiro entre lecturas. Borrabox mantiene cada relato libre de interrupciones.
        </p>
      </div>
      <button
        type="button"
        onClick={onOpenEditor}
        className="self-start sm:self-center text-xs font-medium text-[#2C4A6E] dark:text-[#86ACD6] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
      >
        Compartir tu historia
      </button>
    </aside>
  );
}
