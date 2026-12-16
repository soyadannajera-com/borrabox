/**
 * Borrabox Security Rules Verification Matrix (Phase 0 TDD Specification)
 *
 * Documents and verifies the 12 adversarial "Dirty Dozen" payloads against
 * the Borrabox Firestore security model defined in `security_spec.md` and
 * enforced in `firestore.rules`.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  actorUid: string | null;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Story Create',
    actorUid: 'attacker_uid',
    operation: 'create',
    path: '/stories/story_spoof',
    payload: {
      authorId: 'victim_uid',
      authorPenName: 'Suplantador',
      title: 'Robo',
      body: 'Texto corto.',
      format: 'chispa',
      genre: 'Ficción',
      promptId: '',
      isDailyPrompt: false,
      applauseCount: 0,
      commentsCount: 0,
      visibility: 'public',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().authorId == request.auth.uid',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Story',
    actorUid: 'writer_1',
    operation: 'create',
    path: '/stories/story_ghost',
    payload: {
      authorId: 'writer_1',
      authorPenName: 'Escritor',
      title: 'Fantasma',
      body: 'Un relato breve.',
      format: 'chispa',
      genre: 'Ficción',
      promptId: '',
      isDailyPrompt: false,
      applauseCount: 0,
      commentsCount: 0,
      visibility: 'public',
      isFeatured: true,
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'data.keys().hasOnly([...]) in isValidStoryShape',
  },
  {
    id: 3,
    name: 'Chispa Length Boundary Bypass (>280 chars)',
    actorUid: 'writer_1',
    operation: 'create',
    path: '/stories/story_long_chispa',
    payload: {
      authorId: 'writer_1',
      authorPenName: 'Escritor',
      title: '',
      body: 'a'.repeat(281),
      format: 'chispa',
      genre: 'Poético',
      promptId: '',
      isDailyPrompt: false,
      applauseCount: 0,
      commentsCount: 0,
      visibility: 'public',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "(data.format == 'chispa' && data.body.size() <= 280)",
  },
  {
    id: 4,
    name: 'Initial Applause Counter Forgery',
    actorUid: 'writer_1',
    operation: 'create',
    path: '/stories/story_fake_claps',
    payload: {
      authorId: 'writer_1',
      authorPenName: 'Escritor',
      title: 'Viral',
      body: 'Hola mundo.',
      format: 'chispa',
      genre: 'Ficción',
      promptId: '',
      isDailyPrompt: false,
      applauseCount: 999,
      commentsCount: 0,
      visibility: 'public',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().applauseCount == 0 && incoming().commentsCount == 0',
  },
  {
    id: 5,
    name: 'Client Timestamp Forgery',
    actorUid: 'writer_1',
    operation: 'create',
    path: '/stories/story_backdated',
    payload: {
      authorId: 'writer_1',
      authorPenName: 'Escritor',
      title: 'Pasado',
      body: 'Escrito en 1999.',
      format: 'chispa',
      genre: 'Reflexión',
      promptId: '',
      isDailyPrompt: false,
      applauseCount: 0,
      commentsCount: 0,
      visibility: 'public',
      createdAt: '1999-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().createdAt == request.time && incoming().updatedAt == request.time',
  },
  {
    id: 6,
    name: 'Unauthorized Story Content Edit by Non-Author',
    actorUid: 'other_user',
    operation: 'update',
    path: '/stories/story_existing',
    payload: {
      title: 'Título hackeado',
      body: 'Contenido reemplazado.',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'existing().authorId == request.auth.uid in Author Edit action',
  },
  {
    id: 7,
    name: 'Non-Atomic Applause Inflation (+10 or missing ledger doc)',
    actorUid: 'reader_1',
    operation: 'update',
    path: '/stories/story_existing',
    payload: {
      applauseCount: 10,
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().applauseCount == existing().applauseCount + 1 && existsAfter(...)',
  },
  {
    id: 8,
    name: 'Applause Cap Bypass (>50)',
    actorUid: 'reader_1',
    operation: 'update',
    path: '/users/reader_1/applauses/story_existing',
    payload: {
      count: 51,
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'data.count >= 1 && data.count <= 50 in isValidApplause',
  },
  {
    id: 9,
    name: 'Orphaned Comment Write on Missing Parent Story',
    actorUid: 'reader_1',
    operation: 'create',
    path: '/stories/does_not_exist/comments/comment_1',
    payload: {
      storyId: 'does_not_exist',
      authorId: 'reader_1',
      authorPenName: 'Lector',
      body: 'Comentario huérfano.',
      visibility: 'public',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'exists(/databases/$(database)/documents/stories/$(storyId))',
  },
  {
    id: 10,
    name: 'Cross-User Profile & Shelf Read',
    actorUid: 'attacker_uid',
    operation: 'get',
    path: '/users/victim_uid',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'userId == request.auth.uid',
  },
  {
    id: 11,
    name: 'Path ID Poisoning (Oversized or Invalid Chars)',
    actorUid: 'writer_1',
    operation: 'create',
    path: `/stories/${'x'.repeat(140)}`,
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "isValidId(storyId) checks size() <= 128 && matches('^[a-zA-Z0-9_\\\\-]+$')",
  },
  {
    id: 12,
    name: 'Seed Sentinel Tampering / Re-write',
    actorUid: 'attacker_uid',
    operation: 'update',
    path: '/meta/seed',
    payload: { seeded: false },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'allow list, update, delete: if false on /meta/{docId}',
  },
];
