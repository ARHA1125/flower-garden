"use client";

import { useState } from "react";
import { Instagram } from "lucide-react";
import ChapterFolio from "./ChapterFolio";
import { TEMPLATE_ASSET_BASE } from "@/templates/royal-heirloom/config/wedding";
import { VisualEditTrigger } from "@/components/VisualEditContext";

interface PersonInfo {
  name: string;
  fullName: string;
  father: string;
  mother: string;
  childOrder: string;
  photo: string;
  instagram: string;
}

function PersonPortrait({
  person,
  roleLabel,
  direction,
  editSection,
}: {
  person: PersonInfo;
  roleLabel: string;
  direction: "left" | "right";
  editSection: "groom" | "bride";
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasPhoto = Boolean(person.photo && !imgFailed);
  const handle = person.instagram?.trim();

  return (
    <article
      data-motion={direction === "left" ? "split-left" : "split-right"}
      className={`flex flex-col ${
        direction === "right" ? "md:mt-20" : ""
      }`}
    >
      <div
        className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl"
        style={{
          background:
            "linear-gradient(150deg, var(--bg-alt) 0%, var(--bg-dark) 100%)",
          border: "1px solid var(--border-strong)",
        }}
      >
        {hasPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={person.photo}
            alt={`Potret ${person.fullName || person.name}`}
            width={480}
            height={600}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
            <span
              className="font-display font-semibold"
              style={{
                fontSize: "clamp(4.5rem, 12vw, 7rem)",
                color: "var(--accent-ink)",
                lineHeight: 1,
              }}
            >
              {person.name.charAt(0)}
            </span>
            <span
              className="mt-3 font-body text-xs"
              style={{ color: "var(--ink-muted)" }}
            >
              {roleLabel}
            </span>
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-xl"
          style={{
            border: "1px solid color-mix(in srgb, var(--primary-light) 42%, transparent)",
          }}
        />
        <VisualEditTrigger
          section={editSection}
          label={editSection === "groom" ? "Edit Mempelai Pria" : "Edit Mempelai Wanita"}
          className="absolute right-4 top-4"
        />
      </div>

      <div
        className="mt-6 rounded-xl p-6"
        style={{
          backgroundColor: "color-mix(in srgb, var(--surface-paper) 92%, transparent)",
          border: "1px solid var(--border-hairline)",
        }}
      >
        <p
          className="font-body text-xs font-semibold"
          style={{ color: "var(--accent-ink)" }}
        >
          {roleLabel}
        </p>

        <h3
          className="display-heading mt-2 font-semibold"
          style={{
            fontSize: "clamp(1.75rem, 3.6vw, 2.5rem)",
            color: "var(--ink-strong)",
          }}
        >
          {person.fullName || person.name}
        </h3>

        <div
          aria-hidden="true"
          className="my-4 h-px w-14"
          style={{ backgroundColor: "var(--primary)" }}
        />

        <p className="font-body text-sm" style={{ color: "var(--ink-muted)" }}>
          {person.childOrder} dari pasangan
        </p>
        <p
          className="font-body mt-1.5 text-base font-medium"
          style={{ color: "var(--ink-strong)" }}
        >
          {person.father} &amp; {person.mother}
        </p>

        {handle && (
          <a
            href={`https://instagram.com/${handle.replace(/^@/, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 font-body text-sm font-medium transition-colors"
            style={{
              color: "var(--accent-ink)",
              backgroundColor: "var(--bg-alt)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <Instagram className="h-4 w-4" aria-hidden="true" />
            {handle}
          </a>
        )}
      </div>
    </article>
  );
}

export default function CoupleSection({
  groom,
  bride,
  chapterNumber = "03",
}: {
  groom: PersonInfo;
  bride: PersonInfo;
  chapterNumber?: string;
}) {
  return (
    <section
      id="chapter-couple"
      data-chapter-id="couple"
      className="chapter-surface relative overflow-x-clip px-4 py-16 sm:px-8 sm:py-28 lg:px-16 lg:py-32"
      style={{
        background:
          "linear-gradient(90deg, color-mix(in srgb, var(--bg) 86%, transparent) 0%, color-mix(in srgb, var(--bg) 86%, transparent) 50%, color-mix(in srgb, var(--bg-alt) 86%, transparent) 50%, color-mix(in srgb, var(--bg-alt) 86%, transparent) 100%)",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${TEMPLATE_ASSET_BASE}/k4458.svg`}
        alt=""
        aria-hidden="true"
        width={280}
        height={280}
        loading="lazy"
        className="pointer-events-none absolute left-3 top-3 z-0 h-28 w-28 select-none opacity-40 sm:left-6 sm:top-6 sm:h-40 sm:w-40"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${TEMPLATE_ASSET_BASE}/k4458.svg`}
        alt=""
        aria-hidden="true"
        width={280}
        height={280}
        loading="lazy"
        className="pointer-events-none absolute bottom-3 right-3 z-0 h-28 w-28 -scale-x-100 -scale-y-100 select-none opacity-40 sm:bottom-6 sm:right-6 sm:h-40 sm:w-40"
      />

      <div className="relative z-10 mx-auto max-w-5xl">
        <ChapterFolio
          number={chapterNumber}
          label="Dua Jiwa Bertemu"
          heading="Mempelai"
          align="left"
        />

        <div className="relative mt-12 md:mt-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 left-1/2 top-6 hidden w-px -translate-x-1/2 md:block"
            style={{ backgroundColor: "var(--border-hairline)" }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${TEMPLATE_ASSET_BASE}/HWxjy.svg`}
            alt=""
            aria-hidden="true"
            data-motion="spine-crest"
            data-motion-centered="true"
            width={180}
            height={280}
            loading="lazy"
            className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden h-56 w-auto -translate-x-1/2 -translate-y-1/2 select-none opacity-85 md:block"
          />

          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-20">
            <PersonPortrait
              person={groom}
              roleLabel="Mempelai Pria"
              direction="left"
              editSection="groom"
            />
            <PersonPortrait
              person={bride}
              roleLabel="Mempelai Wanita"
              direction="right"
              editSection="bride"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
