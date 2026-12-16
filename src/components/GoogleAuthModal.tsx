import React from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Loader2,
  LogOut,
  Mail,
  Receipt,
  RefreshCw,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandArtwork';

export function GoogleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45c-.28 1.49-1.12 2.75-2.38 3.6v2.99h3.85c2.25-2.07 3.57-5.12 3.57-8.62z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-2.99c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.27v3.09C3.24 21.29 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.25 14.28A7.22 7.22 0 0 1 4.87 12c0-.79.14-1.56.38-2.28V6.63H1.27A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.27 5.37l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.24 2.71 1.27 6.63l3.98 3.09C6.2 6.87 8.86 4.75 12 4.75z"
      />
    </svg>
  );
}

interface GoogleAuthModalProps {
  open: boolean;
  user: User | null;
  isAdmin: boolean;
  customLogo?: string;
  loading: boolean;
  errorMessage: string;
  onClose: () => void;
  onGoogleSignIn: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onOpenMyOrders: () => void;
  onOpenAdminPanel: () => void;
}

export const GoogleAuthModal: React.FC<GoogleAuthModalProps> = ({
  open,
  user,
  isAdmin,
  customLogo,
  loading,
  errorMessage,
  onClose,
  onGoogleSignIn,
  onSignOut,
  onOpenMyOrders,
  onOpenAdminPanel,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full overflow-hidden shadow-2xl border border-yama-border">
        {/* Header */}
        <div className="bg-yama-dark text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandLogo customLogo={customLogo} className="w-8 h-8" />
            <span className="font-display text-base font-bold uppercase tracking-wider">
              {user ? 'Akun Google Anda' : 'Masuk dengan Google'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog akun"
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {!user ? (
            <>
              <div className="space-y-2 text-center">
                <h3 className="font-semibold text-base text-yama-dark">
                  Masuk Menggunakan Email Google
                </h3>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Gunakan akun Gmail / Google Anda untuk menyimpan riwayat sewa, mengakses struk digital kapan saja, dan membuka mode Admin jika Anda pemilik toko.
                </p>
              </div>

              {errorMessage ? (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2 text-xs text-red-700 leading-relaxed">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              ) : null}

              <button
                type="button"
                disabled={loading}
                onClick={() => void onGoogleSignIn()}
                className="w-full bg-white hover:bg-yama-surface disabled:opacity-60 text-yama-dark border border-zinc-300 font-semibold py-3 px-4 rounded-xl text-sm transition-colors flex items-center justify-center gap-3 shadow-xs"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-yama-orange" />
                ) : (
                  <GoogleIcon className="w-5 h-5" />
                )}
                <span>{loading ? 'Menghubungkan ke Google...' : 'Lanjutkan dengan Google'}</span>
              </button>

              <p className="text-[11px] text-center text-zinc-400">
                Autentikasi aman melalui Google Sign-In · Tanpa perlu membuat password baru.
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Foto Profil Google'}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border border-yama-border shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-yama-dark text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
                    {(user.displayName || user.email || 'Y').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-yama-dark truncate">
                    {user.displayName || 'Pengguna Google'}
                  </div>
                  <div className="text-xs text-zinc-500 flex items-center gap-1 truncate">
                    <Mail className="w-3 h-3 shrink-0" />
                    <span className="truncate">{user.email}</span>
                  </div>
                  <div className="text-[11px] font-semibold mt-0.5 flex items-center gap-1">
                    {isAdmin ? (
                      <span className="text-emerald-700 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Admin Yamaventure
                      </span>
                    ) : (
                      <span className="text-zinc-600">Akun Penyewa Terverifikasi</span>
                    )}
                  </div>
                </div>
              </div>

              {errorMessage ? (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              ) : null}

              <div className="space-y-2 pt-2 border-t border-yama-border">
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdminPanel();
                    }}
                    className="w-full bg-yama-dark hover:bg-yama-orange text-white text-xs font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Buka Panel Admin</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMyOrders();
                    }}
                    className="w-full bg-yama-dark hover:bg-yama-orange text-white text-xs font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
                  >
                    <Receipt className="w-4 h-4" />
                    <span>Lihat Pesanan Saya</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void onGoogleSignIn()}
                    className="bg-yama-surface hover:bg-zinc-200 disabled:opacity-50 text-yama-dark text-xs font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>Ganti Akun</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await onSignOut();
                      onClose();
                    }}
                    className="bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Keluar</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
