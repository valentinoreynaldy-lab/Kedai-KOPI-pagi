import React, { useState } from 'react';
import {
  AlertCircle,
  Coffee,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { AuthUser, StoredUserAccount, UserRole } from '../types/pos';
import {
  authenticateUserAccount,
  registerUserAccount,
} from '../utils/auth';

interface AuthScreenProps {
  users: StoredUserAccount[];
  ownerPin: string;
  onRegisterSuccess: (
    account: StoredUserAccount,
    sessionUser: AuthUser
  ) => void;
  onLoginSuccess: (sessionUser: AuthUser) => void;
}

type AuthMode = 'login' | 'signup';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  users,
  ownerPin,
  onRegisterSuccess,
  onLoginSuccess,
}) => {
  const [mode, setMode] = useState<AuthMode>(() =>
    users.length === 0 ? 'signup' : 'login'
  );
  const [role, setRole] = useState<UserRole>('kasir');
  const [fullName, setFullName] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [ownerVerifyPin, setOwnerVerifyPin] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const hasExistingOwner = users.some((u) => u.role === 'owner');
  const requiresOwnerPin = mode === 'signup' && role === 'owner' && hasExistingOwner;

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setPassword('');
    setConfirmPassword('');
    setOwnerVerifyPin('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      if (mode === 'signup') {
        if (requiresOwnerPin && ownerVerifyPin.trim() !== ownerPin) {
          setErrorMessage(
            'PIN Owner salah. Minta izin pemilik kedai untuk mendaftar sebagai Owner.'
          );
          return;
        }
        const result = await registerUserAccount(users, {
          fullName,
          username,
          password,
          confirmPassword,
          role,
        });
        if (!result.ok) {
          setErrorMessage(result.error);
          return;
        }
        onRegisterSuccess(result.account, result.sessionUser);
      } else {
        const result = await authenticateUserAccount(users, {
          username,
          password,
          role,
        });
        if (!result.ok) {
          setErrorMessage(result.error);
          return;
        }
        onLoginSuccess(result.sessionUser);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md flex flex-col gap-5">
        {/* Brand Lockup */}
        <div className="flex flex-col items-center text-center gap-2">
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-light-primary text-light-on-primary">
            <Coffee className="w-6 h-6" />
          </span>
          <div>
            <h1 className="font-headline text-2xl font-bold text-light-on-surface tracking-tight">
              Kedai Kopi Pagi
            </h1>
          </div>
        </div>

        {/* Auth Card */}
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 flex flex-col gap-5">
          {/* Mode Switcher: Masuk / Daftar */}
          <div
            role="tablist"
            aria-label="Mode akun"
            className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-light-surface-container-low border border-light-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`py-2.5 px-3 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <LogIn className="w-4 h-4 shrink-0" />
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={`py-2.5 px-3 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              Daftar Akun
            </button>
          </div>

          {users.length === 0 && (
            <div
              role="status"
              className="p-3 rounded-xl bg-warning-container border border-warning text-on-warning-container text-xs font-semibold"
            >
              Belum ada akun terdaftar di perangkat ini. Buat akun Kasir atau Owner pertama Anda.
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Role Selector: Kasir vs Owner */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-light-on-surface">
                {mode === 'signup' ? 'Daftar Sebagai' : 'Masuk Sebagai'}
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setRole('kasir');
                    setErrorMessage(null);
                  }}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col gap-1 ${
                    role === 'kasir'
                      ? 'border-2 border-light-primary bg-light-surface-container text-light-primary'
                      : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-sm font-bold">
                    <UserCheck className="w-4 h-4 shrink-0" />
                    Kasir
                  </div>
                  <span className="text-[11px] text-light-on-surface-variant leading-tight">
                    Kasir, Pesanan Grup &amp; Pickup
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRole('owner');
                    setErrorMessage(null);
                  }}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col gap-1 ${
                    role === 'owner'
                      ? 'border-2 border-light-primary bg-light-surface-container text-light-primary'
                      : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-sm font-bold">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    Owner
                  </div>
                  <span className="text-[11px] text-light-on-surface-variant leading-tight">
                    Akses penuh, Harga &amp; Margin
                  </span>
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="auth-fullname"
                  className="text-xs font-semibold text-light-on-surface"
                >
                  Nama Lengkap
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={
                    role === 'owner' ? 'Contoh: Bu Maya' : 'Contoh: Sari'
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-sm text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:outline-none focus:border-light-primary"
                />
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label
                htmlFor="auth-username"
                className="text-xs font-semibold text-light-on-surface"
              >
                Username
              </label>
              <input
                id="auth-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={
                  role === 'owner' ? 'Contoh: bumaya' : 'Contoh: kasir1'
                }
                className="w-full px-3.5 py-2.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-sm text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:outline-none focus:border-light-primary"
              />
              {mode === 'signup' && (
                <span className="text-[11px] text-light-on-surface-variant">
                  Minimal 3 karakter (huruf kecil, angka, titik, atau garis bawah).
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="auth-password"
                className="text-xs font-semibold text-light-on-surface"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={
                    mode === 'signup' ? 'new-password' : 'current-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-sm text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:outline-none focus:border-light-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? 'Sembunyikan kata sandi'
                      : 'Tampilkan kata sandi'
                  }
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="auth-confirm-password"
                  className="text-xs font-semibold text-light-on-surface"
                >
                  Ulangi Kata Sandi
                </label>
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ketik ulang kata sandi"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-sm text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:outline-none focus:border-light-primary"
                />
              </div>
            )}

            {requiresOwnerPin && (
              <div className="flex flex-col gap-1.5 p-3 rounded-xl bg-warning-container/60 border border-warning">
                <label
                  htmlFor="auth-owner-pin"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-warning-container"
                >
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  PIN Verifikasi Owner (Wajib)
                </label>
                <input
                  id="auth-owner-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={ownerVerifyPin}
                  onChange={(e) =>
                    setOwnerVerifyPin(e.target.value.replace(/\D/g, ''))
                  }
                  placeholder="Masukkan PIN Owner yang aktif"
                  className="w-full px-3 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant font-mono text-sm tracking-widest text-light-on-surface focus:outline-none focus:border-light-primary"
                />
                <span className="text-[11px] text-on-warning-container">
                  Akun Owner sudah terdaftar. Masukkan PIN Owner agar tidak disalahgunakan.
                </span>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-xl bg-light-error-container border border-light-error text-light-on-error-container text-xs font-semibold"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-50 cursor-pointer text-sm font-semibold transition-colors"
            >
              <Lock className="w-4 h-4 shrink-0" />
              {isSubmitting
                ? 'Memproses...'
                : mode === 'signup'
                ? `Daftar sebagai ${role === 'owner' ? 'Owner' : 'Kasir'}`
                : `Masuk sebagai ${role === 'owner' ? 'Owner' : 'Kasir'}`}
            </button>
          </form>

          <p className="text-[11px] text-center text-light-on-surface-variant pt-2 border-t border-light-outline-variant">
            {users.length > 0
              ? `${users.length} akun tersimpan offline di perangkat ini.`
              : 'Data akun & transaksi tersimpan offline di perangkat ini.'}
          </p>
        </div>
      </div>
    </div>
  );
};
