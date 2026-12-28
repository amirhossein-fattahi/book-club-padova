'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AvailabilityWatcher({ counts }: { counts: Record<string, number | null> }) {
  const router = useRouter();
  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    async function check() {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const response = await fetch('/api/availability', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) return;
        const latest = await response.json();
        if (Object.entries(counts).some(([id, count]) => latest[id] !== count)) router.refresh();
      } catch {
        // Keep the last known count while offline and retry on the next tick.
      } finally {
        busy = false;
      }
    }
    const timer = setInterval(check, 15000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', check);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pageshow', check);
    };
  }, [router, counts]);
  return null;
}
