import { cache } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import RoyalHeirloomLayout from "@/app/templates/royal-heirloom/layout";
import SumiVowsLayout from "@/app/templates/sumi-vows/layout";
import PolaroidDoodleLayout from "@/app/templates/polaroid-doodle/layout";
import RoyalHeirloomPreview from "@/templates/royal-heirloom/RoyalHeirloomPreview";
import SumiVowsPreview from "@/templates/sumi-vows/SumiVowsPreview";
import PolaroidDoodlePreview from "@/templates/polaroid-doodle/PolaroidDoodlePreview";
import {
  apiUrl,
  type DynamicInvitationOverride,
  type InvitationRecord,
  type PublicAccessStatus,
  type PublicGuestTicket,
} from "@/lib/api";
import DeviceLockGate from "@/components/DeviceLockGate";
import GuestQrPassModal from "@/components/GuestQrPassModal";
import InvitationOpenTracker from "@/components/InvitationOpenTracker";
import { formatDisplayDate } from "@/lib/invitation-helpers";
import { TEMPLATE_REGISTRY, type TemplateSlug } from "@/templates/registry";
import type { GuestMessage } from "@/templates/royal-heirloom/lib/types";

export const dynamic = "force-dynamic";

interface PublicInvitationResponse {
  invitation: InvitationRecord;
  guestName?: string;
  guestMessages?: GuestMessage[];
  accessStatus?: PublicAccessStatus;
  isOwnerPreview?: boolean;
  lockedDeviceLabel?: string | null;
  lockedAt?: string | null;
  guestTicket?: PublicGuestTicket;
  guestMaxPax?: number | null;
}

const fetchPublicInvitation = cache(
  async (
    slug: string,
    guestQuery?: string,
    cookieHeader?: string
  ): Promise<PublicInvitationResponse | null> => {
    const toQuery = guestQuery ? `?to=${encodeURIComponent(guestQuery)}` : "";
    try {
      const res = await fetch(
        apiUrl(`/api/public/invitations/${encodeURIComponent(slug)}${toQuery}`),
        {
          cache: "no-store",
          headers: cookieHeader ? { cookie: cookieHeader } : undefined,
        }
      );
      if (!res.ok) return null;
      return (await res.json()) as PublicInvitationResponse;
    } catch {
      return null;
    }
  }
);

function resolveSiteOrigin(reqHeaders: Headers): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // Fallback to request headers when configured URL is malformed.
    }
  }

  const forwardedHost = reqHeaders.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || reqHeaders.get("host")?.split(",")[0]?.trim();
  if (host) {
    const isLocal =
      host.startsWith("localhost") ||
      host.startsWith("127.0.0.1") ||
      host.startsWith("0.0.0.0");
    const proto =
      reqHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
      (isLocal ? "http" : "https");
    try {
      return new URL(`${proto}://${host}`).origin;
    } catch {
      // Continue to deployment environment fallbacks.
    }
  }

  const deploymentHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (deploymentHost) {
    try {
      return new URL(`https://${deploymentHost}`).origin;
    } catch {
      // Ignore invalid host string.
    }
  }

  return "http://localhost:8441";
}

function resolveOgImageUrl(
  invitation: InvitationRecord,
  origin: string,
  guestName: string
): string {
  const candidates = [
    invitation.content?.couple?.coverPhoto,
    invitation.content?.gallery?.[0]?.url,
    invitation.content?.couple?.groomPhoto,
    invitation.content?.couple?.bridePhoto,
  ];

  for (const raw of candidates) {
    const clean = raw?.trim();
    if (!clean) continue;
    if (/^https?:\/\//i.test(clean)) {
      return clean;
    }
    if (clean.startsWith("/")) {
      return `${origin}${clean}`;
    }
  }

  const guestParam = guestName ? `&to=${encodeURIComponent(guestName)}` : "";
  return `${origin}/api/og?slug=${encodeURIComponent(invitation.slug)}${guestParam}`;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ to?: string; theme?: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const query = await searchParams;
  const [payload, reqHeaders] = await Promise.all([
    fetchPublicInvitation(slug, query.to),
    headers(),
  ]);

  const origin = resolveSiteOrigin(reqHeaders);

  if (!payload?.invitation) {
    return {
      metadataBase: new URL(origin),
      title: "Undangan Tidak Ditemukan - Flower Garden",
      robots: { index: false, follow: false },
    };
  }

  const inv = payload.invitation;
  const guestName = (payload.guestName || query.to || "").trim();
  const coupleShort = `${inv.groom_name} & ${inv.bride_name}`;
  const coupleFull = `${inv.groom_full_name || inv.groom_name} & ${inv.bride_full_name || inv.bride_name}`;
  const displayDate = formatDisplayDate(inv.event_date, inv.event_date || "");

  const title = guestName
    ? `Undangan Pernikahan ${coupleShort} — Kepada Yth. ${guestName}`
    : `Undangan Pernikahan ${coupleShort} | Flower Garden`;

  const descriptionIntro = guestName
    ? `Kepada Yth. ${guestName}, kami mengundang Anda menghadiri pernikahan ${coupleFull}`
    : `Kami mengundang Anda untuk merayakan hari bahagia pernikahan ${coupleFull}`;

  const metaDetails = [displayDate, inv.location].filter(Boolean).join(" di ");
  const description = metaDetails
    ? `${descriptionIntro} · ${metaDetails}.`
    : `${descriptionIntro}.`;

  const canonicalUrl = `${origin}/${encodeURIComponent(inv.slug)}${
    guestName ? `?to=${encodeURIComponent(guestName)}` : ""
  }`;
  const ogImageUrl = resolveOgImageUrl(inv, origin, guestName);

  return {
    metadataBase: new URL(origin),
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      url: canonicalUrl,
      siteName: "Flower Garden",
      locale: "id_ID",
      title,
      description,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `Undangan Pernikahan ${coupleShort}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function PublicInvitationPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    to?: string;
    theme?: string;
    template?: string;
    preview?: string;
  }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const reqHeaders = await headers();
  const cookieHeader = reqHeaders.get("cookie") || undefined;
  const payload = await fetchPublicInvitation(slug, query.to, cookieHeader);

  if (!payload?.invitation) {
    notFound();
  }

  const inv = payload.invitation;
  if (
    payload.accessStatus === "locked" ||
    payload.accessStatus === "invite_required"
  ) {
    return (
      <DeviceLockGate
        mode={payload.accessStatus}
        slug={inv.slug}
        guestCode={query.to?.trim() || undefined}
        guestName={payload.guestName || query.to || undefined}
        coupleNames={`${inv.groom_name} & ${inv.bride_name}`}
        eventDate={formatDisplayDate(inv.event_date, inv.event_date || "")}
        location={inv.location}
        customNotice={inv.content?.security?.lockNotice}
        lockedDeviceLabel={payload.lockedDeviceLabel}
        lockedAt={payload.lockedAt}
      />
    );
  }
  const override: DynamicInvitationOverride = {
    invitationId: inv.id,
    planTier: inv.plan_tier,
    guestName: payload.guestName || query.to || undefined,
    guestCode: query.to?.trim() || undefined,
    guestMaxPax: payload.guestMaxPax ?? null,
    themePreset: query.theme || inv.theme_preset || undefined,
    groomName: inv.groom_name,
    groomFullName: inv.groom_full_name,
    brideName: inv.bride_name,
    brideFullName: inv.bride_full_name,
    eventDate: inv.event_date,
    eventTime: inv.event_time,
    location: inv.location,
    mapsUrl: inv.maps_url,
    musicUrl: inv.music_url,
    hashtag: inv.hashtag,
    footerText: inv.footer_text,
    content: inv.content,
  };

  const requestedTemplate = query.template?.trim();
  const activeTemplateId: string =
    payload.isOwnerPreview &&
    requestedTemplate &&
    TEMPLATE_REGISTRY.some((tpl) => tpl.slug === requestedTemplate)
      ? (requestedTemplate as TemplateSlug)
      : inv.template_id;

  const templateNode =
    activeTemplateId === "sumi-vows" ? (
      <SumiVowsLayout>
        <SumiVowsPreview
          presetKey={override.themePreset}
          override={override}
          guestMessages={payload.guestMessages}
        />
      </SumiVowsLayout>
    ) : activeTemplateId === "polaroid-doodle" ? (
      <PolaroidDoodleLayout>
        <PolaroidDoodlePreview
          presetKey={override.themePreset}
          override={override}
          guestMessages={payload.guestMessages}
        />
      </PolaroidDoodleLayout>
    ) : (
      <RoyalHeirloomLayout>
        <RoyalHeirloomPreview
          presetKey={override.themePreset}
          override={override}
          guestMessages={payload.guestMessages}
        />
      </RoyalHeirloomLayout>
    );

  const isOwnerPreviewMode = Boolean(
    payload.isOwnerPreview && query.preview === "1"
  );

  return (
    <>
      {!isOwnerPreviewMode && (
        <InvitationOpenTracker
          slug={inv.slug}
          guestCode={query.to?.trim() || undefined}
          claimDeviceLock={payload.accessStatus === "needs_claim"}
        />
      )}
      {templateNode}
      {payload.guestTicket ? (
        <GuestQrPassModal
          ticket={payload.guestTicket}
          slug={inv.slug}
          coupleNames={`${inv.groom_name} & ${inv.bride_name}`}
          eventDate={formatDisplayDate(inv.event_date, inv.event_date || "")}
          location={inv.location}
        />
      ) : null}
    </>
  );
}
