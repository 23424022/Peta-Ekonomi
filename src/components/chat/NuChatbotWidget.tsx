"use client";

import * as React from "react";
import Link from "next/link";
import {
  Compass,
  ExternalLink,
  MessageSquare,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BotBusinessItem {
  id: string;
  name: string;
  category: string;
  location: string;
  href: string;
  mapHref: string;
}

interface ChatTurn {
  id: string;
  role: "bot" | "user";
  text: string;
  businesses?: BotBusinessItem[];
  quickReplies?: string[];
}

const INITIAL_TURN: ChatTurn = {
  id: "welcome",
  role: "bot",
  text: "Assalamu'alaikum! Ada yang bisa saya bantu seputar Peta Perekonomian NU Sidoarjo?",
  quickReplies: [
    "Cara daftar usaha",
    "Cari UNUSIDA / RSI",
    "Berapa desa terdaftar?",
  ],
};

function buildWaBotHref(): string | null {
  const raw = process.env.NEXT_PUBLIC_WA_BOT_NUMBER?.trim();
  if (!raw) return null;
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  else if (digits.startsWith("8")) digits = "62" + digits;
  if (!/^628[1-9][0-9]{6,11}$/.test(digits)) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent("menu")}`;
}

const WA_BOT_HREF = buildWaBotHref();

export function NuChatbotWidget({
  desktopOnly = false,
}: {
  desktopOnly?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [turns, setTurns] = React.useState<ChatTurn[]>([INITIAL_TURN]);
  const [input, setInput] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const endRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [turns, open]);

  async function sendQuestion(rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setTurns((prev) => [...prev, userTurn]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setTurns((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            role: "bot",
            text:
              json?.error?.message ??
              "Maaf, layanan asisten sedang sibuk. Silakan coba lagi sebentar.",
          },
        ]);
        return;
      }

      setTurns((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: "bot",
          text: json.data.reply,
          businesses: json.data.businesses ?? [],
          quickReplies: json.data.quickReplies ?? [],
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: "bot",
          text: "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      className={cn(
        "fixed right-3.5 bottom-20 z-40 flex flex-col items-end gap-2.5 md:right-6 md:bottom-6",
        desktopOnly && "hidden md:flex"
      )}
    >
      {open && (
        <section
          aria-label="Asisten Peta Perekonomian NU Sidoarjo"
          className="flex h-[min(72dvh,470px)] w-[min(calc(100vw-1.75rem),365px)] flex-col overflow-hidden rounded-2xl border border-[#1f6e55]/20 bg-white shadow-[0_22px_50px_-14px_rgba(14,45,35,0.28)]"
        >
          {/* Header Deep Forest */}
          <header className="flex items-center justify-between gap-2 bg-[#143e31] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15">
                <Sparkles className="h-4 w-4 text-emerald-200" aria-hidden="true" />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-bold tracking-tight sm:text-sm">
                  Asisten Peta NU
                </p>
                <p className="text-[10px] text-emerald-100/80">
                  Panduan &amp; Pencari Usaha Sidoarjo
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup asisten chat"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-white/80 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          {/* Riwayat Pesan */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#f6faf8] p-3.5 text-xs">
            {turns.map((turn) => (
              <div
                key={turn.id}
                className={cn(
                  "flex flex-col gap-2",
                  turn.role === "user" ? "items-end" : "items-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 leading-relaxed",
                    turn.role === "user"
                      ? "rounded-br-sm bg-[#1f6e55] text-white"
                      : "rounded-bl-sm border border-[#1f6e55]/12 bg-white text-slate-700 shadow-2xs"
                  )}
                >
                  {turn.text}
                </div>

                {turn.businesses && turn.businesses.length > 0 && (
                  <div className="w-full space-y-1.5">
                    {turn.businesses.map((biz) => (
                      <div
                        key={biz.id}
                        className="rounded-xl border border-[#1f6e55]/15 bg-white p-2.5 shadow-2xs"
                      >
                        <p className="font-bold text-slate-800">{biz.name}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {biz.category} • {biz.location}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <Link
                            href={biz.href}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#edf5f1] px-2.5 py-1 text-[11px] font-semibold text-[#144334] hover:bg-[#dcece4]"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Detail
                          </Link>
                          <Link
                            href={biz.mapHref}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#143e31] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0e2d23]"
                          >
                            <Compass className="h-3 w-3" />
                            Lihat di Peta
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {turn.quickReplies && turn.quickReplies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {turn.quickReplies.map((qr) => (
                      <button
                        key={qr}
                        type="button"
                        onClick={() => void sendQuestion(qr)}
                        className="cursor-pointer rounded-full border border-[#1f6e55]/25 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1f6e55] transition hover:bg-[#edf5f1]"
                      >
                        {qr}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="inline-flex rounded-2xl border border-[#1f6e55]/12 bg-white px-3.5 py-2 text-[11px] text-slate-500">
                Sedang mencari info...
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Lanjut di WhatsApp (opsional jika NEXT_PUBLIC_WA_BOT_NUMBER terisi) */}
          {WA_BOT_HREF && (
            <div className="flex items-center justify-between border-t border-[#1f6e55]/10 bg-[#edf5f1] px-3 py-1.5 text-[11px] text-[#144334]">
              <span className="font-medium">Ingin daftar atau tanya via WA?</span>
              <a
                href={WA_BOT_HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-[#143e31] px-2.5 py-0.5 font-semibold text-white transition hover:bg-[#0e2d23]"
              >
                Chat WhatsApp
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}

          {/* Form Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={300}
              placeholder="Tulis pertanyaan atau nama usaha..."
              className="h-9 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 outline-none transition focus:border-[#1f6e55] focus:bg-white"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Kirim pesan ke asisten"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#1f6e55] text-white transition hover:bg-[#175441] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        suppressHydrationWarning
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-white/30 bg-[#143e31] px-4 text-xs font-bold text-white shadow-[0_12px_28px_-8px_rgba(14,45,35,0.48)] transition hover:bg-[#0e2d23] active:scale-95"
      >
        <MessageSquare className="h-4 w-4 text-emerald-200" aria-hidden="true" />
        <span>{open ? "Tutup Asisten" : "Asisten NU"}</span>
      </button>
    </div>
  );
}
