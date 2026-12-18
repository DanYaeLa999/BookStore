import { useEffect, useRef, useState } from 'react';
import {
  X,
  Mail,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { apiRequest, setStoredToken } from '../lib/api';
import { User } from '../types';

type AuthStep = 'login' | 'register' | 'verify-otp';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (user: User) => void;
}

export function AuthModal({ isOpen, onClose, onAuthenticated }: AuthModalProps) {
  const { t } = useLanguage();
  const [step, setStep] = useState<AuthStep>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (step !== 'verify-otp' || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step, secondsLeft]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  if (!isOpen) return null;

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const resetMessages = () => {
    setError(null);
    setInfo(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setStoredToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      const eObj = err as Error & { data?: { needsVerification?: boolean; email?: string } };
      if (eObj.data?.needsVerification) {
        setStep('verify-otp');
        setSecondsLeft(300);
        setInfo(t.auth.unverifiedInfo);
      } else {
        setError(eObj.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await apiRequest<{
        message: string;
        email: string;
        cooldownSeconds?: number;
        expiresInSeconds?: number;
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      setEmail(res.email);
      setOtpDigits(['', '', '', '', '', '']);
      setSecondsLeft(res.expiresInSeconds || 300);
      setResendCooldown(res.cooldownSeconds || 60);
      setInfo(res.message);
      setStep('verify-otp');
    } catch (err) {
      const eObj = err as Error & { data?: { retryAfterSeconds?: number } };
      if (eObj.data?.retryAfterSeconds) {
        setResendCooldown(eObj.data.retryAfterSeconds);
      }
      setError(eObj.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      e.preventDefault();
      setOtpDigits(pasted.split(''));
      inputRefs.current[5]?.focus();
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    const code = otpDigits.join('');
    if (code.length !== 6) {
      setError(t.auth.otpLengthError);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp: code }),
      });
      setStoredToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    resetMessages();
    setLoading(true);
    try {
      const res = await apiRequest<{
        message: string;
        cooldownSeconds?: number;
        expiresInSeconds?: number;
      }>('/api/auth/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setSecondsLeft(res.expiresInSeconds || 300);
      setResendCooldown(res.cooldownSeconds || 60);
      setOtpDigits(['', '', '', '', '', '']);
      setInfo(res.message);
    } catch (err) {
      const eObj = err as Error & { data?: { retryAfterSeconds?: number } };
      if (eObj.data?.retryAfterSeconds) {
        setResendCooldown(eObj.data.retryAfterSeconds);
      }
      setError(eObj.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="max-h-[min(90dvh,44rem)] w-full max-w-md overflow-y-auto border border-bookhaven-line bg-bookhaven-cream shadow-gallery">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAE6DE]">
          <h2 id="auth-modal-title" className="font-display text-xl font-semibold text-[#242321]">
            {step === 'login' && t.auth.loginTitle}
            {step === 'register' && t.auth.registerTitle}
            {step === 'verify-otp' && t.auth.otpTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.auth.closeAria}
            className="p-2 text-[#5F5B54] transition-colors hover:bg-bookhaven-paper hover:text-bookhaven-ink cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {step !== 'verify-otp' && (
            <div className="mb-6 grid grid-cols-2 border-b border-bookhaven-line">
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setStep('login');
                }}
                aria-pressed={step === 'login'}
                className={`border-b-2 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                  step === 'login'
                    ? 'border-bookhaven-forest text-bookhaven-forest'
                    : 'border-transparent text-bookhaven-muted hover:text-bookhaven-ink'
                }`}
              >
                {t.auth.signInTab}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setStep('register');
                }}
                aria-pressed={step === 'register'}
                className={`border-b-2 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                  step === 'register'
                    ? 'border-bookhaven-forest text-bookhaven-forest'
                    : 'border-transparent text-bookhaven-muted hover:text-bookhaven-ink'
                }`}
              >
                {t.auth.registerTab}
              </button>
            </div>
          )}

          {error && (
            <div role="alert" className="mb-4 flex items-start gap-2.5 p-3 text-sm text-[#991B1B] bg-[#FEE2E2]/70 border border-[#FECACA] rounded-lg">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div role="status" className="mb-4 flex items-start gap-2.5 p-3 text-sm text-[#263B35] bg-[#EAE6DE]/60 border border-[#D8D2C7] rounded-lg">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{info}</span>
            </div>
          )}

          {step === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="auth-login-email" className="block text-sm font-medium text-[#242321] mb-1.5">
                  {t.auth.emailLabel}
                </label>
                <input
                  id="auth-login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.emailPlaceholderLogin}
                  className="gallery-field text-sm"
                />
              </div>
              <div>
                <label htmlFor="auth-login-password" className="block text-sm font-medium text-[#242321] mb-1.5">
                  {t.auth.passwordLabel}
                </label>
                <div className="relative">
                  <input
                    id="auth-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.auth.passwordPlaceholderLogin}
                    className="gallery-field pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-bookhaven-muted hover:text-bookhaven-ink"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="gallery-button w-full px-4 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? t.auth.signingIn : t.auth.signInBtn}
              </button>

            </form>
          )}

          {step === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label htmlFor="auth-register-name" className="block text-sm font-medium text-[#242321] mb-1.5">
                  {t.auth.fullNameLabel}
                </label>
                <input
                  id="auth-register-name"
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.auth.fullNamePlaceholder}
                  className="gallery-field text-sm"
                />
              </div>
              <div>
                <label htmlFor="auth-register-email" className="block text-sm font-medium text-[#242321] mb-1.5">
                  {t.auth.emailLabel}
                </label>
                <input
                  id="auth-register-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.emailPlaceholderReg}
                  className="gallery-field text-sm"
                />
              </div>
              <div>
                <label htmlFor="auth-register-password" className="block text-sm font-medium text-[#242321] mb-1.5">
                  {t.auth.passwordLabel}
                </label>
                <div className="relative">
                  <input
                    id="auth-register-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.auth.passwordPlaceholderReg}
                    className="gallery-field pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-bookhaven-muted hover:text-bookhaven-ink"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="gallery-button w-full px-4 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? t.auth.sendingOtp : t.auth.registerBtn}
              </button>
            </form>
          )}

          {step === 'verify-otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div className="flex items-start gap-3 text-sm text-[#5F5B54]">
                <Mail className="w-5 h-5 text-[#263B35] shrink-0 mt-0.5" />
                <p>
                  {t.auth.otpPromptStart}{' '}
                  <strong className="text-[#242321]">{email}</strong>. {t.auth.otpPromptMid}{' '}
                  <span className="font-mono tabular-nums font-semibold text-[#242321]">
                    {formatTimer(secondsLeft)}
                  </span>
                  .
                </p>
              </div>

              <div className="grid grid-cols-6 gap-2" role="group" aria-label={t.auth.otpAria}>
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    aria-label={`${t.auth.otpAria} ${idx + 1}`}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    onPaste={handleOtpPaste}
                    className="gallery-field h-12 px-0 text-center font-mono text-lg font-semibold tabular-nums"
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={loading || secondsLeft === 0}
                className="gallery-button w-full px-4 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <KeyRound className="w-4 h-4" />
                <span>{loading ? t.auth.verifying : t.auth.verifyBtn}</span>
              </button>

              <div className="flex items-center justify-between text-xs pt-2 border-t border-[#EAE6DE]">
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    setStep('register');
                  }}
                  className="text-[#5F5B54] hover:text-[#242321] cursor-pointer"
                >
                  {t.auth.changeEmail}
                </button>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading || resendCooldown > 0}
                  className="inline-flex items-center gap-1.5 font-medium text-[#263B35] hover:underline disabled:text-[#746F66] disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>
                    {resendCooldown > 0
                      ? t.auth.resendIn(resendCooldown)
                      : t.auth.resendOtp}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
