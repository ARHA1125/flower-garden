"use client";

import { PolaroidInvitationExperience } from "@/templates/polaroid-doodle/components/PolaroidInvitationExperience";
import type { DynamicInvitationOverride } from "@/lib/api";
import type { GuestMessage } from "@/templates/royal-heirloom/lib/types";

export default function PolaroidDoodlePreview({
  presetKey,
  override,
  guestMessages,
}: {
  presetKey?: string;
  override?: DynamicInvitationOverride;
  guestMessages?: GuestMessage[];
} = {}) {
  return (
    <PolaroidInvitationExperience
      presetKey={presetKey}
      override={override}
      initialMessages={guestMessages}
    />
  );
}
