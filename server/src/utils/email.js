import nodemailer from 'nodemailer';
import env from '../config/env.js';
import { logger } from '../config/logger.js';

let cachedTransporter = null;
const sentMailLog = [];

function getTransporter() {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  if (env.EMAIL_TRANSPORT === 'smtp' && env.SMTP_HOST) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: env.SMTP_USER
        ? {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
          }
        : undefined,
    });
  } else {
    // Clean integration boundary when external SMTP credentials are unavailable
    cachedTransporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }

  return cachedTransporter;
}

export async function sendEmail({ to, subject, text, html }) {
  const transporter = getTransporter();
  const info = await transporter.sendMail({
    from: env.EMAIL_FROM,
    to,
    subject,
    text,
    html,
  });

  if (env.EMAIL_TRANSPORT !== 'smtp' || !env.SMTP_HOST) {
    const entry = { to, subject, text, sentAt: new Date().toISOString() };
    sentMailLog.push(entry);
    if (sentMailLog.length > 50) {
      sentMailLog.shift();
    }
    if (!env.isTest && !env.isProd) {
      logger.info({ to, subject, previewText: text }, 'Email queued via console transport');
    }
  }

  return info;
}

export function getRecordedEmails() {
  return [...sentMailLog];
}

export function clearRecordedEmails() {
  sentMailLog.length = 0;
}
