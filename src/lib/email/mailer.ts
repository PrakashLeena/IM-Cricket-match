import nodemailer, { type Transporter } from "nodemailer";
import { site } from "../site";

const g = globalThis as unknown as { __mailer?: Transporter };

function transporter() {
  if (g.__mailer) return g.__mailer;
  const host = process.env.SMTP_HOST;
  if (!host) throw new Error("SMTP_HOST is not configured");
  const port = Number(process.env.SMTP_PORT || 465);
  g.__mailer = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    pool: false, // serverless: one-shot connections
  });
  return g.__mailer;
}

export async function sendMail(to: string, mail: { subject: string; html: string; text: string }) {
  const from = process.env.SMTP_FROM || `"${site.name}" <${process.env.SMTP_USER}>`;
  if (process.env.EMAIL_DEV_LOG === "true") {
    console.log(`[email:dev] to=${to} subject=${mail.subject}\n${mail.text}`);
    return;
  }
  await transporter().sendMail({ from, to, subject: mail.subject, html: mail.html, text: mail.text });
}
