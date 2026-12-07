"use client";

import { config } from "@/templates/royal-heirloom/config/wedding";
import { ThemeProvider } from "@/templates/royal-heirloom/components/ThemeProvider";
import InvitationExperience, {
  type InvitationExperienceData,
} from "@/templates/royal-heirloom/components/InvitationExperience";
import type { GuestMessage } from "@/templates/royal-heirloom/lib/types";
import type { DynamicInvitationOverride } from "@/lib/api";

export default function RoyalHeirloomPreview({
  presetKey,
  override,
  guestMessages,
}: {
  presetKey?: string | null;
  override?: DynamicInvitationOverride;
  guestMessages?: GuestMessage[];
}) {
  const content = override?.content;
  const activeThemeKey =
    override?.themePreset || presetKey || config.themePreset || "gold";

  const groomName = override?.groomName?.trim() || config.groom.name;
  const brideName = override?.brideName?.trim() || config.bride.name;
  const flatDate = override?.eventDate?.trim();
  const flatTime = override?.eventTime?.trim();
  const flatLocation = override?.location?.trim();
  const flatMaps = override?.mapsUrl?.trim();

  const akadOverride = content?.events?.akad;
  const resepsiOverride = content?.events?.resepsi;
  const coupleOverride = content?.couple;

  const akadDate = akadOverride?.date?.trim() || flatDate || config.akad.date;
  const akadTime =
    akadOverride?.startTime?.trim() || flatTime || config.akad.time;
  const akadEndTime = akadOverride?.endTime?.trim() || config.akad.endTime;
  const akadVenue = akadOverride?.venue?.trim() || config.akad.venue;
  const akadAddress =
    akadOverride?.address?.trim() || flatLocation || config.akad.address;
  const akadMapsUrl =
    akadOverride?.mapsUrl?.trim() || flatMaps || config.akad.mapsUrl;

  const resepsiDate =
    resepsiOverride?.date?.trim() || akadDate || config.resepsi.date;
  const resepsiTime =
    resepsiOverride?.startTime?.trim() || flatTime || config.resepsi.time;
  const resepsiEndTime =
    resepsiOverride?.endTime?.trim() || config.resepsi.endTime;
  const resepsiVenue = resepsiOverride?.venue?.trim() || config.resepsi.venue;
  const resepsiAddress =
    resepsiOverride?.address?.trim() || flatLocation || config.resepsi.address;
  const resepsiMapsUrl =
    resepsiOverride?.mapsUrl?.trim() || flatMaps || config.resepsi.mapsUrl;
  const resepsiDressCode =
    resepsiOverride?.dressCode?.trim() || config.resepsi.dressCode;

  const quotes =
    content?.quotes && content.quotes.length > 0
      ? content.quotes
      : config.quotes;

  const gallery =
    content?.gallery && content.gallery.length > 0
      ? content.gallery.map((item, idx) => ({
          src: item.url,
          alt: item.caption || `Momen ${idx + 1}`,
        }))
      : config.gallery;

  const giftsList: InvitationExperienceData["gifts"] = [];
  if (content?.gifts?.banks && content.gifts.banks.length > 0) {
    for (const bank of content.gifts.banks) {
      giftsList.push({
        type: "bank",
        bankName: bank.bankName,
        accountNumber: bank.accountNumber,
        accountHolder: bank.accountHolder,
      });
    }
  }
  if (content?.gifts?.qrisUrl) {
    giftsList.push({
      type: "qris",
      label: "Scan QRIS",
      address: content.gifts.qrisUrl,
    });
  }
  if (content?.gifts?.address?.address) {
    giftsList.push({
      type: "address",
      label: content.gifts.address.label || "Kirim Hadiah",
      address: content.gifts.address.address,
      phone: content.gifts.address.phone || "",
    });
  }

  const featureOverrides = content?.features;

  const data: InvitationExperienceData = {
    invitationId: override?.invitationId,
    guestName: override?.guestName,
    themeKey: activeThemeKey,
    openingGreeting: content?.openingGreeting?.trim() || undefined,
    openingDescription: content?.openingDescription?.trim() || undefined,
    groom: {
      name: groomName,
      fullName: override?.groomFullName?.trim() || groomName,
      father: coupleOverride?.groomFather?.trim() || config.groom.father,
      mother: coupleOverride?.groomMother?.trim() || config.groom.mother,
      childOrder:
        coupleOverride?.groomChildOrder?.trim() || config.groom.childOrder,
      photo: coupleOverride?.groomPhoto?.trim() || config.groom.photo,
      instagram:
        coupleOverride?.groomInstagram?.trim() || config.groom.instagram,
    },
    bride: {
      name: brideName,
      fullName: override?.brideFullName?.trim() || brideName,
      father: coupleOverride?.brideFather?.trim() || config.bride.father,
      mother: coupleOverride?.brideMother?.trim() || config.bride.mother,
      childOrder:
        coupleOverride?.brideChildOrder?.trim() || config.bride.childOrder,
      photo: coupleOverride?.bridePhoto?.trim() || config.bride.photo,
      instagram:
        coupleOverride?.brideInstagram?.trim() || config.bride.instagram,
    },
    akad: {
      date: akadDate,
      time: akadTime,
      endTime: akadEndTime,
      venue: akadVenue,
      address: akadAddress,
      mapsUrl: akadMapsUrl,
    },
    resepsi: {
      date: resepsiDate,
      time: resepsiTime,
      endTime: resepsiEndTime,
      venue: resepsiVenue,
      address: resepsiAddress,
      mapsUrl: resepsiMapsUrl,
      dressCode: resepsiDressCode,
    },
    quotes,
    gallery,
    gifts: giftsList.length > 0 ? giftsList : config.gifts,
    hashtag: override?.hashtag?.trim() || config.hashtag,
    footerText:
      override?.footerText?.trim() ||
      (override?.groomName || override?.brideName
        ? `With Love, ${groomName} & ${brideName}`
        : config.footerText),
    hidePoweredBy:
      override?.planTier === "platinum" &&
      Boolean(override?.content?.branding?.hidePoweredBy),
    customFooterCredit: override?.content?.branding?.customFooterCredit,
    musicUrl: override?.musicUrl?.trim() || config.music.src,
    musicTitle: config.music.title,
    guestCode: override?.guestCode,
    guestMaxPax: override?.guestMaxPax ?? null,
    guestMessages,
    liveStream: override?.content?.liveStream,
    features: {
      music: featureOverrides?.music ?? config.features.music,
      particles: featureOverrides?.particles ?? config.features.particles,
      threeD: featureOverrides?.threeD ?? config.features.threeD,
      rsvp: featureOverrides?.rsvp ?? config.features.rsvp,
      gifts: featureOverrides?.gifts ?? config.features.gifts,
      gallery: featureOverrides?.gallery ?? config.features.gallery,
      countdown: featureOverrides?.countdown ?? config.features.countdown,
      guestBook:
        Boolean(override?.invitationId) &&
        (featureOverrides?.guestBook ?? true),
    },
  };

  return (
    <ThemeProvider presetKey={activeThemeKey}>
      <InvitationExperience key={activeThemeKey} data={data} />
    </ThemeProvider>
  );
}
