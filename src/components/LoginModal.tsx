import React, { useState } from 'react';
import {
  Lock, Mail, Shield, AlertCircle, CheckCircle2, Eye, EyeOff,
  ArrowRight, ArrowLeft, UserCheck, KeyRound, User as UserIcon
} from 'lucide-react';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  UserCredential
} from 'firebase/auth';
import { auth, googleProvider, firebaseProjectInfo } from '../services/firebase';
import { apiClient } from '../services/api';
import { User } from '../types';

interface LoginModalProps {
  onLoginSuccess: (user: User, token: string) => void;
}

type AuthStep = 'email' | 'register' | 'login';

export const LoginModal: React.FC<LoginModalProps> = ({ onLoginSuccess }) => {
  const isGitHubPages = typeof window !== 'undefined' && window.location.hostname.includes('github.io');

  const [step, setStep] = useState<AuthStep>('email');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailFieldReady, setEmailFieldReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const isValidEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

  const formatAuthError = (err: any, fallback: string): string => {
    if (err?.response?.data?.detail) return String(err.response.data.detail);
    const code = err?.code as string | undefined;
    switch (code) {
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        return 'Google sign-in was cancelled.';
      case 'auth/popup-blocked':
        return 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
      case 'auth/invalid-email':
        return 'Please enter a valid Email ID.';
      case 'auth/user-disabled':
        return 'This account has been disabled. Contact an administrator.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Incorrect email ID or password.';
      case 'auth/email-already-in-use':
        return 'This email ID is already registered. Please sign in instead.';
      case 'auth/weak-password':
        return 'Password is too weak. Please use at least 6 characters.';
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please wait a moment and try again.';
      case 'auth/operation-not-allowed':
        return 'This sign-in method is not enabled in Firebase Authentication.';
      default:
        return err?.message || fallback;
    }
  };

  const completeFirebaseAuth = async (userCredential: UserCredential) => {
    const idToken = await userCredential.user.getIdToken();
    const res = await apiClient.firebaseLogin(idToken);
    localStorage.setItem('veoma_token', res.access_token);
    localStorage.setItem('veoma_user', JSON.stringify(res.user));
    onLoginSuccess(res.user, res.access_token);
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const userCredential = await signInWithPopup(auth, googleProvider);
      await completeFirebaseAuth(userCredential);
    } catch (err: any) {
      setError(formatAuthError(err, 'Google sign-in failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleCheckEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Please enter your Email ID.');
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setError('Please enter a valid Email ID (e.g. name@gmail.com).');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await apiClient.checkEmailStatus(cleanEmail);
      setEmail(res.email || cleanEmail);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setStep(res.registered ? 'login' : 'register');
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Unable to verify email address. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!password || password.length < 6) {
      setError('Please create a password with at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please enter the same password twice.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      if (fullName.trim()) {
        await updateProfile(userCredential.user, { displayName: fullName.trim() }).catch(() => {});
      }
      await completeFirebaseAuth(userCredential);
    } catch (err: any) {
      setError(formatAuthError(err, 'Could not create account. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);
      await completeFirebaseAuth(userCredential);
    } catch (err: any) {
      setError(formatAuthError(err, 'Incorrect email ID or password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleChangeEmail = () => {
    setStep('email');
    setPassword('');
    setConfirmPassword('');
    setFullName('');
    setShowPassword(false);
    setError(null);
    setSuccessMsg(null);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Brand & Security Panel */}
        <div
          className="lg:col-span-5 p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden"
          style={{ background: 'linear-gradient(155deg, #051230 0%, #0f2d6b 60%, #071940 100%)' }}
        >
          <div className="relative z-10">
            <div className="flex items-center space-x-3 mb-8">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-white text-xl shadow-md border border-white/25"
                style={{ backgroundColor: '#0f2d6b', color: '#ffffff' }}
              >
                V
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-wide uppercase" style={{ color: '#ffffff' }}>
                  VEOMA LABS
                </h1>
                <p className="text-[11px] font-medium tracking-wider uppercase" style={{ color: '#b3c5e5' }}>
                  Business Management System
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-2xl font-bold leading-snug tracking-tight" style={{ color: '#ffffff' }}>
                Enterprise Operations &amp; Finance Portal
              </h2>
              <p className="text-xs leading-relaxed" style={{ color: '#d9e2f2' }}>
                Unified workspace for order tracking, GST billing, inventory control, and financial reporting.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-2 gap-2.5 text-[11px] font-medium" style={{ color: '#d9e2f2' }}>
              <div className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0"></span>
                <span style={{ color: '#d9e2f2' }}>3D Printing</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0"></span>
                <span style={{ color: '#d9e2f2' }}>3D Designing</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0"></span>
                <span style={{ color: '#d9e2f2' }}>3D Scanning</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0"></span>
                <span style={{ color: '#d9e2f2' }}>Training</span>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-8 pt-5 border-t border-white/15 flex items-center space-x-2 text-[11px]" style={{ color: '#b3c5e5' }}>
            <Shield size={14} className="flex-shrink-0" style={{ color: '#b3c5e5' }} />
            <span style={{ color: '#b3c5e5' }}>Veoma Labs Private Multi-User Workspace Security</span>
          </div>
        </div>

        {/* Right Authentication Panel */}
        <div className="lg:col-span-7 p-8 sm:p-10 bg-white flex flex-col justify-center">
          <div className="mb-6">
            <h3 className="text-xl font-bold text-slate-900 tracking-tight">
              {step === 'email' && 'Sign in to your workspace'}
              {step === 'register' && 'Create your workspace password'}
              {step === 'login' && 'Welcome back'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {step === 'email' && 'Enter your registered email ID or continue with Google.'}
              {step === 'register' && 'Set a secure password to activate your private workspace.'}
              {step === 'login' && 'Enter your password to access your dashboard.'}
            </p>
          </div>

          <div className="space-y-5">
            {isGitHubPages && (
              <div
                className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs space-y-1"
                style={{ color: '#065f46' }}
              >
                <div className="flex items-center space-x-1.5 font-bold" style={{ color: '#065f46' }}>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span style={{ color: '#065f46' }}>Firebase Cloud Active</span>
                </div>
                <p className="text-[11px] leading-normal" style={{ color: '#047857' }}>
                  Online mode connected to Firebase Firestore (<span className="font-mono font-medium">{firebaseProjectInfo.projectId}</span>).
                </p>
              </div>
            )}

            {successMsg && (
              <div
                className="p-3 bg-emerald-50 border border-emerald-300 rounded-lg text-xs flex items-start space-x-2"
                style={{ color: '#065f46' }}
              >
                <CheckCircle2 size={16} className="flex-shrink-0 mt-0.5" style={{ color: '#059669' }} />
                <span className="font-semibold leading-relaxed" style={{ color: '#065f46' }}>
                  {successMsg}
                </span>
              </div>
            )}

            {error && (
              <div
                className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-xs flex items-start space-x-2"
                style={{ color: '#be123c' }}
              >
                <AlertCircle size={16} className="flex-shrink-0 mt-0.5" style={{ color: '#e11d48' }} />
                <span className="font-semibold leading-relaxed" style={{ color: '#be123c' }}>
                  {error}
                </span>
              </div>
            )}

            {/* STEP 1: Enter Any Valid Email ID */}
            {step === 'email' && (
              <form onSubmit={handleCheckEmail} noValidate autoComplete="off" className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Work Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail size={16} />
                    </div>
                    <input
                      type="email"
                      name="veoma_account_email"
                      inputMode="email"
                      required
                      readOnly={!emailFieldReady}
                      onFocus={() => setEmailFieldReady(true)}
                      onMouseDown={() => setEmailFieldReady(true)}
                      autoComplete="off"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="name@company.com"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 focus:bg-white transition"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm shadow-sm transition disabled:opacity-50 cursor-pointer flex items-center justify-center space-x-2"
                >
                  <span>{loading ? 'Verifying Email...' : 'Continue'}</span>
                  {!loading && <ArrowRight size={16} />}
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200"></div>
                  <span className="flex-shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    or continue with
                  </span>
                  <div className="flex-grow border-t border-slate-200"></div>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-800 font-semibold rounded-lg text-sm border border-slate-300 shadow-2xs transition disabled:opacity-50 cursor-pointer flex items-center justify-center space-x-2.5"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>Sign in with Google</span>
                </button>

                <p className="text-[11px] text-center leading-relaxed pt-1" style={{ color: '#64748b' }}>
                  New users will be guided to create a password. Existing users will sign in directly.
                </p>
              </form>
            )}

            {/* STEP 2A: First-Time User -> Create New Password */}
            {step === 'register' && (
              <form onSubmit={handleCreatePassword} noValidate autoComplete="off" className="space-y-4">
                <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="flex items-center space-x-2 overflow-hidden">
                    <Mail size={14} className="text-blue-600 flex-shrink-0" />
                    <span className="text-xs font-semibold truncate" style={{ color: '#0f172a' }}>
                      {email}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleChangeEmail}
                    className="text-xs font-semibold flex items-center space-x-1 cursor-pointer ml-2 flex-shrink-0 hover:underline"
                    style={{ color: '#0f2d6b' }}
                  >
                    <ArrowLeft size={12} />
                    <span>Change</span>
                  </button>
                </div>

                <div
                  className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-xs flex items-center space-x-2"
                  style={{ color: '#071940' }}
                >
                  <KeyRound size={15} className="flex-shrink-0" style={{ color: '#0f2d6b' }} />
                  <span className="font-medium" style={{ color: '#071940' }}>
                    First-time email. Create a password to secure your workspace.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Full Name / Business Name (Optional)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <UserIcon size={16} />
                    </div>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your name or business name"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 focus:bg-white transition"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Create Password *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-xs font-medium flex items-center space-x-1 cursor-pointer"
                      style={{ color: '#0f2d6b' }}
                    >
                      {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                      <span>{showPassword ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock size={16} />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Minimum 6 characters"
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 focus:bg-white transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Confirm Password *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock size={16} />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Re-enter your password"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 focus:bg-white transition"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm shadow-sm transition disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Creating Account...' : 'Create Password & Continue'}
                </button>
              </form>
            )}

            {/* STEP 2B: Returning User -> Sign In with Email & Password */}
            {step === 'login' && (
              <form onSubmit={handleLogin} noValidate autoComplete="off" className="space-y-4">
                <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="flex items-center space-x-2 overflow-hidden">
                    <UserCheck size={14} className="text-emerald-600 flex-shrink-0" />
                    <span className="text-xs font-semibold truncate" style={{ color: '#0f172a' }}>
                      {email}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleChangeEmail}
                    className="text-xs font-semibold flex items-center space-x-1 cursor-pointer ml-2 flex-shrink-0 hover:underline"
                    style={{ color: '#0f2d6b' }}
                  >
                    <ArrowLeft size={12} />
                    <span>Change</span>
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-xs font-medium flex items-center space-x-1 transition cursor-pointer"
                      style={{ color: '#0f2d6b' }}
                    >
                      {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                      <span>{showPassword ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock size={16} />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="veoma_account_password"
                      required
                      autoFocus
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm shadow-sm transition disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Signing In...' : 'Sign In to Dashboard'}
                </button>

                <p className="text-[11px] text-center pt-1" style={{ color: '#64748b' }}>
                  Only your private workspace data will be loaded for this email ID.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
