import type { SessionOptions } from 'iron-session';
import { DEVICE_TOKEN_TTL_MS } from '@/lib/device-trust';

export const ADMIN_COOKIE_NAME = 'sbs_admin_session';
export const CUSTOMER_COOKIE_NAME = 'sbs_customer_session';
export const STUDENT_COOKIE_NAME = 'sbs_student_session';
export const SERANGAN_COOKIE_NAME = 'sbs_serangan_session';
export const RESET_TOKEN_TTL_MS = 1000 * 60 * 60; // 1 hour
export const MAGIC_LINK_TOKEN_TTL_MS = 1000 * 60 * 30; // 30 minutes

/** "Remember this device" cookies — deliberately plain (not iron-session). The value is a
 * single high-entropy bearer token verified server-side against a hashed copy in device_tokens
 * (see lib/device-trust.ts), so it needs secure transport, not encryption-at-rest-in-cookie: the
 * token itself proves nothing on its own without the matching DB row. */
export const CUSTOMER_DEVICE_COOKIE_NAME = 'sbs_customer_device';
export const STUDENT_DEVICE_COOKIE_NAME = 'sbs_student_device';
export const ADMIN_DEVICE_COOKIE_NAME = 'sbs_admin_device';

export function deviceCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: Math.floor(DEVICE_TOKEN_TTL_MS / 1000),
  };
}

export type StaffRole = 'admin' | 'teacher';

export interface AdminSessionData {
  adminUserId?: number;
  email?: string;
  role?: StaffRole;
  /** From admin_users.is_super_admin — splits the 'admin' role into two tiers. Undefined (a
   * session created before this field existed) is treated as true in getCurrentStaff, matching
   * the column's own DEFAULT true. See requireSuperAdmin in lib/current-staff.ts. */
  isSuperAdmin?: boolean;
  /** Separate from role/isSuperAdmin — the Budget Tracker is meant for the Principal/super-admin
   * tier only, so it's gated by its own shared password (BUDGET_TRACKER_PASSWORD) on top of the
   * normal admin login rather than relying on role alone. See /admin/budget's layout. */
  budgetUnlocked?: boolean;
}

export interface CustomerSessionData {
  customerId?: number;
  email?: string;
}

/** The Serangan English School dashboard's own login -- a fully separate account system from
 * admin_users (not a new StaffRole), since Shaun and Elizabeth run that one charity programme
 * and have no reason to see children's records, staff payroll, or anything else under /admin.
 * Same "own table, own session, own cookie" isolation as the Customer/Student split above. */
export type SeranganRole = 'admin' | 'staff';

export interface SeranganSessionData {
  seranganAdminId?: number;
  email?: string;
  /** Set at login time from serangan_admin_users.role, same "stored in the session, not
   * re-queried every request" tradeoff as AdminSessionData.role above: a role change takes effect
   * next login, not mid-session. 'admin' (Shaun, Elizabeth) can see all finances and add other
   * Serangan logins; 'staff' can log weekly entries and expenses but never sees budgets,
   * statements, donations, or the overall transaction history. */
  role?: SeranganRole;
}

/** Student role session: one account per child (see student_accounts table), username/password
 * rather than magic-link, since young children can't reliably check email. */
export interface StudentSessionData {
  studentAccountId?: number;
  childId?: number;
}

function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * iron-session requires a password of at least 32 characters. Deriving a
 * stable 64-character hex digest from whatever secret is already configured
 * means ADMIN_SESSION_SECRET can be reused as-is, rather than requiring a
 * separately provisioned long random string. `salt` domain-separates the
 * admin and customer session passwords from the same underlying secret, so
 * an admin session cookie and a customer session cookie can never decode
 * as each other even though they share one configured env var.
 */
async function derivedSessionPassword(salt: string): Promise<string> {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) {
    throw new Error('ADMIN_SESSION_SECRET is not set');
  }
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${secret}|${salt}`));
  return bufferToHex(digest);
}

export async function getSessionOptions(): Promise<SessionOptions> {
  return {
    cookieName: ADMIN_COOKIE_NAME,
    password: await derivedSessionPassword('admin'),
    ttl: 60 * 60 * 12, // 12 hours
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    },
  };
}

/** Only ever a same-site relative path, never an absolute/protocol-relative URL, to avoid an open redirect. */
export function sanitizeNextPath(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//')) {
    return fallback;
  }
  return raw;
}

export async function getCustomerSessionOptions(): Promise<SessionOptions> {
  return {
    cookieName: CUSTOMER_COOKIE_NAME,
    password: await derivedSessionPassword('customer'),
    ttl: 60 * 60 * 24 * 30, // 30 days: customers book occasionally, no reason to log them out often
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    },
  };
}

export async function getStudentSessionOptions(): Promise<SessionOptions> {
  return {
    cookieName: STUDENT_COOKIE_NAME,
    password: await derivedSessionPassword('student'),
    ttl: 60 * 60 * 24 * 30,
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    },
  };
}

export async function getSeranganSessionOptions(): Promise<SessionOptions> {
  return {
    cookieName: SERANGAN_COOKIE_NAME,
    password: await derivedSessionPassword('serangan'),
    ttl: 60 * 60 * 24 * 7, // 7 days -- a volunteer-run weekly programme, not a daily-use tool
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    },
  };
}
