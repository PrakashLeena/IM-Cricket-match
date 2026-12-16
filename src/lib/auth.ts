import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";
import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { HttpError } from "./http";

/* ------------------------------------------------------------------ */
/* Firebase ID token verification (no service account needed)          */
/* ------------------------------------------------------------------ */

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

export interface FirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

export async function verifyFirebaseToken(token: string): Promise<FirebaseUser> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new HttpError(500, "Firebase is not configured");
  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      algorithms: ["RS256"],
    });
    if (!payload.sub || !payload.email) throw new Error("missing claims");
    return {
      uid: payload.sub,
      email: String(payload.email).toLowerCase(),
      emailVerified: payload.email_verified === true,
      name: payload.name as string | undefined,
    };
  } catch {
    throw new HttpError(401, "Your session has expired. Please sign in again.");
  }
}

export const bearer = (req: Request) => {
  const h = req.headers.get("authorization") || "";
  return h.toLowerCase().startsWith("bearer ") ? h.slice(7).trim() : null;
};

export function adminEmails() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export async function requireAdmin(req: Request): Promise<FirebaseUser> {
  const token = bearer(req);
  if (!token) throw new HttpError(401, "Sign in required");
  const user = await verifyFirebaseToken(token);
  // Email/password users must verify their email; Google accounts are always verified.
  if (!user.emailVerified || !adminEmails().includes(user.email)) throw new HttpError(403, "This account is not an admin");
  return user;
}

/* ------------------------------------------------------------------ */
/* Captain "manage" sessions issued after email OTP                    */
/* ------------------------------------------------------------------ */

function secretKey() {
  const s = process.env.SESSION_SECRET || process.env.ADMIN_MCP_SECRET;
  if (!s || s.length < 16) throw new HttpError(500, "SESSION_SECRET must be set (16+ chars)");
  return s;
}

export async function signManageToken(email: string) {
  return new SignJWT({ email, scope: "manage" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(new TextEncoder().encode(secretKey()));
}

/**
 * Resolves the caller's verified email for team management. Accepts either an OTP
 * manage token or a Firebase ID token (captain signed in with Google). Admins get `isAdmin`.
 */
export async function requireCaptainOrAdmin(req: Request): Promise<{ email: string; isAdmin: boolean }> {
  const token = bearer(req);
  if (!token) throw new HttpError(401, "Verify your email or sign in first");
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secretKey()), { algorithms: ["HS256"] });
    if (payload.scope === "manage" && typeof payload.email === "string") return { email: payload.email, isAdmin: false };
  } catch {
    /* not a manage token — try Firebase */
  }
  const user = await verifyFirebaseToken(token);
  if (!user.emailVerified) throw new HttpError(403, "Please verify your email address first");
  return { email: user.email, isAdmin: adminEmails().includes(user.email) };
}

/* ------------------------------------------------------------------ */
/* OTP helpers                                                         */
/* ------------------------------------------------------------------ */

export const generateOtp = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

export const hashOtp = (email: string, code: string) =>
  createHmac("sha256", secretKey()).update(`${email.toLowerCase()}:${code}`).digest("hex");

export function otpMatches(hash: string, email: string, code: string) {
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(hashOtp(email, code), "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Constant-time compare for the MCP bearer secret. */
export function secretMatches(given: string | null, expected: string | undefined) {
  if (!given || !expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
