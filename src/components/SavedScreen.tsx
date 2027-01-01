import React, { useMemo, useState } from 'react';
import { Check, Copy, LogIn, Star, Trash2 } from 'lucide-react';
import {
  AuthUser,
  PRODUCT_CATEGORIES,
  ProductCategory,
  SavedHookItem,
  SavedItemType,
} from '../types';
import { copyToClipboard } from '../utils/clipboard';

interface SavedScreenProps {
  user: AuthUser | null;
  savedItems: SavedHookItem[];
  isLoading: boolean;
  onDelete: (itemId: string) => Promise<void>;
  onOpenLogin: () => void;
  onGoToGenerate: () => void;
  onNotify: (message: string) => void;
}

const TYPE_LABEL: Record<SavedItemType, string> = {
  hook: 'Hook',
  caption: 'Caption',
  cta: 'CTA',
};

export const SavedScreen: React.FC<SavedScreenProps> = ({
  user,
  savedItems,
  isLoading,
  onDelete,
  onOpenLogin,
  onGoToGenerate,
  onNotify,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | ProductCategory>('Semua');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'Semua') return savedItems;
    return savedItems.filter((item) => item.category === selectedCategory);
  }, [savedItems, selectedCategory]);

  const handleCopy = async (item: SavedHookItem) => {
    const text =
      item.hashtags && item.hashtags.length > 0
        ? `${item.content}\n\n${item.hashtags.join(' ')}`
        : item.content;

    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(item.id);
      onNotify('Disalin ke papan keratan');
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === item.id ? null : curr));
      }, 1600);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto">
        <div className="bg-white rounded-2xl border border-[#E6E8EE] p-6 sm:p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF1F2] text-[#E11D48] flex items-center justify-center mx-auto mb-4">
            <Star className="w-5 h-5" />
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#111318] text-balance">
            Simpan Hook Ikut Akaun Google
          </h1>
          <p className="text-sm text-[#5C6474] mt-2 leading-relaxed max-w-md mx-auto">
            Log masuk dengan akaun Google supaya semua hook, caption dan CTA yang anda bintang kekal tersimpan dalam Firestore dan boleh dibuka semula bila-bila masa.
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={onOpenLogin}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#111318] hover:bg-[#272B36] text-white font-display font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Log Masuk dengan Google</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#111318]">
            Hook Disimpan
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            <span className="font-mono tabular-nums">{filteredItems.length}</span> item tersimpan
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>{user.email}</span>
          </p>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Tapis ikut kategori"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap"
      >
        {(['Semua', ...PRODUCT_CATEGORIES] as const).map((cat) => {
          const active = selectedCategory === cat;
          const count =
            cat === 'Semua'
              ? savedItems.length
              : savedItems.filter((item) => item.category === cat).length;

          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#111318] text-white border-[#111318]'
                  : 'bg-white text-[#4B5563] border-[#E6E8EE] hover:border-[#CBD2DF] hover:text-[#111318]'
              }`}
            >
              {cat}
              <span
                className={`ml-1.5 font-mono tabular-nums text-xs ${
                  active ? 'text-white/75' : 'text-[#949CA9]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-[#E6E8EE] p-5 space-y-3"
            >
              <div className="h-3.5 w-36 bg-[#F1F3F7] rounded animate-pulse" />
              <div className="h-5 w-11/12 bg-[#EBEEF4] rounded animate-pulse" />
              <div className="h-4 w-2/3 bg-[#F1F3F7] rounded animate-pulse" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredItems.length === 0 && (
        <div className="bg-white rounded-2xl border border-[#E6E8EE] p-8 text-center">
          <p className="font-display text-base font-semibold text-[#111318]">
            {selectedCategory === 'Semua'
              ? 'Belum ada hook yang disimpan'
              : `Tiada simpanan untuk kategori ${selectedCategory}`}
          </p>
          <p className="text-sm text-[#5C6474] mt-1.5 max-w-md mx-auto">
            {selectedCategory === 'Semua'
              ? 'Tekan ikon bintang pada mana-mana hook, caption atau CTA di skrin Jana Hook untuk simpan di sini.'
              : 'Pilih kategori lain atau jana hook baharu untuk kategori ini.'}
          </p>
          <div className="mt-5">
            <button
              type="button"
              onClick={onGoToGenerate}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Pergi ke Jana Hook
            </button>
          </div>
        </div>
      )}

      {/* Saved Items Grid */}
      {!isLoading && filteredItems.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const copied = copiedId === item.id;
            const deleting = deletingId === item.id;

            return (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-[#E6E8EE] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  {/* Quiet unboxed metadata line */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B7280]">
                    <span className="font-semibold text-[#111318]">
                      {TYPE_LABEL[item.type]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.category}</span>
                    {item.style && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{item.style}</span>
                      </>
                    )}
                  </div>

                  <p className="mt-2.5 text-[15px] font-medium text-[#111318] leading-relaxed">
                    {item.content}
                  </p>

                  {item.hashtags && item.hashtags.length > 0 && (
                    <p className="mt-2 text-xs font-medium text-[#5C6474] break-words">
                      {item.hashtags.join(' ')}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#F0F2F6] flex items-center justify-between gap-3">
                  <p className="text-xs text-[#7B8394] truncate">
                    {item.productName}
                  </p>

                  <div className="flex items-center gap-1 shrink-0 -mr-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      className={`min-h-[44px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        copied
                          ? 'text-[#047857] bg-[#ECFDF5]'
                          : 'text-[#4B5563] hover:text-[#111318] hover:bg-[#F7F8FA]'
                      }`}
                    >
                      {copied ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      <span>{copied ? 'Disalin' : 'Salin'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => handleDelete(item.id)}
                      aria-label="Padam simpanan"
                      className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl flex items-center justify-center gap-1 text-xs font-medium text-[#6B7280] hover:text-[#BE123C] hover:bg-[#FFF1F2] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span className="hidden sm:inline">Padam</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
