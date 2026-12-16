import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { SEED_STORY_TEMPLATES } from '../data/seedStories';
import {
  STORY_FORMATS,
  STORY_GENRES,
  Story,
  StoryComment,
  StoryDraftInput,
  StoryFormat,
  StoryGenre,
  UserProfile,
  VALIDATION_LIMITS,
} from '../types/storybox';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

let seedCheckTriggered = false;

export function sanitizePenName(raw: string): string {
  const trimmed = raw.trim().slice(0, VALIDATION_LIMITS.AUTHOR_PEN_NAME_MAX);
  return trimmed.length > 0 ? trimmed : 'Anónimo';
}

export function sanitizeTitle(raw: string): string {
  return raw.trim().slice(0, VALIDATION_LIMITS.TITLE_MAX);
}

export function sanitizeBio(raw: string): string {
  return raw.trim().slice(0, VALIDATION_LIMITS.BIO_MAX);
}

export function validateStoryDraft(draft: StoryDraftInput): string | null {
  const formatRule = STORY_FORMATS[draft.format];
  if (!formatRule) {
    return 'Formato literario no válido.';
  }
  if (!STORY_GENRES.includes(draft.genre)) {
    return 'Género literario no válido.';
  }
  const body = draft.body.trim();
  if (body.length === 0) {
    return 'Escribe al menos unas palabras antes de publicar.';
  }
  if (body.length > formatRule.maxChars) {
    return `El texto supera el límite de ${formatRule.maxChars.toLocaleString('es-ES')} caracteres para ${formatRule.label}.`;
  }
  if (draft.title.trim().length > VALIDATION_LIMITS.TITLE_MAX) {
    return `El título no puede superar los ${VALIDATION_LIMITS.TITLE_MAX} caracteres.`;
  }
  return null;
}

function generateSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

/**
 * Ensures the signed-in user has a profile document in `users/{uid}` (required by Master Gate
 * before creating bookmarks or applause ledgers).
 */
export async function ensureUserProfile(
  userId: string,
  defaultPenName: string,
  isLinkedGoogle: boolean
): Promise<UserProfile> {
  const profilePath = `users/${userId}`;
  const ref = doc(db, 'users', userId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      if (isLinkedGoogle && !data.isLinkedGoogle) {
        await updateDoc(ref, {
          isLinkedGoogle: true,
          updatedAt: serverTimestamp(),
        });
        return { ...data, isLinkedGoogle: true };
      }
      return data;
    }

    const cleanPen = sanitizePenName(defaultPenName);
    const payload = {
      userId,
      penName: cleanPen,
      bio: '',
      isLinkedGoogle,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      userId,
      penName: cleanPen,
      bio: '',
      isLinkedGoogle,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export async function updateUserProfile(
  userId: string,
  penName: string,
  bio: string,
  isLinkedGoogle?: boolean
): Promise<{ penName: string; bio: string }> {
  const profilePath = `users/${userId}`;
  const cleanPen = sanitizePenName(penName);
  const cleanBio = sanitizeBio(bio);
  const ref = doc(db, 'users', userId);
  try {
    const updatePayload: Record<string, unknown> = {
      penName: cleanPen,
      bio: cleanBio,
      updatedAt: serverTimestamp(),
    };
    if (typeof isLinkedGoogle === 'boolean') {
      updatePayload.isLinkedGoogle = isLinkedGoogle;
    }
    await updateDoc(ref, updatePayload);
    return { penName: cleanPen, bio: cleanBio };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
}

/**
 * Seeds the 5 initial Spanish literary stories at most once across the database
 * using the `meta/seed` sentinel document.
 */
export async function seedInitialStoriesIfNeeded(userId: string): Promise<boolean> {
  if (seedCheckTriggered) return false;
  seedCheckTriggered = true;

  const metaRef = doc(db, 'meta', 'seed');
  try {
    const metaSnap = await getDoc(metaRef);
    if (metaSnap.exists()) {
      return false;
    }

    // Check if stories already exist to avoid unnecessary seeding
    const existingStoriesQuery = query(
      collection(db, 'stories'),
      where('visibility', '==', 'public'),
      limit(1)
    );
    const existingSnap = await getDocs(existingStoriesQuery);
    if (!existingSnap.empty) {
      await setDoc(metaRef, {
        seeded: true,
        seededBy: userId,
        seededAt: serverTimestamp(),
      });
      return false;
    }

    const batch = writeBatch(db);
    for (const tpl of SEED_STORY_TEMPLATES) {
      const storyRef = doc(db, 'stories', tpl.id);
      batch.set(storyRef, {
        authorId: userId,
        authorPenName: sanitizePenName(tpl.authorPenName),
        title: sanitizeTitle(tpl.title),
        body: tpl.body.trim().slice(0, STORY_FORMATS[tpl.format].maxChars),
        format: tpl.format,
        genre: tpl.genre,
        promptId: tpl.promptId.slice(0, VALIDATION_LIMITS.PROMPT_ID_MAX),
        isDailyPrompt: tpl.isDailyPrompt,
        applauseCount: 0,
        commentsCount: 0,
        lastCommentId: '',
        visibility: 'public',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(metaRef, {
      seeded: true,
      seededBy: userId,
      seededAt: serverTimestamp(),
    });

    await batch.commit();
    return true;
  } catch (error) {
    // If another simultaneous visitor already wrote meta/seed, silently ignore permission error on seed sentinel
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('PERMISSION_DENIED') || message.includes('insufficient permissions')) {
      return false;
    }
    handleFirestoreError(error, OperationType.WRITE, 'meta/seed');
  }
}

/**
 * Subscribes to public Borrabox stories in real time (bounded by limit(60)).
 */
export function subscribeToPublicStories(
  onData: (stories: Story[]) => void,
  onError: (err: Error) => void
): () => void {
  const storiesPath = 'stories';
  const q = query(
    collection(db, storiesPath),
    where('visibility', '==', 'public'),
    limit(60)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Story[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: String(data.authorId ?? ''),
          authorPenName: String(data.authorPenName ?? 'Anónimo'),
          title: String(data.title ?? ''),
          body: String(data.body ?? ''),
          format: (data.format as StoryFormat) || 'microrrelato',
          genre: (data.genre as StoryGenre) || 'Ficción',
          promptId: String(data.promptId ?? ''),
          isDailyPrompt: Boolean(data.isDailyPrompt),
          applauseCount: Number(data.applauseCount ?? 0),
          commentsCount: Number(data.commentsCount ?? 0),
          lastCommentId: String(data.lastCommentId ?? ''),
          visibility: 'public',
          createdAt: (data.createdAt as Timestamp | null) ?? null,
          updatedAt: (data.updatedAt as Timestamp | null) ?? null,
        };
      });
      items.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? Date.now();
        const tb = b.createdAt?.toMillis?.() ?? Date.now();
        return tb - ta;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, storiesPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * Loads user's saved bookmarks (Mi Estantería) in a single bounded query.
 */
export async function loadUserBookmarks(userId: string): Promise<Set<string>> {
  const path = `users/${userId}/bookmarks`;
  try {
    const q = query(
      collection(db, 'users', userId, 'bookmarks'),
      where('userId', '==', userId),
      limit(200)
    );
    const snap = await getDocs(q);
    return new Set(snap.docs.map((d) => d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Loads user's applause ledger (storyId -> count) in a single bounded query.
 */
export async function loadUserApplauses(userId: string): Promise<Record<string, number>> {
  const path = `users/${userId}/applauses`;
  try {
    const q = query(
      collection(db, 'users', userId, 'applauses'),
      where('userId', '==', userId),
      limit(200)
    );
    const snap = await getDocs(q);
    const map: Record<string, number> = {};
    for (const d of snap.docs) {
      const data = d.data();
      map[d.id] = Number(data.count ?? 0);
    }
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function publishStory(draft: StoryDraftInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Debes iniciar sesión para publicar un relato.');
  }

  const validationError = validateStoryDraft(draft);
  if (validationError) {
    throw new Error(validationError);
  }

  const storyId = generateSafeId('relato');
  const storyPath = `stories/${storyId}`;
  const formatMax = STORY_FORMATS[draft.format].maxChars;

  try {
    await setDoc(doc(db, 'stories', storyId), {
      authorId: uid,
      authorPenName: sanitizePenName(draft.authorPenName),
      title: sanitizeTitle(draft.title),
      body: draft.body.trim().slice(0, formatMax),
      format: draft.format,
      genre: draft.genre,
      promptId: draft.isDailyPrompt
        ? draft.promptId.trim().slice(0, VALIDATION_LIMITS.PROMPT_ID_MAX)
        : '',
      isDailyPrompt: draft.isDailyPrompt,
      applauseCount: 0,
      commentsCount: 0,
      lastCommentId: '',
      visibility: 'public',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return storyId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, storyPath);
  }
}

export async function editStory(storyId: string, draft: StoryDraftInput): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Debes iniciar sesión para editar este relato.');
  }

  const validationError = validateStoryDraft(draft);
  if (validationError) {
    throw new Error(validationError);
  }

  const storyPath = `stories/${storyId}`;
  const formatMax = STORY_FORMATS[draft.format].maxChars;

  try {
    await updateDoc(doc(db, 'stories', storyId), {
      title: sanitizeTitle(draft.title),
      body: draft.body.trim().slice(0, formatMax),
      format: draft.format,
      genre: draft.genre,
      authorPenName: sanitizePenName(draft.authorPenName),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, storyPath);
  }
}

export async function removeStory(storyId: string): Promise<void> {
  const storyPath = `stories/${storyId}`;
  try {
    await deleteDoc(doc(db, 'stories', storyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, storyPath);
  }
}

/**
 * Atomically applauds a story (+1 on stories/{storyId}.applauseCount and +1 on
 * users/{uid}/applauses/{storyId}) in a single writeBatch verified by Firestore rules.
 */
export async function applaudStoryAtomic(
  story: Story,
  currentUserApplauseCount: number
): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Inicia sesión para aplaudir este relato.');
  }
  if (currentUserApplauseCount >= VALIDATION_LIMITS.MAX_USER_APPLAUSE_PER_STORY) {
    return currentUserApplauseCount;
  }

  const storyRef = doc(db, 'stories', story.id);
  const applauseRef = doc(db, 'users', uid, 'applauses', story.id);
  const nextUserCount = currentUserApplauseCount + 1;

  try {
    const batch = writeBatch(db);
    if (currentUserApplauseCount === 0) {
      batch.set(applauseRef, {
        userId: uid,
        storyId: story.id,
        count: 1,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(applauseRef, {
        count: increment(1),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(storyRef, {
      applauseCount: increment(1),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return nextUserCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stories/${story.id}`);
  }
}

export async function toggleBookmark(
  userId: string,
  storyId: string,
  currentlySaved: boolean
): Promise<boolean> {
  const bookmarkPath = `users/${userId}/bookmarks/${storyId}`;
  const ref = doc(db, 'users', userId, 'bookmarks', storyId);
  try {
    if (currentlySaved) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      userId,
      storyId,
      savedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(
      error,
      currentlySaved ? OperationType.DELETE : OperationType.CREATE,
      bookmarkPath
    );
  }
}

export async function mergeBookmarksForUser(
  userId: string,
  storyIds: string[]
): Promise<void> {
  for (const storyId of storyIds) {
    try {
      const ref = doc(db, 'users', userId, 'bookmarks', storyId);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          userId,
          storyId,
          savedAt: serverTimestamp(),
        });
      }
    } catch {
      // Ignore individual merge errors if story no longer exists
    }
  }
}

/**
 * Fetches constructive comments on demand when a reader expands a story's comment panel.
 */
export async function loadStoryComments(storyId: string): Promise<StoryComment[]> {
  const commentsPath = `stories/${storyId}/comments`;
  try {
    const q = query(
      collection(db, 'stories', storyId, 'comments'),
      where('visibility', '==', 'public'),
      limit(50)
    );
    const snap = await getDocs(q);
    const comments: StoryComment[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        storyId: String(data.storyId ?? storyId),
        authorId: String(data.authorId ?? ''),
        authorPenName: String(data.authorPenName ?? 'Anónimo'),
        body: String(data.body ?? ''),
        visibility: 'public',
        createdAt: (data.createdAt as Timestamp | null) ?? null,
      };
    });
    comments.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() ?? Date.now();
      const tb = b.createdAt?.toMillis?.() ?? Date.now();
      return ta - tb;
    });
    return comments;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, commentsPath);
  }
}

/**
 * Atomically posts a constructive comment and increments stories/{storyId}.commentsCount.
 */
export async function addStoryCommentAtomic(
  story: Story,
  body: string,
  penName: string
): Promise<StoryComment> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Inicia sesión para dejar un comentario.');
  }
  const cleanBody = body.trim().slice(0, VALIDATION_LIMITS.COMMENT_MAX);
  if (!cleanBody) {
    throw new Error('Escribe un comentario antes de enviarlo.');
  }

  const commentId = generateSafeId('com');
  const commentPath = `stories/${story.id}/comments/${commentId}`;
  const cleanPen = sanitizePenName(penName);

  try {
    const batch = writeBatch(db);
    const commentRef = doc(db, 'stories', story.id, 'comments', commentId);
    const storyRef = doc(db, 'stories', story.id);

    batch.set(commentRef, {
      storyId: story.id,
      authorId: uid,
      authorPenName: cleanPen,
      body: cleanBody,
      visibility: 'public',
      createdAt: serverTimestamp(),
    });

    batch.update(storyRef, {
      commentsCount: increment(1),
      lastCommentId: commentId,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      id: commentId,
      storyId: story.id,
      authorId: uid,
      authorPenName: cleanPen,
      body: cleanBody,
      visibility: 'public',
      createdAt: Timestamp.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, commentPath);
  }
}

/**
 * Atomically deletes the current user's comment and decrements stories/{storyId}.commentsCount.
 */
export async function deleteStoryCommentAtomic(
  story: Story,
  commentId: string
): Promise<void> {
  const commentPath = `stories/${story.id}/comments/${commentId}`;
  try {
    const batch = writeBatch(db);
    const commentRef = doc(db, 'stories', story.id, 'comments', commentId);
    const storyRef = doc(db, 'stories', story.id);

    batch.delete(commentRef);
    batch.update(storyRef, {
      commentsCount: increment(-1),
      lastCommentId: commentId,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, commentPath);
  }
}
