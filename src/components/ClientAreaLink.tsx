'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch, type SessionUser } from '@/lib/api';

export default function ClientAreaLink() {
  const [targetHref, setTargetHref] = useState('/login');
  const [label, setLabel] = useState('Client Area');

  useEffect(() => {
    let active = true;

    const resolveSessionTarget = async () => {
      try {
        const res = await apiFetch('/api/auth/me');
        if (!res.ok || !active) return;

        const payload = (await res.json().catch(() => null)) as {
          user?: SessionUser;
        } | null;
        if (!payload?.user || !active) return;

        if (payload.user.role === 'admin') {
          setTargetHref('/admin');
          setLabel('Admin Console');
        } else {
          setTargetHref('/dashboard');
          setLabel('Client Area');
        }
      } catch {
        // Keep default /login target when backend is unreachable or session is absent.
      }
    };

    void resolveSessionTarget();
    return () => {
      active = false;
    };
  }, []);

  return (
    <Link
      href={targetHref}
      className="text-xs font-medium tracking-[0.2em] text-stone-700 hover:text-rose-800 uppercase transition"
    >
      {label}
    </Link>
  );
}
