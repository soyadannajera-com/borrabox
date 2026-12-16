import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  linkWithPopup,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import { Bookmark, Feather, Link2, PenLine, X } from 'lucide-react';
import { DailyPromptCard } from './components/DailyPromptCard';
import { EditorModal } from './components/EditorModal';
import { EditorialSponsorSlot } from './components/EditorialSponsorSlot';
import { FocusedReaderModal } from './components/FocusedReaderModal';
import { Header } from './components/Header';
import { PenNameModal } from './components/PenNameModal';
import { StoryCard } from './components/StoryCard';
import { buildPreviewStories, TODAY_PROMPT } from './data/seedStories';
import { auth, googleProvider } from './lib/firebase';
import {
  applaudStoryAtomic,
  editStory,
  ensureUserProfile,
  loadUserApplauses,
  loadUserBookmarks,
  mergeBookmarksForUser,
  publishStory,
  removeStory,
  seedInitialStoriesIfNeeded,
  subscribeToPublicStories,
  toggleBookmark,
  updateUserProfile,
} from './lib/storyService';
import {
  FeedTab,
  STORY_FORMAT_LIST,
  STORY_GENRES,
  Story,
  StoryDraftInput,
  StoryGenre,
  UserProfile,
} from './types/storybox';

const THEME_STORAGE_KEY = 'borrabox_theme';
const PENNAME_CACHE_KEY = 'borrabox_penname_draft';

export default function App() {
  // --- Theme State ("Paper Day" vs "Sepia Night") ---
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ||
      window.localStorage.getItem('storybox_theme') === 'dark'
    );
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    }
  }, [isDarkMode]);

  // --- Auth & Writer Identity State ---
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [anonAuthBlocked, setAnonAuthBlocked] = useState(false);
  const [linkingGoogle, setLinkingGoogle] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const userSignedOutManuallyRef = useRef(false);
  const anonAttemptedRef = useRef(false);

  // --- Stories & Reader Interaction State ---
  const [stories, setStories] = useState<Story[]>([]);
  const [storiesLoaded, setStoriesLoaded] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [applauseMap, setApplauseMap] = useState<Record<string, number>>({});

  // --- Navigation & Modal State ---
  const [activeTab, setActiveTab] = useState<FeedTab>('recientes');
  const [selectedGenre, setSelectedGenre] = useState<StoryGenre | 'Todos'>('Todos');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorDailyPrompt, setEditorDailyPrompt] = useState(false);
  const [editingStory, setEditingStory] = useState<Story | null>(null);
  const [focusedStoryId, setFocusedStoryId] = useState<string | null>(null);
  const [penNameModalOpen, setPenNameModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  // --- Subscribe to Public Stories (Real-time, Bounded) ---
  useEffect(() => {
    const unsubscribe = subscribeToPublicStories(
      (loaded) => {
        setStories(loaded);
        setStoriesLoaded(true);
      },
      () => {
        setStoriesLoaded(true);
      }
    );
    return unsubscribe;
  }, []);

  // --- Frictionless Anonymous Entry + Auth Listener ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setBookmarkedIds(new Set());
        setApplauseMap({});

        if (!userSignedOutManuallyRef.current && !anonAttemptedRef.current) {
          anonAttemptedRef.current = true;
          try {
            await signInAnonymously(auth);
            return;
          } catch {
            // Anonymous auth may not yet be enabled in Firebase Console; allow read-only browsing + Google login
            setAnonAuthBlocked(true);
          }
        }
        setAuthReady(true);
        return;
      }

      setUser(firebaseUser);
      setAnonAuthBlocked(false);
      setAuthReady(true);

      const isGoogleLinked =
        !firebaseUser.isAnonymous ||
        firebaseUser.providerData.some((p) => p.providerId === 'google.com');

      const cachedPen =
        typeof window !== 'undefined'
          ? window.localStorage.getItem(PENNAME_CACHE_KEY) || ''
          : '';
      const defaultPen =
        cachedPen ||
        (!firebaseUser.isAnonymous && firebaseUser.displayName
          ? firebaseUser.displayName
          : 'Anónimo');

      try {
        const ensured = await ensureUserProfile(
          firebaseUser.uid,
          defaultPen,
          isGoogleLinked
        );
        setProfile(ensured);

        const [bookmarks, applauses] = await Promise.all([
          loadUserBookmarks(firebaseUser.uid),
          loadUserApplauses(firebaseUser.uid),
        ]);
        setBookmarkedIds(bookmarks);
        setApplauseMap(applauses);

        // One-time guarded seeding via `meta/seed` sentinel if Firestore is empty
        await seedInitialStoriesIfNeeded(firebaseUser.uid);
      } catch {
        // Error already logged cleanly in handleFirestoreError
      }
    });

    return unsubscribe;
  }, []);

  // Use live Firestore stories once available, or show curated literary previews while empty & unauthenticated
  const displayStories = useMemo(() => {
    if (stories.length > 0) return stories;
    if (storiesLoaded && (!user || anonAuthBlocked)) {
      return buildPreviewStories();
    }
    return stories;
  }, [stories, storiesLoaded, user, anonAuthBlocked]);

  const currentPenName = profile?.penName || 'Anónimo';
  const currentBio = profile?.bio || '';

  // --- Anonymous-to-Google Account Linking (`linkWithPopup` + fallback) ---
  const handleLinkOrSignInGoogle = useCallback(async () => {
    if (linkingGoogle) return;
    setLinkingGoogle(true);
    userSignedOutManuallyRef.current = false;

    const previousBookmarkIds = Array.from(bookmarkedIds);

    try {
      if (auth.currentUser && auth.currentUser.isAnonymous) {
        try {
          const result = await linkWithPopup(auth.currentUser, googleProvider);
          const linkedUser = result.user;
          const nextPen =
            profile?.penName && profile.penName !== 'Anónimo'
              ? profile.penName
              : linkedUser.displayName || 'Anónimo';
          await updateUserProfile(linkedUser.uid, nextPen, currentBio, true);
          setProfile((prev) =>
            prev
              ? { ...prev, penName: nextPen, isLinkedGoogle: true }
              : prev
          );
          notify('Cuenta de Google vinculada. Tus relatos y estantería ahora están a salvo.');
        } catch (linkError: unknown) {
          const code =
            typeof linkError === 'object' &&
            linkError !== null &&
            'code' in linkError
              ? String((linkError as { code: unknown }).code)
              : '';

          if (
            code === 'auth/credential-already-in-use' ||
            code === 'auth/email-already-in-use'
          ) {
            const signInRes = await signInWithPopup(auth, googleProvider);
            const existingUser = signInRes.user;
            await ensureUserProfile(
              existingUser.uid,
              existingUser.displayName || 'Anónimo',
              true
            );
            if (previousBookmarkIds.length > 0) {
              await mergeBookmarksForUser(existingUser.uid, previousBookmarkIds);
            }
            const refreshedBookmarks = await loadUserBookmarks(existingUser.uid);
            setBookmarkedIds(refreshedBookmarks);
            notify('Sesión iniciada con tu cuenta de Google existente.');
          } else if (
            code === 'auth/popup-closed-by-user' ||
            code === 'auth/cancelled-popup-request'
          ) {
            // User closed the popup intentionally; no error message needed
          } else {
            notify('No se pudo vincular la cuenta de Google. Inténtalo de nuevo.');
          }
        }
      } else {
        const res = await signInWithPopup(auth, googleProvider);
        await ensureUserProfile(
          res.user.uid,
          res.user.displayName || 'Anónimo',
          true
        );
        notify('Sesión iniciada con Google.');
      }
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (
        code !== 'auth/popup-closed-by-user' &&
        code !== 'auth/cancelled-popup-request'
      ) {
        notify('No se pudo conectar con Google en este momento.');
      }
    } finally {
      setLinkingGoogle(false);
    }
  }, [linkingGoogle, bookmarkedIds, profile?.penName, currentBio, notify]);

  const handleSignOut = async () => {
    userSignedOutManuallyRef.current = true;
    await signOut(auth);
    setPenNameModalOpen(false);
    notify('Sesión cerrada.');
  };

  const handleSaveProfile = async (penName: string, bio: string) => {
    const cleanPen = penName.trim() || 'Anónimo';
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(PENNAME_CACHE_KEY, cleanPen);
    }

    if (!user) {
      await handleLinkOrSignInGoogle();
      return;
    }

    const updated = await updateUserProfile(user.uid, cleanPen, bio);
    setProfile((prev) =>
      prev
        ? { ...prev, penName: updated.penName, bio: updated.bio }
        : prev
    );
    notify(`Seudónimo actualizado a «${updated.penName}».`);
  };

  // --- Story CRUD & Literary Interactions ---
  const handleOpenEditor = (withDailyPrompt = false, storyToEdit: Story | null = null) => {
    if (!user) {
      notify('Conecta tu cuenta de Google para escribir y publicar relatos.');
      handleLinkOrSignInGoogle();
      return;
    }
    setEditingStory(storyToEdit);
    setEditorDailyPrompt(withDailyPrompt);
    setEditorOpen(true);
  };

  const handleSubmitStory = async (
    draft: StoryDraftInput,
    editingStoryId?: string
  ) => {
    if (!user) {
      throw new Error('Debes iniciar sesión para publicar.');
    }

    // Keep user's pen name profile synchronized if they entered a new pen name
    const nextPen = draft.authorPenName.trim() || 'Anónimo';
    if (nextPen !== currentPenName) {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(PENNAME_CACHE_KEY, nextPen);
      }
      await updateUserProfile(user.uid, nextPen, currentBio);
      setProfile((prev) => (prev ? { ...prev, penName: nextPen } : prev));
    }

    if (editingStoryId) {
      await editStory(editingStoryId, draft);
      notify('Cambios guardados en tu relato.');
    } else {
      await publishStory(draft);
      setActiveTab(draft.isDailyPrompt ? 'caja' : 'recientes');
      setSelectedGenre('Todos');
      notify('Relato publicado en Borrabox.');
    }
  };

  const handleDeleteStory = async (story: Story) => {
    if (!user || story.isLocalPreview) return;
    await removeStory(story.id);
    if (focusedStoryId === story.id) {
      setFocusedStoryId(null);
    }
    notify('Relato eliminado.');
  };

  const handleApplaud = async (story: Story) => {
    if (!user || story.isLocalPreview) {
      notify('Inicia sesión con Google para aplaudir relatos.');
      handleLinkOrSignInGoogle();
      return;
    }
    const prevCount = applauseMap[story.id] ?? 0;
    const nextCount = await applaudStoryAtomic(story, prevCount);
    setApplauseMap((prev) => ({ ...prev, [story.id]: nextCount }));
  };

  const handleToggleBookmark = async (story: Story) => {
    if (!user || story.isLocalPreview) {
      notify('Inicia sesión con Google para guardar en Mi Estantería.');
      handleLinkOrSignInGoogle();
      return;
    }
    const currentlySaved = bookmarkedIds.has(story.id);
    const saved = await toggleBookmark(user.uid, story.id, currentlySaved);
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (saved) next.add(story.id);
      else next.delete(story.id);
      return next;
    });
    notify(
      saved
        ? 'Guardado en Mi Estantería.'
        : 'Retirado de Mi Estantería.'
    );
  };

  // --- Random Story Picker ("Relato al azar") ---
  const handleOpenRandomStory = useCallback(() => {
    if (displayStories.length === 0) return;
    const pool =
      displayStories.length > 1
        ? displayStories.filter((s) => s.id !== focusedStoryId)
        : displayStories;
    const randomIndex = Math.floor(Math.random() * pool.length);
    setFocusedStoryId(pool[randomIndex].id);
  }, [displayStories, focusedStoryId]);

  const focusedStory = useMemo(
    () => displayStories.find((s) => s.id === focusedStoryId) ?? null,
    [displayStories, focusedStoryId]
  );

  // --- Filtered & Sorted Feed ---
  const dailyPromptCount = useMemo(
    () => displayStories.filter((s) => s.isDailyPrompt).length,
    [displayStories]
  );

  const genreCounts = useMemo(() => {
    const counts: Record<string, number> = { Todos: displayStories.length };
    for (const g of STORY_GENRES) counts[g] = 0;
    for (const s of displayStories) {
      counts[s.genre] = (counts[s.genre] ?? 0) + 1;
    }
    return counts;
  }, [displayStories]);

  const filteredStories = useMemo(() => {
    let list = [...displayStories];

    if (activeTab === 'caja') {
      list = list.filter((s) => s.isDailyPrompt);
    } else if (activeTab === 'estanteria') {
      list = list.filter((s) => bookmarkedIds.has(s.id));
    }

    if (selectedGenre !== 'Todos') {
      list = list.filter((s) => s.genre === selectedGenre);
    }

    if (activeTab === 'aplaudidos') {
      list.sort((a, b) => {
        if (b.applauseCount !== a.applauseCount) {
          return b.applauseCount - a.applauseCount;
        }
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
    } else {
      list.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
    }

    return list;
  }, [displayStories, activeTab, selectedGenre, bookmarkedIds]);

  const showLinkingBanner =
    authReady &&
    !bannerDismissed &&
    (!user || user.isAnonymous);

  const tabs: { id: FeedTab; label: string; count?: number }[] = [
    { id: 'recientes', label: 'Recientes' },
    { id: 'aplaudidos', label: 'Más aplaudidos' },
    { id: 'caja', label: 'Caja del Día', count: dailyPromptCount },
    { id: 'estanteria', label: 'Mi Estantería', count: bookmarkedIds.size },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#222222] dark:bg-[#1A1816] dark:text-[#E0D8CC] transition-colors duration-200">
      <Header
        isDarkMode={isDarkMode}
        onToggleTheme={() => setIsDarkMode((d) => !d)}
        onOpenRandomStory={handleOpenRandomStory}
        onOpenPenNameModal={() => setPenNameModalOpen(true)}
        onOpenEditor={() => handleOpenEditor(false)}
        onResetToHome={() => {
          setActiveTab('recientes');
          setSelectedGenre('Todos');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        penName={currentPenName}
        hasStories={displayStories.length > 0}
      />

      {/* Discreet, non-sticky Anonymous-to-Google Account Linking Banner */}
      {showLinkingBanner && (
        <div className="border-b border-[#E6E2D8] dark:border-[#36312B] bg-[#F4F0E8] dark:bg-[#211E1B]">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 text-xs sm:text-[13px]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#4A453D] dark:text-[#C4BAB0]">
              <span>
                {user?.isAnonymous
                  ? 'Guarda tus relatos y reclama tu seudónimo —'
                  : 'Conecta tu cuenta para escribir, aplaudir y guardar lecturas —'}
              </span>
              <button
                type="button"
                onClick={handleLinkOrSignInGoogle}
                disabled={linkingGoogle}
                className="inline-flex items-center gap-1.5 font-medium text-[#2C4A6E] dark:text-[#86ACD6] hover:underline underline-offset-4 cursor-pointer disabled:opacity-50"
              >
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {linkingGoogle
                    ? 'Conectando...'
                    : user?.isAnonymous
                      ? 'Vincular cuenta de Google'
                      : 'Iniciar sesión con Google'}
                </span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Ocultar aviso"
              className="p-1 text-[#7A7267] hover:text-[#222222] dark:hover:text-[#E0D8CC] shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Literary Two-Column Editorial Container */}
      <main className="flex-1 max-w-[1120px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-10 lg:gap-12 items-start">
          {/* Primary Reading & Discovery Feed */}
          <div className="space-y-8 min-w-0">
            <DailyPromptCard
              prompt={TODAY_PROMPT}
              submissionsCount={dailyPromptCount}
              onWriteFromPrompt={() => handleOpenEditor(true)}
              onViewPromptStories={() => {
                setActiveTab('caja');
                setSelectedGenre('Todos');
              }}
            />

            {/* Editorial Feed Navigation Tabs */}
            <div className="space-y-4">
              <div
                role="tablist"
                aria-label="Secciones de lectura"
                className="flex items-center gap-5 sm:gap-7 border-b border-[#E6E2D8] dark:border-[#36312B] overflow-x-auto"
              >
                {tabs.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`pb-3 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                        active
                          ? 'border-[#B85D43] text-[#222222] dark:border-[#D0765C] dark:text-[#E0D8CC]'
                          : 'border-transparent text-[#6B645A] dark:text-[#A09688] hover:text-[#222222] dark:hover:text-[#E0D8CC]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {typeof tab.count === 'number' && (
                        <span className="text-xs text-[#8A8276] dark:text-[#7F766B] tabular-nums">
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Mobile / Tablet compact genre selector */}
              <div className="flex lg:hidden items-center gap-3 overflow-x-auto pb-1 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedGenre('Todos')}
                  className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                    selectedGenre === 'Todos'
                      ? 'font-semibold text-[#B85D43] dark:text-[#D87C61] underline underline-offset-4'
                      : 'text-[#6B645A] dark:text-[#A09688]'
                  }`}
                >
                  Todos
                </button>
                {STORY_GENRES.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => setSelectedGenre(genre)}
                    className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                      selectedGenre === genre
                        ? 'font-semibold text-[#B85D43] dark:text-[#D87C61] underline underline-offset-4'
                        : 'text-[#6B645A] dark:text-[#A09688]'
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Genre Indicator if filtered */}
            {selectedGenre !== 'Todos' && (
              <div className="flex items-center justify-between text-xs text-[#6B645A] dark:text-[#A09688]">
                <span>
                  Mostrando relatos de <strong className="font-medium text-[#222222] dark:text-[#E0D8CC]">{selectedGenre}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedGenre('Todos')}
                  className="text-[#2C4A6E] dark:text-[#86ACD6] hover:underline underline-offset-4 cursor-pointer"
                >
                  Ver todos los géneros
                </button>
              </div>
            )}

            {/* Story Stream with Clean Native Ad Slots Every 5 Stories */}
            {!storiesLoaded ? (
              <div className="space-y-6">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="bg-[#FFFFFF] dark:bg-[#24211E] border border-[#E6E2D8] dark:border-[#36312B] p-8 space-y-4 animate-pulse"
                  >
                    <div className="h-3 w-40 bg-[#EFECE4] dark:bg-[#332E29]" />
                    <div className="h-6 w-2/3 bg-[#EFECE4] dark:bg-[#332E29]" />
                    <div className="space-y-2 pt-2">
                      <div className="h-4 w-full bg-[#F5F2EB] dark:bg-[#2C2824]" />
                      <div className="h-4 w-5/6 bg-[#F5F2EB] dark:bg-[#2C2824]" />
                      <div className="h-4 w-4/6 bg-[#F5F2EB] dark:bg-[#2C2824]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredStories.length === 0 ? (
              <div className="bg-[#FFFFFF] dark:bg-[#24211E] border border-[#E6E2D8] dark:border-[#36312B] p-10 text-center space-y-4">
                {activeTab === 'estanteria' ? (
                  <>
                    <Bookmark className="w-6 h-6 mx-auto text-[#8A8276]" aria-hidden="true" />
                    <h2 className="font-literary text-xl font-medium text-[#222222] dark:text-[#E0D8CC]">
                      Tu estantería espera su primer relato
                    </h2>
                    <p className="text-sm text-[#6B645A] dark:text-[#A09688] max-w-md mx-auto">
                      Pulsa «Estantería» en cualquier historia que quieras releer más tarde para guardarla aquí.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('recientes');
                        setSelectedGenre('Todos');
                      }}
                      className="text-sm font-medium text-[#2C4A6E] dark:text-[#86ACD6] hover:underline underline-offset-4 cursor-pointer"
                    >
                      Explorar relatos recientes
                    </button>
                  </>
                ) : (
                  <>
                    <Feather className="w-6 h-6 mx-auto text-[#8A8276]" aria-hidden="true" />
                    <h2 className="font-literary text-xl font-medium text-[#222222] dark:text-[#E0D8CC]">
                      Aún no hay relatos en esta sección
                    </h2>
                    <p className="text-sm text-[#6B645A] dark:text-[#A09688] max-w-md mx-auto">
                      Estrena este rincón con una Chispa, un Microrrelato o un Relato breve.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleOpenEditor(activeTab === 'caja')}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#B85D43] text-[#FAF8F5] hover:bg-[#9F4D36] rounded-sm transition-colors cursor-pointer"
                    >
                      <PenLine className="w-4 h-4" aria-hidden="true" />
                      <span>Escribir el primer relato</span>
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {filteredStories.map((story, idx) => (
                  <React.Fragment key={story.id}>
                    <StoryCard
                      story={story}
                      currentUserId={user?.uid ?? null}
                      currentPenName={currentPenName}
                      userApplauseCount={applauseMap[story.id] ?? 0}
                      isBookmarked={bookmarkedIds.has(story.id)}
                      onApplaud={handleApplaud}
                      onToggleBookmark={handleToggleBookmark}
                      onOpenFocus={(s) => setFocusedStoryId(s.id)}
                      onEditStory={(s) => handleOpenEditor(s.isDailyPrompt, s)}
                      onDeleteStory={handleDeleteStory}
                      onRequestAuth={handleLinkOrSignInGoogle}
                      onNotify={notify}
                    />
                    {/* Clean native editorial slot strictly between every 5 story cards */}
                    {(idx + 1) % 5 === 0 && idx < filteredStories.length - 1 && (
                      <EditorialSponsorSlot
                        slotIndex={Math.floor((idx + 1) / 5)}
                        onOpenEditor={() => handleOpenEditor(false)}
                      />
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>

          {/* Quiet Desktop Editorial Marginalia Column */}
          <aside className="hidden lg:block space-y-8 sticky top-24">
            {/* Writer Identity Block */}
            <section className="bg-[#FFFFFF] dark:bg-[#24211E] border border-[#E6E2D8] dark:border-[#36312B] p-6 space-y-3">
              <p className="text-xs text-[#6B645A] dark:text-[#A09688]">
                Tu firma en Borrabox
              </p>
              <p className="font-literary text-lg font-semibold text-[#222222] dark:text-[#E0D8CC] truncate">
                {currentPenName}
              </p>
              {currentBio && (
                <p className="text-xs leading-relaxed text-[#5C564D] dark:text-[#A89E90]">
                  {currentBio}
                </p>
              )}
              <p className="text-xs text-[#7A7267] dark:text-[#8E8477]">
                {user && !user.isAnonymous
                  ? 'Cuenta de Google vinculada'
                  : user?.isAnonymous
                    ? 'Sesión anónima activa'
                    : 'Modo lectura'}
              </p>
              <div className="pt-2 flex flex-col gap-2 border-t border-[#EFECE4] dark:border-[#2F2B26]">
                <button
                  type="button"
                  onClick={() => setPenNameModalOpen(true)}
                  className="text-left text-xs font-medium text-[#2C4A6E] dark:text-[#86ACD6] hover:underline underline-offset-4 cursor-pointer"
                >
                  Editar seudónimo
                </button>
                {(!user || user.isAnonymous) && (
                  <button
                    type="button"
                    onClick={handleLinkOrSignInGoogle}
                    disabled={linkingGoogle}
                    className="text-left text-xs font-medium text-[#B85D43] dark:text-[#D87C61] hover:underline underline-offset-4 cursor-pointer disabled:opacity-50"
                  >
                    {linkingGoogle
                      ? 'Conectando con Google...'
                      : 'Vincular cuenta de Google'}
                  </button>
                )}
              </div>
            </section>

            {/* Classic Borrabox Format Rules */}
            <section className="space-y-3 px-1">
              <h2 className="text-xs font-medium text-[#6B645A] dark:text-[#A09688]">
                Reglas de extensión
              </h2>
              <ul className="divide-y divide-[#E6E2D8] dark:divide-[#36312B] border-y border-[#E6E2D8] dark:border-[#36312B]">
                {STORY_FORMAT_LIST.map((rule) => (
                  <li
                    key={rule.id}
                    className="py-2.5 flex items-baseline justify-between gap-2 text-xs"
                  >
                    <span className="font-literary text-sm text-[#222222] dark:text-[#E0D8CC]">
                      {rule.label}
                    </span>
                    <span className="text-[#6B645A] dark:text-[#A09688] tabular-nums">
                      hasta {rule.maxChars.toLocaleString('es-ES')} car.
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Genre Directory */}
            <section className="space-y-2.5 px-1">
              <h2 className="text-xs font-medium text-[#6B645A] dark:text-[#A09688]">
                Explorar por género
              </h2>
              <ul className="space-y-1">
                {(['Todos', ...STORY_GENRES] as const).map((genre) => {
                  const isSelected = selectedGenre === genre;
                  return (
                    <li key={genre}>
                      <button
                        type="button"
                        onClick={() => setSelectedGenre(genre)}
                        className={`w-full py-1.5 flex items-center justify-between text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'font-semibold text-[#B85D43] dark:text-[#D87C61]'
                            : 'text-[#5C564D] dark:text-[#A89E90] hover:text-[#222222] dark:hover:text-[#E0D8CC]'
                        }`}
                      >
                        <span>{genre}</span>
                        <span className="tabular-nums text-[#8A8276] dark:text-[#787065]">
                          {genreCounts[genre] ?? 0}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          </aside>
        </div>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="mt-16 border-t border-[#E6E2D8] dark:border-[#36312B] py-8">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#7A7267] dark:text-[#8E8477]">
          <p className="font-literary text-sm text-[#3A3630] dark:text-[#CFC6B8]">
            Borrabox · Ficción breve en papel limpio
          </p>
          <p>borrabox.com · Chispa · Microrrelato · Relato breve</p>
        </div>
      </footer>

      {/* Distraction-Free Paper Editor */}
      <EditorModal
        isOpen={editorOpen}
        onClose={() => {
          setEditorOpen(false);
          setEditingStory(null);
        }}
        onSubmit={handleSubmitStory}
        defaultPenName={currentPenName}
        initialDailyPrompt={editorDailyPrompt}
        editingStory={editingStory}
      />

      {/* Focused Reading / Random Story Modal */}
      <FocusedReaderModal
        story={focusedStory}
        onClose={() => setFocusedStoryId(null)}
        onShuffleAnother={handleOpenRandomStory}
        canShuffle={displayStories.length > 1}
        currentUserId={user?.uid ?? null}
        currentPenName={currentPenName}
        userApplauseCount={focusedStory ? applauseMap[focusedStory.id] ?? 0 : 0}
        isBookmarked={focusedStory ? bookmarkedIds.has(focusedStory.id) : false}
        onApplaud={handleApplaud}
        onToggleBookmark={handleToggleBookmark}
        onRequestAuth={handleLinkOrSignInGoogle}
        onNotify={notify}
      />

      {/* Pen Name & Account Linking Modal */}
      <PenNameModal
        isOpen={penNameModalOpen}
        onClose={() => setPenNameModalOpen(false)}
        currentPenName={currentPenName}
        currentBio={currentBio}
        isAnonymous={Boolean(user?.isAnonymous)}
        isSignedIn={Boolean(user)}
        userEmail={user?.email ?? null}
        linkingGoogle={linkingGoogle}
        onSaveProfile={handleSaveProfile}
        onLinkGoogle={handleLinkOrSignInGoogle}
        onSignOut={handleSignOut}
      />

      {/* Minimalist Paper Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#222222] text-[#FAF8F5] dark:bg-[#E0D8CC] dark:text-[#1A1816] px-4 py-3 text-xs sm:text-sm shadow-sm border border-[#3A3630] dark:border-[#C5BDB0]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
