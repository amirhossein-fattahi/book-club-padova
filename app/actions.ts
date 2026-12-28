'use server';

import { headers } from 'next/headers';
import { checkPersistenceConfiguration, consumeRegistrationRateLimit, saveRegistration } from '@/lib/db';
import { notifyNewRegistration, sendContact } from '@/lib/notify';
import { createRecruitmentHandler, type FormState } from '@/lib/registrations';
import { checkCaptchaConfiguration, verifyCaptcha } from '@/lib/security';

export type { FormState } from '@/lib/registrations';

/** Save session join requests, narrator proposals or new-group update requests. */
export async function recruitmentInterestAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const requestHeaders = await headers();
  // Vercel sets this header itself. Do not trust arbitrary client-forwarded IPs.
  const trustedIp = process.env.VERCEL === '1'
    ? requestHeaders.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
    : undefined;
  const handle = createRecruitmentHandler({
    checkConfiguration: () => checkPersistenceConfiguration() ?? checkCaptchaConfiguration(),
    verifyCaptcha,
    consumeRateLimit: (email) => consumeRegistrationRateLimit(email, trustedIp),
    save: saveRegistration,
    notify: notifyNewRegistration,
    reportError: () => console.error('[registrations] Submission failed; check storage health.')
  });
  return handle(formData);
}

export async function contactAction(form: FormData) {
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const message = String(form.get('message') ?? '').trim();
  if (form.get('company') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      !message || message.length > 1500) return false;
  const ip = process.env.VERCEL === '1' ? (await headers()).get('x-vercel-forwarded-for')?.split(',')[0]?.trim() : undefined;
  // Contact stays usable when a challenge is blocked. It can only message the
  // organizer and cannot create registrations or bypass their CAPTCHA.
  if (!await consumeRegistrationRateLimit(email, ip)) return false;
  return sendContact(email, message);
}
