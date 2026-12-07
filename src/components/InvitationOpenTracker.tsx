"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, trackInvitationOpen } from "@/lib/api";

interface InvitationOpenTrackerProps {
  slug: string;
  guestCode?: string;
  claimDeviceLock?: boolean;
}

export default function InvitationOpenTracker({
  slug,
  guestCode,
  claimDeviceLock = false,
}: InvitationOpenTrackerProps) {
  const router = useRouter();

  useEffect(() => {
    const normalizedSlug = slug.trim();
    if (!normalizedSlug) return;

    const normalizedGuestCode = guestCode?.trim();
    if (claimDeviceLock && normalizedGuestCode) {
      void apiFetch(
        `/api/public/invitations/${encodeURIComponent(normalizedSlug)}/claim`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ guestCode: normalizedGuestCode }),
        }
      )
        .then((res) => {
          if (res.status === 409) {
            router.refresh();
          }
        })
        .catch(() => {
          // Ignore transient claim failures
        });
    }

    const storageKey = `fg_opened_${normalizedSlug}_${normalizedGuestCode || "anon"}`;
    try {
      if (window.sessionStorage.getItem(storageKey)) {
        return;
      }
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      // Proceed even if sessionStorage is restricted
    }

    void trackInvitationOpen(normalizedSlug, normalizedGuestCode).catch(() => {
      // Ignore transient analytics failures
    });
  }, [slug, guestCode, claimDeviceLock, router]);

  return null;
}
