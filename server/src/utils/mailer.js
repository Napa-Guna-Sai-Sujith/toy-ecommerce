import nodemailer from 'nodemailer';

let cachedTransporter = null;

export function isSmtpConfigured() {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!user || !pass) return null;

  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST?.trim() || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    pool: true,
    maxConnections: 3,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    auth: { user, pass },
  });
  return cachedTransporter;
}

export async function sendMail({ to, subject, html, text }) {
  const transporter = getTransporter();
  if (!transporter) {
    console.log(`[MAILER - SMTP not configured] To: ${to} | Subject: ${subject}\n${text}`);
    return { sent: false };
  }

  const from = process.env.SMTP_FROM?.trim() || `"WonderToy Store" <${process.env.SMTP_USER}>`;
  await transporter.sendMail({ from, to, subject, html, text });
  return { sent: true };
}

export async function sendVerificationEmail(to, name, verifyUrl) {
  return sendMail({
    to,
    subject: 'Verify your WonderToy email address',
    text: `Hi ${name},\n\nClick this link to verify your WonderToy account:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #fed7aa;border-radius:16px;">
        <h2 style="color:#f97316;margin-top:0;">Welcome to WonderToy, ${name}!</h2>
        <p style="color:#334155;font-size:15px;">Please verify your email address by clicking the button below:</p>
        <p style="margin:24px 0;">
          <a href="${verifyUrl}" style="background:#f97316;color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:bold;display:inline-block;">
            Verify Email Address
          </a>
        </p>
        <p style="color:#64748b;font-size:12px;">Or copy this link: ${verifyUrl}</p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(to, name, resetUrl) {
  return sendMail({
    to,
    subject: 'Reset your WonderToy password',
    text: `Hi ${name},\n\nClick this link to reset your WonderToy password:\n${resetUrl}\n\nThis link expires in 15 minutes.`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #fed7aa;border-radius:16px;">
        <h2 style="color:#f97316;margin-top:0;">Reset Your Password</h2>
        <p style="color:#334155;font-size:15px;">Hi ${name}, click the button below to choose a new password (valid for 15 minutes):</p>
        <p style="margin:24px 0;">
          <a href="${resetUrl}" style="background:#f97316;color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:bold;display:inline-block;">
            Reset Password
          </a>
        </p>
        <p style="color:#64748b;font-size:12px;">Or copy this link: ${resetUrl}</p>
      </div>
    `,
  });
}
