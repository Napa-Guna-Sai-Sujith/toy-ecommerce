import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, Mail, RefreshCw, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { completeOAuthLogin } = useAuth();

  const token = searchParams.get('token');
  const emailParam = searchParams.get('email') || '';
  const redirectTo = searchParams.get('redirect') || '/';

  const [verifying, setVerifying] = useState(Boolean(token));
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [previewUrl, setPreviewUrl] = useState(() => sessionStorage.getItem('wt_verify_preview') || '');
  const [pollToken, setPollToken] = useState(() => sessionStorage.getItem('wt_poll_token') || '');
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Verify token immediately when ?token=... is present
  useEffect(() => {
    if (!token) return;
    let active = true;
    setVerifying(true);
    setError('');

    apiRequest(`/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (!active) return;
        setVerified(true);
        setVerifying(false);
        sessionStorage.removeItem('wt_verify_preview');
        sessionStorage.removeItem('wt_poll_token');
        if (res.token) {
          const u = await completeOAuthLogin(res.token);
          setTimeout(() => {
            navigate(redirectTo !== '/' ? redirectTo : u.role === 'admin' ? '/admin' : '/', {
              replace: true,
            });
          }, 1200);
        }
      })
      .catch((err) => {
        if (!active) return;
        setVerifying(false);
        setError(err.message || 'Verification link is invalid or has expired.');
      });

    return () => {
      active = false;
    };
  }, [token]);

  // Auto-login polling when waiting on /verify-email
  useEffect(() => {
    if (token || !pollToken || verified) return;
    const timer = setInterval(async () => {
      try {
        const res = await apiRequest(
          `/auth/verification-status?pollToken=${encodeURIComponent(pollToken)}`
        );
        if (res.verified && res.token) {
          clearInterval(timer);
          setVerified(true);
          sessionStorage.removeItem('wt_verify_preview');
          sessionStorage.removeItem('wt_poll_token');
          const u = await completeOAuthLogin(res.token);
          setTimeout(() => {
            navigate(redirectTo !== '/' ? redirectTo : u.role === 'admin' ? '/admin' : '/', {
              replace: true,
            });
          }, 1000);
        }
      } catch {
        // ignore transient poll errors
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [token, pollToken, verified]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleResend = async () => {
    if (!emailParam) return;
    setResending(true);
    setError('');
    setMessage('');
    try {
      const res = await apiRequest('/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email: emailParam }),
      });
      setMessage(res.message);
      setCooldown(60);
      if (res.pollToken) {
        setPollToken(res.pollToken);
        sessionStorage.setItem('wt_poll_token', res.pollToken);
      }
      if (res.previewUrl) {
        setPreviewUrl(res.previewUrl);
        sessionStorage.setItem('wt_verify_preview', res.previewUrl);
      }
    } catch (err) {
      setError(err.message || 'Could not resend verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg dark:border-slate-800 dark:bg-slate-900">
        {verifying ? (
          <>
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-orange-500" />
            <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
              Verifying Your Email...
            </h1>
            <p className="mt-2 text-sm text-slate-500">Please wait a moment.</p>
          </>
        ) : verified ? (
          <>
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
            <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
              Email Verified Successfully!
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Redirecting you to WonderToy...
            </p>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400">
              {error ? <ShieldAlert className="h-7 w-7" /> : <Mail className="h-7 w-7" />}
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
              Verify Your Email Address
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {emailParam ? (
                <>
                  We sent a verification link to{' '}
                  <span className="font-extrabold text-slate-900 dark:text-white">{emailParam}</span>.
                  Click the link in your inbox to automatically access the website.
                </>
              ) : (
                'Click the verification link sent to your email to continue.'
              )}
            </p>

            {error && (
              <div className="mt-4 rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                {error}
              </div>
            )}
            {message && (
              <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                {message}
              </div>
            )}
            {previewUrl && (
              <div className="mt-4 rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-900 dark:bg-amber-500/15 dark:text-amber-300">
                <p>Server SMTP is blocked on this host — click below to verify directly:</p>
                <a
                  href={previewUrl}
                  className="mt-2 inline-block rounded-lg bg-orange-500 px-4 py-2 font-extrabold text-white hover:bg-orange-600"
                >
                  Verify Email Now
                </a>
              </div>
            )}

            {emailParam && (
              <button
                onClick={handleResend}
                disabled={resending || cooldown > 0}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 py-3 text-sm font-extrabold text-white shadow-md hover:bg-orange-600 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${resending ? 'animate-spin' : ''}`} />
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Verification Email'}
              </button>
            )}

            <Link
              to="/auth"
              className="mt-4 inline-block text-xs font-bold text-slate-500 hover:text-orange-600"
            >
              Back to Login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
