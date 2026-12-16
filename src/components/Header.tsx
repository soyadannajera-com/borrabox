import { Feather, Moon, Shuffle, Sun, User } from 'lucide-react';

interface HeaderProps {
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onOpenRandomStory: () => void;
  onOpenPenNameModal: () => void;
  onOpenEditor: () => void;
  onResetToHome: () => void;
  penName: string;
  hasStories: boolean;
}

export function Header({
  isDarkMode,
  onToggleTheme,
  onOpenRandomStory,
  onOpenPenNameModal,
  onOpenEditor,
  onResetToHome,
  penName,
  hasStories,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E6E2D8] dark:border-[#36312B] bg-[#FAF8F5]/95 dark:bg-[#1A1816]/95 backdrop-blur-sm transition-colors duration-200">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Clean single-line literary wordmark */}
        <button
          type="button"
          onClick={onResetToHome}
          className="font-literary text-xl sm:text-[22px] font-semibold tracking-tight text-[#222222] dark:text-[#E0D8CC] hover:text-[#B85D43] dark:hover:text-[#D0765C] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B85D43]"
        >
          Borrabox
        </button>

        {/* Zone 2: Minimalist single-line utility links */}
        <nav
          aria-label="Navegación principal"
          className="flex items-center gap-4 sm:gap-6 text-sm text-[#5C564D] dark:text-[#A89E90]"
        >
          <button
            type="button"
            onClick={onOpenRandomStory}
            disabled={!hasStories}
            className="inline-flex items-center gap-1.5 py-2 hover:text-[#222222] dark:hover:text-[#E0D8CC] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2C4A6E]"
            title="Abrir un relato al azar"
          >
            <Shuffle className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Relato al azar</span>
          </button>

          <button
            type="button"
            onClick={onOpenPenNameModal}
            className="inline-flex items-center gap-1.5 py-2 hover:text-[#222222] dark:hover:text-[#E0D8CC] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2C4A6E]"
            title="Editar tu seudónimo y cuenta"
          >
            <User className="w-4 h-4" aria-hidden="true" />
            <span className="hidden md:inline max-w-[140px] truncate">{penName}</span>
            <span className="md:hidden sr-only">Seudónimo</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDarkMode ? 'Cambiar a modo Papel de Día' : 'Cambiar a modo Sepia Nocturno'}
            className="inline-flex items-center gap-1.5 py-2 hover:text-[#222222] dark:hover:text-[#E0D8CC] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2C4A6E]"
            title={isDarkMode ? 'Modo Papel de Día' : 'Modo Sepia Nocturno'}
          >
            {isDarkMode ? (
              <>
                <Sun className="w-4 h-4 text-[#D0765C]" aria-hidden="true" />
                <span className="hidden sm:inline">Papel</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#2C4A6E]" aria-hidden="true" />
                <span className="hidden sm:inline">Noche</span>
              </>
            )}
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenEditor}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#B85D43] text-[#FAF8F5] hover:bg-[#9F4D36] dark:bg-[#C46A4F] dark:text-[#1A1816] dark:hover:bg-[#D47A5F] rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#B85D43] dark:focus-visible:ring-offset-[#1A1816]"
          >
            <Feather className="w-4 h-4" aria-hidden="true" />
            <span>Escribir</span>
          </button>
        </div>
      </div>
    </header>
  );
}
