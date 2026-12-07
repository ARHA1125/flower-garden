'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Great_Vibes } from 'next/font/google';
import { apiFetch, type SessionUser } from '@/lib/api';

const scriptFont = Great_Vibes({
  subsets: ['latin'],
  weight: '400',
});

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Menangkap template yang dipilih dari URL (contoh: ?template=tema-1)
  const selectedTemplate = searchParams.get('template') || 'Belum memilih tema';

  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const redirectIfAuthenticated = async () => {
      try {
        const res = await apiFetch('/api/auth/me');
        if (!res.ok || !active) return;

        const data = (await res.json().catch(() => null)) as {
          user?: SessionUser;
        } | null;
        if (data?.user && active) {
          router.replace(data.user.role === 'admin' ? '/admin' : '/dashboard');
          router.refresh();
        }
      } catch {
        // Ignore network errors so user can still register manually.
      }
    };

    void redirectIfAuthenticated();
    return () => {
      active = false;
    };
  }, [router]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          full_name: fullName,
          template_id:
            selectedTemplate !== 'Belum memilih tema'
              ? selectedTemplate
              : 'royal-heirloom',
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setErrorMsg(
          `Gagal mendaftar: ${payload?.error || 'Terjadi kesalahan.'}`
        );
        setLoading(false);
        return;
      }

      setSuccessMsg('Akun berhasil dibuat! Mengarahkan ke Client Area...');

      setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 1500);
    } catch {
      setErrorMsg('Koneksi terganggu. Silakan coba kembali.');
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm bg-white p-8 rounded-2xl border border-stone-200 shadow-sm">
      <div className="text-center mb-6">
        <Link href="/" className={`${scriptFont.className} text-4xl text-rose-800 inline-block mb-1`}>
          Flower Garden
        </Link>
        <p className="text-xs text-stone-500 tracking-[0.2em] uppercase mt-1">
          Buat Akun Klien
        </p>
        
        {/* Indikator tema yang dipilih */}
        {selectedTemplate !== 'Belum memilih tema' && (
          <div className="mt-4 py-1.5 px-3 bg-rose-50 text-rose-700 text-[10px] font-medium tracking-wider uppercase rounded-full inline-block">
            Pilihan: {selectedTemplate}
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600 text-center">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 text-center">
          {successMsg}
        </div>
      )}

      <form onSubmit={handleRegister} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-stone-700 mb-1.5">Nama Lengkap</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Contoh: Andi Wijaya"
            className="w-full px-3.5 py-2.5 text-sm text-stone-900 bg-white placeholder:text-stone-400 border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-700 mb-1.5">No. WhatsApp</label>
          <input
            type="tel"
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="0812xxxx..."
            className="w-full px-3.5 py-2.5 text-sm text-stone-900 bg-white placeholder:text-stone-400 border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-700 mb-1.5">Email</label>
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
          <label className="block text-xs font-medium text-stone-700 mb-1.5">Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
            className="w-full px-3.5 py-2.5 text-sm text-stone-900 bg-white placeholder:text-stone-400 border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
          />
        </div>

        <button
          type="submit"
          disabled={loading || successMsg !== null}
          className="w-full py-3 mt-2 bg-stone-900 text-white text-xs font-medium tracking-[0.2em] uppercase rounded-lg hover:bg-stone-800 transition disabled:opacity-50"
        >
          {loading ? 'Memproses...' : 'Daftar Sekarang'}
        </button>
      </form>

      <div className="mt-6 text-center text-xs text-stone-500">
        Sudah punya akun?{' '}
        <Link href="/login" className="text-stone-900 font-medium hover:underline">
          Login di sini
        </Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <main className="min-h-screen w-full bg-stone-50 flex flex-col items-center justify-center px-6 py-12">
      <Suspense fallback={<div className="text-xs text-stone-500">Memuat form...</div>}>
        <RegisterForm />
      </Suspense>
    </main>
  );
}