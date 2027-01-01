import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  RotateCcw,
  Star,
} from 'lucide-react';
import {
  GenerateHookInput,
  GenerateHookResult,
  PRODUCT_CATEGORIES,
  ProductCategory,
  SavedHookItem,
  SavedItemType,
} from '../types';
import { SaveHookPayload } from '../services/firestoreService';
import { copyToClipboard, countWords } from '../utils/clipboard';

interface GenerateScreenProps {
  formState: GenerateHookInput;
  onChangeForm: (next: GenerateHookInput) => void;
  result: GenerateHookResult | null;
  isLoading: boolean;
  error: string | null;
  onGenerate: (input: GenerateHookInput) => Promise<void>;
  savedItems: SavedHookItem[];
  onToggleSave: (payload: SaveHookPayload) => Promise<void>;
  onNotify: (message: string) => void;
}

const SAMPLE_PRESET: GenerateHookInput = {
  productName: 'Minyak Wangi Kasturi Vanilla 30ml',
  category: 'Minyak wangi',
  price: 'RM19.90',
  mainBenefit: 'Bau lembut manis, botol kecil senang bawa dalam beg',
  targetBuyer: 'Pelajar universiti dan pekerja pejabat',
};

export const GenerateScreen: React.FC<GenerateScreenProps> = ({
  formState,
  onChangeForm,
  result,
  isLoading,
  error,
  onGenerate,
  savedItems,
  onToggleSave,
  onNotify,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.productName.trim() || isLoading) return;
    await onGenerate(formState);
  };

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      onNotify('Disalin ke papan keratan');
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1600);
    }
  };

  const isItemSaved = (type: SavedItemType, content: string): boolean => {
    return savedItems.some(
      (item) =>
        item.type === type &&
        item.content === content &&
        item.category === formState.category
    );
  };

  const handleSaveClick = async (key: string, payload: SaveHookPayload) => {
    if (savingKey) return;
    setSavingKey(key);
    try {
      await onToggleSave(payload);
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Input Form Column */}
      <section className="lg:col-span-5 lg:sticky lg:top-20">
        <div className="bg-white rounded-2xl border border-[#E6E8EE] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#111318] text-balance">
                Jana Hook Affiliate
              </h1>
              <p className="text-sm text-[#5C6474] mt-1">
                Masukkan info produk untuk jana 10 hook, 3 caption dan 3 CTA santai Malaysia.
              </p>
            </div>
            {!formState.productName && (
              <button
                type="button"
                onClick={() => onChangeForm(SAMPLE_PRESET)}
                className="text-xs font-medium text-[#E11D48] hover:text-[#BE123C] whitespace-nowrap shrink-0 min-h-[44px] px-2 -mr-2 flex items-center transition-colors"
              >
                Isi contoh
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nama Produk */}
            <div>
              <label
                htmlFor="product-name"
                className="block text-sm font-medium text-[#111318] mb-1.5"
              >
                Nama produk <span className="text-[#E11D48]">*</span>
              </label>
              <input
                id="product-name"
                type="text"
                required
                maxLength={140}
                value={formState.productName}
                onChange={(e) =>
                  onChangeForm({ ...formState, productName: e.target.value })
                }
                placeholder="Cth: Pencuci Muka Gel Timun 100ml"
                className="w-full min-h-[46px] rounded-xl border border-[#D8DCE5] bg-white px-3.5 py-2.5 text-[15px] text-[#111318] placeholder:text-[#949CA9] focus:border-[#111318] focus:outline-none focus:ring-2 focus:ring-[#111318]/10 transition-colors"
              />
            </div>

            {/* Kategori */}
            <div>
              <span className="block text-sm font-medium text-[#111318] mb-1.5">
                Kategori
              </span>
              <div
                role="radiogroup"
                aria-label="Kategori produk"
                className="grid grid-cols-2 gap-2"
              >
                {PRODUCT_CATEGORIES.map((category) => {
                  const selected = formState.category === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() =>
                        onChangeForm({
                          ...formState,
                          category: category as ProductCategory,
                        })
                      }
                      className={`min-h-[44px] px-3 py-2 rounded-xl text-left text-sm font-medium border transition-colors whitespace-nowrap truncate ${
                        selected
                          ? 'bg-[#111318] text-white border-[#111318]'
                          : 'bg-[#F7F8FA] text-[#374151] border-[#E6E8EE] hover:border-[#CBD2DF] hover:bg-white'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Harga (pilihan) */}
            <div>
              <label
                htmlFor="product-price"
                className="flex items-baseline justify-between text-sm font-medium text-[#111318] mb-1.5"
              >
                <span>Harga</span>
                <span className="text-xs font-normal text-[#7B8394]">Pilihan</span>
              </label>
              <input
                id="product-price"
                type="text"
                maxLength={60}
                value={formState.price || ''}
                onChange={(e) =>
                  onChangeForm({ ...formState, price: e.target.value })
                }
                placeholder="Cth: RM15.90 atau bawah RM20"
                className="w-full min-h-[46px] rounded-xl border border-[#D8DCE5] bg-white px-3.5 py-2.5 text-[15px] text-[#111318] placeholder:text-[#949CA9] focus:border-[#111318] focus:outline-none focus:ring-2 focus:ring-[#111318]/10 transition-colors"
              />
            </div>

            {/* Kelebihan utama (pilihan) */}
            <div>
              <label
                htmlFor="main-benefit"
                className="flex items-baseline justify-between text-sm font-medium text-[#111318] mb-1.5"
              >
                <span>Kelebihan utama produk</span>
                <span className="text-xs font-normal text-[#7B8394]">Pilihan</span>
              </label>
              <textarea
                id="main-benefit"
                rows={2}
                maxLength={220}
                value={formState.mainBenefit || ''}
                onChange={(e) =>
                  onChangeForm({ ...formState, mainBenefit: e.target.value })
                }
                placeholder="Cth: Kain tak panas, senang gosok, poket tepi dalam"
                className="w-full rounded-xl border border-[#D8DCE5] bg-white px-3.5 py-2.5 text-[15px] text-[#111318] placeholder:text-[#949CA9] focus:border-[#111318] focus:outline-none focus:ring-2 focus:ring-[#111318]/10 transition-colors resize-none"
              />
            </div>

            {/* Sasaran pembeli (pilihan) */}
            <div>
              <label
                htmlFor="target-buyer"
                className="flex items-baseline justify-between text-sm font-medium text-[#111318] mb-1.5"
              >
                <span>Sasaran pembeli</span>
                <span className="text-xs font-normal text-[#7B8394]">Pilihan</span>
              </label>
              <input
                id="target-buyer"
                type="text"
                maxLength={140}
                value={formState.targetBuyer || ''}
                onChange={(e) =>
                  onChangeForm({ ...formState, targetBuyer: e.target.value })
                }
                placeholder="Cth: Ibu sibuk, pelajar kolej, geng kerja ofis"
                className="w-full min-h-[46px] rounded-xl border border-[#D8DCE5] bg-white px-3.5 py-2.5 text-[15px] text-[#111318] placeholder:text-[#949CA9] focus:border-[#111318] focus:outline-none focus:ring-2 focus:ring-[#111318]/10 transition-colors"
              />
            </div>

            {/* Submit CTA */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading || !formState.productName.trim()}
                className="w-full min-h-[48px] rounded-xl bg-[#E11D48] hover:bg-[#BE123C] active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none text-white font-display font-semibold text-[15px] px-5 py-3 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menjana skrip...</span>
                  </>
                ) : (
                  <span>Jana</span>
                )}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Output Results Column */}
      <section className="lg:col-span-7 space-y-6">
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-[#FECDD3] bg-[#FFF1F2] p-4 flex items-start gap-3 text-[#9F1239]"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-sm leading-relaxed">
              <p className="font-semibold">Tidak dapat menjana hook</p>
              <p className="mt-0.5 text-[#BE123C]">{error}</p>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="bg-white rounded-2xl border border-[#E6E8EE] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="h-5 w-40 bg-[#EBEEF4] rounded animate-pulse" />
              <div className="h-4 w-24 bg-[#F1F3F7] rounded animate-pulse" />
            </div>
            <div className="divide-y divide-[#F0F2F6]">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="py-3.5 space-y-2">
                  <div className="h-3 w-28 bg-[#F1F3F7] rounded animate-pulse" />
                  <div className="h-5 w-11/12 bg-[#EBEEF4] rounded animate-pulse" />
                </div>
              ))}
            </div>
          </div>
        )}

        {!isLoading && !result && !error && (
          <div className="bg-white rounded-2xl border border-[#E6E8EE] p-6 sm:p-8">
            <p className="text-xs font-medium text-[#7B8394] mb-2">
              Sedia untuk rekod video
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#111318] text-balance">
              Skrip pendek gaya sembang Malaysia akan dipaparkan di sini
            </h2>
            <p className="text-sm text-[#5C6474] mt-2 leading-relaxed max-w-xl">
              Setiap janaan mematuhi garis panduan selamat TikTok dan Shopee: bahasa harian aku/korang, tanpa janji melampau, tanpa memalukan penonton, dan tanpa sebut jenama mewah.
            </p>
            <div className="mt-6 pt-5 border-t border-[#F0F2F6] grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <p className="font-mono tabular-nums text-lg font-semibold text-[#111318]">
                  10
                </p>
                <p className="text-sm font-medium text-[#111318] mt-0.5">
                  Hook saat 0–2
                </p>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Maks 12 perkataan, 10 gaya berbeza
                </p>
              </div>
              <div>
                <p className="font-mono tabular-nums text-lg font-semibold text-[#111318]">
                  03
                </p>
                <p className="text-sm font-medium text-[#111318] mt-0.5">
                  Caption TikTok
                </p>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Lengkap dengan 3–5 hashtag relevan
                </p>
              </div>
              <div>
                <p className="font-mono tabular-nums text-lg font-semibold text-[#111318]">
                  03
                </p>
                <p className="text-sm font-medium text-[#111318] mt-0.5">
                  CTA penutup
                </p>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Ayat ajakan beg kuning hujung video
                </p>
              </div>
            </div>
          </div>
        )}

        {!isLoading && result && (
          <>
            {/* Section 1: 10 Hook Pendek */}
            <div className="bg-white rounded-2xl border border-[#E6E8EE] overflow-hidden">
              <div className="px-5 py-4 sm:px-6 border-b border-[#F0F2F6] flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-[#111318]">
                    10 Hook Pendek
                  </h2>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Teks atas skrin saat 0–2 &amp; voiceover · Maksimum 12 perkataan
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onGenerate(formState)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#374151] hover:text-[#111318] hover:bg-[#F7F8FA] border border-[#E6E8EE] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Jana semula</span>
                </button>
              </div>

              <ul className="divide-y divide-[#F0F2F6]">
                {result.hooks.map((hook, index) => {
                  const itemKey = `hook-${index}`;
                  const wordCount = countWords(hook.text);
                  const saved = isItemSaved('hook', hook.text);
                  const copied = copiedKey === itemKey;

                  return (
                    <li
                      key={itemKey}
                      className="px-5 py-4 sm:px-6 flex items-start justify-between gap-3 hover:bg-[#FAFBFD] transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                          <span className="font-mono tabular-nums text-[#949CA9]">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{hook.style}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {wordCount} perkataan
                          </span>
                        </div>
                        <p className="mt-1.5 text-[15px] sm:text-base font-medium text-[#111318] leading-snug">
                          {hook.text}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 -mr-1">
                        <button
                          type="button"
                          onClick={() => handleCopy(itemKey, hook.text)}
                          aria-label={`Salin hook ${index + 1}`}
                          title="Salin"
                          className={`min-h-[44px] min-w-[44px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            copied
                              ? 'text-[#047857] bg-[#ECFDF5]'
                              : 'text-[#5C6474] hover:text-[#111318] hover:bg-[#F1F3F7]'
                          }`}
                        >
                          {copied ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                          <span className="hidden sm:inline">
                            {copied ? 'Disalin' : 'Salin'}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={savingKey === itemKey}
                          onClick={() =>
                            handleSaveClick(itemKey, {
                              type: 'hook',
                              content: hook.text,
                              style: hook.style,
                              productName: formState.productName.trim(),
                              category: formState.category,
                            })
                          }
                          aria-label={saved ? 'Buang daripada simpanan' : 'Simpan hook'}
                          aria-pressed={saved}
                          title={saved ? 'Disimpan' : 'Simpan'}
                          className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                            saved
                              ? 'text-[#D97706] bg-[#FFFBEB]'
                              : 'text-[#7B8394] hover:text-[#D97706] hover:bg-[#F7F8FA]'
                          }`}
                        >
                          <Star
                            className="w-4 h-4"
                            fill={saved ? 'currentColor' : 'none'}
                          />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Section 2: 3 Caption TikTok */}
            <div className="bg-white rounded-2xl border border-[#E6E8EE] overflow-hidden">
              <div className="px-5 py-4 sm:px-6 border-b border-[#F0F2F6]">
                <h2 className="font-display text-base sm:text-lg font-bold text-[#111318]">
                  3 Caption TikTok
                </h2>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Sedia disalin bersama 3–5 hashtag relevan
                </p>
              </div>

              <ul className="divide-y divide-[#F0F2F6]">
                {result.captions.map((caption, index) => {
                  const itemKey = `caption-${index}`;
                  const hashtagLine = caption.hashtags.join(' ');
                  const fullCopyText = hashtagLine
                    ? `${caption.text}\n\n${hashtagLine}`
                    : caption.text;
                  const saved = isItemSaved('caption', caption.text);
                  const copied = copiedKey === itemKey;

                  return (
                    <li
                      key={itemKey}
                      className="px-5 py-4 sm:px-6 flex items-start justify-between gap-3 hover:bg-[#FAFBFD] transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                          <span className="font-mono tabular-nums text-[#949CA9]">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Caption TikTok</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {caption.hashtags.length} hashtag
                          </span>
                        </div>
                        <p className="mt-1.5 text-[15px] text-[#111318] leading-relaxed">
                          {caption.text}
                        </p>
                        {hashtagLine && (
                          <p className="mt-2 text-xs font-medium text-[#5C6474] leading-relaxed break-words">
                            {hashtagLine}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0 -mr-1">
                        <button
                          type="button"
                          onClick={() => handleCopy(itemKey, fullCopyText)}
                          aria-label={`Salin caption ${index + 1}`}
                          title="Salin"
                          className={`min-h-[44px] min-w-[44px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            copied
                              ? 'text-[#047857] bg-[#ECFDF5]'
                              : 'text-[#5C6474] hover:text-[#111318] hover:bg-[#F1F3F7]'
                          }`}
                        >
                          {copied ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                          <span className="hidden sm:inline">
                            {copied ? 'Disalin' : 'Salin'}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={savingKey === itemKey}
                          onClick={() =>
                            handleSaveClick(itemKey, {
                              type: 'caption',
                              content: caption.text,
                              hashtags: caption.hashtags,
                              productName: formState.productName.trim(),
                              category: formState.category,
                            })
                          }
                          aria-label={saved ? 'Buang daripada simpanan' : 'Simpan caption'}
                          aria-pressed={saved}
                          title={saved ? 'Disimpan' : 'Simpan'}
                          className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                            saved
                              ? 'text-[#D97706] bg-[#FFFBEB]'
                              : 'text-[#7B8394] hover:text-[#D97706] hover:bg-[#F7F8FA]'
                          }`}
                        >
                          <Star
                            className="w-4 h-4"
                            fill={saved ? 'currentColor' : 'none'}
                          />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Section 3: 3 CTA */}
            <div className="bg-white rounded-2xl border border-[#E6E8EE] overflow-hidden">
              <div className="px-5 py-4 sm:px-6 border-b border-[#F0F2F6]">
                <h2 className="font-display text-base sm:text-lg font-bold text-[#111318]">
                  3 CTA Penutup
                </h2>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Gunakan pada scene akhir video sahaja
                </p>
              </div>

              <ul className="divide-y divide-[#F0F2F6]">
                {result.ctas.map((cta, index) => {
                  const itemKey = `cta-${index}`;
                  const saved = isItemSaved('cta', cta);
                  const copied = copiedKey === itemKey;

                  return (
                    <li
                      key={itemKey}
                      className="px-5 py-4 sm:px-6 flex items-center justify-between gap-3 hover:bg-[#FAFBFD] transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                          <span className="font-mono tabular-nums text-[#949CA9]">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>CTA Akhir Video</span>
                        </div>
                        <p className="mt-1 text-[15px] font-medium text-[#111318]">
                          {cta}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 -mr-1">
                        <button
                          type="button"
                          onClick={() => handleCopy(itemKey, cta)}
                          aria-label={`Salin CTA ${index + 1}`}
                          title="Salin"
                          className={`min-h-[44px] min-w-[44px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            copied
                              ? 'text-[#047857] bg-[#ECFDF5]'
                              : 'text-[#5C6474] hover:text-[#111318] hover:bg-[#F1F3F7]'
                          }`}
                        >
                          {copied ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                          <span className="hidden sm:inline">
                            {copied ? 'Disalin' : 'Salin'}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={savingKey === itemKey}
                          onClick={() =>
                            handleSaveClick(itemKey, {
                              type: 'cta',
                              content: cta,
                              productName: formState.productName.trim(),
                              category: formState.category,
                            })
                          }
                          aria-label={saved ? 'Buang daripada simpanan' : 'Simpan CTA'}
                          aria-pressed={saved}
                          title={saved ? 'Disimpan' : 'Simpan'}
                          className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                            saved
                              ? 'text-[#D97706] bg-[#FFFBEB]'
                              : 'text-[#7B8394] hover:text-[#D97706] hover:bg-[#F7F8FA]'
                          }`}
                        >
                          <Star
                            className="w-4 h-4"
                            fill={saved ? 'currentColor' : 'none'}
                          />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}
      </section>
    </div>
  );
};
