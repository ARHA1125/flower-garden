"use client";

import { config } from "@/templates/royal-heirloom/config/wedding";
import { ThemeProvider } from "@/templates/royal-heirloom/components/ThemeProvider";
import InvitationExperience, {
  type InvitationExperienceData,
} from "@/templates/royal-heirloom/components/InvitationExperience";

export default function RoyalHeirloomPreview({
  presetKey,
}: {
  presetKey?: string | null;
}) {
  const activeThemeKey = presetKey ?? config.themePreset ?? "gold";

  const data: InvitationExperienceData = {
    themeKey: activeThemeKey,
    groom: config.groom,
    bride: config.bride,
    akad: config.akad,
    resepsi: config.resepsi,
    quotes: config.quotes,
    gallery: config.gallery,
    gifts: config.gifts,
    hashtag: config.hashtag,
    footerText: config.footerText,
    musicUrl: config.music.src,
    musicTitle: config.music.title,
    features: {
      music: config.features.music,
      particles: config.features.particles,
      threeD: config.features.threeD,
      rsvp: config.features.rsvp,
      gifts: config.features.gifts,
      gallery: config.features.gallery,
      countdown: config.features.countdown,
      guestBook: false,
    },
  };

  return (
    <ThemeProvider presetKey={activeThemeKey}>
      <InvitationExperience key={activeThemeKey} data={data} />
    </ThemeProvider>
  );
}
