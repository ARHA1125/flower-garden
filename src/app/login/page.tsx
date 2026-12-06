'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Great_Vibes } from 'next/font/google';
import { apiFetch } from '@/lib/api';

const scriptFont = Great_Vibes({
  subsets: ['latin'],
  weight: '400',
});

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setErrorMsg(data?.error || 'Email atau password salah. Silakan cek kembali.');
        setLoading(false);
        return;
      }

      // Jika berhasil, arahkan ke halaman dashboard
      router.push('/dashboard');
      router.refresh();
    } catch {
      setErrorMsg('Koneksi terganggu. Silakan coba kembali.');
      setLoading(false);
    }
  };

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

        {/* Pesan Error jika salah password */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600 text-center">
            {errorMsg}
          </div>
        )}

        {/* Form Login */}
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
            ← Kembali ke Katalog
          </Link>
        </div>
      </div>
    </main>
  );
}