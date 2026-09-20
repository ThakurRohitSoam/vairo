import React, { useState, useEffect } from 'react';
import {
  X, Eye, EyeOff, AlertCircle, CheckCircle2, Lock, Mail,
  User as UserIcon, Building, ArrowRight, Loader2, ArrowLeft, KeyRound, ShieldCheck, RefreshCw,
} from 'lucide-react';
import { AuthUser } from '../types';
import { loginUser, requestOtp, verifyOtp, getStoredUsers, requestPasswordResetOtp, resetPasswordWithOtp } from '../services/authService';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: 'customer' | 'vendor';
  onAuthenticated: (user: AuthUser) => void;
}

type ModalMode = 'login' | 'register' | 'otp-verify' | 'forgot-password' | 'reset-otp-verify';

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  role,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<ModalMode>('login');
  const [otpIntent, setOtpIntent] = useState<'login' | 'register'>('login');

  // Form State
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpDebugCode, setOtpDebugCode] = useState('');

  // UX & Timer State
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [countdown, setCountdown] = useState(0);

  // Timer countdown effect for OTP resend
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  if (!isOpen) return null;

  const isCustomer = role === 'customer';

  const resetForm = () => {
    setName('');
    setBusinessName('');
    setEmail('');
    setResetEmail('');
    setPassword('');
    setConfirmPassword('');
    setOtp('');
    setOtpDebugCode('');
    setError('');
    setSuccessMessage('');
    setLoading(false);
    setCountdown(0);
  };

  const handleSwitchMode = (newMode: ModalMode) => {
    setMode(newMode);
    setError('');
    setSuccessMessage('');
  };

  // ─── STEP 1: REQUEST OTP (Register or Quick Sign In) ──────────────────────────
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (mode === 'register') {
      if (isCustomer && !name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (!isCustomer && !businessName.trim()) {
        setError('Please enter your business or studio name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please check and re-enter.');
        return;
      }
    }

    setLoading(true);
    const currentIntent = mode === 'register' ? 'register' : 'login';
    setOtpIntent(currentIntent);

    try {
      // Send OTP via backend Email / Mailpit (NO DB creation occurs yet!)
      const res = await requestOtp(trimmedEmail, role, currentIntent === 'login');
      if (res.otp_debug) {
        setOtpDebugCode(res.otp_debug);
      }
      setSuccessMessage(`Verification code sent to ${trimmedEmail}! Check your inbox or Mailpit (http://localhost:8025).`);
      setMode('otp-verify');
      setCountdown(30);
    } catch (err: any) {
      setError(err?.message || 'Failed to send verification email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ─── STEP 2: VERIFY OTP AND COMMIT USER TO DATABASE ─────────────────────────
  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const trimmedEmail = email.trim();
    const trimmedOtp = otp.trim();

    if (!trimmedOtp || trimmedOtp.length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const result = await verifyOtp({
        email: trimmedEmail,
        otp: trimmedOtp,
        name: isCustomer ? name.trim() : (businessName.trim() || name.trim()),
        password,
        role,
        businessName: !isCustomer ? businessName.trim() : undefined,
        isLogin: otpIntent === 'login',
      });

      setSuccessMessage('Email verified successfully! Setting up your profile...');
      setTimeout(() => {
        onAuthenticated(result.user);
        onClose();
        resetForm();
      }, 600);
    } catch (err: any) {
      setError(err?.message || 'Invalid or expired OTP code. Please check and try again.');
    } finally {
      setLoading(false);
    }
  };

  // ─── STANDARD LOGIN WITH PASSWORD ──────────────────────────────────────────
  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      const result = await loginUser({ email: trimmedEmail, password: trimmedPassword });
      onAuthenticated(result.user);
      onClose();
      resetForm();
    } catch (err: any) {
      setError(err?.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  // ─── FORGOT PASSWORD HANDLER ──────────────────────────────────────────────
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedResetEmail = resetEmail.trim().toLowerCase();
    if (!trimmedResetEmail) {
      setError('Please enter your email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await requestPasswordResetOtp(trimmedResetEmail);
      setOtpDebugCode(res.otp_debug || '');
      setMode('reset-otp-verify');
    } catch (err: any) {
      setError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await resetPasswordWithOtp(resetEmail, otp, password);
      setSuccessMessage('Password successfully reset! Please log in with your new password.');
      setTimeout(() => {
        handleSwitchMode('login');
        resetForm();
      }, 1500);
    } catch (err: any) {
      setError(err?.message || 'Invalid or expired OTP code. Please check and try again.');
    } finally {
      setLoading(false);
    }
  };

  const headerSubtitle = () => {
    if (mode === 'forgot-password') return 'Recover your account';
    if (mode === 'otp-verify') return 'Enter 6-digit verification code';
    if (mode === 'reset-otp-verify') return 'Enter OTP and New Password';
    if (mode === 'login') return 'Sign in to your account';
    return 'Create your new account';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md transition-all animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100 flex flex-col transition-all">

        {/* Brand Header */}
        <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            {(mode === 'forgot-password' || mode === 'otp-verify' || mode === 'reset-otp-verify') && (
              <button
                type="button"
                onClick={() => handleSwitchMode(mode === 'otp-verify' ? 'register' : mode === 'reset-otp-verify' ? 'forgot-password' : 'login')}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors mr-1"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-md shrink-0">
              V
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white">Vairo</span>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  {isCustomer ? 'Store' : 'Vendor'}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-normal">{headerSubtitle()}</p>
            </div>
          </div>

          <button
            onClick={() => { onClose(); resetForm(); setMode('login'); }}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto max-h-[80vh]">

          {/* Messages */}
          {error && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-red-700">
              <AlertCircle className="w-5 h-5 shrink-0 text-red-500 mt-0.5" />
              <div className="text-xs leading-relaxed font-medium">{error}</div>
            </div>
          )}

          {successMessage && (
            <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3 text-emerald-800">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-500 mt-0.5" />
              <div className="text-xs leading-relaxed font-medium">{successMessage}</div>
            </div>
          )}

          {/* ── MODE: OTP VERIFICATION SCREEN ────────────────────────────────────────── */}
          {mode === 'otp-verify' && (
            <form onSubmit={handleVerifyOtpSubmit} className="flex flex-col gap-4">
              <div className="p-4 bg-blue-50/70 border border-blue-100 rounded-xl text-xs text-slate-700 leading-relaxed">
                <div className="flex items-center gap-2 font-semibold text-blue-900 mb-1">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  Email Verification Code
                </div>
                <p>
                  We sent a 6-digit OTP code to <strong className="text-slate-900">{email}</strong> via Mailpit.
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Open Mailpit Web UI at <a href="http://localhost:8025" target="_blank" rel="noreferrer" className="text-blue-600 underline font-mono">http://localhost:8025</a> to view the email.
                </p>
                {otpDebugCode && (
                  <div className="mt-2 p-2 bg-white rounded border border-blue-200 font-mono text-[11px] text-blue-700 flex items-center justify-between">
                    <span>Debug OTP Code: <strong>{otpDebugCode}</strong></span>
                    <button
                      type="button"
                      onClick={() => setOtp(otpDebugCode)}
                      className="text-[10px] text-blue-600 hover:underline font-sans font-medium"
                    >
                      Auto-fill
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Enter 6-Digit OTP
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full pl-9 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-base font-mono tracking-widest text-center text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
                    disabled={loading}
                    autoFocus
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /><span>Verifying & Logging In...</span></>
                ) : (
                  <><span>Verify & Proceed to Profile</span><ArrowRight className="w-4 h-4" /></>
                )}
              </button>

              <div className="flex items-center justify-between text-xs pt-2">
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="text-slate-500 hover:text-slate-800"
                >
                  Change Email
                </button>
                <button
                  type="button"
                  disabled={countdown > 0 || loading}
                  onClick={handleRequestOtp}
                  className="text-blue-600 font-semibold hover:underline flex items-center gap-1 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                  {countdown > 0 ? `Resend Code (${countdown}s)` : 'Resend Code'}
                </button>
              </div>
            </form>
          )}

          {/* ── MODE: RESET PASSWORD WITH OTP ────────────────────────────────────────── */}
          {mode === 'reset-otp-verify' && (
            <form onSubmit={handlePasswordResetSubmit} className="flex flex-col gap-4">
              <div className="p-4 bg-blue-50/70 border border-blue-100 rounded-xl text-xs text-slate-700 leading-relaxed">
                <div className="flex items-center gap-2 font-semibold text-blue-900 mb-1">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  Password Reset Code
                </div>
                <p>
                  We sent a 6-digit reset code to <strong className="text-slate-900">{resetEmail}</strong>.
                </p>
                {otpDebugCode && (
                  <div className="mt-2 p-2 bg-white rounded border border-blue-200 font-mono text-[11px] text-blue-700 flex items-center justify-between">
                    <span>Debug Code: <strong>{otpDebugCode}</strong></span>
                    <button
                      type="button"
                      onClick={() => setOtp(otpDebugCode)}
                      className="text-[10px] text-blue-600 hover:underline font-sans font-medium"
                    >
                      Auto-fill
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Enter 6-Digit OTP</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full pl-9 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-base font-mono tracking-widest text-center text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
                    disabled={loading}
                    autoFocus
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
                    disabled={loading}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none p-1 rounded"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Confirm New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
                    disabled={loading}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none p-1 rounded"
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6 || password.length < 6 || confirmPassword.length < 6}
                className="w-full py-3 mt-2 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /><span>Resetting Password...</span></>
                ) : (
                  <><span>Reset Password</span><CheckCircle2 className="w-4 h-4" /></>
                )}
              </button>
            </form>
          )}

          {/* ── MODE: LOGIN FORM ────────────────────────────────────────── */}
          {mode === 'login' && (
            <form onSubmit={handlePasswordLogin} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
                    disabled={loading}
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => handleSwitchMode('forgot-password')}
                    className="text-xs text-blue-600 font-medium hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
                    disabled={loading}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-1"
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /><span>Signing in...</span></>
                ) : (
                  <><span>Sign In</span><ArrowRight className="w-4 h-4" /></>
                )}
              </button>

              <div className="relative my-2">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200"></div></div>
                <div className="relative flex justify-center text-[11px]"><span className="bg-white px-2 text-slate-400">or sign in with email OTP</span></div>
              </div>

              <button
                type="button"
                onClick={handleRequestOtp}
                disabled={loading || !email.trim()}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-2 border border-slate-200 disabled:opacity-50"
              >
                <Mail className="w-4 h-4 text-blue-600" />
                <span>Send One-Time Passcode (OTP)</span>
              </button>

              <div className="mt-4 text-center text-xs text-slate-600">
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => handleSwitchMode('register')}
                  className="text-blue-600 font-semibold hover:underline"
                >
                  Create account
                </button>
              </div>
            </form>
          )}

          {/* ── MODE: REGISTER FORM (Requests Email OTP) ─────────────────────── */}
          {mode === 'register' && (
            <form onSubmit={handleRequestOtp} className="flex flex-col gap-3.5">
              {isCustomer ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>
              ) : (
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
                      placeholder="Apex Apparel Studio"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
                    disabled={loading}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Create Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-9 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
                    disabled={loading}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full pl-9 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
                    disabled={loading}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-[11px] text-blue-800 leading-normal">
                <span className="font-semibold">Security Note:</span> An email verification code (OTP) will be sent to Mailpit before your account details are saved.
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-1"
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /><span>Sending Email OTP...</span></>
                ) : (
                  <><span>Send Verification Code</span><ArrowRight className="w-4 h-4" /></>
                )}
              </button>

              <div className="mt-2 text-center text-xs text-slate-600">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => handleSwitchMode('login')}
                  className="text-blue-600 font-semibold hover:underline"
                >
                  Sign in
                </button>
              </div>
            </form>
          )}

          {/* ── FORGOT PASSWORD / SENT CONFIRMATION ──────────────────────── */}
          {mode === 'forgot-password' && (
            <form onSubmit={handleForgotPassword} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
                    disabled={loading}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /><span>Sending...</span></>
                ) : (
                  <><span>Send Reset Link</span><ArrowRight className="w-4 h-4" /></>
                )}
              </button>
            </form>
          )}


        </div>
      </div>
    </div>
  );
};
