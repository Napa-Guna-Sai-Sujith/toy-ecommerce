import crypto from 'crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { isSmtpConfigured, sendPasswordResetEmail, sendVerificationEmail } from '../utils/mailer.js';

const router = express.Router();

function getJwtSecret() {
  return process.env.JWT_SECRET || 'wondertoy_dev_jwt_secret_2026_change_in_prod';
}

function signPollToken(email) {
  return jwt.sign({ purpose: 'verify-poll', email }, getJwtSecret(), { expiresIn: '30m' });
}

const ADMIN_EMAILS = new Set(['admin@wondertoy.in', 'napagunasaisujith@gmail.com']);

function getClientBaseUrl(req) {
  const origin = req?.headers?.origin;
  if (origin && /^https?:\/\//i.test(origin)) {
    return origin.replace(/\/+$/, '');
  }
  return (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim()
    .replace(/\/+$/, '');
}

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const forgotSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
});

const resetSchema = z.object({
  token: z.string().trim().min(6, 'Reset token is required'),
  password: z.string().min(6, 'New password must be at least 6 characters').max(100),
});

router.post('/signup', async (req, res, next) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { name, email, password, phone } = parsed.data;

    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const role = ADMIN_EMAILS.has(email) ? 'admin' : 'customer';
    const verificationToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const { rows } = await query(
      `INSERT INTO users (
        name, email, password_hash, role, phone, email_verified,
        verification_token, verification_token_expires
      ) VALUES ($1, $2, $3, $4, $5, FALSE, $6, $7)
      RETURNING id, name, email, role, phone, email_verified, created_at`,
      [name, email, passwordHash, role, phone || null, verificationToken, expiresAt]
    );

    const verifyUrl = `${getClientBaseUrl(req)}/auth?verify=${encodeURIComponent(verificationToken)}`;
    const smtpReady = isSmtpConfigured();
    if (smtpReady) {
      sendVerificationEmail(email, name, verifyUrl).catch((err) =>
        console.error('Background verification email failed:', err)
      );
    }

    return res.status(201).json({
      needsVerification: true,
      pollToken: signPollToken(email),
      user: rows[0],
      message: smtpReady
        ? 'Account created! Please check your email and click the verification link to log in.'
        : 'Account created! SMTP is not configured yet—use the verification link below to verify your email.',
      ...(smtpReady ? {} : { previewUrl: verifyUrl }),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { email, password } = parsed.data;

    const { rows } = await query(
      'SELECT id, name, email, password_hash, role, phone, email_verified FROM users WHERE email = $1',
      [email]
    );
    const userRow = rows[0];
    if (!userRow) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    if (!userRow.password_hash) {
      return res.status(401).json({
        error: 'This account uses Google Sign-In. Please click "Continue with Google".',
      });
    }

    const match = await bcrypt.compare(password, userRow.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!userRow.email_verified) {
      return res.status(403).json({
        error: 'Please verify your email address using the link sent to your inbox before logging in.',
        needsVerification: true,
        email: userRow.email,
      });
    }

    await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [userRow.id]);

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      role: userRow.role,
      phone: userRow.phone,
    };
    const token = signToken(user);
    return res.json({ user, token });
  } catch (err) {
    return next(err);
  }
});

router.post('/resend-verification', async (req, res, next) => {
  try {
    const parsed = forgotSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { email } = parsed.data;
    const { rows } = await query(
      'SELECT id, name, email_verified FROM users WHERE email = $1',
      [email]
    );
    if (!rows[0] || rows[0].email_verified) {
      return res.json({ message: 'If your account needs verification, a new link has been sent.' });
    }

    const verificationToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    await query(
      `UPDATE users SET verification_token = $1, verification_token_expires = $2 WHERE id = $3`,
      [verificationToken, expiresAt, rows[0].id]
    );

    const verifyUrl = `${getClientBaseUrl(req)}/auth?verify=${encodeURIComponent(verificationToken)}`;
    const smtpReady = isSmtpConfigured();
    if (smtpReady) {
      sendVerificationEmail(email, rows[0].name, verifyUrl).catch((err) =>
        console.error('Background resend verification email failed:', err)
      );
    }

    return res.json({
      pollToken: signPollToken(email),
      message: smtpReady
        ? 'Verification link sent! Please check your email.'
        : 'SMTP is not configured yet—use the verification link below.',
      ...(smtpReady ? {} : { previewUrl: verifyUrl }),
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/verification-status', async (req, res, next) => {
  try {
    const pollToken = String(req.query.pollToken || '').trim();
    if (!pollToken) {
      return res.status(400).json({ error: 'Missing pollToken' });
    }
    let payload;
    try {
      payload = jwt.verify(pollToken, getJwtSecret());
    } catch {
      return res.status(401).json({ error: 'Expired poll token' });
    }
    if (payload.purpose !== 'verify-poll' || !payload.email) {
      return res.status(401).json({ error: 'Invalid poll token' });
    }

    const { rows } = await query(
      'SELECT id, name, email, role, phone, email_verified FROM users WHERE email = $1',
      [payload.email]
    );
    if (!rows[0] || !rows[0].email_verified) {
      return res.json({ verified: false });
    }

    const user = {
      id: rows[0].id,
      name: rows[0].name,
      email: rows[0].email,
      role: rows[0].role,
      phone: rows[0].phone,
    };
    return res.json({ verified: true, user, token: signToken(user) });
  } catch (err) {
    return next(err);
  }
});

router.get('/verify-email', async (req, res, next) => {
  try {
    const token = String(req.query.token || '').trim();
    if (!token) {
      return res.status(400).json({ error: 'Verification token is required' });
    }

    const { rows } = await query(
      `SELECT id, name, email, role, phone
       FROM users
       WHERE verification_token = $1 AND verification_token_expires > NOW()`,
      [token]
    );
    if (!rows[0]) {
      return res.status(400).json({ error: 'Invalid or expired verification link' });
    }

    await query(
      `UPDATE users
       SET email_verified = TRUE, verification_token = NULL, verification_token_expires = NULL, last_login_at = NOW()
       WHERE id = $1`,
      [rows[0].id]
    );

    const jwtToken = signToken(rows[0]);
    return res.json({
      message: 'Email verified successfully! You are now logged in.',
      user: rows[0],
      token: jwtToken,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (_req, res) => {
  res.json({ ok: true, message: 'Logged out successfully' });
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, name, email, role, phone, auth_provider, avatar_url, email_verified, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );
    if (!rows[0]) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user: rows[0] });
  } catch (err) {
    return next(err);
  }
});

// Shared helper to store/update Google OAuth 2.0 verified user in Neon PostgreSQL
async function upsertGoogleUser({ googleId, email, name, avatarUrl, emailVerified }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const isAdminEmail = ADMIN_EMAILS.has(normalizedEmail);

  const { rows: existing } = await query(
    `SELECT id, name, email, role, phone, auth_provider, avatar_url, email_verified
     FROM users WHERE google_id = $1 OR email = $2`,
    [googleId, normalizedEmail]
  );

  if (existing[0]) {
    const { rows: updated } = await query(
      `UPDATE users
       SET google_id = COALESCE(google_id, $1),
           auth_provider = CASE WHEN password_hash IS NULL THEN 'google' ELSE auth_provider END,
           avatar_url = COALESCE($2, avatar_url),
           email_verified = ($3 OR email_verified),
           role = CASE WHEN $4 THEN 'admin' ELSE role END,
           last_login_at = NOW()
       WHERE id = $5
       RETURNING id, name, email, role, phone, auth_provider, avatar_url, email_verified`,
      [googleId, avatarUrl || null, Boolean(emailVerified), isAdminEmail, existing[0].id]
    );
    return updated[0];
  }

  const { rows: inserted } = await query(
    `INSERT INTO users (name, email, google_id, auth_provider, avatar_url, email_verified, role, last_login_at)
     VALUES ($1, $2, $3, 'google', $4, $5, $6, NOW())
     RETURNING id, name, email, role, phone, auth_provider, avatar_url, email_verified`,
    [
      name || normalizedEmail.split('@')[0],
      normalizedEmail,
      googleId,
      avatarUrl || null,
      Boolean(emailVerified),
      isAdminEmail ? 'admin' : 'customer',
    ]
  );
  return inserted[0];
}

// Google OAuth 2.0 Method 1: Authorization Code Redirect Flow
router.get('/google', (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const callbackUrl =
    process.env.GOOGLE_CALLBACK_URL || `${req.protocol}://${req.get('host')}/api/auth/google/callback`;
  const redirect = typeof req.query.redirect === 'string' ? req.query.redirect : '/';

  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    const clientUrl = getClientBaseUrl(req);
    return res.redirect(
      `${clientUrl}/auth?error=${encodeURIComponent(
        'Google OAuth 2.0 is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to server/.env.'
      )}`
    );
  }

  const state = Buffer.from(JSON.stringify({ redirect })).toString('base64url');
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'select_account',
    state,
  });

  return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

router.get('/google/callback', async (req, res) => {
  const clientUrl = getClientBaseUrl(req);
  const { code, error: oauthError, state } = req.query;

  let redirectPath = '/';
  if (typeof state === 'string') {
    try {
      const parsedState = JSON.parse(Buffer.from(state, 'base64url').toString('utf8'));
      if (parsedState.redirect) redirectPath = parsedState.redirect;
    } catch {
      // ignore malformed state
    }
  }

  if (oauthError || !code) {
    return res.redirect(
      `${clientUrl}/auth?error=${encodeURIComponent(String(oauthError || 'Google sign-in cancelled'))}`
    );
  }

  try {
    const callbackUrl =
      process.env.GOOGLE_CALLBACK_URL || `${req.protocol}://${req.get('host')}/api/auth/google/callback`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: callbackUrl,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || 'Failed to exchange Google OAuth code');
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileRes.json();
    if (!profileRes.ok || !profile.sub || !profile.email) {
      throw new Error('Failed to fetch verified Google profile');
    }

    const user = await upsertGoogleUser({
      googleId: profile.sub,
      email: profile.email,
      name: profile.name,
      avatarUrl: profile.picture,
      emailVerified: profile.email_verified,
    });

    const jwtToken = signToken(user);
    return res.redirect(
      `${clientUrl}/auth?token=${encodeURIComponent(jwtToken)}&redirect=${encodeURIComponent(redirectPath)}`
    );
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    return res.redirect(
      `${clientUrl}/auth?error=${encodeURIComponent(err.message || 'Google sign-in failed')}`
    );
  }
});

// Google OAuth 2.0 Method 2: ID Token Verification
router.post('/google/token', async (req, res, next) => {
  try {
    const idToken = req.body?.idToken || req.body?.credential;
    if (!idToken) {
      return res.status(400).json({ error: 'Missing Google ID token' });
    }
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(503).json({ error: 'GOOGLE_CLIENT_ID is not configured on the server' });
    }

    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
    );
    const payload = await verifyRes.json();
    if (!verifyRes.ok || payload.aud !== clientId) {
      return res.status(401).json({ error: 'Invalid Google ID token' });
    }

    const user = await upsertGoogleUser({
      googleId: payload.sub,
      email: payload.email,
      name: payload.name,
      avatarUrl: payload.picture,
      emailVerified: payload.email_verified === 'true' || payload.email_verified === true,
    });

    const token = signToken(user);
    return res.json({ user, token });
  } catch (err) {
    return next(err);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const parsed = forgotSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { email } = parsed.data;
    const { rows } = await query('SELECT id, name FROM users WHERE email = $1', [email]);

    if (!rows[0]) {
      return res.json({
        message: 'If an account exists for this email, a password reset link has been sent.',
      });
    }

    const resetToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    await query(
      'UPDATE users SET reset_token = $1, reset_token_expires = $2 WHERE id = $3',
      [resetToken, expiresAt, rows[0].id]
    );

    const resetUrl = `${getClientBaseUrl(req)}/auth?reset=${encodeURIComponent(resetToken)}`;
    const smtpReady = isSmtpConfigured();
    if (smtpReady) {
      sendPasswordResetEmail(email, rows[0].name, resetUrl).catch((err) =>
        console.error('Background password reset email failed:', err)
      );
    }

    return res.json({
      message: smtpReady
        ? 'Password reset link sent! Please check your email inbox.'
        : 'SMTP is not configured yet—use the reset link below to reset your password.',
      ...(smtpReady ? {} : { previewUrl: resetUrl }),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const parsed = resetSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { token, password } = parsed.data;

    const { rows } = await query(
      `SELECT id FROM users
       WHERE reset_token = $1 AND reset_token_expires > NOW()`,
      [token.trim()]
    );
    if (!rows[0]) {
      return res.status(400).json({ error: 'Invalid or expired reset link' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await query(
      `UPDATE users
       SET password_hash = $1, email_verified = TRUE, reset_token = NULL, reset_token_expires = NULL
       WHERE id = $2`,
      [passwordHash, rows[0].id]
    );

    return res.json({ message: 'Password updated successfully. You can now log in.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
