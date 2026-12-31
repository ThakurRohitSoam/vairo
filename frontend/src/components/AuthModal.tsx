import React, { useState } from 'react';
import {
  X,
  AlertCircle,
  Building,
  Loader2,
  ShieldCheck,
  Mail,
  Lock,
  User,
  KeyRound,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { AuthUser } from '../types';
import {
  loginWithPassword,
  registerWithPassword,
  requestEmailOtp,
  verifyEmailOtp,
  requestPasswordReset,
  confirmPasswordReset,
} from '../services/authService';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: 'customer' | 'vendor';
  onAuthenticated: (user: AuthUser) => void;
}

type AuthStep = 'login' | 'register' | 'otp-verify' | 'forgot-email' | 'forgot-reset';

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  role,
  onAuthenticated,
}) => {
  const [step, setStep] = useState<AuthStep>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [otp, setOtp] = useState('');
  const [otpIsLogin, setOtpIsLogin] = useState(true);
  const [devOtpHint, setDevOtpHint] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  if (!isOpen) return null;

  const isCustomer = role === 'customer';

  const resetMessages = () => {
    setError('');
    setInfo('');
  };

  const closeAndReset = () => {
    resetMessages();
    setDevOtpHint('');
    setOtp('');
    setStep('login');
    onClose();
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const user = await loginWithPassword(email.trim(), password);
      onAuthenticated(user);
      closeAndReset();
    } catch (err: any) {
      setError(err?.message || 'Sign-in failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (isLoginFlow: boolean) => {
    if (!email.trim()) {
      setError('Enter your email address first.');
      return;
    }
    resetMessages();
    setLoading(true);
    try {
      const res = await requestEmailOtp(email.trim(), isLoginFlow);
      setOtpIsLogin(isLoginFlow);
      setDevOtpHint(res.otp_debug || '');
      setInfo(res.message || `Verification code sent to ${email.trim()}.`);
      setStep('otp-verify');
    } catch (err: any) {
      setError(err?.message || 'Could not send verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }
    setLoading(true);
    try {
      // Send 6-digit email OTP first so account is verified before creation
      const res = await requestEmailOtp(email.trim(), false);
      setOtpIsLogin(false);
      setDevOtpHint(res.otp_debug || '');
      setInfo(res.message || `Verification code sent to ${email.trim()}.`);
      setStep('otp-verify');
    } catch (err: any) {
      setError(err?.message || 'Could not start email verification.');
    } finally {
      setLoading(false);
    }
  };

  const handleDirectRegisterFallback = async () => {
    resetMessages();
    setLoading(true);
    try {
      const user = await registerWithPassword({
        email: email.trim(),
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        role,
        businessName: !isCustomer ? businessName.trim() : undefined,
      });
      onAuthenticated(user);
      closeAndReset();
    } catch (err: any) {
      setError(err?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!otp.trim()) {
      setError('Enter the 6-digit code sent to your email.');
      return;
    }
    setLoading(true);
    try {
      const user = await verifyEmailOtp({
        email: email.trim(),
        otp: otp.trim(),
        isLogin: otpIsLogin,
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
        password: password || undefined,
        role,
        businessName: !isCustomer ? businessName.trim() || undefined : undefined,
      });
      onAuthenticated(user);
      closeAndReset();
    } catch (err: any) {
      setError(err?.message || 'Invalid or expired code.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await requestPasswordReset(email.trim());
      setDevOtpHint(res.otp_debug || '');
      setInfo(res.message || 'Password reset code sent.');
      setStep('forgot-reset');
    } catch (err: any) {
      setError(err?.message || 'Failed to send reset code.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await confirmPasswordReset(email.trim(), otp.trim(), newPassword);
      setInfo(res.message || 'Password updated. You can sign in now.');
      setPassword('');
      setNewPassword('');
      setOtp('');
      setDevOtpHint('');
      setStep('login');
    } catch (err: any) {
      setError(err?.message || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100 flex flex-col">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-md shrink-0">
              V
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white">Vairo</span>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  {isCustomer ? 'Store' : 'Vendor'}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-normal">
                {step === 'login' && (isCustomer ? 'Sign in with email or OTP' : 'Access your Vendor Seller Hub')}
                {step === 'register' && (isCustomer ? 'Create your Vairo account' : 'Register your print house')}
                {step === 'otp-verify' && 'Verify your 6-digit email code'}
                {(step === 'forgot-email' || step === 'forgot-reset') && 'Reset your password via email OTP'}
              </p>
            </div>
          </div>
          <button
            onClick={closeAndReset}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Tabs for Login / Register */}
          {(step === 'login' || step === 'register') && (
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setStep('login');
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                  step === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setStep('register');
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                  step === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-red-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-emerald-800 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
              <div>
                <p>{info}</p>
                {devOtpHint && (
                  <p className="mt-1 font-mono text-[11px] text-emerald-900">
                    Local DEBUG code: <strong>{devOtpHint}</strong>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* LOGIN STEP */}
          {step === 'login' && (
            <form onSubmit={handlePasswordLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      resetMessages();
                      setStep('forgot-email');
                    }}
                    className="text-[11px] font-medium text-blue-600 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Sign In</span>
              </button>

              <button
                type="button"
                onClick={() => handleRequestOtp(true)}
                disabled={loading}
                className="w-full py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                <span>Sign in with 6-digit email OTP</span>
              </button>
            </form>
          )}

          {/* REGISTER STEP */}
          {step === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">First name</label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Alex"
                      className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Last name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Rivera"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              {!isCustomer && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Studio / Business Name
                  </label>
                  <div className="relative">
                    <Building className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Studio Craft Co."
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Send Verification OTP</span>
              </button>

              <button
                type="button"
                onClick={handleDirectRegisterFallback}
                disabled={loading || !email.trim() || password.length < 8}
                className="w-full text-[11px] font-medium text-slate-500 hover:text-slate-800 py-1 disabled:opacity-40"
              >
                Register immediately without email OTP
              </button>
            </form>
          )}

          {/* OTP VERIFICATION STEP */}
          {step === 'otp-verify' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setStep(otpIsLogin ? 'login' : 'register');
                }}
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  6-digit code sent to {email}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full px-4 py-3 text-center font-mono text-xl tracking-[0.4em] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Verify & Continue</span>
              </button>

              <button
                type="button"
                onClick={() => handleRequestOtp(otpIsLogin)}
                disabled={loading}
                className="w-full text-xs text-blue-600 hover:underline font-medium"
              >
                Resend code
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD - REQUEST OTP */}
          {step === 'forgot-email' && (
            <form onSubmit={handleForgotRequest} className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setStep('login');
                }}
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to sign in
              </button>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Account email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Send Reset Code</span>
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD - CONFIRM */}
          {step === 'forgot-reset' && (
            <form onSubmit={handleForgotConfirm} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">6-digit reset code</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full px-4 py-2.5 text-center font-mono text-lg tracking-[0.35em] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">New password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Update Password</span>
              </button>
            </form>
          )}

          <div className="flex items-start gap-2 text-[11px] text-slate-500 bg-slate-50 border border-slate-100 rounded-xl p-3">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Authenticated directly against the Django backend using token auth and email OTP. OAuth providers can be added later.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
