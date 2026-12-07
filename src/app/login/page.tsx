'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { Great_Vibes } from 'next/font/google';
import { apiFetch, type SessionUser } from '@/lib/api';

const scriptFont = Great_Vibes({
  subsets: ['latin'],
  weight: '400',
});

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [checkingSession, setCheckingSession] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const res = await apiFetch('/api/auth/me');
        if (res.ok && active) {
          const data = (await res.json().catch(() => null)) as {
            user?: SessionUser;
          } | null;
          if (data?.user) {
            router.replace(data.user.role === 'admin' ? '/admin' : '/dashboard');
            router.refresh();
            return;
          }
        }
      } catch {
        // Ignore network errors and allow manual sign-in.
      }
      if (active) {
        setCheckingSession(false);
      }
    };

    void restoreSession();
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, remember_me: rememberMe }),
      });

      const data = (await res.json().catch(() => null)) as {
        user?: SessionUser;
        error?: string;
      } | null;

      if (!res.ok) {
        setErrorMsg(data?.error || 'Email atau password salah. Silakan cek kembali.');
        setLoading(false);
        return;
      }

      // Redirect based on role (admin -> /admin, user/client -> /dashboard)
      router.push(data?.user?.role === 'admin' ? '/admin' : '/dashboard');
      router.refresh();
    } catch {
      setErrorMsg('Koneksi terganggu. Silakan coba kembali.');
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <main className="min-h-screen w-full bg-stone-50 flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-sm bg-white p-8 rounded-2xl border border-stone-200 shadow-sm text-center">
          <span className={`${scriptFont.className} text-4xl text-rose-800 inline-block mb-2`}>
            Flower Garden
          </span>
          <p className="text-xs text-stone-500">Memeriksa sesi login...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen w-full bg-stone-50 flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm bg-white p-8 rounded-2xl border border-stone-200 shadow-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link
            href="/"
            className={`${scriptFont.className} text-4xl text-rose-800 inline-block mb-1`}
          >
            Flower Garden
          </Link>
          <p className="text-xs text-stone-500 tracking-[0.2em] uppercase">
            Client Area Login
          </p>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600 text-center">
            {errorMsg}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="client@email.com"
              className="w-full px-3.5 py-2.5 text-sm text-stone-900 bg-white placeholder:text-stone-400 border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 text-sm text-stone-900 bg-white placeholder:text-stone-400 border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
            />
          </div>

          <button
            type="button"
            role="checkbox"
            aria-checked={rememberMe}
            onClick={() => setRememberMe((prev) => !prev)}
            className="flex w-full items-center gap-2.5 pt-0.5 text-left text-xs text-stone-600 hover:text-stone-900 transition"
          >
            <span
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                rememberMe
                  ? 'border-stone-900 bg-stone-900 text-white'
                  : 'border-stone-300 bg-white'
              }`}
            >
              {rememberMe && <Check className="h-3 w-3" aria-hidden="true" />}
            </span>
            <span>Tetap masuk (simpan sesi hingga 7 hari)</span>
          </button>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 mt-2 bg-stone-900 text-white text-xs font-medium tracking-[0.2em] uppercase rounded-lg hover:bg-stone-800 transition disabled:opacity-50"
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-xs text-stone-500 hover:text-stone-900 transition"
          >
            &larr; Kembali ke Katalog
          </Link>
        </div>
      </div>
    </main>
  );
}
