import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, LogIn, LogOut, PenLine, Star } from 'lucide-react';
import {
  ActiveTab,
  AuthUser,
  GenerateHookInput,
  GenerateHookResult,
  SavedHookItem,
} from './types';
import { generateHooksWithGemini } from './services/geminiService';
import {
  signInWithGoogle,
  signOutUser,
  subscribeAuthState,
} from './services/authService';
import {
  deleteHookFromFirestore,
  fetchSavedHooks,
  SaveHookPayload,
  saveHookToFirestore,
} from './services/firestoreService';
import { GenerateScreen } from './components/GenerateScreen';
import { SavedScreen } from './components/SavedScreen';
import { TipsScreen } from './components/TipsScreen';
import { GoogleLoginModal } from './components/GoogleLoginModal';

const INITIAL_FORM: GenerateHookInput = {
  productName: '',
  category: 'Minyak wangi',
  price: '',
  mainBenefit: '',
  targetBuyer: '',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('jana');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [pendingSavePayload, setPendingSavePayload] = useState<SaveHookPayload | null>(null);

  // Screen 1 state
  const [formState, setFormState] = useState<GenerateHookInput>(INITIAL_FORM);
  const [result, setResult] = useState<GenerateHookResult | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  // Screen 2 state (Firestore per-user saved items)
  const [savedItems, setSavedItems] = useState<SavedHookItem[]>([]);
  const [isLoadingSaved, setIsLoadingSaved] = useState(false);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Subscribe to auth state
  useEffect(() => {
    return subscribeAuthState((nextUser) => {
      setUser(nextUser);
    });
  }, []);

  // Load saved items from Firestore whenever user changes
  useEffect(() => {
    if (!user) {
      setSavedItems([]);
      return;
    }

    let cancelled = false;
    setIsLoadingSaved(true);
    fetchSavedHooks(user.uid)
      .then((items) => {
        if (!cancelled) {
          setSavedItems(items);
        }
      })
      .catch(() => {
        if (!cancelled) {
          showToast('Gagal memuatkan hook disimpan');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingSaved(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user, showToast]);

  const handleGenerate = async (input: GenerateHookInput) => {
    setIsGenerating(true);
    setGenerateError(null);
    try {
      const data = await generateHooksWithGemini(input);
      setResult(data);
    } catch (err) {
      setGenerateError(
        err instanceof Error ? err.message : 'Gagal menjana hook. Sila cuba lagi.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const executeToggleSave = useCallback(
    async (currentUser: AuthUser, payload: SaveHookPayload) => {
      const existing = savedItems.find(
        (item) =>
          item.type === payload.type &&
          item.content === payload.content &&
          item.category === payload.category
      );

      if (existing) {
        await deleteHookFromFirestore(currentUser.uid, existing.id);
        setSavedItems((prev) => prev.filter((item) => item.id !== existing.id));
        showToast('Dibuang daripada simpanan');
      } else {
        const created = await saveHookToFirestore(currentUser.uid, payload);
        setSavedItems((prev) => [
          created,
          ...prev.filter((item) => item.id !== created.id),
        ]);
        showToast('Disimpan ke akaun anda');
      }
    },
    [savedItems, showToast]
  );

  const handleToggleSave = async (payload: SaveHookPayload) => {
    if (!user) {
      setPendingSavePayload(payload);
      setLoginModalOpen(true);
      return;
    }

    try {
      await executeToggleSave(user, payload);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengemas kini simpanan');
    }
  };

  const handleSignIn = async (profile: { displayName: string; email: string }) => {
    const signedInUser = await signInWithGoogle(profile);
    showToast(`Log masuk sebagai ${signedInUser.displayName}`);

    if (pendingSavePayload) {
      const toSave = pendingSavePayload;
      setPendingSavePayload(null);
      try {
        const created = await saveHookToFirestore(signedInUser.uid, toSave);
        setSavedItems((prev) => [
          created,
          ...prev.filter((item) => item.id !== created.id),
        ]);
        showToast('Log masuk berjaya & item disimpan');
      } catch {
        showToast('Log masuk berjaya');
      }
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setSavedItems([]);
    showToast('Anda telah log keluar');
  };

  const handleDeleteSaved = async (itemId: string) => {
    if (!user) return;
    try {
      await deleteHookFromFirestore(user.uid, itemId);
      setSavedItems((prev) => prev.filter((item) => item.id !== itemId));
      showToast('Item dipadam');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memadam item');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#111318]">
      {/* Top Bar (3-zone contract on desktop, compact 54px bar on mobile) */}
      <header className="sticky top-0 z-30 h-[54px] md:h-16 bg-white/95 backdrop-blur-md border-b border-[#E6E8EE]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('jana')}
            className="font-display text-base md:text-lg font-extrabold tracking-tight text-[#111318] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Hook Affiliate BM
          </button>

          {/* Zone 2: Desktop Navigation (3 screens) */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setActiveTab('jana')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'jana'
                  ? 'text-[#111318] font-semibold underline underline-offset-8 decoration-2 decoration-[#E11D48]'
                  : 'text-[#5C6474] hover:text-[#111318]'
              }`}
            >
              Jana Hook
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('disimpan')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'disimpan'
                  ? 'text-[#111318] font-semibold underline underline-offset-8 decoration-2 decoration-[#E11D48]'
                  : 'text-[#5C6474] hover:text-[#111318]'
              }`}
            >
              Hook Disimpan{user && savedItems.length > 0 ? ` (${savedItems.length})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tips')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'tips'
                  ? 'text-[#111318] font-semibold underline underline-offset-8 decoration-2 decoration-[#E11D48]'
                  : 'text-[#5C6474] hover:text-[#111318]'
              }`}
            >
              Tips
            </button>
          </nav>

          {/* Zone 3: Single Account Action */}
          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                title={`Log keluar (${user.email})`}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E6E8EE] bg-[#F7F8FA] hover:bg-[#EBEEF4] text-xs font-medium text-[#111318] flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <span className="w-6 h-6 rounded-full bg-[#111318] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                  {user.photoInitials}
                </span>
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {user.displayName}
                </span>
                <LogOut className="w-3.5 h-3.5 text-[#5C6474]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setLoginModalOpen(true)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#111318] hover:bg-[#272B36] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Log Masuk</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-24 md:pb-12">
        {activeTab === 'jana' && (
          <GenerateScreen
            formState={formState}
            onChangeForm={setFormState}
            result={result}
            isLoading={isGenerating}
            error={generateError}
            onGenerate={handleGenerate}
            savedItems={savedItems}
            onToggleSave={handleToggleSave}
            onNotify={showToast}
          />
        )}

        {activeTab === 'disimpan' && (
          <SavedScreen
            user={user}
            savedItems={savedItems}
            isLoading={isLoadingSaved}
            onDelete={handleDeleteSaved}
            onOpenLogin={() => setLoginModalOpen(true)}
            onGoToGenerate={() => setActiveTab('jana')}
            onNotify={showToast}
          />
        )}

        {activeTab === 'tips' && <TipsScreen />}
      </main>

      {/* Mobile Fixed Bottom 3-Tab Navigation */}
      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E6E8EE] pb-safe"
      >
        <div className="grid grid-cols-3 h-[58px]">
          <button
            type="button"
            onClick={() => setActiveTab('jana')}
            aria-current={activeTab === 'jana' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
              activeTab === 'jana' ? 'text-[#E11D48]' : 'text-[#6B7280]'
            }`}
          >
            <PenLine className="w-5 h-5" />
            <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
              Jana Hook
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('disimpan')}
            aria-current={activeTab === 'disimpan' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
              activeTab === 'disimpan' ? 'text-[#E11D48]' : 'text-[#6B7280]'
            }`}
          >
            <Star
              className="w-5 h-5"
              fill={activeTab === 'disimpan' ? 'currentColor' : 'none'}
            />
            <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
              Disimpan{user && savedItems.length > 0 ? ` (${savedItems.length})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tips')}
            aria-current={activeTab === 'tips' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
              activeTab === 'tips' ? 'text-[#E11D48]' : 'text-[#6B7280]'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
              Tips
            </span>
          </button>
        </div>
      </nav>

      {/* Google Login Modal / Sheet */}
      <GoogleLoginModal
        isOpen={loginModalOpen}
        onClose={() => {
          setLoginModalOpen(false);
          setPendingSavePayload(null);
        }}
        onSignIn={handleSignIn}
      />

      {/* Lightweight Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#111318] text-white text-xs sm:text-sm font-medium shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
