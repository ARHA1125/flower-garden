"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/api";
import type { GuestMessage } from "@/templates/royal-heirloom/lib/types";
import { Send, MessageCircle, AlertCircle, Quote, Clock, Heart } from "lucide-react";
import ChapterFolio from "./ChapterFolio";
import { TEMPLATE_ASSET_BASE } from "@/templates/royal-heirloom/config/wedding";

function getInitials(rawName: string): string {
  const parts = rawName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "T";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface Props {
  invitationId: string;
  initialMessages: GuestMessage[];
  chapterNumber?: string;
}

export default function GuestBookSection({
  invitationId,
  initialMessages,
  chapterNumber = "09",
}: Props) {
  const [messages, setMessages] = useState<GuestMessage[]>(initialMessages);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const syncNow = () => setNowMs(Date.now());
    const immediate = window.setTimeout(syncNow, 0);
    const interval = window.setInterval(syncNow, 60000);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!invitationId) return;
    let cancelled = false;

    const refreshMessages = async () => {
      try {
        const res = await apiFetch(
          `/api/guestbook?invitationId=${encodeURIComponent(invitationId)}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as { messages?: GuestMessage[] };
        if (!cancelled && Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
      } catch {
        // Ignore transient polling failures
      }
    };

    const interval = window.setInterval(refreshMessages, 15000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [invitationId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) {
      setErrorMsg("Mohon lengkapi nama dan ucapan Anda.");
      return;
    }

    setErrorMsg(null);
    setSending(true);

    try {
      const res = await apiFetch("/api/guestbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitation_id: invitationId,
          name: name.trim(),
          message: message.trim(),
          website: honeypot,
        }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        setErrorMsg(
          errData?.message || "Gagal mengirim ucapan. Silakan coba kembali."
        );
      } else {
        const data = (await res.json()) as { message?: GuestMessage };
        if (data.message) {
          setMessages((prev) =>
            prev.some((m) => m.id === data.message!.id)
              ? prev
              : [data.message!, ...prev]
          );
        }
        setName("");
        setMessage("");
      }
    } catch {
      setErrorMsg("Gagal mengirim ucapan. Silakan coba kembali.");
    } finally {
      setSending(false);
    }
  };

  const timeAgo = (dateStr: string) => {
    if (nowMs === null) {
      return new Date(dateStr).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
    const diff = nowMs - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Baru saja";
    if (mins < 60) return `${mins} menit lalu`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} jam lalu`;
    const days = Math.floor(hours / 24);
    return `${days} hari lalu`;
  };

  const fieldStyle = {
    backgroundColor: "var(--bg)",
    border: "1px solid var(--border-strong)",
    color: "var(--ink-strong)",
  };

  return (
    <section
      id="chapter-guestbook"
      data-chapter-id="guestbook"
      className="chapter-surface relative overflow-x-clip px-4 py-16 sm:px-8 sm:py-28 lg:px-16 lg:py-32"
      style={{
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--bg) 88%, transparent) 0%, color-mix(in srgb, var(--bg-alt) 86%, transparent) 100%)",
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
        className="pointer-events-none absolute left-3 top-3 z-0 h-28 w-28 select-none opacity-25 sm:left-6 sm:top-6 sm:h-40 sm:w-40"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${TEMPLATE_ASSET_BASE}/k4458.svg`}
        alt=""
        aria-hidden="true"
        width={280}
        height={280}
        loading="lazy"
        className="pointer-events-none absolute bottom-3 right-3 z-0 h-28 w-28 -scale-x-100 -scale-y-100 select-none opacity-35 sm:bottom-6 sm:right-6 sm:h-40 sm:w-40"
      />

      <div className="relative z-10 mx-auto grid max-w-5xl grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <ChapterFolio
            number={chapterNumber}
            label="Doa Restu"
            heading="Ucapan & Doa"
            align="left"
          />

          <p
            data-reveal="card"
            data-reveal-delay="100"
            className="font-body mt-5 max-w-[65ch] text-sm leading-relaxed sm:text-base"
            style={{ color: "var(--ink-muted)" }}
          >
            Setiap untaian doa dan kata hangat dari Bapak/Ibu/Saudara/i menjadi
            penguat langkah serta kenangan terindah dalam perjalanan baru kami.
          </p>

          <div
            data-reveal="card"
            data-reveal-delay="130"
            className="mt-5 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-body text-xs font-medium tabular-nums"
            style={{
              backgroundColor: "color-mix(in srgb, var(--surface-elevated) 94%, transparent)",
              border: "1px solid var(--border-strong)",
              color: "var(--accent-ink)",
            }}
          >
            <Heart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {messages.length > 0
                ? `${messages.length} Ucapan & Doa Tersimpan`
                : "Jadilah yang pertama menitipkan doa"}
            </span>
          </div>

          <form
            data-reveal="slip"
            data-reveal-delay="150"
            onSubmit={handleSubmit}
            className="mt-6 rounded-2xl p-6 sm:p-7"
            style={{
              backgroundColor: "color-mix(in srgb, var(--surface-elevated) 96%, transparent)",
              border: "1px solid var(--border-strong)",
            }}
          >
            <div
              className="mb-5 flex items-center justify-between gap-2 border-b pb-3.5"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <p
                className="font-display text-lg font-semibold sm:text-xl"
                style={{ color: "var(--ink-strong)" }}
              >
                Kirim Doa Restu
              </p>
              <MessageCircle
                className="h-4 w-4 shrink-0"
                style={{ color: "var(--accent-ink)" }}
                aria-hidden="true"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm"
                style={{
                  backgroundColor: "color-mix(in srgb, #b91c1c 10%, var(--bg))",
                  border: "1px solid color-mix(in srgb, #b91c1c 40%, transparent)",
                  color: "#7f1d1d",
                }}
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p className="font-body">{errorMsg}</p>
              </div>
            )}

            <div className="space-y-4">
              <input
                type="text"
                name="website"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: "-9999px",
                  width: "1px",
                  height: "1px",
                  opacity: 0,
                  pointerEvents: "none",
                }}
              />
              <div>
                <label
                  htmlFor="guestbook-name"
                  className="font-body mb-1.5 block text-sm font-medium"
                  style={{ color: "var(--ink-strong)" }}
                >
                  Nama Anda
                </label>
                <input
                  id="guestbook-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama lengkap Anda"
                  className="min-h-[46px] w-full rounded-lg px-4 py-2.5 font-body text-sm"
                  style={fieldStyle}
                />
              </div>

              <div>
                <label
                  htmlFor="guestbook-message"
                  className="font-body mb-1.5 block text-sm font-medium"
                  style={{ color: "var(--ink-strong)" }}
                >
                  Ucapan &amp; Doa
                </label>
                <textarea
                  id="guestbook-message"
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tuliskan ucapan dan doa terbaik untuk kedua mempelai..."
                  className="w-full resize-none rounded-lg px-4 py-3 font-body text-sm"
                  style={fieldStyle}
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 font-body text-sm font-medium transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50"
                style={{
                  backgroundColor: "var(--cover-bg-mid)",
                  color: "var(--cover-text)",
                  border: "1px solid var(--primary-light)",
                }}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {sending ? "Mengirim ucapan..." : "Kirim Ucapan"}
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h3
              className="font-display text-2xl font-semibold sm:text-[1.7rem]"
              style={{ color: "var(--ink-strong)" }}
            >
              Untaian Doa Tamu
            </h3>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${TEMPLATE_ASSET_BASE}/J1Q1YU.svg`}
              alt=""
              aria-hidden="true"
              width={320}
              height={96}
              loading="lazy"
              className="pointer-events-none hidden h-6 w-auto select-none opacity-75 sm:block"
            />
          </div>

          <div className="max-h-[34rem] space-y-4 overflow-y-auto py-1 pr-1">
            {messages.length === 0 ? (
              <div
                className="rounded-2xl p-8 text-center sm:p-10"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--surface-paper) 92%, transparent)",
                  border: "1px solid var(--border-strong)",
                }}
              >
                <div
                  className="mx-auto flex h-12 w-12 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: "var(--bg-alt)",
                    border: "1px solid var(--border-hairline)",
                  }}
                >
                  <MessageCircle
                    className="h-5 w-5"
                    style={{ color: "var(--accent-ink)" }}
                    aria-hidden="true"
                  />
                </div>
                <p
                  className="font-display mt-4 text-xl font-semibold"
                  style={{ color: "var(--ink-strong)" }}
                >
                  Buku Doa Masih Menanti
                </p>
                <p
                  className="font-body mx-auto mt-2 max-w-sm text-sm leading-relaxed"
                  style={{ color: "var(--ink-muted)" }}
                >
                  Belum ada ucapan tertulis. Bagikan doa restu pertama Anda
                  melalui formulir ucapan.
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <article
                  key={msg.id}
                  className="group relative rounded-2xl p-5 transition-transform duration-200 hover:-translate-y-0.5 sm:p-6"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--surface-elevated) 96%, transparent)",
                    border: "1px solid var(--border-strong)",
                  }}
                >
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 border-b pb-3.5"
                    style={{ borderColor: "var(--border-hairline)" }}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                        style={{
                          backgroundColor: "var(--bg-alt)",
                          color: "var(--accent-ink)",
                          border: "1px solid var(--border-strong)",
                        }}
                      >
                        {getInitials(msg.name)}
                      </span>
                      <div className="min-w-0">
                        <p
                          className="font-display truncate text-lg font-semibold leading-tight"
                          style={{ color: "var(--ink-strong)" }}
                        >
                          {msg.name}
                        </p>
                        <p
                          className="font-body mt-0.5 text-[11px] tracking-[0.14em] uppercase"
                          style={{ color: "var(--accent-ink)" }}
                        >
                          Doa Restu
                        </p>
                      </div>
                    </div>

                    <span
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 font-body text-xs tabular-nums"
                      style={{
                        backgroundColor: "var(--bg)",
                        color: "var(--ink-muted)",
                        border: "1px solid var(--border-hairline)",
                      }}
                    >
                      <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{timeAgo(msg.created_at)}</span>
                    </span>
                  </div>

                  <div className="mt-4 flex items-start gap-3">
                    <Quote
                      className="mt-1 h-4 w-4 shrink-0 opacity-65"
                      style={{ color: "var(--primary)" }}
                      aria-hidden="true"
                    />
                    <p
                      className="font-body text-sm leading-relaxed sm:text-[15px]"
                      style={{ color: "var(--ink-strong)" }}
                    >
                      {msg.message}
                    </p>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
