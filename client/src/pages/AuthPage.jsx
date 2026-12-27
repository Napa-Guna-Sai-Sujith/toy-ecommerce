import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, LogIn, UserPlus } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner } from '../components/States';

export default function AuthPage() {
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';

  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'reset'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Reset password state
  const [resetCode, setResetCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const u = await login(email, password);
        navigate(redirectTo !== '/' ? redirectTo : u.role === 'admin' ? '/admin' : '/');
      } else if (mode === 'signup') {
        await signup({ name, email, phone, password });
        navigate(redirectTo);
      } else if (mode === 'reset') {
        if (!generatedCode && !resetCode) {
          const res = await apiRequest('/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email }),
          });
          setMessage(res.message);
          if (res.resetToken) {
            setGeneratedCode(res.resetToken);
            setResetCode(res.resetToken);
          }
        } else {
          const res = await apiRequest('/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({ token: resetCode, password: newPassword }),
          });
          setMessage(res.message);
          setMode('login');
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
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
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 text-xs font-extrabold dark:bg-slate-800">
          <button
            onClick={() => { setMode('login'); setError(''); setMessage(''); }}
            className={`rounded-xl py-2.5 ${mode === 'login' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-600'}`}
          >
            Login
          </button>
          <button
            onClick={() => { setMode('signup'); setError(''); setMessage(''); }}
            className={`rounded-xl py-2.5 ${mode === 'signup' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-600'}`}
          >
            Sign Up
          </button>
          <button
            onClick={() => { setMode('reset'); setError(''); setMessage(''); }}
            className={`rounded-xl py-2.5 ${mode === 'reset' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-600'}`}
          >
            Reset
          </button>
        </div>

        <h1 className="mt-6 font-display text-2xl font-bold text-slate-900 dark:text-white">
          {mode === 'login'
            ? 'Welcome Back!'
            : mode === 'signup'
            ? 'Create Parent Account'
            : 'Reset Password'}
        </h1>

        <div className="mt-3">
          <ErrorBanner message={error} />
          {message && (
            <div className="rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
              {message}
              {generatedCode && (
                <p className="mt-1">
                  Demo Reset Code: <span className="font-mono underline">{generatedCode}</span>
                </p>
              )}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="text-xs font-extrabold text-slate-600">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="text-xs font-extrabold text-slate-600">Phone (optional)</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>
            </>
          )}

          {(mode === 'login' || mode === 'signup' || (mode === 'reset' && !generatedCode)) && (
            <div>
              <label className="text-xs font-extrabold text-slate-600">Email Address</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
              />
            </div>
          )}

          {(mode === 'login' || mode === 'signup') && (
            <div>
              <label className="text-xs font-extrabold text-slate-600">Password</label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
              />
            </div>
          )}

          {mode === 'reset' && generatedCode && (
            <>
              <div>
                <label className="text-xs font-extrabold text-slate-600">Reset Code</label>
                <input
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="text-xs font-extrabold text-slate-600">New Password</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 py-3 text-sm font-extrabold text-white shadow-md shadow-orange-200 hover:bg-orange-600 disabled:opacity-60"
          >
            {mode === 'login' && <LogIn className="h-4 w-4" />}
            {mode === 'signup' && <UserPlus className="h-4 w-4" />}
            {mode === 'reset' && <KeyRound className="h-4 w-4" />}
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Log In'
              : mode === 'signup'
              ? 'Create Account'
              : generatedCode
              ? 'Update Password'
              : 'Get Reset Code'}
          </button>
        </form>

        {/* Demo test logins helper */}
        {mode === 'login' && (
          <div className="mt-6 rounded-2xl bg-amber-50 p-4 text-xs">
            <p className="font-extrabold text-amber-900">Quick Test Logins:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail('parent@wondertoy.in');
                  setPassword('Parent@123');
                }}
                className="rounded-lg bg-white px-2.5 py-1.5 font-bold text-slate-700 shadow-sm hover:bg-orange-100"
              >
                Fill Customer
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('admin@wondertoy.in');
                  setPassword('Admin@123');
                }}
                className="rounded-lg bg-white px-2.5 py-1.5 font-bold text-indigo-700 shadow-sm hover:bg-indigo-100"
              >
                Fill Admin
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
