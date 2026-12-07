export type UserRole = "admin" | "user" | "partner";

export interface SessionUser {
  id: string;
  email: string;
  role: UserRole;
  fullName: string | null;
  partnerCredits?: number;
}

export interface InvitationCoupleContent {
  coverPhoto?: string;
  groomFather?: string;
  groomMother?: string;
  groomChildOrder?: string;
  groomInstagram?: string;
  groomPhoto?: string;
  groomOrigin?: string;
  groomBio?: string;
  brideFather?: string;
  brideMother?: string;
  brideChildOrder?: string;
  brideInstagram?: string;
  bridePhoto?: string;
  brideOrigin?: string;
  brideBio?: string;
}

export interface InvitationEventDetails {
  date?: string;
  startTime?: string;
  endTime?: string;
  venue?: string;
  address?: string;
  mapsUrl?: string;
  dressCode?: string;
}

export interface InvitationEventsContent {
  akad?: InvitationEventDetails;
  resepsi?: InvitationEventDetails;
}

export interface InvitationStoryItem {
  id: string;
  phaseLabel: string;
  title: string;
  description: string;
  photo?: string;
  note?: string;
}

export interface InvitationQuoteItem {
  text: string;
  source: string;
}

export interface InvitationGalleryItem {
  url: string;
  caption: string;
  location?: string;
}

export interface InvitationGiftBank {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface InvitationGiftAddress {
  label?: string;
  address?: string;
  phone?: string;
}

export interface InvitationGiftsContent {
  intro?: string;
  banks?: InvitationGiftBank[];
  address?: InvitationGiftAddress;
  qrisUrl?: string;
}

export interface InvitationFeaturesContent {
  music?: boolean;
  particles?: boolean;
  threeD?: boolean;
  countdown?: boolean;
  gallery?: boolean;
  gifts?: boolean;
  rsvp?: boolean;
  guestBook?: boolean;
}

export type ShareMessagePreset = "formal" | "casual" | "islami" | "custom";
export type PlanTier = "trial" | "silver" | "gold" | "platinum";
export type GatewayMode = "midtrans_live" | "midtrans_sandbox" | "manual_sandbox";

export interface BillingPlan {
  id: PlanTier;
  name: string;
  price_idr: number;
  duration_days: number | null;
  max_guests: number | null;
  features: string[];
  is_active: boolean;
}

export interface BillingOrder {
  id: string;
  order_code: string;
  user_id: string;
  invitation_id: string;
  invitation_slug?: string;
  owner_email?: string;
  plan_id: PlanTier;
  plan_name?: string;
  amount_idr: number;
  status: "pending" | "paid" | "expired" | "failed" | "cancelled";
  gateway: string;
  snap_token: string | null;
  payment_url: string | null;
  paid_at: string | null;
  created_at: string;
}

export function formatIdr(amount: number): string {
  if (!amount) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}
export type PublicAccessStatus =
  | "unlocked"
  | "needs_claim"
  | "locked"
  | "invite_required";

export interface PublicGuestTicket {
  token: string;
  guestName: string;
  category: string;
  guestCode: string;
  tableLabel: string | null;
  checkedInAt: string | null;
  checkedInCount: number;
}

export interface InvitationShareMessageContent {
  preset?: ShareMessagePreset;
  template?: string;
}

export interface InvitationSecurityContent {
  deviceLockEnabled?: boolean;
  requireGuestCode?: boolean;
  lockNotice?: string;
}

export interface InvitationCheckinContent {
  enabled?: boolean;
  woPin?: string;
}

export type LiveStreamPlatform = "youtube" | "instagram" | "zoom";

export interface InvitationLiveStreamContent {
  enabled?: boolean;
  platform?: LiveStreamPlatform;
  url?: string;
  timeLabel?: string;
  note?: string;
}

export interface InvitationBrandingContent {
  hidePoweredBy?: boolean;
  customFooterCredit?: string;
}

export interface InvitationContent {
  openingGreeting?: string;
  openingDescription?: string;
  couple?: InvitationCoupleContent;
  events?: InvitationEventsContent;
  story?: InvitationStoryItem[];
  quotes?: InvitationQuoteItem[];
  gallery?: InvitationGalleryItem[];
  gifts?: InvitationGiftsContent;
  features?: InvitationFeaturesContent;
  shareMessage?: InvitationShareMessageContent;
  security?: InvitationSecurityContent;
  checkin?: InvitationCheckinContent;
  liveStream?: InvitationLiveStreamContent;
  branding?: InvitationBrandingContent;
}

export interface InvitationRecord {
  id: string;
  user_id?: string;
  slug: string;
  title?: string;
  template_id: string;
  theme_preset: string;
  status: "draft" | "published" | "archived";
  groom_name: string;
  groom_full_name?: string;
  bride_name: string;
  bride_full_name?: string;
  event_date: string;
  event_time: string;
  location: string;
  maps_url: string;
  music_url?: string;
  hashtag?: string;
  footer_text?: string;
  content?: InvitationContent;
  plan_tier?: PlanTier;
  expires_at?: string | null;
}

export interface DynamicInvitationOverride {
  invitationId?: string;
  planTier?: PlanTier;
  guestName?: string;
  guestCode?: string;
  guestMaxPax?: number | null;
  themePreset?: string;
  groomName?: string;
  groomFullName?: string;
  brideName?: string;
  brideFullName?: string;
  eventDate?: string;
  eventTime?: string;
  location?: string;
  mapsUrl?: string;
  musicUrl?: string;
  hashtag?: string;
  footerText?: string;
  content?: InvitationContent;
}

export interface InvitationAnalyticsResponse {
  funnel: {
    invitedCount: number;
    openedCount: number;
    rsvpConfirmedCount: number;
    totalViews: number;
  };
  dailyViews: Array<{
    date: string;
    totalViews: number;
    uniqueGuestOpens: number;
  }>;
}

export interface MusicTrack {
  filename: string;
  title: string;
  sizeBytes: number;
  mimeType: string;
  url: string;
  updatedAt: string;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://localhost:8442";

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export function resolveApiMediaUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/api/")) {
    return apiUrl(trimmed);
  }
  return trimmed;
}

/**
 * Sends a request to the external `serve` backend with session cookies included.
 */
export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(apiUrl(path), {
    ...init,
    credentials: init.credentials ?? "include",
  });
}

export async function trackInvitationOpen(
  slug: string,
  guestCode?: string
): Promise<void> {
  await apiFetch(`/api/public/invitations/${encodeURIComponent(slug)}/track`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ guestCode: guestCode ?? "" }),
    keepalive: true,
  });
}
