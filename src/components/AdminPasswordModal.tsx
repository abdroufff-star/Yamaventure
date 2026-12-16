import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Lock, X } from 'lucide-react';
import { BrandLogo } from './BrandArtwork';

interface AdminPasswordModalProps {
  open: boolean;
  hasPassword: boolean;
  customLogo?: string;
  errorMessage: string;
  onClose: () => void;
  onSubmit: (password: string, confirmPassword?: string) => void;
}

export const AdminPasswordModal: React.FC<AdminPasswordModalProps> = ({
  open,
  hasPassword,
  customLogo,
  errorMessage,
  onClose,
  onSubmit,
}) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  if (!open) return null;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(password, hasPassword ? undefined : confirmPassword);
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full overflow-hidden shadow-2xl border border-yama-border">
        <div className="bg-yama-dark text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandLogo customLogo={customLogo} className="w-8 h-8" />
            <div>
              <h3 className="font-display text-base font-bold uppercase tracking-wider leading-tight">
                {hasPassword ? 'Masuk Mode Admin' : 'Buat Password Admin'}
              </h3>
              <p className="text-[11px] text-zinc-400">
                {hasPassword
                  ? 'Masukkan password untuk membuka Panel Admin'
                  : 'Atur password baru (minimal 4 karakter)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup login admin"
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                {hasPassword ? 'Password Admin' : 'Password Baru'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={inputRef}
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={hasPassword ? 'Masukkan password admin...' : 'Minimal 4 karakter...'}
                  className="w-full pl-10 pr-10 py-2.5 bg-yama-surface border border-yama-border rounded-xl text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-yama-dark"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {!hasPassword ? (
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Konfirmasi Password Baru
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={4}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru..."
                  className="w-full px-3.5 py-2.5 bg-yama-surface border border-yama-border rounded-xl text-sm"
                />
              </div>
            ) : null}
          </div>

          {errorMessage ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          <button
            type="submit"
            className="w-full bg-yama-orange hover:bg-yama-orange-hover text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-colors"
          >
            {hasPassword ? 'Buka Mode Admin' : 'Simpan & Masuk Admin'}
          </button>
        </form>
      </div>
    </div>
  );
};
