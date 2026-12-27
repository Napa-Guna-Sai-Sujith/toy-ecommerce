import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, LogIn, MailCheck, UserPlus } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner } from '../components/States';

const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
const API_BASE = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

export default function AuthPage() {
  const { login, completeOAuthLogin } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';

  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'reset'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Email verification & Reset password state
  const [needsVerifyEmail, setNeedsVerifyEmail] = useState('');
  const [pollToken, setPollToken] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const oauthToken = searchParams.get('token');
    const oauthError = searchParams.get('error');
    const verifyToken = searchParams.get('verify');
    const resetParam = searchParams.get('reset');

    if (oauthError) {
      setError(oauthError);
      return;
    }

    if (oauthToken) {
      setLoading(true);
      completeOAuthLogin(oauthToken)
        .then((u) => {
          navigate(redirectTo !== '/' ? redirectTo : u.role === 'admin' ? '/admin' : '/', {
            replace: true,
          });
        })
        .catch((err) => {
          setError(err.message || 'Google sign-in failed');
          setLoading(false);
        });
      return;
    }

    if (verifyToken) {
      setLoading(true);
      setError('');
      apiRequest(`/auth/verify-email?token=${encodeURIComponent(verifyToken)}`)
        .then(async (res) => {
          setMessage(res.message);
          if (res.token) {
            const u = await completeOAuthLogin(res.token);
            navigate(redirectTo !== '/' ? redirectTo : u.role === 'admin' ? '/admin' : '/', {
              replace: true,
            });
          }
        })
        .catch((err) => {
          setError(err.message || 'Verification link is invalid or expired.');
          setLoading(false);
        });
      return;
    }

    if (resetParam) {
      setMode('reset');
      setResetToken(resetParam);
      setMessage('Enter your new password below to complete your reset.');
    }
  }, [searchParams]);

  // Automatically log in & enter website as soon as user clicks email verification link
  useEffect(() => {
    if (!pollToken) return;
    const timer = setInterval(async () => {
      try {
        const res = await apiRequest(
          `/auth/verification-status?pollToken=${encodeURIComponent(pollToken)}`
        );
        if (res.verified && res.token) {
          clearInterval(timer);
          const u = await completeOAuthLogin(res.token);
          navigate(redirectTo !== '/' ? redirectTo : u.role === 'admin' ? '/admin' : '/', {
            replace: true,
          });
        }
      } catch {
        // ignore transient polling error
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [pollToken]);

  const handleResendVerification = async () => {
    if (!needsVerifyEmail) return;
    setError('');
    setMessage('');
    setPreviewUrl('');
    setLoading(true);
    try {
      const res = await apiRequest('/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email: needsVerifyEmail }),
      });
      setMessage(res.message);
      if (res.pollToken) setPollToken(res.pollToken);
      if (res.previewUrl) setPreviewUrl(res.previewUrl);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setPreviewUrl('');
    setNeedsVerifyEmail('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const u = await login(email, password);
        navigate(redirectTo !== '/' ? redirectTo : u.role === 'admin' ? '/admin' : '/');
      } else if (mode === 'signup') {
        const res = await apiRequest('/auth/signup', {
          method: 'POST',
          body: JSON.stringify({ name, email, phone, password }),
        });
        if (res.pollToken) sessionStorage.setItem('wt_poll_token', res.pollToken);
        if (res.previewUrl) sessionStorage.setItem('wt_verify_preview', res.previewUrl);
        else sessionStorage.removeItem('wt_verify_preview');
        navigate(
          `/verify-email?email=${encodeURIComponent(email)}&redirect=${encodeURIComponent(redirectTo)}`
        );
        return;
      } else if (mode === 'reset') {
        if (!resetToken) {
          const res = await apiRequest('/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email }),
          });
          setMessage(res.message);
          if (res.previewUrl) setPreviewUrl(res.previewUrl);
        } else {
          const res = await apiRequest('/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({ token: resetToken, password: newPassword }),
          });
          setMessage(res.message);
          setResetToken('');
          setNewPassword('');
          setMode('login');
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
      if (err.status === 403 && email) {
        setNeedsVerifyEmail(email);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-lg dark:border-slate-800 dark:bg-slate-900">
        {redirectTo === '/checkout' && (
          <div className="mb-4 rounded-2xl bg-amber-50 px-4 py-2.5 text-xs font-extrabold text-amber-900 dark:bg-amber-500/15 dark:text-amber-300">
            Please sign in or create an account to continue to checkout.
          </div>
        )}

        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 text-xs font-extrabold dark:bg-slate-800">
          <button
            onClick={() => {
              setMode('login');
              setError('');
              setMessage('');
              setPreviewUrl('');
              setResetToken('');
            }}
            className={`rounded-xl py-2.5 ${
              mode === 'login' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Login
          </button>
          <button
            onClick={() => {
              setMode('signup');
              setError('');
              setMessage('');
              setPreviewUrl('');
              setResetToken('');
            }}
            className={`rounded-xl py-2.5 ${
              mode === 'signup' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Sign Up
          </button>
        </div>

        <h1 className="mt-6 font-display text-2xl font-bold text-slate-900 dark:text-white">
          {mode === 'login'
            ? 'Welcome Back!'
            : mode === 'signup'
            ? 'Create Parent Account'
            : resetToken
            ? 'Set New Password'
            : 'Forgot Password'}
        </h1>

        <div className="mt-3 space-y-2">
          <ErrorBanner message={error} />
          {needsVerifyEmail && (
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-orange-600 hover:underline"
            >
              <MailCheck className="h-4 w-4" /> Resend verification link to {needsVerifyEmail}
            </button>
          )}
          {message && (
            <div className="rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
              <p>{message}</p>
              {previewUrl && (
                <a
                  href={previewUrl}
                  className="mt-2 inline-block break-all rounded-lg bg-emerald-600 px-3 py-1.5 text-white hover:bg-emerald-700"
                >
                  Open Link Now
                </a>
              )}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="text-xs font-extrabold text-slate-600 dark:text-slate-300">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-extrabold text-slate-600 dark:text-slate-300">Phone (optional)</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </>
          )}

          {(mode === 'login' || mode === 'signup' || (mode === 'reset' && !resetToken)) && (
            <div>
              <label className="text-xs font-extrabold text-slate-600 dark:text-slate-300">Email Address</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          )}

          {(mode === 'login' || mode === 'signup') && (
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold text-slate-600 dark:text-slate-300">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setError('');
                      setMessage('');
                      setPreviewUrl('');
                      setResetToken('');
                    }}
                    className="text-xs font-extrabold text-orange-600 hover:underline dark:text-orange-400"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          )}

          {mode === 'reset' && resetToken && (
            <div>
              <label className="text-xs font-extrabold text-slate-600 dark:text-slate-300">New Password</label>
              <input
                required
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 py-3 text-sm font-extrabold text-white shadow-md shadow-orange-200 hover:bg-orange-600 disabled:opacity-60 dark:shadow-none"
          >
            {mode === 'login' && <LogIn className="h-4 w-4" />}
            {mode === 'signup' && <UserPlus className="h-4 w-4" />}
            {mode === 'reset' && <KeyRound className="h-4 w-4" />}
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Log In'
              : mode === 'signup'
              ? 'Sign Up & Send Verify Link'
              : resetToken
              ? 'Update Password'
              : 'Send Reset Link'}
          </button>
        </form>

        {/* Google OAuth 2.0 on both Login and Sign Up */}
        {(mode === 'login' || mode === 'signup') && (
          <div className="mt-5">
            <div className="relative my-4 flex items-center">
              <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
              <span className="mx-3 text-xs font-bold text-slate-400">OR</span>
              <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
            </div>

            <a
              href={`${API_BASE}/auth/google?redirect=${encodeURIComponent(redirectTo)}`}
              className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white py-2.5 text-sm font-extrabold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
