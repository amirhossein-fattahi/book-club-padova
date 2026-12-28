import 'server-only';
import { createHmac, randomBytes, randomInt } from 'node:crypto';
import { cookies } from 'next/headers';
import { consumeRegistrationRateLimit, getSupabase } from './db';
import { sendAdminCode } from './notify';

const secure = process.env.NODE_ENV === 'production';
const prefix = secure ? '__Host-club-' : 'club-';
const options = { secure, httpOnly: true, sameSite: 'lax' as const, path: '/' };
const now = () => new Date().toISOString();
const token = () => randomBytes(32).toString('hex');
const valid = (value?: string) => !!value && /^[a-f0-9]{64}$/.test(value);
function digest(value: string) {
  return createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY!)
    .update(JSON.stringify([process.env.NOTIFY_EMAIL, value])).digest('hex');
}

async function issue(kind: 'code' | 'session', secret: string, seconds: number, code = '') {
  const db = getSupabase();
  if (!db) return false;
  const { error } = await db.from('club_admin_access').insert({
    kind, digest: digest(kind + secret + code), expires_at: new Date(Date.now() + seconds * 1000).toISOString()
  });
  if (error) return false;
  (await cookies()).set(prefix + kind, secret, { ...options, maxAge: seconds });
  return true;
}

export async function requestCode(email: string) {
  const db = getSupabase();
  const challenge = token();
  if (!db || !email || email.trim().toLowerCase() !== process.env.NOTIFY_EMAIL?.trim().toLowerCase()
      || !await consumeRegistrationRateLimit('admin:request')) {
    (await cookies()).set(prefix + 'code', challenge, { ...options, maxAge: 600 });
    return;
  }
  await db.from('club_admin_access').delete().lt('expires_at', now());
  const code = String(randomInt(100000000)).padStart(8, '0');
  if (await issue('code', challenge, 600, code)) await sendAdminCode(code);
}

export async function verifyCode(code: string) {
  const jar = await cookies();
  const challenge = jar.get(prefix + 'code')?.value;
  const db = getSupabase();
  if (!db || !valid(challenge) || !/^\d{8}$/.test(code)
      || !await consumeRegistrationRateLimit('admin:verify:' + challenge)) return false;
  const { data } = await db.from('club_admin_access').delete().eq('kind', 'code')
    .eq('digest', digest('code' + challenge + code)).gt('expires_at', now()).select('digest').maybeSingle();
  if (!data) return false;
  jar.set(prefix + 'code', '', { ...options, maxAge: 0 });
  return issue('session', token(), 8 * 3600);
}

export async function isAdmin() {
  const secret = (await cookies()).get(prefix + 'session')?.value;
  if (!valid(secret)) return false;
  const db = getSupabase();
  if (!db) return false;
  const { data } = await db.from('club_admin_access').select('digest').eq('kind', 'session')
    .eq('digest', digest('session' + secret)).gt('expires_at', now()).maybeSingle();
  return !!data;
}

export async function signOut() {
  const jar = await cookies();
  const secret = jar.get(prefix + 'session')?.value;
  jar.set(prefix + 'session', '', { ...options, maxAge: 0 });
  if (valid(secret)) await getSupabase()?.from('club_admin_access').delete().eq('digest', digest('session' + secret));
}
