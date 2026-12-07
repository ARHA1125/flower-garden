'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Check,
  CreditCard,
  ExternalLink,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Music,
  Palette,
  Plus,
  ScrollText,
  Search,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  apiFetch,
  formatIdr,
  resolveApiMediaUrl,
  type BillingOrder,
  type MusicTrack,
  type PlanTier,
  type SessionUser,
} from '@/lib/api';
import {
  TEMPLATE_REGISTRY,
  getTemplateEntry,
  type TemplateSlug,
} from '@/templates/registry';
import CustomSelect from '@/components/CustomSelect';

interface AdminOverview {
  totalUsers: number;
  totalClients: number;
  totalInvitations: number;
  publishedInvitations: number;
  totalGuests: number;
  totalRsvps: number;
  totalMessages: number;
  totalOrders?: number;
  paidOrders?: number;
  totalRevenueIdr?: number;
}

interface AdminUserRow {
  id: string;
  email: string;
  full_name: string | null;
  role: 'admin' | 'user' | 'partner';
  partner_credits?: number;
  created_at: string;
  invitation_count: number;
}

interface AdminInvitationRow {
  id: string;
  user_id: string;
  owner_email: string;
  owner_name: string | null;
  slug: string;
  title: string;
  template_id: string;
  theme_preset: string;
  status: 'draft' | 'published' | 'archived';
  groom_name: string;
  bride_name: string;
  event_date: string;
  event_time: string;
  location: string;
  guest_count: number;
  rsvp_count: number;
  plan_tier?: PlanTier;
  expires_at?: string | null;
}

type AdminTab = 'overview' | 'users' | 'invitations' | 'orders' | 'music' | 'template';

type DeleteTarget =
  | { kind: 'user'; row: AdminUserRow }
  | { kind: 'invitation'; row: AdminInvitationRow };

const MENU_ITEMS: Array<{
  id: AdminTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'users', label: 'Kelola Klien', icon: Users },
  { id: 'invitations', label: 'Kelola Undangan', icon: ScrollText },
  { id: 'orders', label: 'Pesanan & Revenue', icon: CreditCard },
  { id: 'music', label: 'Perpustakaan Musik', icon: Music },
  { id: 'template', label: 'Template & Preview', icon: Palette },
];

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [adminUser, setAdminUser] = useState<SessionUser | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [invitations, setInvitations] = useState<AdminInvitationRow[]>([]);
  const [orders, setOrders] = useState<BillingOrder[]>([]);
  const [musicTracks, setMusicTracks] = useState<MusicTrack[]>([]);
  const [musicTitle, setMusicTitle] = useState('');
  const [musicFile, setMusicFile] = useState<File | null>(null);
  const [uploadingMusic, setUploadingMusic] = useState(false);

  // Search filters
  const [userSearch, setUserSearch] = useState('');
  const [invitationSearch, setInvitationSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [processingOrderId, setProcessingOrderId] = useState<string | null>(null);
  const [updatingPlanId, setUpdatingPlanId] = useState<string | null>(null);

  // Create User Form
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'user' | 'admin'>('user');
  const [creatingUser, setCreatingUser] = useState(false);

  // Create Invitation Form
  const [invUserId, setInvUserId] = useState('');
  const [invSlug, setInvSlug] = useState('');
  const [invTemplateId, setInvTemplateId] = useState<TemplateSlug>('royal-heirloom');
  const [invThemePreset, setInvThemePreset] = useState('gold');
  const [invStatus, setInvStatus] = useState<'published' | 'draft'>('published');
  const [invGroom, setInvGroom] = useState('');
  const [invBride, setInvBride] = useState('');
  const [invDate, setInvDate] = useState('2026-11-28');
  const [invTime, setInvTime] = useState('09:00 WIB');
  const [invLocation, setInvLocation] = useState('');
  const [creatingInv, setCreatingInv] = useState(false);

  // Template Previewer state
  const [previewTemplateSlug, setPreviewTemplateSlug] =
    useState<TemplateSlug>('royal-heirloom');
  const [previewPreset, setPreviewPreset] = useState('gold');
  const [previewViewport, setPreviewViewport] = useState<'mobile' | 'desktop'>(
    'mobile'
  );

  // Modals state
  const [resetTarget, setResetTarget] = useState<AdminUserRow | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resettingPassword, setResettingPassword] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAdminData = useCallback(async () => {
    const [ovRes, usersRes, invsRes, ordersRes, musicRes] = await Promise.all([
      apiFetch('/api/admin/overview'),
      apiFetch('/api/admin/users'),
      apiFetch('/api/admin/invitations'),
      apiFetch('/api/admin/orders'),
      apiFetch('/api/music'),
    ]);

    if (ovRes.ok) {
      setOverview((await ovRes.json()) as AdminOverview);
    }
    if (usersRes.ok) {
      const data = (await usersRes.json()) as { users?: AdminUserRow[] };
      const list = data.users ?? [];
      setUsers(list);
      setInvUserId(
        (prev) =>
          prev ||
          list.find((u) => u.role === 'user')?.id ||
          list[0]?.id ||
          ''
      );
    }
    if (invsRes.ok) {
      const data = (await invsRes.json()) as {
        invitations?: AdminInvitationRow[];
      };
      setInvitations(data.invitations ?? []);
    }
    if (ordersRes.ok) {
      const data = (await ordersRes.json()) as { orders?: BillingOrder[] };
      setOrders(data.orders ?? []);
    }
    if (musicRes.ok) {
      const data = (await musicRes.json()) as { tracks?: MusicTrack[] };
      setMusicTracks(data.tracks ?? []);
    }
  }, []);

  const handleUploadMusic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!musicFile) {
      setFeedback({ kind: 'error', text: 'Pilih file audio (.mp3/.m4a/.ogg/.wav) terlebih dahulu.' });
      return;
    }
    setUploadingMusic(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('file', musicFile);
      if (musicTitle.trim()) {
        formData.append('title', musicTitle.trim());
      }
      const res = await apiFetch('/api/music/upload', {
        method: 'POST',
        body: formData,
      });
      const payload = (await res.json().catch(() => null)) as {
        track?: MusicTrack;
        message?: string;
        error?: string;
      } | null;
      if (!res.ok || !payload?.track) {
        setFeedback({
          kind: 'error',
          text: payload?.message || payload?.error || 'Gagal mengunggah file musik.',
        });
        return;
      }
      setMusicTracks((prev) => [payload.track!, ...prev]);
      setMusicFile(null);
      setMusicTitle('');
      setFeedback({
        kind: 'success',
        text: `Lagu "${payload.track.title}" berhasil diunggah ke perpustakaan musik.`,
      });
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal mengunggah musik: koneksi terganggu.',
      });
    } finally {
      setUploadingMusic(false);
    }
  };

  const handleDeleteMusic = async (filename: string) => {
    setFeedback(null);
    try {
      const res = await apiFetch(`/api/music/${encodeURIComponent(filename)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        setFeedback({ kind: 'error', text: 'Gagal menghapus lagu.' });
        return;
      }
      setMusicTracks((prev) => prev.filter((t) => t.filename !== filename));
      setFeedback({ kind: 'success', text: `Lagu "${filename}" dihapus.` });
    } catch {
      setFeedback({ kind: 'error', text: 'Gagal menghapus lagu: koneksi terganggu.' });
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const authRes = await apiFetch('/api/auth/me');
        if (!authRes.ok) {
          router.push('/login');
          return;
        }
        const authPayload = (await authRes.json()) as { user?: SessionUser };
        if (authPayload.user?.role !== 'admin') {
          router.push('/dashboard');
          return;
        }
        setAdminUser(authPayload.user);
        await loadAdminData();
      } catch {
        setFeedback({ kind: 'error', text: 'Gagal memuat Admin Console.' });
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [router, loadAdminData]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (resetTarget && !resettingPassword) {
        setResetTarget(null);
        setResetPasswordValue('');
        setResetError(null);
      }
      if (deleteTarget && !deleting) {
        setDeleteTarget(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [resetTarget, resettingPassword, deleteTarget, deleting]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    setFeedback(null);

    try {
      const res = await apiFetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newUserEmail,
          full_name: newUserName,
          password: newUserPassword,
          role: newUserRole,
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setFeedback({
          kind: 'error',
          text: payload?.error || 'Gagal membuat akun.',
        });
      } else {
        setNewUserEmail('');
        setNewUserName('');
        setNewUserPassword('');
        setNewUserRole('user');
        await loadAdminData();
        setFeedback({ kind: 'success', text: 'Akun user berhasil dibuat.' });
      }
    } catch {
      setFeedback({ kind: 'error', text: 'Gagal membuat akun: Koneksi terganggu.' });
    } finally {
      setCreatingUser(false);
    }
  };

  const openResetPasswordModal = (userRow: AdminUserRow) => {
    setResetTarget(userRow);
    setResetPasswordValue('');
    setResetError(null);
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;

    if (resetPasswordValue.trim().length < 6) {
      setResetError('Password baru minimal 6 karakter.');
      return;
    }

    setResettingPassword(true);
    setResetError(null);

    try {
      const res = await apiFetch(
        `/api/admin/users/${encodeURIComponent(resetTarget.id)}/password`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: resetPasswordValue }),
        }
      );

      if (res.ok) {
        const email = resetTarget.email;
        setResetTarget(null);
        setResetPasswordValue('');
        setFeedback({
          kind: 'success',
          text: `Password untuk ${email} berhasil diperbarui.`,
        });
      } else {
        const payload = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setResetError(payload?.error || 'Gagal memperbarui password.');
      }
    } catch {
      setResetError('Koneksi terganggu. Silakan coba lagi.');
    } finally {
      setResettingPassword(false);
    }
  };

  const handleUpdatePartner = async (
    userRow: AdminUserRow,
    patch: { role?: 'user' | 'partner'; creditDelta?: number }
  ) => {
    setFeedback(null);
    try {
      const res = await apiFetch(
        `/api/admin/users/${encodeURIComponent(userRow.id)}/partner`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        }
      );
      if (!res.ok) {
        setFeedback({
          kind: 'error',
          text: 'Gagal memperbarui status/kredit partner.',
        });
        return;
      }
      await loadAdminData();
      setFeedback({
        kind: 'success',
        text: `Akun ${userRow.email} berhasil diperbarui.`,
      });
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal memperbarui partner: koneksi terganggu.',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);

    try {
      if (deleteTarget.kind === 'user') {
        const res = await apiFetch(
          `/api/admin/users/${encodeURIComponent(deleteTarget.row.id)}`,
          { method: 'DELETE' }
        );
        if (res.ok) {
          const email = deleteTarget.row.email;
          setDeleteTarget(null);
          await loadAdminData();
          setFeedback({ kind: 'success', text: `Akun ${email} dihapus.` });
        } else {
          const payload = (await res.json().catch(() => null)) as {
            error?: string;
          } | null;
          setDeleteTarget(null);
          setFeedback({
            kind: 'error',
            text: payload?.error || 'Gagal menghapus akun.',
          });
        }
      } else {
        const res = await apiFetch(
          `/api/admin/invitations/${encodeURIComponent(deleteTarget.row.id)}`,
          { method: 'DELETE' }
        );
        if (res.ok) {
          const slug = deleteTarget.row.slug;
          setDeleteTarget(null);
          await loadAdminData();
          setFeedback({ kind: 'success', text: `Undangan /${slug} dihapus.` });
        } else {
          const payload = (await res.json().catch(() => null)) as {
            error?: string;
          } | null;
          setDeleteTarget(null);
          setFeedback({
            kind: 'error',
            text: payload?.error || 'Gagal menghapus undangan.',
          });
        }
      }
    } catch {
      setDeleteTarget(null);
      setFeedback({ kind: 'error', text: 'Gagal menghapus: Koneksi terganggu.' });
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingInv(true);
    setFeedback(null);

    try {
      const res = await apiFetch('/api/admin/invitations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: invUserId,
          slug: invSlug,
          template_id: invTemplateId,
          theme_preset: invThemePreset,
          status: invStatus,
          groom_name: invGroom,
          bride_name: invBride,
          event_date: invDate,
          event_time: invTime,
          location: invLocation,
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setFeedback({
          kind: 'error',
          text: payload?.error || 'Gagal membuat undangan.',
        });
      } else {
        setInvSlug('');
        setInvGroom('');
        setInvBride('');
        setInvLocation('');
        await loadAdminData();
        setFeedback({
          kind: 'success',
          text: 'Undangan baru berhasil dibuat & ditugaskan ke klien.',
        });
      }
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal membuat undangan: Koneksi terganggu.',
      });
    } finally {
      setCreatingInv(false);
    }
  };

  const handleQuickUpdateInvitation = async (
    id: string,
    patch: Partial<{ template_id: string; status: string }>
  ) => {
    const res = await apiFetch(
      `/api/admin/invitations/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      }
    );
    if (res.ok) {
      await loadAdminData();
      setFeedback({ kind: 'success', text: 'Undangan diperbarui.' });
    } else {
      setFeedback({ kind: 'error', text: 'Gagal memperbarui undangan.' });
    }
  };

  const handleUsePreviewedTemplate = () => {
    setInvTemplateId(previewTemplateSlug);
    setInvThemePreset(previewPreset);
    setActiveTab('invitations');
    setFeedback({
      kind: 'success',
      text: `Template ${getTemplateEntry(previewTemplateSlug).shortName} (${previewPreset}) siap ditugaskan ke klien.`,
    });
  };

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  const handleMarkOrderPaid = async (order: BillingOrder) => {
    setProcessingOrderId(order.id);
    setFeedback(null);
    try {
      const res = await apiFetch(
        `/api/admin/orders/${encodeURIComponent(order.id)}/mark-paid`,
        { method: 'PATCH' }
      );
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
          message?: string;
        } | null;
        setFeedback({
          kind: 'error',
          text: data?.message || data?.error || 'Gagal menyetujui pesanan.',
        });
        return;
      }
      await loadAdminData();
      setFeedback({
        kind: 'success',
        text: `Invoice ${order.order_code} ditandai lunas dan undangan diaktifkan.`,
      });
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal menyetujui pesanan: koneksi terganggu.',
      });
    } finally {
      setProcessingOrderId(null);
    }
  };

  const handleUpdateInvitationPlan = async (
    invitationId: string,
    payloadBody: {
      plan_tier?: PlanTier;
      status?: 'draft' | 'published' | 'archived';
      extend_days?: number;
      lifetime?: boolean;
    }
  ) => {
    setUpdatingPlanId(invitationId);
    setFeedback(null);
    try {
      const res = await apiFetch(
        `/api/admin/invitations/${encodeURIComponent(invitationId)}/plan`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payloadBody),
        }
      );
      const data = (await res.json().catch(() => null)) as {
        invitation?: AdminInvitationRow;
        error?: string;
        message?: string;
      } | null;

      if (!res.ok || !data?.invitation) {
        setFeedback({
          kind: 'error',
          text: data?.message || data?.error || 'Gagal memperbarui paket.',
        });
        return;
      }

      setInvitations((prev) =>
        prev.map((row) =>
          row.id === invitationId ? data.invitation! : row
        )
      );
      setFeedback({
        kind: 'success',
        text: `Paket & masa aktif /${data.invitation.slug} diperbarui.`,
      });
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal memperbarui paket: koneksi terganggu.',
      });
    } finally {
      setUpdatingPlanId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-xs text-stone-500">
        Memuat Admin Console...
      </div>
    );
  }

  const selectedFormTemplate = getTemplateEntry(invTemplateId);
  const previewTemplateEntry = getTemplateEntry(previewTemplateSlug);

  const previewIframeSrc = `${previewTemplateEntry.route}?theme=${encodeURIComponent(
    previewPreset || previewTemplateEntry.presets[0] || 'gold'
  )}&to=Budi+%26+Partner`;

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.email.toLowerCase().includes(q) ||
      (u.full_name || '').toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  const filteredInvitations = invitations.filter((inv) => {
    const q = invitationSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      inv.slug.toLowerCase().includes(q) ||
      inv.groom_name.toLowerCase().includes(q) ||
      inv.bride_name.toLowerCase().includes(q) ||
      inv.owner_email.toLowerCase().includes(q) ||
      inv.template_id.toLowerCase().includes(q) ||
      inv.status.toLowerCase().includes(q)
    );
  });

  const getTabCount = (tabId: AdminTab): number | null => {
    if (tabId === 'users') return users.length;
    if (tabId === 'invitations') return invitations.length;
    return null;
  };

  return (
    <main className="min-h-screen bg-stone-50 text-stone-900 pb-16">
      {/* Top Admin Console Bar (Matches Client Area) */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold text-stone-900 sm:text-base">
                  Admin Console
                </h1>
                <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-rose-800">
                  admin
                </span>
              </div>
              <p className="text-xs text-stone-500">
                Flower Garden · {overview?.totalClients ?? 0} Klien ·{' '}
                {overview?.publishedInvitations ?? 0}/
                {overview?.totalInvitations ?? 0} Undangan Aktif
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 transition"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Storefront</span>
            </Link>

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 hover:bg-rose-100 transition"
            >
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Client Area</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-200 transition"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 mt-6 sm:px-6">
        {feedback && (
          <div
            className={`mb-5 rounded-xl border px-4 py-3 text-xs ${
              feedback.kind === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[230px_1fr]">
          {/* Admin Navigation Sidebar (Burger Dropdown on Mobile, Vertical Sidebar on Desktop) */}
          <aside className="space-y-3">
            <div className="relative lg:hidden">
              {(() => {
                const currentItem =
                  MENU_ITEMS.find((item) => item.id === activeTab) ??
                  MENU_ITEMS[0];
                const CurrentIcon = currentItem.icon;
                const currentCount = getTabCount(currentItem.id);
                return (
                  <button
                    type="button"
                    aria-expanded={mobileMenuOpen}
                    aria-label="Buka menu navigasi Admin Console"
                    onClick={() => setMobileMenuOpen((prev) => !prev)}
                    className="flex w-full items-center justify-between rounded-2xl border border-stone-200 bg-white px-4 py-3 text-xs font-semibold text-stone-900 shadow-sm"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <CurrentIcon
                        className="h-4 w-4 text-rose-700"
                        aria-hidden="true"
                      />
                      <span>{currentItem.label}</span>
                      {currentCount !== null && (
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                          {currentCount}
                        </span>
                      )}
                    </span>
                    {mobileMenuOpen ? (
                      <X className="h-4 w-4 text-stone-600" aria-hidden="true" />
                    ) : (
                      <Menu
                        className="h-4 w-4 text-stone-600"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })()}

              {mobileMenuOpen && (
                <nav
                  aria-label="Menu Admin Console Mobile"
                  className="mt-2 flex flex-col gap-1 rounded-2xl border border-stone-200 bg-white p-2 shadow-lg"
                >
                  {MENU_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    const count = getTabCount(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
                          active
                            ? 'bg-stone-900 text-white shadow-sm'
                            : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </span>
                        {count !== null && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                              active
                                ? 'bg-white/15 text-white'
                                : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              )}
            </div>

            <nav
              aria-label="Menu Admin Console"
              className="hidden flex-col gap-1.5 rounded-2xl border border-stone-200 bg-white p-2 lg:flex"
            >
              {MENU_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const count = getTabCount(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex shrink-0 items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
                      active
                        ? 'bg-stone-900 text-white shadow-sm'
                        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {count !== null && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                          active
                            ? 'bg-white/15 text-white'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="hidden rounded-2xl border border-stone-200 bg-white p-4 text-xs lg:block">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                Akun Login
              </p>
              <p className="mt-1 font-medium text-stone-800 truncate">
                {adminUser?.fullName || adminUser?.email}
              </p>
              <p className="text-[11px] text-stone-500 truncate">
                {adminUser?.email}
              </p>
            </div>
          </aside>

          {/* Main Tab Content */}
          <section className="space-y-6">
            {/* 1. OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-stone-200 bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                        Panel Kontrol Platform
                      </p>
                      <h2 className="mt-1 text-lg font-semibold text-stone-900">
                        Flower Garden Admin Console
                      </h2>
                      <p className="mt-1 text-xs text-stone-500">
                        Kelola akun klien, penugasan undangan, dan pratinjau 3
                        template aktif dalam satu tempat.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('users')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-stone-800 hover:bg-stone-50 transition"
                      >
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        Kelola Klien
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('invitations')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-stone-800 transition"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Buat Undangan
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  <div className="rounded-2xl border border-stone-200 bg-white p-4">
                    <p className="text-[11px] text-stone-500">Total Klien</p>
                    <p className="mt-1 text-2xl font-semibold text-stone-900">
                      {overview?.totalClients ?? 0}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-stone-200 bg-white p-4">
                    <p className="text-[11px] text-stone-500">Undangan Aktif</p>
                    <p className="mt-1 text-2xl font-semibold text-emerald-700">
                      {overview?.publishedInvitations ?? 0} /{' '}
                      {overview?.totalInvitations ?? 0}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-stone-200 bg-white p-4">
                    <p className="text-[11px] text-stone-500">Total Tamu</p>
                    <p className="mt-1 text-2xl font-semibold text-stone-900">
                      {overview?.totalGuests ?? 0}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-stone-200 bg-white p-4">
                    <p className="text-[11px] text-stone-500">RSVP &amp; Ucapan</p>
                    <p className="mt-1 text-2xl font-semibold text-rose-800">
                      {overview?.totalRsvps ?? 0} / {overview?.totalMessages ?? 0}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-stone-200 bg-white p-4 col-span-2 sm:col-span-1">
                    <p className="text-[11px] text-stone-500">
                      Revenue ({overview?.paidOrders ?? 0}/{overview?.totalOrders ?? 0})
                    </p>
                    <p className="mt-1 text-lg font-semibold text-emerald-700">
                      {formatIdr(overview?.totalRevenueIdr ?? 0)}
                    </p>
                  </div>
                </div>

                {/* Recent Invitations Quick List */}
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                      Undangan Terbaru ({invitations.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('invitations')}
                      className="text-xs font-medium text-rose-800 hover:underline"
                    >
                      Kelola Semua
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
                        <tr>
                          <th className="p-3.5">Slug &amp; Mempelai</th>
                          <th className="p-3.5">Pemilik</th>
                          <th className="p-3.5">Template</th>
                          <th className="p-3.5">Status</th>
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
                              Belum ada undangan yang dibuat.
                            </td>
                          </tr>
                        ) : (
                          invitations.slice(0, 5).map((inv) => (
                            <tr key={inv.id}>
                              <td className="p-3.5">
                                <span className="font-mono font-medium text-rose-800">
                                  /{inv.slug}
                                </span>
                                <span className="block text-[11px] text-stone-500">
                                  {inv.groom_name || 'Mempelai Pria'} &amp;{' '}
                                  {inv.bride_name || 'Mempelai Wanita'}
                                </span>
                              </td>
                              <td className="p-3.5 text-stone-600">
                                {inv.owner_email}
                              </td>
                              <td className="p-3.5 text-stone-600">
                                {getTemplateEntry(inv.template_id).shortName}
                              </td>
                              <td className="p-3.5">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                    inv.status === 'published'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : inv.status === 'draft'
                                        ? 'bg-amber-50 text-amber-700'
                                        : 'bg-stone-100 text-stone-600'
                                  }`}
                                >
                                  {inv.status}
                                </span>
                              </td>
                              <td className="p-3.5 text-right">
                                <Link
                                  href={`/${inv.slug}`}
                                  target="_blank"
                                  className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                                >
                                  <ExternalLink
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  Live
                                </Link>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 2. USERS MANAGEMENT */}
            {activeTab === 'users' && (
              <div className="space-y-6">
                <form
                  onSubmit={handleCreateUser}
                  className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4"
                >
                  <div className="border-b border-stone-100 pb-4">
                    <h2 className="text-sm font-semibold text-stone-900">
                      Buat Akun Klien / Admin Baru
                    </h2>
                    <p className="text-xs text-stone-500">
                      Akun klien dapat langsung login ke Client Area untuk
                      mengedit undangan yang ditugaskan.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <input
                      type="email"
                      required
                      placeholder="Email (cth: budi@email.com)"
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                    />
                    <input
                      type="text"
                      placeholder="Nama Lengkap / Pasangan"
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="Password (min 6 karakter)"
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                    />
                    <div className="flex gap-2">
                      <div className="w-32 shrink-0">
                        <CustomSelect
                          ariaLabel="Role user"
                          value={newUserRole}
                          onChange={(val) =>
                            setNewUserRole(val === 'admin' ? 'admin' : 'user')
                          }
                          options={[
                            { value: 'user', label: 'Client' },
                            { value: 'admin', label: 'Admin' },
                          ]}
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={creatingUser}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-stone-900 px-3 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50 transition"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Buat
                      </button>
                    </div>
                  </div>
                </form>

                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                      Daftar Akun ({filteredUsers.length})
                    </h3>
                    <div className="relative w-full sm:w-64">
                      <Search
                        className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        placeholder="Cari email / nama / role..."
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        className="w-full rounded-lg border border-stone-200 bg-stone-50 py-1.5 pl-8 pr-3 text-xs text-stone-900"
                      />
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
                        <tr>
                          <th className="p-3.5">Email</th>
                          <th className="p-3.5">Nama</th>
                          <th className="p-3.5">Role &amp; Kredit</th>
                          <th className="p-3.5">Undangan</th>
                          <th className="p-3.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {filteredUsers.length === 0 ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="p-6 text-center text-stone-400"
                            >
                              Tidak ada akun yang cocok dengan pencarian.
                            </td>
                          </tr>
                        ) : (
                          filteredUsers.map((u) => (
                            <tr key={u.id}>
                              <td className="p-3.5 font-medium text-stone-900">
                                {u.email}
                              </td>
                              <td className="p-3.5 text-stone-600">
                                {u.full_name || '-'}
                              </td>
                              <td className="p-3.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                      u.role === 'admin'
                                        ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                        : u.role === 'partner'
                                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                          : 'bg-stone-100 text-stone-700'
                                    }`}
                                  >
                                    {u.role}
                                  </span>
                                  {u.role === 'partner' && (
                                    <span className="rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-[10px] font-medium text-stone-700">
                                      {u.partner_credits ?? 0} Kredit
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="p-3.5 text-stone-600">
                                {u.invitation_count}
                              </td>
                              <td className="p-3.5 text-right">
                                <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                  {u.role !== 'admin' && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleUpdatePartner(u, {
                                            role:
                                              u.role === 'partner'
                                                ? 'user'
                                                : 'partner',
                                          })
                                        }
                                        className="rounded-md border border-stone-200 px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                                      >
                                        {u.role === 'partner'
                                          ? 'Jadikan User'
                                          : 'Jadikan Partner'}
                                      </button>
                                      {u.role === 'partner' && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleUpdatePartner(u, {
                                              creditDelta: 5,
                                            })
                                          }
                                          className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-900 hover:bg-amber-100"
                                        >
                                          +5 Kredit
                                        </button>
                                      )}
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => openResetPasswordModal(u)}
                                    className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-2.5 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-50 transition"
                                  >
                                    <KeyRound
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                    Reset Password
                                  </button>
                                  {u.id !== adminUser?.id && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDeleteTarget({ kind: 'user', row: u })
                                      }
                                      aria-label={`Hapus ${u.email}`}
                                      className="rounded-md border border-stone-200 p-1.5 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition"
                                    >
                                      <Trash2
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    </button>
                                  )}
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
            )}

            {/* 3. INVITATIONS PROVISIONING */}
            {activeTab === 'invitations' && (
              <div className="space-y-6">
                <form
                  onSubmit={handleCreateInvitation}
                  className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                    <div>
                      <h2 className="text-sm font-semibold text-stone-900">
                        Buat &amp; Tugaskan Undangan ke Klien
                      </h2>
                      <p className="text-xs text-stone-500">
                        Tentukan slug URL, template, dan data awal acara untuk
                        akun klien terpilih.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {(['published', 'draft'] as const).map((statusOption) => (
                        <button
                          key={statusOption}
                          type="button"
                          onClick={() => setInvStatus(statusOption)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                            invStatus === statusOption
                              ? 'bg-stone-900 text-white'
                              : 'border border-stone-200 bg-white text-stone-600'
                          }`}
                        >
                          {statusOption}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-stone-700">
                        Akun Klien Pemilik
                      </label>
                      <CustomSelect
                        ariaLabel="Akun Klien Pemilik"
                        value={invUserId}
                        onChange={setInvUserId}
                        options={users.map((u) => ({
                          value: u.id,
                          label: `${u.email}${u.full_name ? ` (${u.full_name})` : ''}`,
                        }))}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-stone-700">
                        Slug URL (cth: andi-sari)
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="andi-sari"
                        value={invSlug}
                        onChange={(e) => setInvSlug(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-stone-700">
                        Template
                      </label>
                      <CustomSelect
                        ariaLabel="Template"
                        value={invTemplateId}
                        onChange={(nextTpl) => {
                          const slug = nextTpl as TemplateSlug;
                          setInvTemplateId(slug);
                          const entry = getTemplateEntry(slug);
                          setInvThemePreset(entry.presets[0] ?? 'gold');
                        }}
                        options={TEMPLATE_REGISTRY.map((tpl) => ({
                          value: tpl.slug,
                          label: tpl.name,
                        }))}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-stone-700">
                        Preset Warna
                      </label>
                      <CustomSelect
                        ariaLabel="Preset Warna"
                        value={invThemePreset}
                        onChange={setInvThemePreset}
                        options={selectedFormTemplate.presets.map((p) => ({
                          value: p,
                          label: p,
                        }))}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-stone-700">
                        Mempelai Pria
                      </label>
                      <input
                        type="text"
                        placeholder="Andi"
                        value={invGroom}
                        onChange={(e) => setInvGroom(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-stone-700">
                        Mempelai Wanita
                      </label>
                      <input
                        type="text"
                        placeholder="Sari"
                        value={invBride}
                        onChange={(e) => setInvBride(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-stone-700">
                        Tanggal Acara
                      </label>
                      <input
                        type="date"
                        value={invDate}
                        onChange={(e) => setInvDate(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-stone-700">
                        Waktu / Jam
                      </label>
                      <input
                        type="text"
                        placeholder="09:00 WIB"
                        value={invTime}
                        onChange={(e) => setInvTime(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-stone-700">
                        Lokasi Acara
                      </label>
                      <input
                        type="text"
                        placeholder="Gedung / Hotel / Alamat"
                        value={invLocation}
                        onChange={(e) => setInvLocation(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={creatingInv}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-5 py-2.5 text-xs font-medium uppercase tracking-wider text-white hover:bg-stone-800 disabled:opacity-50 transition"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {creatingInv ? 'Menyimpan...' : 'Buat Undangan'}
                  </button>
                </form>

                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                      Daftar Undangan ({filteredInvitations.length})
                    </h3>
                    <div className="relative w-full sm:w-64">
                      <Search
                        className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        placeholder="Cari slug / mempelai / pemilik..."
                        value={invitationSearch}
                        onChange={(e) => setInvitationSearch(e.target.value)}
                        className="w-full rounded-lg border border-stone-200 bg-stone-50 py-1.5 pl-8 pr-3 text-xs text-stone-900"
                      />
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
                        <tr>
                          <th className="p-3.5">Slug &amp; Mempelai</th>
                          <th className="p-3.5">Pemilik</th>
                          <th className="p-3.5">Template</th>
                          <th className="p-3.5">Status</th>
                          <th className="p-3.5">Paket &amp; Masa Aktif</th>
                          <th className="p-3.5">Tamu / RSVP</th>
                          <th className="p-3.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {filteredInvitations.length === 0 ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="p-6 text-center text-stone-400"
                            >
                              Tidak ada undangan yang cocok dengan pencarian.
                            </td>
                          </tr>
                        ) : (
                          filteredInvitations.map((inv) => (
                            <tr key={inv.id}>
                              <td className="p-3.5">
                                <span className="font-mono font-medium text-rose-800">
                                  /{inv.slug}
                                </span>
                                <span className="block text-[11px] text-stone-500">
                                  {inv.groom_name} &amp; {inv.bride_name}
                                </span>
                              </td>
                              <td className="p-3.5 text-stone-600">
                                {inv.owner_email}
                              </td>
                              <td className="p-3.5 min-w-[165px]">
                                <CustomSelect
                                  compact
                                  ariaLabel={`Template untuk ${inv.slug}`}
                                  value={inv.template_id}
                                  onChange={(val) =>
                                    handleQuickUpdateInvitation(inv.id, {
                                      template_id: val,
                                    })
                                  }
                                  options={TEMPLATE_REGISTRY.map((tpl) => ({
                                    value: tpl.slug,
                                    label: tpl.shortName,
                                  }))}
                                />
                              </td>
                              <td className="p-3.5 min-w-[125px]">
                                <CustomSelect
                                  compact
                                  ariaLabel={`Status untuk ${inv.slug}`}
                                  value={inv.status}
                                  onChange={(val) =>
                                    handleQuickUpdateInvitation(inv.id, {
                                      status: val,
                                    })
                                  }
                                  options={[
                                    { value: 'published', label: 'published' },
                                    { value: 'draft', label: 'draft' },
                                    { value: 'archived', label: 'archived' },
                                  ]}
                                />
                              </td>
                              <td className="p-3.5 min-w-[180px] space-y-1.5">
                                <CustomSelect
                                  compact
                                  ariaLabel={`Paket untuk ${inv.slug}`}
                                  value={inv.plan_tier || 'gold'}
                                  onChange={(val) =>
                                    void handleUpdateInvitationPlan(inv.id, {
                                      plan_tier: val as PlanTier,
                                      status:
                                        val !== 'trial' ? 'published' : undefined,
                                    })
                                  }
                                  options={[
                                    { value: 'trial', label: 'Trial' },
                                    { value: 'gold', label: 'Gold' },
                                    { value: 'platinum', label: 'Platinum' },
                                  ]}
                                />
                                <div className="flex flex-wrap items-center gap-1 text-[10px] text-stone-500">
                                  <span>
                                    {inv.expires_at
                                      ? new Date(
                                          inv.expires_at
                                        ).toLocaleDateString('id-ID')
                                      : 'Lifetime'}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={updatingPlanId === inv.id}
                                    onClick={() =>
                                      void handleUpdateInvitationPlan(inv.id, {
                                        extend_days: 180,
                                      })
                                    }
                                    className="rounded border border-stone-200 px-1.5 py-0.5 font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                                  >
                                    +180h
                                  </button>
                                  <button
                                    type="button"
                                    disabled={updatingPlanId === inv.id}
                                    onClick={() =>
                                      void handleUpdateInvitationPlan(inv.id, {
                                        lifetime: true,
                                      })
                                    }
                                    className="rounded border border-stone-200 px-1.5 py-0.5 font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                                  >
                                    Lifetime
                                  </button>
                                </div>
                              </td>
                              <td className="p-3.5 text-stone-600">
                                {inv.guest_count} / {inv.rsvp_count}
                              </td>
                              <td className="p-3.5 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <Link
                                    href={`/${inv.slug}`}
                                    target="_blank"
                                    className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-2.5 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-50 transition"
                                  >
                                    <ExternalLink
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                    Live
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteTarget({
                                        kind: 'invitation',
                                        row: inv,
                                      })
                                    }
                                    aria-label={`Hapus ${inv.slug}`}
                                    className="rounded-md border border-stone-200 p-1.5 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition"
                                  >
                                    <Trash2
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  </button>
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
            )}

            {/* 4. ORDERS & REVENUE */}
            {activeTab === 'orders' && (
              <div className="space-y-6">
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-4">
                    <div>
                      <h2 className="text-sm font-semibold text-stone-900">
                        Pesanan &amp; Pembayaran ({orders.length})
                      </h2>
                      <p className="text-xs text-stone-500">
                        Total revenue lunas:{' '}
                        <span className="font-semibold text-emerald-700">
                          {formatIdr(overview?.totalRevenueIdr ?? 0)}
                        </span>
                      </p>
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search
                        className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        placeholder="Cari invoice / email / slug..."
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        className="w-full rounded-lg border border-stone-200 bg-stone-50 py-1.5 pl-8 pr-3 text-xs text-stone-900"
                      />
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
                        <tr>
                          <th className="p-3.5">Invoice</th>
                          <th className="p-3.5">Klien &amp; Slug</th>
                          <th className="p-3.5">Paket</th>
                          <th className="p-3.5">Nominal</th>
                          <th className="p-3.5">Status</th>
                          <th className="p-3.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {orders
                          .filter(
                            (o) =>
                              o.order_code
                                .toLowerCase()
                                .includes(orderSearch.toLowerCase()) ||
                              (o.owner_email ?? '')
                                .toLowerCase()
                                .includes(orderSearch.toLowerCase()) ||
                              (o.invitation_slug ?? '')
                                .toLowerCase()
                                .includes(orderSearch.toLowerCase())
                          )
                          .map((ord) => (
                            <tr key={ord.id}>
                              <td className="p-3.5 font-mono text-[11px] font-medium text-stone-900">
                                {ord.order_code}
                              </td>
                              <td className="p-3.5">
                                <span className="font-medium text-stone-900">
                                  /{ord.invitation_slug}
                                </span>
                                <span className="block text-[11px] text-stone-500">
                                  {ord.owner_email}
                                </span>
                              </td>
                              <td className="p-3.5 text-stone-700">
                                {ord.plan_name || ord.plan_id}
                              </td>
                              <td className="p-3.5 font-medium text-stone-900">
                                {formatIdr(ord.amount_idr)}
                              </td>
                              <td className="p-3.5">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                    ord.status === 'paid'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : ord.status === 'pending'
                                        ? 'bg-amber-50 text-amber-700'
                                        : 'bg-stone-100 text-stone-500'
                                  }`}
                                >
                                  {ord.status}
                                </span>
                              </td>
                              <td className="p-3.5 text-right">
                                {ord.status === 'pending' ? (
                                  <button
                                    type="button"
                                    disabled={processingOrderId === ord.id}
                                    onClick={() => void handleMarkOrderPaid(ord)}
                                    className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                                  >
                                    {processingOrderId === ord.id
                                      ? 'Memproses...'
                                      : 'Tandai Lunas'}
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-stone-400">
                                    {ord.paid_at
                                      ? new Date(ord.paid_at).toLocaleDateString(
                                          'id-ID'
                                        )
                                      : '-'}
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        {orders.length === 0 && (
                          <tr>
                            <td
                              colSpan={6}
                              className="p-6 text-center text-stone-400"
                            >
                              Belum ada pesanan masuk.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 5. PERPUSTAKAAN MUSIK */}
            {activeTab === 'music' && (
              <div className="space-y-6">
                <form
                  onSubmit={handleUploadMusic}
                  className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4"
                >
                  <div>
                    <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-stone-900">
                      <Upload className="h-4 w-4 text-rose-700" aria-hidden="true" />
                      Unggah Musik Latar ke Server (serve/uploads/music)
                    </h2>
                    <p className="text-xs text-stone-500">
                      Format didukung: .mp3, .m4a, .ogg, .wav (maks 20 MB). File yang ditaruh langsung di folder serve/uploads/music juga terdeteksi otomatis.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-stone-600">
                        Judul Lagu (Opsional)
                      </label>
                      <input
                        type="text"
                        placeholder="cth: Akad Payung Teduh (Instrumental)"
                        value={musicTitle}
                        onChange={(e) => setMusicTitle(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-stone-600">
                        File Audio *
                      </label>
                      <input
                        type="file"
                        accept=".mp3,.m4a,.ogg,.wav,audio/*"
                        onChange={(e) =>
                          setMusicFile(e.target.files?.[0] ?? null)
                        }
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-700 file:mr-3 file:rounded-md file:border-0 file:bg-stone-100 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-stone-700"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={uploadingMusic || !musicFile}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    {uploadingMusic ? 'Mengunggah...' : 'Unggah ke Perpustakaan'}
                  </button>
                </form>

                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                  <div className="border-b border-stone-100 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                      Daftar Lagu Tersedia ({musicTracks.length})
                    </h3>
                  </div>
                  {musicTracks.length === 0 ? (
                    <p className="p-6 text-center text-xs text-stone-400">
                      Belum ada file musik di serve/uploads/music.
                    </p>
                  ) : (
                    <div className="divide-y divide-stone-100">
                      {musicTracks.map((track) => (
                        <div
                          key={track.filename}
                          className="flex flex-wrap items-center justify-between gap-3 p-4"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-stone-900">
                              {track.title}
                            </p>
                            <p className="truncate font-mono text-[11px] text-stone-400">
                              {track.mimeType === 'video/youtube'
                                ? track.url
                                : `${track.filename} · ${(track.sizeBytes / (1024 * 1024)).toFixed(2)} MB`}
                            </p>
                          </div>
                          {track.mimeType === 'video/youtube' ? (
                            <a
                              href={track.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center rounded-md border border-stone-200 bg-stone-50 px-3 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-100"
                            >
                              Pratinjau YouTube
                            </a>
                          ) : (
                            <audio
                              controls
                              preload="none"
                              src={resolveApiMediaUrl(track.url)}
                              className="h-8 w-full sm:w-64"
                            />
                          )}
                          {!track.filename.startsWith('preset-') && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteMusic(track.filename)}
                              aria-label={`Hapus ${track.filename}`}
                              className="rounded-md border border-stone-200 p-2 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 6. TEMPLATE & PREVIEW (Matches Client Area) */}
            {activeTab === 'template' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-stone-900">
                        Katalog 3 Template &amp; Preset Tema
                      </h2>
                      <p className="text-xs text-stone-500">
                        Pratinjau langsung tampilan setiap template &amp; preset
                        warna sebelum menugaskannya ke klien.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleUsePreviewedTemplate}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 transition"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Gunakan untuk Klien Baru
                    </button>
                  </div>

                  {/* 3 Template Cards */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {TEMPLATE_REGISTRY.map((tpl) => {
                      const isSelected = previewTemplateSlug === tpl.slug;
                      return (
                        <button
                          key={tpl.slug}
                          type="button"
                          onClick={() => {
                            setPreviewTemplateSlug(tpl.slug);
                            setPreviewPreset(
                              tpl.presets.includes(previewPreset)
                                ? previewPreset
                                : tpl.presets[0]
                            );
                          }}
                          className={`flex flex-col overflow-hidden rounded-xl border text-left transition ${
                            isSelected
                              ? 'border-stone-900 ring-2 ring-stone-900/15 bg-stone-50'
                              : 'border-stone-200 bg-white hover:border-stone-400'
                          }`}
                        >
                          <div className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={tpl.previewImage}
                              alt={tpl.name}
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-stone-900/80 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-300">
                              <Sparkles
                                className="h-2.5 w-2.5"
                                aria-hidden="true"
                              />
                              {tpl.tier}
                            </span>
                          </div>
                          <div className="p-3.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-stone-900">
                                {tpl.name}
                              </span>
                              {isSelected && (
                                <Check
                                  className="h-4 w-4 text-emerald-600 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <p className="mt-1 text-[11px] text-stone-500 line-clamp-2">
                              {tpl.tagline}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick Theme Preset Switcher */}
                  <div className="border-t border-stone-100 pt-4">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      Preset Warna untuk {previewTemplateEntry.shortName}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {previewTemplateEntry.presets.map((preset) => {
                        const active = previewPreset === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setPreviewPreset(preset)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition ${
                              active
                                ? 'border-stone-900 bg-stone-900 text-white'
                                : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
                            }`}
                          >
                            {preset}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Live Embedded Previewer (Matches Client Area) */}
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-900 text-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-medium text-stone-950">
                        Demo {previewTemplateEntry.shortName}
                      </span>
                      <span className="rounded-md bg-stone-800 px-2.5 py-1 text-[11px] capitalize text-stone-300">
                        {previewPreset}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewViewport('mobile')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs ${
                          previewViewport === 'mobile'
                            ? 'bg-white text-stone-900 font-medium'
                            : 'text-stone-300'
                        }`}
                      >
                        <Smartphone
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        Mobile
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewViewport('desktop')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs ${
                          previewViewport === 'desktop'
                            ? 'bg-white text-stone-900 font-medium'
                            : 'text-stone-300'
                        }`}
                      >
                        <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                        Desktop
                      </button>
                      <Link
                        href={previewIframeSrc}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-md border border-stone-700 px-2.5 py-1 text-xs text-stone-200 hover:bg-stone-800"
                      >
                        <ExternalLink
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        Tab Baru
                      </Link>
                    </div>
                  </div>

                  <div className="flex justify-center bg-stone-950 p-4">
                    <div
                      className={`h-[640px] overflow-hidden rounded-xl border border-stone-700 bg-white transition-all ${
                        previewViewport === 'mobile'
                          ? 'w-full max-w-[390px]'
                          : 'w-full'
                      }`}
                    >
                      <iframe
                        key={previewIframeSrc}
                        title="Admin Template Preview"
                        src={previewIframeSrc}
                        className="h-full w-full border-0"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Reset Password Modal */}
      {resetTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-password-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-[2px]"
          onClick={() => {
            if (!resettingPassword) {
              setResetTarget(null);
              setResetPasswordValue('');
              setResetError(null);
            }
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="reset-password-title"
                  className="text-sm font-semibold text-stone-900"
                >
                  Reset Password Akun
                </h2>
                <p className="mt-1 text-xs text-stone-500">
                  Masukkan password baru untuk{' '}
                  <span className="font-medium text-stone-800">
                    {resetTarget.email}
                  </span>
                  .
                </p>
              </div>
              <button
                type="button"
                disabled={resettingPassword}
                onClick={() => {
                  setResetTarget(null);
                  setResetPasswordValue('');
                  setResetError(null);
                }}
                aria-label="Tutup modal"
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleConfirmResetPassword} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">
                  Password Baru (min 6 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoFocus
                  placeholder="Masukkan password baru..."
                  value={resetPasswordValue}
                  onChange={(e) => setResetPasswordValue(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none"
                />
              </div>

              {resetError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {resetError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={resettingPassword}
                  onClick={() => {
                    setResetTarget(null);
                    setResetPasswordValue('');
                    setResetError(null);
                  }}
                  className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={resettingPassword}
                  className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                >
                  {resettingPassword ? 'Menyimpan...' : 'Simpan Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-[2px]"
          onClick={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="flex-1">
                <h2
                  id="confirm-delete-title"
                  className="text-sm font-semibold text-stone-900"
                >
                  {deleteTarget.kind === 'user'
                    ? 'Hapus Akun Klien?'
                    : 'Hapus Undangan?'}
                </h2>
                <p className="mt-1 text-xs text-stone-600">
                  {deleteTarget.kind === 'user' ? (
                    <>
                      Akun{' '}
                      <span className="font-medium text-stone-900">
                        {deleteTarget.row.email}
                      </span>{' '}
                      beserta seluruh undangan miliknya akan dihapus permanen.
                    </>
                  ) : (
                    <>
                      Undangan{' '}
                      <span className="font-mono font-medium text-rose-800">
                        /{deleteTarget.row.slug}
                      </span>{' '}
                      beserta daftar tamu, RSVP, dan ucapan akan dihapus
                      permanen.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? 'Menghapus...' : 'Hapus Permanen'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
