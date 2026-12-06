"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/api";
import type { GuestMessage } from "@/templates/royal-heirloom/lib/types";
import { Send, MessageCircle, AlertCircle } from "lucide-react";
import ChapterFolio from "./ChapterFolio";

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
        }),
      });

      if (!res.ok) {
        setErrorMsg("Gagal mengirim ucapan. Silakan coba kembali.");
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
      className="chapter-surface relative overflow-x-clip px-4 py-16 sm:px-8 sm:py-24 lg:px-16 lg:py-28"
      style={{
        backgroundColor: "color-mix(in srgb, var(--bg-alt) 86%, transparent)",
      }}
    >
      <div className="mx-auto max-w-xl">
        <ChapterFolio
          number={chapterNumber}
          label="Doa Restu"
          heading="Ucapan & Doa"
          align="center"
        />

        <form
          data-reveal="card"
          data-reveal-delay="100"
          onSubmit={handleSubmit}
          className="mt-10 rounded-2xl p-6 sm:mt-12 sm:p-8"
          style={{
            backgroundColor: "color-mix(in srgb, var(--surface-elevated) 95%, transparent)",
            border: "1px solid var(--border-strong)",
          }}
        >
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
                placeholder="Nama Anda"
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
                placeholder="Tulis ucapan dan doa untuk mempelai..."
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

        <div className="mt-8 max-h-96 space-y-3 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <div
              className="rounded-xl p-8 text-center"
              style={{
                backgroundColor: "color-mix(in srgb, var(--surface-paper) 90%, transparent)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              <MessageCircle
                className="mx-auto h-7 w-7"
                style={{ color: "var(--accent-ink)" }}
                aria-hidden="true"
              />
              <p className="font-body mt-3 text-sm" style={{ color: "var(--ink-muted)" }}>
                Belum ada ucapan. Tuliskan doa restu pertama Anda di atas.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <article
                key={msg.id}
                className="rounded-xl p-4"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--surface-elevated) 94%, transparent)",
                  border: "1px solid var(--border-hairline)",
                }}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-body text-sm font-semibold" style={{ color: "var(--ink-strong)" }}>
                    {msg.name}
                  </p>
                  <p className="font-body text-xs shrink-0" style={{ color: "var(--ink-muted)" }}>
                    {timeAgo(msg.created_at)}
                  </p>
                </div>
                <p className="font-body mt-1.5 text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                  {msg.message}
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
