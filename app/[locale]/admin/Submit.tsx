'use client';
import { useFormStatus } from 'react-dom';

export default function Submit({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return <button disabled={pending} className="rounded-full bg-ink px-5 py-3 text-sm text-white disabled:opacity-60">
    {pending ? 'Please wait…' : children}
  </button>;
}
