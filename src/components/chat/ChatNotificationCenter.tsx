"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, MessageSquare, Store, X } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { cn } from "@/lib/utils";

export const CHAT_UNREAD_EVENT = "nu-chat-unread-updated";

export function emitChatUnreadRefresh() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CHAT_UNREAD_EVENT));
  }
}

interface UnreadConversationSummary {
  id: string;
  counterpart_name: string;
  businessName: string;
  preview: string;
  unread_count: number;
  last_message_at: string;
}

interface IncomingChatAlert {
  id: string;
  title: string;
  body: string;
  href: string;
}

let lastChimeId = "";

function playChatChime(alertId: string) {
  if (typeof window === "undefined") return;
  if (lastChimeId === alertId) return;
  lastChimeId = alertId;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.08, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration);
    };

    playTone(587.33, 0, 0.14); // D5
    playTone(880, 0.11, 0.22); // A5
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 600);
  } catch {
    // Abaikan jika browser memblokir autoplay audio
  }
}

function formatShortTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function ChatNotificationButton({
  variant = "dashboard",
  enableRealtime = true,
  onUnreadCountChange,
}: {
  variant?: "dashboard" | "navbar";
  enableRealtime?: boolean;
  onUnreadCountChange?: (count: number) => void;
}) {
  const pathname = usePathname();
  const rawInstanceId = React.useId();
  const instanceId = React.useMemo(
    () => rawInstanceId.replace(/[^a-zA-Z0-9_-]/g, ""),
    [rawInstanceId]
  );
  const [open, setOpen] = React.useState(false);
  const [userId, setUserId] = React.useState<string | null>(null);
  const [totalUnread, setTotalUnread] = React.useState(0);
  const [unreadItems, setUnreadItems] = React.useState<
    UnreadConversationSummary[]
  >([]);
  const [incomingBanner, setIncomingBanner] =
    React.useState<IncomingChatAlert | null>(null);

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const lastAlertIdRef = React.useRef<string>("");
  const bannerTimerRef = React.useRef<number | null>(null);
  const onUnreadChangeRef = React.useRef(onUnreadCountChange);
  onUnreadChangeRef.current = onUnreadCountChange;

  const isViewingConversation = React.useCallback(
    (conversationId?: string) => {
      if (typeof window === "undefined") return false;
      if (!pathname.startsWith("/dashboard/pesan")) return false;
      if (!conversationId) return true;
      const activeParam = new URLSearchParams(window.location.search).get(
        "conversation"
      );
      return activeParam === conversationId;
    },
    [pathname]
  );

  const triggerBanner = React.useCallback(
    (alert: IncomingChatAlert) => {
      if (lastAlertIdRef.current === alert.id) return;
      lastAlertIdRef.current = alert.id;

      setIncomingBanner(alert);
      playChatChime(alert.id);

      if (bannerTimerRef.current) {
        window.clearTimeout(bannerTimerRef.current);
      }
      bannerTimerRef.current = window.setTimeout(() => {
        setIncomingBanner((prev) => (prev?.id === alert.id ? null : prev));
      }, 7000);
    },
    []
  );

  const fetchUnreadSummary = React.useCallback(async () => {
    try {
      const res = await fetch("/api/chat/conversations", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (!json?.success || !json.data) return;

      const items = (json.data.items ?? []) as Array<{
        id: string;
        counterpart_name: string;
        unread_count: number;
        last_message_at: string;
        business?: { name?: string } | null;
        last_message?: { content?: string } | null;
      }>;

      const unreadList: UnreadConversationSummary[] = items
        .filter((c) => c.unread_count > 0)
        .map((c) => ({
          id: c.id,
          counterpart_name: c.counterpart_name || "Pengguna",
          businessName: c.business?.name || "Usaha NU",
          preview: c.last_message?.content || "Pesan baru masuk",
          unread_count: c.unread_count,
          last_message_at: c.last_message_at,
        }));

      const nextTotal =
        typeof json.data.total_unread === "number"
          ? json.data.total_unread
          : unreadList.reduce((acc, item) => acc + item.unread_count, 0);

      setUnreadItems(unreadList);
      setTotalUnread(nextTotal);
      onUnreadChangeRef.current?.(nextTotal);
    } catch {
      // Abaikan error jaringan sementara
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    async function init() {
      try {
        const profRes = await fetch("/api/profile", { cache: "no-store" });
        if (profRes.ok) {
          const profJson = await profRes.json();
          if (active && profJson?.success && profJson.data?.id) {
            setUserId(profJson.data.id);
          }
        }
      } catch {
        // abaikan jika belum login
      }
      if (active) {
        await fetchUnreadSummary();
      }
    }
    void init();

    const handleRefresh = () => {
      void fetchUnreadSummary();
    };
    window.addEventListener(CHAT_UNREAD_EVENT, handleRefresh);
    window.addEventListener("focus", handleRefresh);

    return () => {
      active = false;
      window.removeEventListener(CHAT_UNREAD_EVENT, handleRefresh);
      window.removeEventListener("focus", handleRefresh);
      if (bannerTimerRef.current) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, [fetchUnreadSummary]);

  React.useEffect(() => {
    if (!enableRealtime || !userId || !isSupabaseConfigured()) return;

    const supabase = createSupabaseBrowserClient();
    const channelTopic = `chat-notify-${userId}-${instanceId}-${Date.now()}`;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    try {
      channel = supabase
        .channel(channelTopic)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${userId}`,
          },
          (payload) => {
            const row = payload.new as {
              id?: string;
              type?: string;
              title?: string;
              body?: string;
              link_url?: string;
              metadata?: { conversation_id?: string };
            };
            if (row?.type !== "CHAT_MESSAGE") return;

            emitChatUnreadRefresh();
            void fetchUnreadSummary();

            const convId = row.metadata?.conversation_id;
            if (!isViewingConversation(convId)) {
              triggerBanner({
                id: `notif-${row.id ?? Date.now()}`,
                title: row.title || "Pesan Chat Baru",
                body: row.body || "Ada pesan baru masuk.",
                href:
                  row.link_url ||
                  (convId
                    ? `/dashboard/pesan?conversation=${convId}`
                    : "/dashboard/pesan"),
              });
            }
          }
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
          },
          (payload) => {
            const msg = payload.new as {
              id?: string;
              conversation_id?: string;
              sender_id?: string;
              content?: string;
            };
            if (!msg?.sender_id || msg.sender_id === userId) return;

            emitChatUnreadRefresh();
            void fetchUnreadSummary();

            if (!isViewingConversation(msg.conversation_id)) {
              const preview =
                msg.content && msg.content.length > 90
                  ? `${msg.content.slice(0, 87)}...`
                  : msg.content || "Pesan baru masuk.";
              triggerBanner({
                id: `msg-${msg.id ?? Date.now()}`,
                title: "Chat Baru Masuk",
                body: preview,
                href: msg.conversation_id
                  ? `/dashboard/pesan?conversation=${msg.conversation_id}`
                  : "/dashboard/pesan",
              });
            }
          }
        );

      channel.subscribe();
    } catch {
      // Abaikan jika browser/extension mengganggu WebSocket Realtime
    }

    return () => {
      if (channel) {
        void supabase.removeChannel(channel).catch(() => undefined);
      }
    };
  }, [
    enableRealtime,
    userId,
    instanceId,
    fetchUnreadSummary,
    isViewingConversation,
    triggerBanner,
  ]);

  React.useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => {
            setOpen((prev) => !prev);
            void fetchUnreadSummary();
          }}
          aria-expanded={open}
          aria-label={
            totalUnread > 0
              ? `Notifikasi chat (${totalUnread} pesan belum dibaca)`
              : "Notifikasi chat"
          }
          className={cn(
            "relative inline-flex cursor-pointer items-center justify-center transition-colors",
            variant === "navbar"
              ? "h-8 w-8 rounded-full border border-[var(--color-secondary)]/30 bg-[var(--color-soft-tint)] text-[var(--color-primary)] hover:bg-[#dfefe8] md:h-9 md:w-9"
              : "h-8 w-8 rounded-xl border border-slate-200/85 bg-white/90 text-[var(--color-ink)] hover:border-[var(--color-primary)]/35 hover:bg-[var(--color-soft-tint)] sm:h-9 sm:w-9"
          )}
        >
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          {totalUnread > 0 && (
            <span className="absolute -top-1.5 -right-1.5 inline-flex min-w-4.5 items-center justify-center rounded-full bg-[#143e31] px-1 py-0.5 text-[10px] font-bold leading-none text-white ring-2 ring-white">
              {totalUnread > 99 ? "99+" : totalUnread}
            </span>
          )}
        </button>

        {open && (
          <div
            role="dialog"
            aria-label="Notifikasi Chat"
            className="absolute right-0 z-50 mt-2 w-[min(calc(100vw-1.5rem),330px)] overflow-hidden rounded-2xl border border-[#1f6e55]/18 bg-white shadow-[0_20px_44px_-12px_rgba(14,45,35,0.28)]"
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#edf5f1]/75 px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#143e31] text-white">
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <p className="text-xs font-bold text-[#143e31]">
                  Notifikasi Chat
                </p>
              </div>
              {totalUnread > 0 && (
                <span className="rounded-full bg-[#143e31] px-2 py-0.5 text-[10px] font-bold text-white">
                  {totalUnread} baru
                </span>
              )}
            </div>

            <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
              {unreadItems.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-slate-500">
                  Belum ada pesan chat baru.
                </div>
              ) : (
                unreadItems.map((item) => (
                  <Link
                    key={item.id}
                    href={`/dashboard/pesan?conversation=${encodeURIComponent(item.id)}`}
                    onClick={() => setOpen(false)}
                    className="flex items-start gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-[#edf5f1]/70"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#edf5f1] text-[#1f6e55]">
                      <Store className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {item.counterpart_name}
                        </p>
                        <span className="shrink-0 text-[10px] text-slate-400">
                          {formatShortTime(item.last_message_at)}
                        </span>
                      </div>
                      <p className="truncate text-[11px] font-medium text-[#1f6e55]">
                        {item.businessName}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-600">
                        {item.preview}
                      </p>
                    </div>
                    <span className="mt-1 inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-[#1f6e55] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {item.unread_count}
                    </span>
                  </Link>
                ))
              )}
            </div>

            <Link
              href="/dashboard/pesan"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-1.5 border-t border-slate-100 bg-slate-50/80 px-3 py-2.5 text-xs font-semibold text-[#1f6e55] transition-colors hover:bg-[#edf5f1]"
            >
              Buka Semua Pesan
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      {/* Banner Popup Khusus Chat Masuk Real-Time */}
      {enableRealtime && incomingBanner && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 right-3 left-3 z-50 mx-auto max-w-sm rounded-2xl border border-emerald-300/35 bg-[#143e31] p-3 text-white shadow-[0_18px_40px_-10px_rgba(14,45,35,0.48)] sm:left-auto"
        >
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 text-emerald-200">
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-white">
                {incomingBanner.title}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-emerald-100/90">
                {incomingBanner.body}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <Link
                  href={incomingBanner.href}
                  onClick={() => setIncomingBanner(null)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#143e31] transition hover:bg-emerald-50"
                >
                  Balas
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIncomingBanner(null)}
              aria-label="Tutup notifikasi chat"
              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/75 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
