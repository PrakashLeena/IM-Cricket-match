import { appUrl, site } from "../site";

/**
 * Branded, table-based HTML email (works in Gmail, Outlook, Apple Mail).
 * Customise colours/copy here. The logo comes from EMAIL_LOGO_URL or /logo.png on APP_URL,
 * always shown on a white tile.
 */
const BRAND = {
  primary: "#0B2C6B", // Stitch royal blue
  dark: "#081E4A", // Stitch navy footer
  accent: "#F5C518", // tournament gold
  muted: "#5E5E63",
  tint: "#EEF0FF",
};

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function logoUrl() {
  const custom = process.env.EMAIL_LOGO_URL?.trim();
  // The original logo.jpeg has a black background baked in; always use the transparent PNG instead.
  if (custom && !/logo\.jpe?g(\?|$)/i.test(custom)) return custom;
  return `${appUrl()}${site.logo}`;
}

export function layout(opts: { preheader: string; heading: string; body: string }) {
  const year = new Date().getFullYear();
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(opts.heading)}</title></head>
<body style="margin:0;padding:0;background:#eef2f6;font-family:Segoe UI,Helvetica,Arial,sans-serif;color:${BRAND.dark};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(opts.preheader)}</span>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef2f6;padding:24px 12px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(15,23,42,.08);">
    <tr><td style="background:${BRAND.dark};padding:28px 24px;text-align:center;">
      <table role="presentation" cellspacing="0" cellpadding="0" align="center" style="margin:0 auto 14px;"><tr><td style="background:#ffffff;border-radius:12px;padding:10px;">
        <img src="${logoUrl()}" alt="${esc(site.name)}" width="88" height="88" style="display:block;width:88px;height:88px;object-fit:contain;border:0;">
      </td></tr></table>
      <div style="color:#ffffff;font-size:20px;font-weight:700;letter-spacing:.3px;">${esc(site.name)}</div>
      <div style="height:4px;width:56px;background:${BRAND.accent};margin:12px auto 0;border-radius:4px;"></div>
    </td></tr>
    <tr><td style="padding:32px 28px 8px;">
      <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:${BRAND.dark};">${esc(opts.heading)}</h1>
      ${opts.body}
    </td></tr>
    <tr><td style="padding:24px 28px 28px;border-top:1px solid #e2e8f0;color:${BRAND.muted};font-size:12px;line-height:1.6;text-align:center;">
      ${esc(site.credits)} · <a href="${appUrl()}" style="color:${BRAND.primary};text-decoration:none;">${esc(appUrl().replace(/^https?:\/\//, ""))}</a><br>
      © ${year} ${esc(site.name)}. You received this email because this address was used to register a team.
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

export function otpEmail(params: { code: string; captainName?: string; purpose: "register" | "manage"; minutes: number }) {
  const intro =
    params.purpose === "register"
      ? "Use the code below to verify your email and complete your team registration."
      : "Use the code below to sign in and manage your registered team.";
  const body = `
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">Hi ${esc(params.captainName || "Captain")},</p>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;">${intro}</p>
    <div style="text-align:center;margin:0 0 20px;">
      <div style="display:inline-block;background:${BRAND.tint};border:2px dashed ${BRAND.primary};border-radius:12px;padding:16px 28px;font-size:34px;font-weight:800;letter-spacing:10px;color:${BRAND.primary};font-family:Consolas,Menlo,monospace;">${esc(params.code)}</div>
    </div>
    <p style="margin:0 0 8px;font-size:14px;color:${BRAND.muted};line-height:1.6;">This code expires in <b>${params.minutes} minutes</b>. Never share it with anyone — our organisers will never ask for it.</p>
    <p style="margin:0 0 16px;font-size:14px;color:${BRAND.muted};line-height:1.6;">Didn't request this? You can safely ignore this email.</p>`;
  return {
    subject: `${params.code} is your ${site.shortName} verification code`,
    html: layout({ preheader: `Your verification code is ${params.code}`, heading: "Verify your email", body }),
    text: `Your ${site.name} verification code is ${params.code}. It expires in ${params.minutes} minutes.`,
  };
}

export function registrationConfirmedEmail(params: {
  teamName: string;
  captainName: string;
  players: { name: string; role: string }[];
}) {
  const rows = params.players
    .map(
      (p, i) =>
        `<tr><td style="padding:8px 10px;border-bottom:1px solid #eef2f6;font-size:14px;color:${BRAND.muted};width:28px;">${i + 1}</td><td style="padding:8px 10px;border-bottom:1px solid #eef2f6;font-size:14px;">${esc(p.name)}</td><td style="padding:8px 10px;border-bottom:1px solid #eef2f6;font-size:13px;color:${BRAND.muted};text-align:right;">${esc(p.role)}</td></tr>`
    )
    .join("");
  const body = `
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">Hi ${esc(params.captainName)},</p>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;"><b>${esc(params.teamName)}</b> is registered for ${esc(site.name)}. The organisers will review your squad and publish fixtures soon.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;margin:0 0 24px;">
      <tr><td colspan="3" style="background:#f8fafc;padding:10px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:${BRAND.muted};">Squad · ${params.players.length} players</td></tr>
      ${rows}
    </table>
    <div style="text-align:center;margin:0 0 24px;">
      <a href="${appUrl()}/manage" style="display:inline-block;background:${BRAND.primary};color:#fff;text-decoration:none;font-weight:700;padding:12px 24px;border-radius:10px;font-size:15px;">Manage your team</a>
    </div>`;
  return {
    subject: `${params.teamName} is registered — ${site.shortName}`,
    html: layout({ preheader: `${params.teamName} registration confirmed`, heading: "Registration confirmed 🏏", body }),
    text: `${params.teamName} is registered for ${site.name}. Manage your team at ${appUrl()}/manage`,
  };
}
