import { Timestamp } from 'firebase/firestore';

export type StoryFormat = 'chispa' | 'microrrelato' | 'relato_breve';

export type StoryGenre =
  | 'Ficción'
  | 'Terror'
  | 'Romance'
  | 'Ciencia Ficción'
  | 'Reflexión'
  | 'Poético';

export type FeedTab = 'recientes' | 'aplaudidos' | 'caja' | 'estanteria';

export interface FormatRule {
  id: StoryFormat;
  label: string;
  shortLabel: string;
  maxChars: number;
  description: string;
}

/**
 * Strict Borrabox length limits — synchronized verbatim with
 * `firebase-blueprint.json` and `firestore.rules`.
 */
export const STORY_FORMATS: Record<StoryFormat, FormatRule> = {
  chispa: {
    id: 'chispa',
    label: 'Chispa',
    shortLabel: 'Chispa',
    maxChars: 280,
    description: 'Un destello narrativo en 280 caracteres.',
  },
  microrrelato: {
    id: 'microrrelato',
    label: 'Microrrelato',
    shortLabel: 'Microrrelato',
    maxChars: 1000,
    description: 'Una escena completa en hasta 1.000 caracteres.',
  },
  relato_breve: {
    id: 'relato_breve',
    label: 'Relato breve',
    shortLabel: 'Relato breve',
    maxChars: 3500,
    description: 'Ficción breve con respiro, hasta 3.500 caracteres.',
  },
};

export const STORY_FORMAT_LIST: FormatRule[] = [
  STORY_FORMATS.chispa,
  STORY_FORMATS.microrrelato,
  STORY_FORMATS.relato_breve,
];

export const STORY_GENRES: StoryGenre[] = [
  'Ficción',
  'Terror',
  'Romance',
  'Ciencia Ficción',
  'Reflexión',
  'Poético',
];

export const VALIDATION_LIMITS = {
  AUTHOR_PEN_NAME_MAX: 60,
  TITLE_MAX: 120,
  COMMENT_MAX: 500,
  BIO_MAX: 200,
  PROMPT_ID_MAX: 64,
  MAX_USER_APPLAUSE_PER_STORY: 50,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
} as const;

export interface DailyPrompt {
  id: string;
  dateLabel: string;
  kicker: string;
  promptText: string;
  openingLine: string;
  keyword: string;
}

export interface Story {
  id: string;
  authorId: string;
  authorPenName: string;
  title: string;
  body: string;
  format: StoryFormat;
  genre: StoryGenre;
  promptId: string;
  isDailyPrompt: boolean;
  applauseCount: number;
  commentsCount: number;
  lastCommentId: string;
  visibility: 'public';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  /** True only for temporary client-side preview fallback before authentication completes */
  isLocalPreview?: boolean;
}

export interface StoryComment {
  id: string;
  storyId: string;
  authorId: string;
  authorPenName: string;
  body: string;
  visibility: 'public';
  createdAt: Timestamp | null;
}

export interface UserProfile {
  userId: string;
  penName: string;
  bio: string;
  isLinkedGoogle: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface StoryDraftInput {
  title: string;
  body: string;
  format: StoryFormat;
  genre: StoryGenre;
  isDailyPrompt: boolean;
  promptId: string;
  authorPenName: string;
}
