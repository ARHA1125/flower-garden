'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Great_Vibes } from 'next/font/google';
import { createClient } from '@/lib/supabase/client';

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

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const supabase = createClient();

    // 1. Mendaftarkan akun ke Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          whatsapp_number: whatsapp,
          role: 'client', // Default role untuk pendaftar publik
        },
      },
    });

    if (authError) {
      setErrorMsg(`Gagal mendaftar: ${authError.message}`);
      setLoading(false);
      return;
    }

    // 2. (Opsional) Langsung membuatkan draft undangan kosong sesuai tema yang dipilih
    if (authData.user) {
      const { error: invError } = await supabase.from('invitations').insert({
        user_id: authData.user.id,
        slug: `undangan-${Math.random().toString(36).substring(2, 8)}`, // Slug acak sementara
        template_id: selectedTemplate !== 'Belum memilih tema' ? selectedTemplate : 'tema-1',
        groom_name: 'Nama Pria',
        bride_name: 'Nama Wanita',
      });

      if (invError) {
        console.error('Gagal membuat draft undangan:', invError);
      }
    }

    setSuccessMsg('Akun berhasil dibuat! Mengarahkan ke Client Area...');
    
    // Tunggu sebentar agar pesan sukses terbaca, lalu arahkan ke dashboard
    setTimeout(() => {
      router.push('/dashboard');
      router.refresh();
    }, 2000);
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