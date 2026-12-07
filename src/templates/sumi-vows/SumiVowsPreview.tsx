"use client";

import { SumiInvitationExperience } from "@/templates/sumi-vows/components/SumiInvitationExperience";
import type { DynamicInvitationOverride } from "@/lib/api";
import type { GuestMessage } from "@/templates/royal-heirloom/lib/types";

export default function SumiVowsPreview({
  presetKey,
  override,
  guestMessages,
}: {
  presetKey?: string;
  override?: DynamicInvitationOverride;
  guestMessages?: GuestMessage[];
} = {}) {
  return (
    <SumiInvitationExperience
      presetKey={presetKey}
      override={override}
      initialMessages={guestMessages}
    />
  );
}
