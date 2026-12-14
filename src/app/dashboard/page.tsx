'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as XLSX from 'xlsx';
import {
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Crown,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Home,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquareHeart,
  Monitor,
  Palette,
  PenSquare,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Send,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  apiFetch,
  formatIdr,
  type BillingOrder,
  type BillingPlan,
  type GatewayMode,
  type InvitationAnalyticsResponse,
  type InvitationRecord,
  type PlanTier,
  type SessionUser,
  type ShareMessagePreset,
} from '@/lib/api';
import {
  SHARE_PLACEHOLDERS,
  SHARE_PRESET_TEMPLATES,
  buildWhatsAppShareUrl,
  exportGuestsToExcel,
  exportRsvpRecapToExcel,
  normalizeWhatsAppNumber,
  renderShareMessage,
  resolveShareTemplate,
  type DeviceLockOverride,
  type ExportGuestMessage,
  type ExportRsvpSummary,
  type InvitedChannel,
  type ShareableGuest,
} from '@/lib/guest-share';
import { formatDisplayDate } from '@/lib/invitation-helpers';
import {
  TEMPLATE_REGISTRY,
  getTemplateEntry,
  type TemplateSlug,
} from '@/templates/registry';
import InvitationContentEditor from '@/components/InvitationContentEditor';

type Guest = ShareableGuest;
type RsvpSummary = ExportRsvpSummary;
type GuestMessageRow = ExportGuestMessage;

type ClientMenuTab =
  | 'overview'
  | 'edit'
  | 'template'
  | 'guests'
  | 'rsvp'
  | 'billing';

const RESERVED_SLUGS = new Set([
  'admin',
  'api',
  'checkin',
  'dashboard',
  'images',
  'login',
  'partner',
  'preview',
  'register',
  'templates',
  '_next',
]);

const MENU_ITEMS: Array<{
  id: ClientMenuTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'edit', label: 'Edit Undangan', icon: PenSquare },
  { id: 'template', label: 'Template & Preview', icon: Palette },
  { id: 'guests', label: 'Daftar Tamu & WA', icon: Users },
  { id: 'rsvp', label: 'RSVP & Ucapan', icon: MessageSquareHeart },
  { id: 'billing', label: 'Paket & Pembayaran', icon: CreditCard },
];

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<ClientMenuTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const [invitations, setInvitations] = useState<InvitationRecord[]>([]);
  const [selectedInvId, setSelectedInvId] = useState<string>('');
  const [invitation, setInvitation] = useState<InvitationRecord | null>(null);

  // Guests state
  const [guests, setGuests] = useState<Guest[]>([]);
  const [guestSearch, setGuestSearch] = useState('');
  const [guestStatusFilter, setGuestStatusFilter] = useState<
    'all' | 'pending' | 'sent'
  >('all');
  const [guestOpenFilter, setGuestOpenFilter] = useState<
    'all' | 'opened' | 'unopened'
  >('all');
  const [analytics, setAnalytics] = useState<InvitationAnalyticsResponse | null>(
    null
  );
  const [updatingGuestId, setUpdatingGuestId] = useState<string | null>(null);
  const [shareDraft, setShareDraft] = useState<{
    invId: string;
    preset: ShareMessagePreset;
    template: string;
  } | null>(null);
  const [securityDraft, setSecurityDraft] = useState<{
    invId: string;
    deviceLockEnabled: boolean;
    requireGuestCode: boolean;
    lockNotice: string;
  } | null>(null);
  const [checkinDraft, setCheckinDraft] = useState<{
    invId: string;
    enabled: boolean;
    woPin: string;
  } | null>(null);
  const [copiedWoLink, setCopiedWoLink] = useState(false);
  const [tableEdits, setTableEdits] = useState<Record<string, string>>({});
  const [maxPaxEdits, setMaxPaxEdits] = useState<Record<string, string>>({});
  const [newGuestName, setNewGuestName] = useState('');
  const [newGuestWa, setNewGuestWa] = useState('');
  const [newGuestCategory, setNewGuestCategory] = useState('Umum');
  const [addingGuest, setAddingGuest] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedPublicUrl, setCopiedPublicUrl] = useState(false);

  // RSVP & Guestbook state
  const [rsvpSummary, setRsvpSummary] = useState<RsvpSummary>({
    total: 0,
    hadir: 0,
    tidak: 0,
    mungkin: 0,
    totalGuests: 0,
    data: [],
  });
  const [messages, setMessages] = useState<GuestMessageRow[]>([]);

  // Billing & Plans state
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [orders, setOrders] = useState<BillingOrder[]>([]);
  const [gatewayMode, setGatewayMode] = useState<GatewayMode>('manual_sandbox');
  const [canSimulatePayments, setCanSimulatePayments] = useState(false);
  const [checkingOutPlan, setCheckingOutPlan] = useState<PlanTier | null>(null);
  const [simulatingOrderCode, setSimulatingOrderCode] = useState<string | null>(
    null
  );

  // Template preview state
  const [previewViewport, setPreviewViewport] = useState<'mobile' | 'desktop'>(
    'mobile'
  );
  const [previewMode, setPreviewMode] = useState<'live' | 'demo'>('live');

  const fetchInvitationSubData = useCallback(async (invitationId: string) => {
    const [guestsRes, rsvpRes, msgRes, ordersRes, analyticsRes] =
      await Promise.all([
        apiFetch(`/api/guests?invitationId=${encodeURIComponent(invitationId)}`),
        apiFetch(`/api/rsvp/manage?invitationId=${encodeURIComponent(invitationId)}`),
        apiFetch(
          `/api/guestbook/manage?invitationId=${encodeURIComponent(invitationId)}`
        ),
        apiFetch(
          `/api/billing/orders?invitationId=${encodeURIComponent(invitationId)}`
        ),
        apiFetch(
          `/api/guests/analytics?invitationId=${encodeURIComponent(invitationId)}`
        ),
      ]);

    if (guestsRes.ok) {
      const payload = (await guestsRes.json()) as { guests?: Guest[] };
      setGuests(payload.guests ?? []);
    }
    if (rsvpRes.ok) {
      const payload = (await rsvpRes.json()) as RsvpSummary;
      setRsvpSummary(payload);
    }
    if (msgRes.ok) {
      const payload = (await msgRes.json()) as { messages?: GuestMessageRow[] };
      setMessages(payload.messages ?? []);
    }
    if (ordersRes.ok) {
      const payload = (await ordersRes.json()) as { orders?: BillingOrder[] };
      setOrders(payload.orders ?? []);
    }
    if (analyticsRes.ok) {
      const payload =
        (await analyticsRes.json()) as InvitationAnalyticsResponse;
      setAnalytics(payload);
    } else {
      setAnalytics(null);
    }
  }, []);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const authRes = await apiFetch('/api/auth/me');
        if (!authRes.ok) {
          router.push('/login');
          return;
        }
        const authPayload = (await authRes.json()) as { user?: SessionUser };
        setUser(authPayload.user ?? null);

        const invRes = await apiFetch('/api/invitations');
        const invPayload = (await invRes.json()) as {
          invitation?: InvitationRecord | null;
          invitations?: InvitationRecord[];
          error?: string;
        };

        const plansRes = await apiFetch('/api/billing/plans');
        if (plansRes.ok) {
          const plansPayload = (await plansRes.json()) as {
            plans?: BillingPlan[];
            gatewayMode?: GatewayMode;
            canSimulatePayments?: boolean;
          };
          setPlans(plansPayload.plans ?? []);
          if (plansPayload.gatewayMode) {
            setGatewayMode(plansPayload.gatewayMode);
          }
          setCanSimulatePayments(Boolean(plansPayload.canSimulatePayments));
        }

        if (!invRes.ok) {
          setFeedback({
            kind: 'error',
            text: invPayload.error || 'Gagal memuat data undangan.',
          });
        }

        const list = invPayload.invitations ?? (invPayload.invitation ? [invPayload.invitation] : []);
        setInvitations(list);

        if (list[0]) {
          setSelectedInvId(list[0].id);
          setInvitation(list[0]);
          await fetchInvitationSubData(list[0].id);
        }
      } catch {
        setFeedback({
          kind: 'error',
          text: 'Gagal terhubung ke server backend.',
        });
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [router, fetchInvitationSubData]);

  const handleSelectInvitation = async (nextId: string) => {
    const found = invitations.find((item) => item.id === nextId);
    if (!found) return;
    setSelectedInvId(found.id);
    setInvitation(found);
    setFeedback(null);
    await fetchInvitationSubData(found.id);
  };

  const persistInvitationChanges = async (
    patch: Partial<InvitationRecord>,
    successText: string
  ) => {
    if (!invitation) return;
    setSaving(true);
    setFeedback(null);

    const nextInvitation = { ...invitation, ...patch };
    try {
      const res = await apiFetch('/api/invitations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: nextInvitation.id,
          template_id: nextInvitation.template_id,
          theme_preset: nextInvitation.theme_preset,
          status: nextInvitation.status,
          groom_name: nextInvitation.groom_name,
          groom_full_name: nextInvitation.groom_full_name ?? '',
          bride_name: nextInvitation.bride_name,
          bride_full_name: nextInvitation.bride_full_name ?? '',
          event_date: nextInvitation.event_date,
          event_time: nextInvitation.event_time,
          location: nextInvitation.location,
          maps_url: nextInvitation.maps_url,
          music_url: nextInvitation.music_url ?? '',
          hashtag: nextInvitation.hashtag ?? '',
          footer_text: nextInvitation.footer_text ?? '',
          content: nextInvitation.content ?? {},
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        invitation?: InvitationRecord;
        error?: string;
      } | null;

      if (!res.ok) {
        setFeedback({
          kind: 'error',
          text: `Gagal menyimpan: ${payload?.error || 'Terjadi kesalahan.'}`,
        });
      } else {
        const saved = payload?.invitation ?? nextInvitation;
        setInvitation(saved);
        setInvitations((prev) =>
          prev.map((item) => (item.id === saved.id ? saved : item))
        );
        setFeedback({ kind: 'success', text: successText });
      }
    } catch {
      setFeedback({ kind: 'error', text: 'Gagal menyimpan: Koneksi terganggu.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveInvitationForm = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistInvitationChanges(
      {},
      'Perubahan data undangan berhasil disimpan!'
    );
  };

  const handleAddSingleGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invitation || !newGuestName.trim()) return;
    setAddingGuest(true);
    setFeedback(null);

    try {
      const res = await apiFetch('/api/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invitationId: invitation.id,
          guest_name: newGuestName.trim(),
          whatsapp: newGuestWa.trim() || null,
          category: newGuestCategory.trim() || 'Umum',
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setFeedback({
          kind: 'error',
          text: payload?.error || 'Gagal menambahkan tamu.',
        });
      } else {
        setNewGuestName('');
        setNewGuestWa('');
        setNewGuestCategory('Umum');
        await fetchInvitationSubData(invitation.id);
        setFeedback({ kind: 'success', text: 'Tamu berhasil ditambahkan.' });
      }
    } catch {
      setFeedback({ kind: 'error', text: 'Koneksi terganggu.' });
    } finally {
      setAddingGuest(false);
    }
  };

  const handleDeleteGuest = async (guestId: string) => {
    if (!invitation) return;
    const res = await apiFetch(`/api/guests/${encodeURIComponent(guestId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setGuests((prev) => prev.filter((g) => g.id !== guestId));
      setFeedback({ kind: 'success', text: 'Tamu dihapus.' });
    }
  };

  const handleDownloadTemplate = () => {
    const sample = [
      {
        'Nama Tamu': 'Budi Santoso & Partner',
        'No WhatsApp': '6281234567890',
        Kategori: 'Teman Kantor',
      },
      {
        'Nama Tamu': 'Keluarga Besar Bpk. Ahmad',
        'No WhatsApp': '',
        Kategori: 'Keluarga',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Daftar Tamu');
    XLSX.writeFile(wb, 'Format_Tamu_FlowerGarden.xlsx');
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !invitation) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const data = new Uint8Array(evt.target?.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);

      const newGuests = rows
        .map((row) => ({
          guest_name: String(row['Nama Tamu'] || row['Nama'] || '').trim(),
          whatsapp:
            String(row['No WhatsApp'] || row['WA'] || '').trim() || null,
          category: String(row['Kategori'] || 'Umum').trim(),
          guest_code: Math.random().toString(36).substring(2, 8),
        }))
        .filter((g) => g.guest_name.length > 0);

      if (newGuests.length === 0) {
        setFeedback({
          kind: 'error',
          text: 'Tidak ada nama tamu ditemukan. Pastikan nama kolom pertama adalah "Nama Tamu".',
        });
        return;
      }

      try {
        const res = await apiFetch('/api/guests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            invitationId: invitation.id,
            guests: newGuests,
          }),
        });
        const payload = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;

        if (!res.ok) {
          setFeedback({
            kind: 'error',
            text: `Gagal impor: ${payload?.error || 'Terjadi kesalahan.'}`,
          });
        } else {
          await fetchInvitationSubData(invitation.id);
          setFeedback({
            kind: 'success',
            text: `Berhasil menambahkan ${newGuests.length} tamu dari Excel!`,
          });
        }
      } catch {
        setFeedback({ kind: 'error', text: 'Gagal impor: Koneksi terganggu.' });
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleCopyPublicLink = () => {
    if (!invitation) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    navigator.clipboard.writeText(`${origin}/${invitation.slug}`);
    setCopiedPublicUrl(true);
    setTimeout(() => setCopiedPublicUrl(false), 2000);
  };

  const buildGuestInviteText = (guestName: string, guestCode: string): string => {
    if (!invitation) return '';
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const inviteLink = `${origin}/${invitation.slug}?to=${guestCode}`;
    const coupleName = `${invitation.groom_name} & ${invitation.bride_name}`;
    const eventDate = formatDisplayDate(
      invitation.event_date,
      invitation.event_date || '-'
    );
    const location = invitation.location?.trim() || '-';
    const template =
      shareDraft?.invId === invitation.id
        ? shareDraft.template
        : resolveShareTemplate(invitation.content?.shareMessage);

    return renderShareMessage(template, {
      guestName,
      coupleName,
      eventDate,
      location,
      link: inviteLink,
    });
  };

  const updateGuestInviteStatus = async (
    guestId: string,
    invited: boolean,
    channel: InvitedChannel = 'manual'
  ) => {
    setUpdatingGuestId(guestId);
    try {
      const res = await apiFetch(
        `/api/guests/${encodeURIComponent(guestId)}/invite-status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ invited, channel }),
        }
      );
      if (res.ok) {
        const payload = (await res.json()) as { guest?: Guest };
        if (payload.guest) {
          setGuests((prev) =>
            prev.map((g) => (g.id === guestId ? payload.guest! : g))
          );
        }
      } else {
        setFeedback({
          kind: 'error',
          text: 'Gagal memperbarui status kirim tamu.',
        });
      }
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal memperbarui status kirim: koneksi terganggu.',
      });
    } finally {
      setUpdatingGuestId(null);
    }
  };

  const handleCopyInviteText = (guest: Guest) => {
    if (!invitation) return;
    const waText = buildGuestInviteText(guest.guest_name, guest.guest_code);
    navigator.clipboard.writeText(waText);
    setCopiedId(guest.id);
    setTimeout(() => setCopiedId(null), 2000);
    if (!guest.invited_at) {
      void updateGuestInviteStatus(guest.id, true, 'manual');
    }
  };

  const handleOpenWhatsAppShare = (guest: Guest) => {
    if (!invitation) return;
    const phone = normalizeWhatsAppNumber(guest.whatsapp);
    if (!phone) return;
    const waText = buildGuestInviteText(guest.guest_name, guest.guest_code);
    const waUrl = buildWhatsAppShareUrl(phone, waText);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    void updateGuestInviteStatus(guest.id, true, 'whatsapp');
  };

  const handleSaveShareTemplate = async () => {
    if (!invitation) return;
    const currentPreset: ShareMessagePreset =
      shareDraft?.invId === invitation.id
        ? shareDraft.preset
        : (invitation.content?.shareMessage?.preset ?? 'formal');
    const currentTemplate =
      shareDraft?.invId === invitation.id
        ? shareDraft.template
        : resolveShareTemplate(invitation.content?.shareMessage);

    await persistInvitationChanges(
      {
        content: {
          ...(invitation.content ?? {}),
          shareMessage: {
            preset: currentPreset,
            template: currentTemplate,
          },
        },
      },
      'Template pesan undangan berhasil disimpan!'
    );
    setShareDraft(null);
  };

  const handleSaveSecuritySettings = async () => {
    if (!invitation) return;
    const savedSecurity = invitation.content?.security;
    const currentDeviceLock =
      securityDraft?.invId === invitation.id
        ? securityDraft.deviceLockEnabled
        : Boolean(savedSecurity?.deviceLockEnabled);
    const currentRequireGuestCode =
      securityDraft?.invId === invitation.id
        ? securityDraft.requireGuestCode
        : Boolean(savedSecurity?.requireGuestCode);
    const currentNotice =
      securityDraft?.invId === invitation.id
        ? securityDraft.lockNotice
        : (savedSecurity?.lockNotice ?? '');

    await persistInvitationChanges(
      {
        content: {
          ...(invitation.content ?? {}),
          security: {
            deviceLockEnabled: currentDeviceLock,
            requireGuestCode: currentRequireGuestCode,
            lockNotice: currentNotice.trim() || undefined,
          },
        },
      },
      'Pengaturan kunci perangkat pertama berhasil disimpan!'
    );
    setSecurityDraft(null);
  };

  const handleSaveCheckinSettings = async () => {
    if (!invitation) return;
    const savedCheckin = invitation.content?.checkin;
    const currentEnabled =
      checkinDraft?.invId === invitation.id
        ? checkinDraft.enabled
        : savedCheckin?.enabled !== false;
    const currentPin =
      checkinDraft?.invId === invitation.id
        ? checkinDraft.woPin
        : (savedCheckin?.woPin ?? '');

    await persistInvitationChanges(
      {
        content: {
          ...(invitation.content ?? {}),
          checkin: {
            enabled: currentEnabled,
            woPin: currentPin.trim() || undefined,
          },
        },
      },
      'Pengaturan Tiket QR & Resepsionis (WO) berhasil disimpan!'
    );
    setCheckinDraft(null);
  };

  const handleUpdateGuestTable = async (guest: Guest) => {
    const nextTable = (tableEdits[guest.id] ?? guest.table_label ?? '').trim();
    setUpdatingGuestId(guest.id);
    try {
      const res = await apiFetch(
        `/api/guests/${encodeURIComponent(guest.id)}/table`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tableLabel: nextTable || null }),
        }
      );
      if (res.ok) {
        const payload = (await res.json()) as { guest?: Guest };
        if (payload.guest) {
          setGuests((prev) =>
            prev.map((g) => (g.id === guest.id ? payload.guest! : g))
          );
          setFeedback({
            kind: 'success',
            text: `Nomor meja untuk ${guest.guest_name} diperbarui.`,
          });
        }
      } else {
        setFeedback({ kind: 'error', text: 'Gagal memperbarui nomor meja.' });
      }
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal memperbarui nomor meja: koneksi terganggu.',
      });
    } finally {
      setUpdatingGuestId(null);
    }
  };

  const handleToggleGuestCheckin = async (guest: Guest) => {
    const nextCheckedIn = !guest.checked_in_at;
    setUpdatingGuestId(guest.id);
    try {
      const res = await apiFetch(
        `/api/guests/${encodeURIComponent(guest.id)}/checkin`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ checkedIn: nextCheckedIn, paxCount: 1 }),
        }
      );
      if (res.ok) {
        const payload = (await res.json()) as { guest?: Guest };
        if (payload.guest) {
          setGuests((prev) =>
            prev.map((g) => (g.id === guest.id ? payload.guest! : g))
          );
        }
      } else {
        setFeedback({
          kind: 'error',
          text: 'Gagal memperbarui status kehadiran venue.',
        });
      }
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal memperbarui status kehadiran: koneksi terganggu.',
      });
    } finally {
      setUpdatingGuestId(null);
    }
  };

  const handleResetGuestLock = async (guest: Guest) => {
    setUpdatingGuestId(guest.id);
    try {
      const res = await apiFetch(
        `/api/guests/${encodeURIComponent(guest.id)}/reset-lock`,
        { method: 'PATCH' }
      );
      if (res.ok) {
        const payload = (await res.json()) as { guest?: Guest };
        if (payload.guest) {
          setGuests((prev) =>
            prev.map((g) => (g.id === guest.id ? payload.guest! : g))
          );
          setFeedback({
            kind: 'success',
            text: `Kunci perangkat untuk ${guest.guest_name} berhasil direset.`,
          });
        }
      } else {
        setFeedback({
          kind: 'error',
          text: 'Gagal mereset kunci perangkat tamu.',
        });
      }
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal mereset kunci perangkat: koneksi terganggu.',
      });
    } finally {
      setUpdatingGuestId(null);
    }
  };

  const handleChangeGuestLockOverride = async (
    guest: Guest,
    nextOverride: DeviceLockOverride
  ) => {
    setUpdatingGuestId(guest.id);
    try {
      const res = await apiFetch(
        `/api/guests/${encodeURIComponent(guest.id)}/lock-override`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ override: nextOverride }),
        }
      );
      if (res.ok) {
        const payload = (await res.json()) as { guest?: Guest };
        if (payload.guest) {
          setGuests((prev) =>
            prev.map((g) => (g.id === guest.id ? payload.guest! : g))
          );
        }
      } else {
        setFeedback({
          kind: 'error',
          text: 'Gagal mengubah aturan kunci perangkat tamu.',
        });
      }
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal mengubah aturan kunci perangkat: koneksi terganggu.',
      });
    } finally {
      setUpdatingGuestId(null);
    }
  };

  const handleUpdateGuestMaxPax = async (guest: Guest) => {
    const rawValue = (
      maxPaxEdits[guest.id] ?? (guest.max_pax ? String(guest.max_pax) : '')
    ).trim();
    const nextMaxPax = rawValue ? Number(rawValue) : null;
    if (
      nextMaxPax !== null &&
      (!Number.isFinite(nextMaxPax) || nextMaxPax < 1 || nextMaxPax > 20)
    ) {
      setFeedback({
        kind: 'error',
        text: 'Kuota tamu harus antara 1 sampai 20 (atau kosongkan untuk default).',
      });
      return;
    }

    setUpdatingGuestId(guest.id);
    try {
      const res = await apiFetch(
        `/api/guests/${encodeURIComponent(guest.id)}/max-pax`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ maxPax: nextMaxPax }),
        }
      );
      if (res.ok) {
        const payload = (await res.json()) as { guest?: Guest };
        if (payload.guest) {
          setGuests((prev) =>
            prev.map((g) => (g.id === guest.id ? payload.guest! : g))
          );
          setFeedback({
            kind: 'success',
            text: nextMaxPax
              ? `Kuota maksimal ${guest.guest_name} diset ke ${nextMaxPax} tamu.`
              : `Kuota maksimal ${guest.guest_name} dikembalikan ke default.`,
          });
        }
      } else {
        setFeedback({
          kind: 'error',
          text: 'Gagal menyimpan kuota tamu.',
        });
      }
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal menyimpan kuota tamu: koneksi terganggu.',
      });
    } finally {
      setUpdatingGuestId(null);
    }
  };

  const handleToggleMessageVisibility = async (msg: GuestMessageRow) => {
    const nextVisible = !msg.is_visible;
    const res = await apiFetch(`/api/guestbook/${encodeURIComponent(msg.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_visible: nextVisible }),
    });
    if (res.ok) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id ? { ...m, is_visible: nextVisible } : m
        )
      );
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    const res = await apiFetch(`/api/guestbook/${encodeURIComponent(msgId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== msgId));
    }
  };

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  const refreshInvitationsAfterBilling = async (activeId: string) => {
    const invRes = await apiFetch('/api/invitations');
    if (invRes.ok) {
      const invPayload = (await invRes.json()) as {
        invitations?: InvitationRecord[];
        invitation?: InvitationRecord | null;
      };
      const list =
        invPayload.invitations ??
        (invPayload.invitation ? [invPayload.invitation] : []);
      setInvitations(list);
      const updated = list.find((item) => item.id === activeId) ?? list[0];
      if (updated) {
        setInvitation(updated);
      }
    }
    await fetchInvitationSubData(activeId);
  };

  const handleCheckoutPlan = async (planId: PlanTier) => {
    if (!invitation || planId === 'trial') return;
    setCheckingOutPlan(planId);
    setFeedback(null);

    try {
      const res = await apiFetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invitationId: invitation.id,
          planId,
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        order?: BillingOrder;
        gatewayMode?: GatewayMode;
        canSimulatePayments?: boolean;
        error?: string;
        message?: string;
      } | null;

      if (!res.ok || !payload?.order) {
        setFeedback({
          kind: 'error',
          text:
            payload?.message ||
            payload?.error ||
            'Gagal membuat transaksi checkout.',
        });
        return;
      }

      if (payload.gatewayMode) {
        setGatewayMode(payload.gatewayMode);
      }
      setCanSimulatePayments(Boolean(payload.canSimulatePayments));

      await fetchInvitationSubData(invitation.id);

      if (payload.order.payment_url) {
        window.open(payload.order.payment_url, '_blank', 'noopener,noreferrer');
        setFeedback({
          kind: 'success',
          text: `Invoice ${payload.order.order_code} berhasil dibuat. Selesaikan pembayaran pada tab Midtrans yang terbuka.`,
        });
      } else {
        setFeedback({
          kind: 'success',
          text: `Invoice ${payload.order.order_code} berhasil dibuat (${formatIdr(payload.order.amount_idr)}).`,
        });
      }
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal memproses checkout: koneksi terganggu.',
      });
    } finally {
      setCheckingOutPlan(null);
    }
  };

  const handleSimulateOrderPaid = async (orderCode: string) => {
    if (!invitation) return;
    setSimulatingOrderCode(orderCode);
    setFeedback(null);

    try {
      const res = await apiFetch(
        `/api/billing/orders/${encodeURIComponent(orderCode)}/simulate-paid`,
        { method: 'POST' }
      );
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
        message?: string;
      } | null;

      if (!res.ok) {
        setFeedback({
          kind: 'error',
          text:
            payload?.message ||
            payload?.error ||
            'Gagal mensimulasikan pembayaran.',
        });
        return;
      }

      await refreshInvitationsAfterBilling(invitation.id);
      setFeedback({
        kind: 'success',
        text: `Pembayaran ${orderCode} berhasil! Undangan Anda sekarang aktif & terpublikasi.`,
      });
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal memverifikasi simulasi pembayaran.',
      });
    } finally {
      setSimulatingOrderCode(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-xs text-stone-500">
        Memuat Client Area...
      </div>
    );
  }

  if (!invitation) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-stone-50 p-6 text-center text-stone-900">
        <p className="text-sm font-medium text-stone-800">
          Belum ada undangan yang terhubung ke akun {user?.email}.
        </p>
        <p className="max-w-md text-xs text-stone-500">
          Silakan hubungi Admin Flower Garden untuk membuat dan menugaskan
          undangan Anda, atau buka Admin Console jika Anda login sebagai admin.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            Storefront
          </Link>
          {user?.role === 'admin' && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-800 px-4 py-2 text-xs font-medium text-white hover:bg-rose-900"
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              Buka Admin Console
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </div>
    );
  }

  const activeTemplateEntry = getTemplateEntry(invitation.template_id);
  const activeSharePreset: ShareMessagePreset =
    shareDraft?.invId === invitation.id
      ? shareDraft.preset
      : (invitation.content?.shareMessage?.preset ?? 'formal');
  const activeShareTemplate =
    shareDraft?.invId === invitation.id
      ? shareDraft.template
      : resolveShareTemplate(invitation.content?.shareMessage);

  const activeDeviceLockEnabled =
    securityDraft?.invId === invitation.id
      ? securityDraft.deviceLockEnabled
      : Boolean(invitation.content?.security?.deviceLockEnabled);
  const activeRequireGuestCode =
    securityDraft?.invId === invitation.id
      ? securityDraft.requireGuestCode
      : Boolean(invitation.content?.security?.requireGuestCode);
  const activeLockNotice =
    securityDraft?.invId === invitation.id
      ? securityDraft.lockNotice
      : (invitation.content?.security?.lockNotice ?? '');

  const activeCheckinEnabled =
    checkinDraft?.invId === invitation.id
      ? checkinDraft.enabled
      : invitation.content?.checkin?.enabled !== false;
  const activeWoPin =
    checkinDraft?.invId === invitation.id
      ? checkinDraft.woPin
      : (invitation.content?.checkin?.woPin ?? '');

  const sentGuestCount = guests.filter((g) => Boolean(g.invited_at)).length;
  const pendingGuestCount = guests.length - sentGuestCount;
  const openedGuestCount = guests.filter(
    (g) => (g.open_count ?? 0) > 0 || Boolean(g.first_opened_at)
  ).length;
  const unopenedGuestCount = guests.length - openedGuestCount;

  const filteredGuests = guests.filter((g) => {
    const matchesQuery =
      g.guest_name.toLowerCase().includes(guestSearch.toLowerCase()) ||
      g.category.toLowerCase().includes(guestSearch.toLowerCase());
    if (!matchesQuery) return false;
    if (guestStatusFilter === 'sent' && !g.invited_at) return false;
    if (guestStatusFilter === 'pending' && Boolean(g.invited_at)) return false;
    const isOpened = (g.open_count ?? 0) > 0 || Boolean(g.first_opened_at);
    if (guestOpenFilter === 'opened' && !isOpened) return false;
    if (guestOpenFilter === 'unopened' && isOpened) return false;
    return true;
  });

  const hasReservedSlug = RESERVED_SLUGS.has(
    invitation.slug.trim().toLowerCase()
  );

  const previewIframeSrc =
    previewMode === 'live' && !hasReservedSlug
      ? `/${invitation.slug}?template=${encodeURIComponent(
          activeTemplateEntry.slug
        )}&theme=${encodeURIComponent(
          invitation.theme_preset || activeTemplateEntry.presets[0] || 'gold'
        )}&to=Budi+%26+Partner&preview=1`
      : `${activeTemplateEntry.route}?theme=${encodeURIComponent(
          invitation.theme_preset || activeTemplateEntry.presets[0] || 'gold'
        )}&to=Budi+%26+Partner`;

  return (
    <main className="min-h-screen bg-stone-50 text-stone-900 pb-16">
      {/* Top Client Area Bar */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold text-stone-900 sm:text-base">
                  Client Area
                </h1>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    invitation.status === 'published'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {invitation.status}
                </span>
                <span className="rounded-full border border-stone-200 bg-stone-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-stone-700">
                  {invitation.plan_tier || 'gold'}
                </span>
              </div>
              <p className="text-xs text-stone-500">
                Link:{' '}
                <span className="font-mono text-rose-700">
                  /{invitation.slug}
                </span>{' '}
                · {activeTemplateEntry.name} ({invitation.theme_preset || 'default'})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {invitations.length > 1 && (
              <div className="flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 p-1">
                {invitations.map((inv) => (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => handleSelectInvitation(inv.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                      selectedInvId === inv.id
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    /{inv.slug}
                  </button>
                ))}
              </div>
            )}

            {(user?.role === 'partner' || user?.role === 'admin') && (
              <Link
                href="/partner"
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100 transition"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Portal Partner
              </Link>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 transition"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Storefront</span>
            </Link>

            <Link
              href={`/${invitation.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 hover:bg-rose-100 transition"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Buka Undangan</span>
            </Link>

            {user?.role === 'admin' && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-2 text-xs font-medium text-white hover:bg-stone-800 transition"
              >
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Admin Console</span>
              </Link>
            )}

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
          {/* Client Area Navigation Sidebar (Burger Dropdown on Mobile, Vertical Sidebar on Desktop) */}
          <aside className="space-y-3">
            <div className="relative lg:hidden">
              {(() => {
                const currentItem =
                  MENU_ITEMS.find((item) => item.id === activeTab) ??
                  MENU_ITEMS[0];
                const CurrentIcon = currentItem.icon;
                return (
                  <button
                    type="button"
                    aria-expanded={mobileMenuOpen}
                    aria-label="Buka menu navigasi Client Area"
                    onClick={() => setMobileMenuOpen((prev) => !prev)}
                    className="flex w-full items-center justify-between rounded-2xl border border-stone-200 bg-white px-4 py-3 text-xs font-semibold text-stone-900 shadow-sm"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <CurrentIcon
                        className="h-4 w-4 text-rose-700"
                        aria-hidden="true"
                      />
                      <span>{currentItem.label}</span>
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
                  aria-label="Menu Client Area Mobile"
                  className="mt-2 flex flex-col gap-1 rounded-2xl border border-stone-200 bg-white p-2 shadow-lg"
                >
                  {MENU_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
                          active
                            ? 'bg-stone-900 text-white shadow-sm'
                            : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              )}
            </div>

            <nav
              aria-label="Menu Client Area"
              className="hidden flex-col gap-1.5 rounded-2xl border border-stone-200 bg-white p-2 lg:flex"
            >
              {MENU_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
                      active
                        ? 'bg-stone-900 text-white shadow-sm'
                        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="hidden rounded-2xl border border-stone-200 bg-white p-4 text-xs lg:block">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                Akun Login
              </p>
              <p className="mt-1 font-medium text-stone-800 truncate">
                {user?.fullName || user?.email}
              </p>
              <p className="text-[11px] text-stone-500 truncate">
                {user?.email}
              </p>
            </div>
          </aside>

          {/* Main Tab Content */}
          <section className="space-y-6">
            {/* 1. OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {invitation.plan_tier === 'trial' && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                    <div className="flex items-center gap-2.5">
                      <Crown
                        className="h-4 w-4 shrink-0 text-amber-700"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-semibold">
                          Undangan masih dalam mode Trial Draft
                        </p>
                        <p className="text-[11px] text-amber-800">
                          Aktifkan paket Gold atau Platinum agar undangan Anda dapat dipublikasikan ke tamu.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('billing')}
                      className="rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
                    >
                      Aktifkan &amp; Publikasikan
                    </button>
                  </div>
                )}

                <div className="rounded-2xl border border-stone-200 bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                        Link Undangan Publik
                      </p>
                      <h2 className="mt-1 text-lg font-semibold text-stone-900">
                        {invitation.groom_name || 'Mempelai Pria'} &amp;{' '}
                        {invitation.bride_name || 'Mempelai Wanita'}
                      </h2>
                      <p className="mt-1 font-mono text-xs text-rose-700">
                        /{invitation.slug} · https://{invitation.slug}.flowergarden.fazemii01.dev
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyPublicLink}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-stone-800 hover:bg-stone-50"
                      >
                        {copiedPublicUrl ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {copiedPublicUrl ? 'Link Tersalin' : 'Salin Link'}
                      </button>
                      <Link
                        href={`/dashboard/editor?id=${encodeURIComponent(invitation.id)}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                      >
                        <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        Visual Editor (Klik &amp; Edit)
                      </Link>
                      <button
                        type="button"
                        onClick={() => setActiveTab('template')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-stone-800"
                      >
                        <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                        Ganti Template / Preview
                      </button>
                    </div>
                  </div>
                </div>

                {/* White-Label Branding Card */}
                <div className="rounded-2xl border border-stone-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-semibold text-stone-900">
                      White-Label Branding (Footer Undangan)
                    </h3>
                    <p className="text-xs text-stone-500">
                      Sembunyikan kredit &ldquo;Powered by Flower Garden&rdquo; pada bagian footer undangan (eksklusif paket Platinum).
                    </p>
                  </div>
                  {invitation.plan_tier === 'platinum' ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void persistInvitationChanges(
                          {
                            content: {
                              ...(invitation.content ?? {}),
                              branding: {
                                ...(invitation.content?.branding ?? {}),
                                hidePoweredBy:
                                  !invitation.content?.branding?.hidePoweredBy,
                              },
                            },
                          },
                          !invitation.content?.branding?.hidePoweredBy
                            ? 'White-Label diaktifkan: kredit Flower Garden disembunyikan.'
                            : 'Kredit Flower Garden ditampilkan kembali.'
                        )
                      }
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                        invitation.content?.branding?.hidePoweredBy
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'border border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      {invitation.content?.branding?.hidePoweredBy
                        ? 'White-Label Aktif'
                        : 'Aktifkan White-Label'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveTab('billing')}
                      className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      Upgrade ke Platinum
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="rounded-2xl border border-stone-200 bg-white p-4">
                    <p className="text-[11px] text-stone-500">Daftar Tamu</p>
                    <p className="mt-1 text-2xl font-semibold text-stone-900">
                      {guests.length}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-stone-200 bg-white p-4">
                    <p className="text-[11px] text-stone-500">RSVP Hadir</p>
                    <p className="mt-1 text-2xl font-semibold text-emerald-700">
                      {rsvpSummary.hadir}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-stone-200 bg-white p-4">
                    <p className="text-[11px] text-stone-500">Estimasi Tamu</p>
                    <p className="mt-1 text-2xl font-semibold text-stone-900">
                      {rsvpSummary.totalGuests}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-stone-200 bg-white p-4">
                    <p className="text-[11px] text-stone-500">Ucapan Doa</p>
                    <p className="mt-1 text-2xl font-semibold text-rose-800">
                      {messages.length}
                    </p>
                  </div>
                </div>

                {/* Engagement Funnel & 14-Day Daily Views */}
                <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-stone-900">
                        <BarChart3
                          className="h-4 w-4 text-rose-700"
                          aria-hidden="true"
                        />
                        Analitik Keterlibatan Tamu
                      </h2>
                      <p className="text-xs text-stone-500">
                        Pantau rasio pembukaan undangan personal dan kunjungan harian (14 hari terakhir).
                      </p>
                    </div>
                    <span className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-[11px] font-medium text-stone-600">
                      Total Tayangan: {analytics?.funnel.totalViews ?? 0}
                    </span>
                  </div>

                  {(() => {
                    const invited =
                      analytics?.funnel.invitedCount ?? guests.length;
                    const opened =
                      analytics?.funnel.openedCount ?? openedGuestCount;
                    const confirmed =
                      analytics?.funnel.rsvpConfirmedCount ?? rsvpSummary.hadir;
                    const openRate =
                      invited > 0 ? Math.round((opened / invited) * 100) : 0;
                    const rsvpRate =
                      opened > 0 ? Math.round((confirmed / opened) * 100) : 0;
                    const daily = analytics?.dailyViews ?? [];
                    const maxDaily = Math.max(
                      1,
                      ...daily.map((item) => item.totalViews)
                    );

                    return (
                      <>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                            <p className="text-[11px] text-stone-500">
                              1. Tamu Diundang
                            </p>
                            <p className="mt-1 text-xl font-semibold text-stone-900">
                              {invited}
                            </p>
                            <p className="mt-0.5 text-[11px] text-stone-500">
                              Link personal terdaftar
                            </p>
                          </div>
                          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                            <p className="text-[11px] text-stone-500">
                              2. Undangan Dibuka
                            </p>
                            <p className="mt-1 text-xl font-semibold text-sky-700">
                              {opened}
                            </p>
                            <p className="mt-0.5 text-[11px] text-stone-500">
                              {openRate}% dari tamu diundang
                            </p>
                          </div>
                          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                            <p className="text-[11px] text-stone-500">
                              3. RSVP Dikonfirmasi
                            </p>
                            <p className="mt-1 text-xl font-semibold text-emerald-700">
                              {confirmed}
                            </p>
                            <p className="mt-0.5 text-[11px] text-stone-500">
                              {rsvpRate}% konversi dari yang membuka
                            </p>
                          </div>
                        </div>

                        {daily.length > 0 && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-[11px] text-stone-500">
                              <span>Grafik Kunjungan 14 Hari Terakhir</span>
                              <span>Maks: {maxDaily} tayangan/hari</span>
                            </div>
                            <div className="flex h-28 items-end gap-1.5 rounded-xl border border-stone-100 bg-stone-50/70 px-3 pt-4 pb-2">
                              {daily.map((point) => {
                                const heightPct =
                                  point.totalViews > 0
                                    ? Math.max(
                                        12,
                                        Math.round(
                                          (point.totalViews / maxDaily) * 100
                                        )
                                      )
                                    : 4;
                                const shortDate = point.date.slice(5);
                                return (
                                  <div
                                    key={point.date}
                                    title={`${point.date}: ${point.totalViews} tayangan (${point.uniqueGuestOpens} tamu unik)`}
                                    className="group flex flex-1 flex-col items-center gap-1"
                                  >
                                    <div className="flex h-16 w-full items-end justify-center">
                                      <div
                                        style={{ height: `${heightPct}%` }}
                                        className={`w-full max-w-[18px] rounded-t transition-all ${
                                          point.totalViews > 0
                                            ? 'bg-rose-700 group-hover:bg-rose-800'
                                            : 'bg-stone-200'
                                        }`}
                                      />
                                    </div>
                                    <span className="text-[9px] text-stone-400">
                                      {shortDate}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            )}

            {/* 2. EDIT UNDANGAN */}
            {activeTab === 'edit' && (
              <InvitationContentEditor
                invitation={invitation}
                onChange={setInvitation}
                onSubmit={handleSaveInvitationForm}
                saving={saving}
              />
            )}

            {/* 3. TEMPLATE & PREVIEW (Moved cleanly from Dev Shortcuts) */}
            {activeTab === 'template' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-stone-900">
                        Pilih 1 dari 3 Template &amp; Preset Tema
                      </h2>
                      <p className="text-xs text-stone-500">
                        Ganti desain undangan Anda kapan saja, lalu simpan dan pratinjau langsung di bawah.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        persistInvitationChanges(
                          {
                            template_id: invitation.template_id,
                            theme_preset: invitation.theme_preset,
                          },
                          'Template dan preset tema berhasil diperbarui!'
                        )
                      }
                      className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                    >
                      {saving ? 'Menyimpan...' : 'Simpan Template & Tema'}
                    </button>
                  </div>

                  {/* 3 Template Cards */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {TEMPLATE_REGISTRY.map((tpl) => {
                      const isSelected = invitation.template_id === tpl.slug;
                      return (
                        <button
                          key={tpl.slug}
                          type="button"
                          onClick={() =>
                            setInvitation({
                              ...invitation,
                              template_id: tpl.slug as TemplateSlug,
                              theme_preset: tpl.presets.includes(
                                invitation.theme_preset
                              )
                                ? invitation.theme_preset
                                : tpl.presets[0],
                            })
                          }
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
                              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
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
                      Preset Warna untuk {activeTemplateEntry.shortName}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeTemplateEntry.presets.map((preset) => {
                        const active = invitation.theme_preset === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              setInvitation({
                                ...invitation,
                                theme_preset: preset,
                              })
                            }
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

                {/* Live Embedded Previewer */}
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-900 text-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewMode('live')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                          previewMode === 'live'
                            ? 'bg-amber-400 text-stone-950'
                            : 'bg-stone-800 text-stone-300 hover:text-white'
                        }`}
                      >
                        Undangan Saya (/{invitation.slug})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewMode('demo')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                          previewMode === 'demo'
                            ? 'bg-amber-400 text-stone-950'
                            : 'bg-stone-800 text-stone-300 hover:text-white'
                        }`}
                      >
                        Demo {activeTemplateEntry.shortName}
                      </button>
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
                        <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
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
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        Tab Baru
                      </Link>
                    </div>
                  </div>

                  {hasReservedSlug && (
                    <div className="border-b border-amber-500/30 bg-amber-500/15 px-4 py-2.5 text-xs text-amber-200">
                      Slug <code className="font-mono font-semibold">/{invitation.slug}</code> bentrok dengan rute sistem dan menampilkan demo template sebagai pengganti. Ubah slug undangan di Admin Console (misal: <code className="font-mono">undangan-{invitation.slug}</code>) agar pratinjau langsung dapat dimuat.
                    </div>
                  )}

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
                        title="Client Area Invitation Preview"
                        src={previewIframeSrc}
                        className="h-full w-full border-0"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 4. GUESTS & WHATSAPP */}
            {activeTab === 'guests' && (
              <div className="space-y-6">
                {/* Single Guest Add */}
                <form
                  onSubmit={handleAddSingleGuest}
                  className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4"
                >
                  <h2 className="text-sm font-semibold text-stone-900">
                    Tambah Tamu Satuan
                  </h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      placeholder="Nama Tamu (cth: Budi & Partner)"
                      value={newGuestName}
                      onChange={(e) => setNewGuestName(e.target.value)}
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                    />
                    <input
                      type="text"
                      placeholder="No WhatsApp (opsional)"
                      value={newGuestWa}
                      onChange={(e) => setNewGuestWa(e.target.value)}
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Kategori"
                        value={newGuestCategory}
                        onChange={(e) => setNewGuestCategory(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                      />
                      <button
                        type="submit"
                        disabled={addingGuest}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Tambah
                      </button>
                    </div>
                  </div>
                </form>

                {/* Excel Bulk Import */}
                <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-stone-900">
                        <FileSpreadsheet className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                        Import Daftar Tamu via Excel
                      </h2>
                      <p className="text-xs text-stone-500">
                        Upload file .xlsx untuk langsung membuat tautan undangan personal per tamu.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadTemplate}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-3.5 py-2 text-xs font-medium text-stone-800 hover:bg-stone-200 transition"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download Format Excel
                    </button>
                  </div>

                  <input
                    type="file"
                    accept=".xlsx, .xls, .csv"
                    onChange={handleExcelUpload}
                    className="block w-full cursor-pointer text-xs text-stone-600 file:mr-4 file:rounded-lg file:border-0 file:bg-stone-900 file:px-4 file:py-2 file:text-xs file:font-medium file:text-white hover:file:bg-stone-800"
                  />
                </div>

                {/* Customizable Share Message Composer */}
                <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-stone-900">
                        Template Pesan Undangan (WA &amp; Salin Manual)
                      </h2>
                      <p className="text-xs text-stone-500">
                        Pilih preset atau sesuaikan teks yang dipakai tombol Kirim WA dan Salin Teks WA.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveShareTemplate}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                    >
                      {saving ? 'Menyimpan...' : 'Simpan Template'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(['formal', 'casual', 'islami'] as const).map((key) => {
                      const active = activeSharePreset === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            setShareDraft({
                              invId: invitation.id,
                              preset: key,
                              template: SHARE_PRESET_TEMPLATES[key].template,
                            })
                          }
                          className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                            active
                              ? 'bg-stone-900 text-white'
                              : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          {SHARE_PRESET_TEMPLATES[key].label}
                        </button>
                      );
                    })}
                    {activeSharePreset === 'custom' && (
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 border border-amber-200">
                        Kustom
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="space-y-2">
                      <textarea
                        rows={6}
                        value={activeShareTemplate}
                        onChange={(e) =>
                          setShareDraft({
                            invId: invitation.id,
                            preset: 'custom',
                            template: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-stone-300 bg-white p-3 text-xs leading-relaxed text-stone-900"
                      />
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-stone-500">
                          Sisipkan:
                        </span>
                        {SHARE_PLACEHOLDERS.map((token) => (
                          <button
                            key={token}
                            type="button"
                            onClick={() =>
                              setShareDraft({
                                invId: invitation.id,
                                preset: 'custom',
                                template: `${activeShareTemplate}${activeShareTemplate.endsWith(' ') || activeShareTemplate.endsWith('\n') ? '' : ' '}${token}`,
                              })
                            }
                            className="rounded border border-stone-200 bg-stone-50 px-2 py-0.5 font-mono text-[10px] text-stone-700 hover:bg-stone-100"
                          >
                            {token}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                        Pratinjau Pesan (Contoh: Budi Santoso)
                      </p>
                      <p className="whitespace-pre-line text-xs leading-relaxed text-stone-700">
                        {buildGuestInviteText('Budi Santoso', 'contoh123')}
                      </p>
                    </div>
                  </div>
                </div>

                {/* First-Device Lock Security Settings */}
                <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-stone-900">
                        <ShieldCheck
                          className="h-4 w-4 text-emerald-700"
                          aria-hidden="true"
                        />
                        Kunci Perangkat Pertama (Anti-Forwarding)
                      </h2>
                      <p className="text-xs text-stone-500">
                        Ikat setiap tautan tamu (?to=kode) ke perangkat pertama yang membukanya agar tidak dapat diteruskan sembarangan.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveSecuritySettings}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                    >
                      {saving ? 'Menyimpan...' : 'Simpan Keamanan'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                      <div>
                        <p className="text-xs font-semibold text-stone-900">
                          Kunci Perangkat Pertama
                        </p>
                        <p className="text-[11px] text-stone-500">
                          Berlaku default untuk semua tamu ber-kode.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSecurityDraft({
                            invId: invitation.id,
                            deviceLockEnabled: !activeDeviceLockEnabled,
                            requireGuestCode: activeRequireGuestCode,
                            lockNotice: activeLockNotice,
                          })
                        }
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                          activeDeviceLockEnabled
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border border-stone-300 bg-white text-stone-600 hover:bg-stone-100'
                        }`}
                      >
                        {activeDeviceLockEnabled ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                      <div>
                        <p className="text-xs font-semibold text-stone-900">
                          Wajib Tautan Personal (?to=)
                        </p>
                        <p className="text-[11px] text-stone-500">
                          Tolak akses umum tanpa kode tamu terdaftar.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSecurityDraft({
                            invId: invitation.id,
                            deviceLockEnabled: activeDeviceLockEnabled,
                            requireGuestCode: !activeRequireGuestCode,
                            lockNotice: activeLockNotice,
                          })
                        }
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                          activeRequireGuestCode
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border border-stone-300 bg-white text-stone-600 hover:bg-stone-100'
                        }`}
                      >
                        {activeRequireGuestCode ? 'Wajib' : 'Opsional'}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-stone-600">
                      Pesan Kustom Saat Terkunci / Verifikasi (opsional)
                    </label>
                    <input
                      type="text"
                      maxLength={400}
                      placeholder="Undangan ini bersifat eksklusif dan hanya dapat diakses pada perangkat pertama..."
                      value={activeLockNotice}
                      onChange={(e) =>
                        setSecurityDraft({
                          invId: invitation.id,
                          deviceLockEnabled: activeDeviceLockEnabled,
                          requireGuestCode: activeRequireGuestCode,
                          lockNotice: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                    />
                  </div>
                </div>

                {/* QR Ticket & WO Check-In Mode */}
                <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-stone-900">
                        <QrCode
                          className="h-4 w-4 text-emerald-700"
                          aria-hidden="true"
                        />
                        Tiket QR &amp; Mode Resepsionis (WO)
                      </h2>
                      <p className="text-xs text-stone-500">
                        Berikan Kartu Akses QR ke setiap tamu dan bagikan link + PIN Resepsionis ke tim WO di meja penerima tamu.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/dashboard/checkin?invitationId=${encodeURIComponent(invitation.id)}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-50"
                      >
                        <UserCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                        Buka Scanner WO
                      </Link>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSaveCheckinSettings}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                      >
                        {saving ? 'Menyimpan...' : 'Simpan Check-In'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                      <div>
                        <p className="text-xs font-semibold text-stone-900">
                          Kartu Akses QR pada Undangan
                        </p>
                        <p className="text-[11px] text-stone-500">
                          Tampilkan tombol QR Pass bagi tamu dengan kode.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setCheckinDraft({
                            invId: invitation.id,
                            enabled: !activeCheckinEnabled,
                            woPin: activeWoPin,
                          })
                        }
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                          activeCheckinEnabled
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border border-stone-300 bg-white text-stone-600 hover:bg-stone-100'
                        }`}
                      >
                        {activeCheckinEnabled ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </div>

                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-stone-900">
                          PIN Resepsionis (WO)
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setCheckinDraft({
                              invId: invitation.id,
                              enabled: activeCheckinEnabled,
                              woPin: String(
                                Math.floor(100000 + Math.random() * 900000)
                              ),
                            })
                          }
                          className="text-[11px] font-medium text-emerald-700 hover:underline"
                        >
                          Acak 6 Digit
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={12}
                          placeholder="cth: 482910"
                          value={activeWoPin}
                          onChange={(e) =>
                            setCheckinDraft({
                              invId: invitation.id,
                              enabled: activeCheckinEnabled,
                              woPin: e.target.value,
                            })
                          }
                          className="flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs text-stone-900"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const origin =
                              typeof window !== 'undefined'
                                ? window.location.origin
                                : '';
                            navigator.clipboard.writeText(
                              `${origin}/dashboard/checkin?slug=${encodeURIComponent(invitation.slug)}`
                            );
                            setCopiedWoLink(true);
                            setTimeout(() => setCopiedWoLink(false), 2000);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-100"
                        >
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          {copiedWoLink ? 'Tersalin' : 'Salin Link WO'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Guest Table */}
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                        Daftar Tamu ({filteredGuests.length})
                      </h3>
                      <div className="flex flex-wrap items-center gap-1">
                        {(
                          [
                            { id: 'all', label: `Semua (${guests.length})` },
                            {
                              id: 'pending',
                              label: `Belum Dikirim (${pendingGuestCount})`,
                            },
                            {
                              id: 'sent',
                              label: `Sudah Dikirim (${sentGuestCount})`,
                            },
                          ] as const
                        ).map((filterItem) => (
                          <button
                            key={filterItem.id}
                            type="button"
                            onClick={() => setGuestStatusFilter(filterItem.id)}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                              guestStatusFilter === filterItem.id
                                ? 'bg-stone-900 text-white'
                                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                            }`}
                          >
                            {filterItem.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-1 border-l border-stone-200 pl-2">
                        {(
                          [
                            { id: 'all', label: 'Buka: Semua' },
                            {
                              id: 'unopened',
                              label: `Belum Dibuka (${unopenedGuestCount})`,
                            },
                            {
                              id: 'opened',
                              label: `Sudah Dibuka (${openedGuestCount})`,
                            },
                          ] as const
                        ).map((openFilter) => (
                          <button
                            key={openFilter.id}
                            type="button"
                            onClick={() => setGuestOpenFilter(openFilter.id)}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                              guestOpenFilter === openFilter.id
                                ? 'bg-sky-700 text-white'
                                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                            }`}
                          >
                            {openFilter.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      <div className="relative flex-1 sm:w-56">
                        <Search
                          className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400"
                          aria-hidden="true"
                        />
                        <input
                          type="text"
                          placeholder="Cari nama / kategori..."
                          value={guestSearch}
                          onChange={(e) => setGuestSearch(e.target.value)}
                          className="w-full rounded-lg border border-stone-200 bg-stone-50 py-1.5 pl-8 pr-3 text-xs text-stone-900"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={guests.length === 0}
                        onClick={() =>
                          exportGuestsToExcel({
                            slug: invitation.slug,
                            origin:
                              typeof window !== 'undefined'
                                ? window.location.origin
                                : '',
                            guests,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        Export Excel
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
                        <tr>
                          <th className="p-3.5">Nama Tamu</th>
                          <th className="p-3.5">Kategori</th>
                          <th className="p-3.5">Kode</th>
                          <th className="p-3.5">Status Kirim</th>
                          <th className="p-3.5">Meja &amp; Venue</th>
                          <th className="p-3.5">Kunci Perangkat</th>
                          <th className="p-3.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {filteredGuests.length === 0 ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="p-6 text-center text-stone-400"
                            >
                              Belum ada daftar tamu yang cocok.
                            </td>
                          </tr>
                        ) : (
                          filteredGuests.map((guest) => {
                            const waPhone = normalizeWhatsAppNumber(
                              guest.whatsapp
                            );
                            const isSent = Boolean(guest.invited_at);
                            return (
                              <tr key={guest.id}>
                                <td className="p-3.5 font-medium text-stone-900">
                                  {guest.guest_name}
                                  {guest.whatsapp && (
                                    <span className="block text-[11px] font-normal text-stone-400">
                                      {guest.whatsapp}
                                    </span>
                                  )}
                                </td>
                                <td className="p-3.5 text-stone-500">
                                  {guest.category}
                                </td>
                                <td className="p-3.5 font-mono text-[11px] text-stone-500">
                                  {guest.guest_code}
                                </td>
                                <td className="p-3.5">
                                  <div className="space-y-1.5">
                                    <button
                                      type="button"
                                      disabled={updatingGuestId === guest.id}
                                      onClick={() =>
                                        void updateGuestInviteStatus(
                                          guest.id,
                                          !isSent,
                                          'manual'
                                        )
                                      }
                                      title="Klik untuk ubah status kirim"
                                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition disabled:opacity-50 ${
                                        isSent
                                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                          : 'bg-stone-100 text-stone-600 border border-stone-200 hover:bg-stone-200'
                                      }`}
                                    >
                                      {isSent ? (
                                        <CheckCircle2
                                          className="h-3 w-3"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <Clock
                                          className="h-3 w-3"
                                          aria-hidden="true"
                                        />
                                      )}
                                      {isSent ? 'Sudah Dikirim' : 'Belum Dikirim'}
                                    </button>
                                    <div>
                                      <span
                                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                          (guest.open_count ?? 0) > 0 ||
                                          guest.first_opened_at
                                            ? 'border border-sky-200 bg-sky-50 text-sky-700'
                                            : 'border border-stone-200 bg-stone-50 text-stone-500'
                                        }`}
                                      >
                                        {(guest.open_count ?? 0) > 0 ||
                                        guest.first_opened_at ? (
                                          <Eye
                                            className="h-2.5 w-2.5"
                                            aria-hidden="true"
                                          />
                                        ) : (
                                          <EyeOff
                                            className="h-2.5 w-2.5"
                                            aria-hidden="true"
                                          />
                                        )}
                                        {(guest.open_count ?? 0) > 0 ||
                                        guest.first_opened_at
                                          ? `Dibuka ${guest.open_count ?? 1}x`
                                          : 'Belum Dibuka'}
                                      </span>
                                    </div>
                                  </div>
                                </td>
                                <td className="p-3.5">
                                  <div className="space-y-1.5 min-w-[130px]">
                                    <button
                                      type="button"
                                      disabled={updatingGuestId === guest.id}
                                      onClick={() =>
                                        void handleToggleGuestCheckin(guest)
                                      }
                                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition disabled:opacity-50 ${
                                        guest.checked_in_at
                                          ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                          : 'border border-stone-200 bg-stone-50 text-stone-500 hover:bg-stone-100'
                                      }`}
                                    >
                                      <UserCheck
                                        className="h-2.5 w-2.5"
                                        aria-hidden="true"
                                      />
                                      {guest.checked_in_at
                                        ? `Hadir (${guest.checked_in_count || 1} Pax)`
                                        : 'Belum Check-In'}
                                    </button>
                                    <div className="flex items-center gap-1">
                                      <input
                                        type="text"
                                        maxLength={40}
                                        placeholder="Meja / VIP"
                                        value={
                                          tableEdits[guest.id] ??
                                          guest.table_label ??
                                          ''
                                        }
                                        onChange={(e) =>
                                          setTableEdits((prev) => ({
                                            ...prev,
                                            [guest.id]: e.target.value,
                                          }))
                                        }
                                        className="w-24 rounded border border-stone-200 bg-white px-2 py-0.5 text-[10px] text-stone-800"
                                      />
                                        <button
                                          type="button"
                                          disabled={updatingGuestId === guest.id}
                                          onClick={() =>
                                            void handleUpdateGuestTable(guest)
                                          }
                                          title="Simpan label meja"
                                          className="rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[10px] font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                                        >
                                          <Check
                                            className="h-2.5 w-2.5"
                                            aria-hidden="true"
                                          />
                                        </button>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <input
                                          type="number"
                                          min={1}
                                          max={20}
                                          placeholder="Kuota Pax"
                                          value={
                                            maxPaxEdits[guest.id] ??
                                            (guest.max_pax
                                              ? String(guest.max_pax)
                                              : '')
                                          }
                                          onChange={(e) =>
                                            setMaxPaxEdits((prev) => ({
                                              ...prev,
                                              [guest.id]: e.target.value,
                                            }))
                                          }
                                          className="w-24 rounded border border-stone-200 bg-white px-2 py-0.5 text-[10px] text-stone-800"
                                        />
                                        <button
                                          type="button"
                                          disabled={updatingGuestId === guest.id}
                                          onClick={() =>
                                            void handleUpdateGuestMaxPax(guest)
                                          }
                                          title="Simpan kuota maksimal tamu"
                                          className="rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[10px] font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                                        >
                                          <Check
                                            className="h-2.5 w-2.5"
                                            aria-hidden="true"
                                          />
                                        </button>
                                      </div>
                                    </div>
                                  </td>
                                <td className="p-3.5">
                                  <div className="space-y-1.5">
                                    {guest.device_locked_at ? (
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                                          <Lock
                                            className="h-2.5 w-2.5"
                                            aria-hidden="true"
                                          />
                                          {guest.device_label || 'Terkunci'}
                                        </span>
                                        <button
                                          type="button"
                                          disabled={updatingGuestId === guest.id}
                                          onClick={() =>
                                            void handleResetGuestLock(guest)
                                          }
                                          title="Reset kunci agar tamu bisa membuka di perangkat baru"
                                          className="inline-flex items-center gap-1 rounded border border-stone-200 bg-white px-2 py-0.5 text-[10px] font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                                        >
                                          <RotateCcw
                                            className="h-2.5 w-2.5"
                                            aria-hidden="true"
                                          />
                                          Reset
                                        </button>
                                      </div>
                                    ) : (
                                      <span className="text-[11px] text-stone-400">
                                        Belum diklaim
                                      </span>
                                    )}
                                    <div className="inline-flex rounded-md border border-stone-200 bg-stone-50 p-0.5">
                                      {(
                                        [
                                          { id: 'inherit', label: 'Global' },
                                          { id: 'locked', label: 'Kunci' },
                                          { id: 'unlocked', label: 'Bebas' },
                                        ] as const
                                      ).map((opt) => {
                                        const currentOverride =
                                          guest.device_lock_override ??
                                          'inherit';
                                        const active =
                                          currentOverride === opt.id;
                                        return (
                                          <button
                                            key={opt.id}
                                            type="button"
                                            disabled={
                                              updatingGuestId === guest.id
                                            }
                                            onClick={() =>
                                              void handleChangeGuestLockOverride(
                                                guest,
                                                opt.id
                                              )
                                            }
                                            className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition disabled:opacity-50 ${
                                              active
                                                ? 'bg-stone-900 text-white'
                                                : 'text-stone-500 hover:text-stone-900'
                                            }`}
                                          >
                                            {opt.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </td>
                                <td className="p-3.5 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      disabled={!waPhone}
                                      onClick={() =>
                                        handleOpenWhatsAppShare(guest)
                                      }
                                      title={
                                        waPhone
                                          ? 'Buka WhatsApp Web/App dengan pesan personal'
                                          : 'Nomor WhatsApp tamu belum valid atau kosong'
                                      }
                                      className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 font-medium text-white hover:bg-emerald-700 transition disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400"
                                    >
                                      <Send
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                      />
                                      Kirim WA
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleCopyInviteText(guest)
                                      }
                                      className="rounded-md border border-stone-200 bg-white px-2.5 py-1.5 font-medium text-stone-700 hover:bg-stone-50 transition"
                                    >
                                      {copiedId === guest.id
                                        ? 'Tersalin!'
                                        : 'Salin Teks'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDeleteGuest(guest.id)
                                      }
                                      aria-label={`Hapus ${guest.guest_name}`}
                                      className="rounded-md border border-stone-200 p-1.5 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                    >
                                      <Trash2
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 5. RSVP & GUESTBOOK MODERATION */}
            {activeTab === 'rsvp' && (
              <div className="space-y-6">
                {/* White-Label Branding Card */}
                <div className="rounded-2xl border border-stone-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-semibold text-stone-900">
                      White-Label Branding (Footer Undangan)
                    </h3>
                    <p className="text-xs text-stone-500">
                      Sembunyikan kredit &ldquo;Powered by Flower Garden&rdquo; pada bagian footer undangan (eksklusif paket Platinum).
                    </p>
                  </div>
                  {invitation.plan_tier === 'platinum' ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void persistInvitationChanges(
                          {
                            content: {
                              ...(invitation.content ?? {}),
                              branding: {
                                ...(invitation.content?.branding ?? {}),
                                hidePoweredBy:
                                  !invitation.content?.branding?.hidePoweredBy,
                              },
                            },
                          },
                          !invitation.content?.branding?.hidePoweredBy
                            ? 'White-Label diaktifkan: kredit Flower Garden disembunyikan.'
                            : 'Kredit Flower Garden ditampilkan kembali.'
                        )
                      }
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                        invitation.content?.branding?.hidePoweredBy
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'border border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      {invitation.content?.branding?.hidePoweredBy
                        ? 'White-Label Aktif'
                        : 'Aktifkan White-Label'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveTab('billing')}
                      className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      Upgrade ke Platinum
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="rounded-2xl border border-stone-200 bg-white p-4">
                    <p className="text-[11px] text-stone-500">Total Respons</p>
                    <p className="mt-1 text-2xl font-semibold text-stone-900">
                      {rsvpSummary.total}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-stone-200 bg-white p-4">
                    <p className="text-[11px] text-stone-500">Hadir</p>
                    <p className="mt-1 text-2xl font-semibold text-emerald-700">
                      {rsvpSummary.hadir} ({rsvpSummary.totalGuests} org)
                    </p>
                  </div>
                  <div className="rounded-2xl border border-stone-200 bg-white p-4">
                    <p className="text-[11px] text-stone-500">Masih Ragu</p>
                    <p className="mt-1 text-2xl font-semibold text-amber-600">
                      {rsvpSummary.mungkin}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-stone-200 bg-white p-4">
                    <p className="text-[11px] text-stone-500">Tidak Hadir</p>
                    <p className="mt-1 text-2xl font-semibold text-stone-500">
                      {rsvpSummary.tidak}
                    </p>
                  </div>
                </div>

                {/* RSVP List */}
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-4">
                    <h2 className="text-sm font-semibold text-stone-900">
                      Konfirmasi Kehadiran (RSVP)
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        exportRsvpRecapToExcel({
                          slug: invitation.slug,
                          coupleName: `${invitation.groom_name} & ${invitation.bride_name}`,
                          rsvpSummary,
                          messages,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                    >
                      <FileSpreadsheet
                        className="h-3.5 w-3.5 text-emerald-700"
                        aria-hidden="true"
                      />
                      Export Rekap RSVP (.xlsx)
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
                        <tr>
                          <th className="p-3.5">Nama</th>
                          <th className="p-3.5">Status</th>
                          <th className="p-3.5">Jumlah</th>
                          <th className="p-3.5">Pesan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {rsvpSummary.data.length === 0 ? (
                          <tr>
                            <td
                              colSpan={4}
                              className="p-6 text-center text-stone-400"
                            >
                              Belum ada data RSVP masuk.
                            </td>
                          </tr>
                        ) : (
                          rsvpSummary.data.map((row) => (
                            <tr key={row.id}>
                              <td className="p-3.5 font-medium text-stone-900">
                                {row.name}
                              </td>
                              <td className="p-3.5 capitalize">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    row.attendance === 'hadir'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : row.attendance === 'mungkin'
                                        ? 'bg-amber-50 text-amber-700'
                                        : 'bg-stone-100 text-stone-600'
                                  }`}
                                >
                                  {row.attendance}
                                </span>
                              </td>
                              <td className="p-3.5 text-stone-600">
                                {row.guests} org
                              </td>
                              <td className="p-3.5 text-stone-500">
                                {row.message || '-'}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Guestbook Moderation */}
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                  <div className="border-b border-stone-100 p-4">
                    <h2 className="text-sm font-semibold text-stone-900">
                      Moderasi Ucapan Buku Tamu ({messages.length})
                    </h2>
                  </div>
                  <div className="divide-y divide-stone-100">
                    {messages.length === 0 ? (
                      <p className="p-6 text-center text-xs text-stone-400">
                        Belum ada ucapan buku tamu.
                      </p>
                    ) : (
                      messages.map((msg) => (
                        <div
                          key={msg.id}
                          className="flex flex-wrap items-start justify-between gap-3 p-4"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-stone-900">
                                {msg.name}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                  msg.is_visible
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-stone-100 text-stone-500'
                                }`}
                              >
                                {msg.is_visible ? 'Tampil' : 'Disembunyikan'}
                              </span>
                            </div>
                            <p className="text-xs text-stone-600">
                              {msg.message}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleMessageVisibility(msg)}
                              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                            >
                              {msg.is_visible ? (
                                <>
                                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                                  Sembunyikan
                                </>
                              ) : (
                                <>
                                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                  Tampilkan
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMessage(msg.id)}
                              aria-label={`Hapus ucapan ${msg.name}`}
                              className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 6. BILLING & PLANS */}
            {activeTab === 'billing' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-stone-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      Paket Aktif Saat Ini
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <h2 className="text-lg font-semibold capitalize text-stone-900">
                        {invitation.plan_tier || 'gold'}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          invitation.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {invitation.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      Masa aktif:{' '}
                      {invitation.expires_at
                        ? new Date(invitation.expires_at).toLocaleDateString(
                            'id-ID',
                            { dateStyle: 'long' }
                          )
                        : 'Selamanya (Lifetime)'}
                    </p>
                  </div>

                  <span className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-[11px] font-medium text-stone-600">
                    Gateway:{' '}
                    {gatewayMode === 'midtrans_live'
                      ? 'Midtrans Live'
                      : gatewayMode === 'midtrans_sandbox'
                        ? 'Midtrans Sandbox'
                        : 'Sandbox Manual'}
                  </span>
                </div>

                {/* Upgrade / Activate Plan Cards */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {plans
                    .filter((plan) => plan.id !== 'trial')
                    .map((plan) => {
                      const isCurrent = invitation.plan_tier === plan.id;
                      const features = Array.isArray(plan.features)
                        ? plan.features
                        : [];
                      return (
                        <div
                          key={plan.id}
                          className={`flex flex-col justify-between rounded-2xl border bg-white p-5 space-y-4 ${
                            plan.id === 'gold'
                              ? 'border-stone-900 shadow-xs'
                              : 'border-stone-200'
                          }`}
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="text-sm font-semibold text-stone-900">
                                  {plan.name}
                                </h3>
                                <p className="text-[11px] text-stone-500">
                                  {plan.duration_days
                                    ? `Aktif ${plan.duration_days} hari`
                                    : 'Aktif Selamanya (Lifetime)'}
                                </p>
                              </div>
                              {isCurrent && (
                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                  Aktif
                                </span>
                              )}
                            </div>

                            <p className="text-xl font-bold text-stone-900">
                              {formatIdr(plan.price_idr)}
                            </p>

                            <ul className="space-y-1.5 text-xs text-stone-600">
                              {features.map((feat) => (
                                <li
                                  key={feat}
                                  className="flex items-start gap-1.5"
                                >
                                  <Check
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700"
                                    aria-hidden="true"
                                  />
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <button
                            type="button"
                            disabled={checkingOutPlan === plan.id}
                            onClick={() => void handleCheckoutPlan(plan.id)}
                            className={`w-full rounded-xl px-4 py-2.5 text-xs font-semibold transition disabled:opacity-50 ${
                              plan.id === 'gold' || plan.id === 'platinum'
                                ? 'bg-stone-900 text-white hover:bg-stone-800'
                                : 'border border-stone-300 bg-white text-stone-900 hover:bg-stone-50'
                            }`}
                          >
                            {checkingOutPlan === plan.id
                              ? 'Memproses Invoice...'
                              : isCurrent
                                ? 'Perpanjang Paket'
                                : 'Aktifkan & Publikasikan'}
                          </button>
                        </div>
                      );
                    })}
                </div>

                {/* Orders History */}
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                  <div className="border-b border-stone-100 p-4">
                    <h3 className="text-sm font-semibold text-stone-900">
                      Riwayat Pesanan &amp; Invoice ({orders.length})
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
                        <tr>
                          <th className="p-3.5">Kode Invoice</th>
                          <th className="p-3.5">Paket</th>
                          <th className="p-3.5">Total</th>
                          <th className="p-3.5">Status</th>
                          <th className="p-3.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {orders.length === 0 ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="p-6 text-center text-stone-400"
                            >
                              Belum ada transaksi pembayaran untuk undangan ini.
                            </td>
                          </tr>
                        ) : (
                          orders.map((ord) => (
                            <tr key={ord.id}>
                              <td className="p-3.5 font-mono text-[11px] font-medium text-stone-900">
                                {ord.order_code}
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
                                <div className="inline-flex items-center gap-2">
                                  {ord.status === 'pending' && ord.payment_url && (
                                    <a
                                      href={ord.payment_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 rounded-md bg-stone-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-stone-800"
                                    >
                                      <ExternalLink
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                      />
                                      Bayar
                                    </a>
                                  )}
                                  {ord.status === 'pending' &&
                                    canSimulatePayments && (
                                      <button
                                        type="button"
                                        disabled={
                                          simulatingOrderCode === ord.order_code
                                        }
                                        onClick={() =>
                                          void handleSimulateOrderPaid(
                                            ord.order_code
                                          )
                                        }
                                        className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                                      >
                                        {simulatingOrderCode === ord.order_code
                                          ? 'Memproses...'
                                          : 'Simulasi Bayar Lunas'}
                                      </button>
                                    )}
                                  {ord.status === 'paid' && ord.paid_at && (
                                    <span className="text-[11px] text-stone-400">
                                      Lunas{' '}
                                      {new Date(ord.paid_at).toLocaleDateString(
                                        'id-ID'
                                      )}
                                    </span>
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
          </section>
        </div>
      </div>
    </main>
  );
}
