'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Briefcase,
  Coins,
  ExternalLink,
  Home,
  LayoutDashboard,
  LogOut,
  Plus,
  Sparkles,
} from 'lucide-react';
import { apiFetch, type SessionUser } from '@/lib/api';
import { TEMPLATE_REGISTRY, type TemplateSlug } from '@/templates/registry';
import CustomSelect from '@/components/CustomSelect';

interface PartnerInvitationItem {
  id: string;
  slug: string;
  title: string;
  template_id: string;
  theme_preset: string;
  status: string;
  plan_tier: string;
  groom_name: string;
  bride_name: string;
  event_date: string;
  location: string;
  created_at: string;
}

const ROOT_DOMAIN =
  process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim() || 'flowergarden.fazemii01.dev';

export default function PartnerPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [partnerCredits, setPartnerCredits] = useState(0);
  const [invitations, setInvitations] = useState<PartnerInvitationItem[]>([]);
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const [slug, setSlug] = useState('');
  const [groomName, setGroomName] = useState('');
  const [brideName, setBrideName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [location, setLocation] = useState('');
  const [templateId, setTemplateId] = useState<TemplateSlug>('royal-heirloom');
  const [creating, setCreating] = useState(false);

  const loadPartnerData = useCallback(async () => {
    const authRes = await apiFetch('/api/auth/me');
    if (!authRes.ok) {
      router.push('/login');
      return;
    }
    const authData = (await authRes.json()) as { user?: SessionUser };
    const currentUser = authData.user ?? null;
    if (
      !currentUser ||
      (currentUser.role !== 'partner' && currentUser.role !== 'admin')
    ) {
      router.push('/dashboard');
      return;
    }
    setUser(currentUser);

    const res = await apiFetch('/api/partner/overview');
    if (res.ok) {
      const data = (await res.json()) as {
        partnerCredits?: number;
        invitations?: PartnerInvitationItem[];
      };
      setPartnerCredits(Number(data.partnerCredits ?? 0));
      setInvitations(data.invitations ?? []);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPartnerData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadPartnerData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setCreating(true);
    try {
      const res = await apiFetch('/api/partner/invitations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          groom_name: groomName,
          bride_name: brideName,
          event_date: eventDate,
          location,
          template_id: templateId,
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        partnerCredits?: number;
        invitation?: PartnerInvitationItem;
        message?: string;
        error?: string;
      } | null;

      if (!res.ok) {
        setFeedback({
          kind: 'error',
          text:
            payload?.message ||
            payload?.error ||
            'Gagal membuat undangan klien.',
        });
        return;
      }

      if (typeof payload?.partnerCredits === 'number') {
        setPartnerCredits(payload.partnerCredits);
      }
      if (payload?.invitation) {
        setInvitations((prev) => [payload.invitation!, ...prev]);
      }
      setSlug('');
      setGroomName('');
      setBrideName('');
      setEventDate('');
      setLocation('');
      setFeedback({
        kind: 'success',
        text: `Undangan ${payload?.invitation?.slug} aktif dengan paket Platinum (1 kredit terpakai).`,
      });
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal membuat undangan: koneksi terganggu.',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-xs text-stone-500">
        Memuat Portal Partner WO...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-stone-50 text-stone-900 pb-16">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Briefcase className="h-5 w-5 text-rose-700" aria-hidden="true" />
            <div>
              <h1 className="text-sm font-semibold text-stone-900 sm:text-base">
                WO &amp; Partner Portal
              </h1>
              <p className="text-[11px] text-stone-500">
                {user?.fullName || user?.email} · Subdomain aktif:{' '}
                <span className="font-mono">*.{ROOT_DOMAIN}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900">
              <Coins className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
              Saldo Kredit: {partnerCredits}
            </div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100"
            >
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
              Client Area
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              Storefront
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-2 text-xs font-medium text-white hover:bg-stone-800"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
        {feedback && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs font-medium ${
              feedback.kind === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-stone-900">
                <Sparkles className="h-4 w-4 text-rose-700" aria-hidden="true" />
                Buat Undangan Klien Baru (1 Kredit = Paket Platinum)
              </h2>
              <p className="text-xs text-stone-500">
                Langsung aktif dengan fitur White-Label, QR Check-In, Kunci Perangkat, dan subdomain{' '}
                <span className="font-mono">&lt;slug&gt;.{ROOT_DOMAIN}</span>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-stone-600">
                Slug / Subdomain Klien *
              </label>
              <input
                type="text"
                required
                placeholder="cth: andi-sari"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-stone-600">
                Nama Panggilan Pria *
              </label>
              <input
                type="text"
                required
                placeholder="cth: Andi"
                value={groomName}
                onChange={(e) => setGroomName(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-stone-600">
                Nama Panggilan Wanita *
              </label>
              <input
                type="text"
                required
                placeholder="cth: Sari"
                value={brideName}
                onChange={(e) => setBrideName(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-stone-600">
                Tanggal Acara
              </label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-stone-600">
                Lokasi / Kota
              </label>
              <input
                type="text"
                placeholder="cth: Hotel Tentrem Yogyakarta"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-stone-600">
                Template Desain
              </label>
              <CustomSelect
                ariaLabel="Template Desain"
                value={templateId}
                onChange={(val) => setTemplateId(val as TemplateSlug)}
                options={TEMPLATE_REGISTRY.map((t) => ({
                  value: t.slug,
                  label: t.name,
                }))}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating || partnerCredits < 1}
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {creating
              ? 'Membuat Undangan...'
              : partnerCredits < 1
                ? 'Saldo Kredit Habis'
                : 'Terbitkan Undangan (-1 Kredit)'}
          </button>
        </form>

        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <div className="border-b border-stone-100 p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Undangan Klien Dikelola ({invitations.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
                <tr>
                  <th className="p-3.5">Mempelai</th>
                  <th className="p-3.5">Subdomain &amp; Slug</th>
                  <th className="p-3.5">Template</th>
                  <th className="p-3.5">Paket</th>
                  <th className="p-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {invitations.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-6 text-center text-stone-400"
                    >
                      Belum ada undangan klien. Gunakan formulir di atas untuk menerbitkan undangan pertama Anda.
                    </td>
                  </tr>
                ) : (
                  invitations.map((inv) => (
                    <tr key={inv.id}>
                      <td className="p-3.5 font-medium text-stone-900">
                        {inv.groom_name} &amp; {inv.bride_name}
                        <span className="block text-[11px] font-normal text-stone-400">
                          {inv.event_date || 'Tanggal belum diatur'}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-[11px] text-rose-700">
                        {inv.slug}.{ROOT_DOMAIN}
                      </td>
                      <td className="p-3.5 text-stone-600">
                        {inv.template_id}
                      </td>
                      <td className="p-3.5">
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-700">
                          {inv.plan_tier}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href="/dashboard"
                            className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-2.5 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                          >
                            Edit di Dashboard
                          </Link>
                          <a
                            href={`/${inv.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-2.5 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                          >
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            Buka
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
