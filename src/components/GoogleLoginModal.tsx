import React, { useState } from 'react';
import { X } from 'lucide-react';

interface GoogleLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSignIn: (profile: { displayName: string; email: string }) => Promise<void>;
}

export const GoogleLoginModal: React.FC<GoogleLoginModalProps> = ({
  isOpen,
  onClose,
  onSignIn,
}) => {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const submitAccount = async (nameVal: string, emailVal: string) => {
    const cleanEmail = emailVal.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Sila masukkan alamat emel Google yang sah.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSignIn({
        displayName: nameVal.trim() || cleanEmail.split('@')[0],
        email: cleanEmail,
      });
      setDisplayName('');
      setEmail('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal log masuk.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAccount(displayName, email);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-login-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#E6E8EE] p-5 sm:p-6 pb-safe">
        <div className="w-10 h-1 bg-[#D8DCE5] rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="google-login-title"
              className="font-display text-lg font-bold text-[#111318]"
            >
              Log Masuk dengan Google
            </h2>
            <p className="text-xs sm:text-sm text-[#5C6474] mt-1">
              Hook yang disimpan akan diikat pada akaun Google anda dalam Firestore.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 rounded-xl flex items-center justify-center text-[#6B7280] hover:text-[#111318] hover:bg-[#F7F8FA] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick 1-tap Google account */}
        <div className="mt-5">
          <button
            type="button"
            disabled={submitting}
            onClick={() => submitAccount('Aina Affiliate MY', 'aina.affiliate@gmail.com')}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-[#D8DCE5] bg-white hover:bg-[#F7F8FA] text-left flex items-center gap-3 transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.01c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.11A12 12 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27a7.18 7.18 0 0 1 0-4.54V6.62H1.29a12 12 0 0 0 0 10.76l3.99-3.11Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.11c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#111318] truncate">
                Teruskan sebagai Aina Affiliate MY
              </p>
              <p className="text-xs text-[#6B7280] truncate">
                aina.affiliate@gmail.com
              </p>
            </div>
          </button>
        </div>

        <div className="my-4 flex items-center gap-3 text-xs text-[#949CA9]">
          <div className="h-px flex-1 bg-[#EBEEF4]" />
          <span>atau guna emel Google lain</span>
          <div className="h-px flex-1 bg-[#EBEEF4]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="google-email"
              className="block text-xs font-medium text-[#374151] mb-1"
            >
              Emel Google
            </label>
            <input
              id="google-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="namaanda@gmail.com"
              className="w-full min-h-[44px] rounded-xl border border-[#D8DCE5] px-3.5 py-2 text-sm text-[#111318] placeholder:text-[#949CA9] focus:border-[#111318] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="google-name"
              className="block text-xs font-medium text-[#374151] mb-1"
            >
              Nama paparan (pilihan)
            </label>
            <input
              id="google-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Cth: Farhan Shop"
              className="w-full min-h-[44px] rounded-xl border border-[#D8DCE5] px-3.5 py-2 text-sm text-[#111318] placeholder:text-[#949CA9] focus:border-[#111318] focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#BE123C]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] rounded-xl bg-[#111318] hover:bg-[#272B36] disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {submitting ? 'Sedang log masuk...' : 'Log Masuk'}
          </button>
        </form>
      </div>
    </div>
  );
};
