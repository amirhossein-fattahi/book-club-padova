'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

export default function EmailLink({ address, subject }: { address: string; subject?: string }) {
  const t = useTranslations('Contact');
  const [status, setStatus] = useState<'copied' | 'manual' | null>(null);

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(address);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <a href={'mailto:' + address + (subject ? '?subject=' + encodeURIComponent(subject) : '')}
        className="select-all break-all font-semibold text-clay-800 underline underline-offset-4">
        {address}
      </a>
      <button type="button" onClick={copyAddress} className="rounded-full border border-clay-300 px-4 py-2 text-sm font-semibold text-clay-800 hover:bg-clay-50">
        {t('copy')}
      </button>
      <span role="status" className="text-sm text-forest-700">{status && t(status)}</span>
    </div>
  );
}
