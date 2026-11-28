"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCheck,
  ExternalLink,
  MessageSquare,
  Send,
  Store,
} from "lucide-react";
import { emitChatUnreadRefresh } from "@/components/chat/ChatNotificationCenter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { ChatMessage } from "@/types/database";

interface ConversationItem {
  id: string;
  business_id: string;
  buyer_id: string;
  last_message_at: string;
  role_in_chat: "PEMBELI" | "PEMILIK";
  counterpart_name: string;
  business: {
    id: string;
    name: string;
    owner_id: string;
    owner_name: string;
    status: string;
    primary_photo_url: string | null;
  } | null;
  last_message: {
    content: string;
    created_at: string;
    sender_id: string;
  } | null;
  unread_count: number;
}

function formatChatTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function RealtimeChatClient() {
  const searchParams = useSearchParams();
  const initialBusinessId = searchParams.get("business");
  const initialConversationId = searchParams.get("conversation");
  const { showToast } = useToast();

  const [currentUserId, setCurrentUserId] = React.useState<string | null>(null);
  const [conversations, setConversations] = React.useState<ConversationItem[]>(
    []
  );
  const [totalUnread, setTotalUnread] = React.useState(0);
  const [activeId, setActiveId] = React.useState<string | null>(
    initialConversationId
  );
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [draft, setDraft] = React.useState("");
  const [loadingList, setLoadingList] = React.useState(true);
  const [loadingMessages, setLoadingMessages] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [rateLimitedNotice, setRateLimitedNotice] = React.useState<
    string | null
  >(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const bottomRef = React.useRef<HTMLDivElement | null>(null);

  const loadConversations = React.useCallback(async () => {
    try {
      const [convRes, profRes] = await Promise.all([
        fetch("/api/chat/conversations"),
        fetch("/api/profile"),
      ]);
      const convJson = await convRes.json();
      if (!convRes.ok || !convJson.success) {
        setErrorMessage(
          convJson?.error?.message ?? "Gagal memuat daftar percakapan."
        );
        return;
      }

      if (profRes.ok) {
        const profJson = await profRes.json();
        if (profJson.success && profJson.data?.id) {
          setCurrentUserId(profJson.data.id);
        }
      }

      const items: ConversationItem[] = convJson.data?.items ?? [];
      setConversations(items);
      setTotalUnread(convJson.data?.total_unread ?? 0);
    } catch {
      setErrorMessage("Gagal terhubung ke layanan pesan.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  // Buka/buat percakapan otomatis bila datang dengan ?business=<id>
  React.useEffect(() => {
    let active = true;
    async function initChat() {
      if (initialBusinessId) {
        try {
          const res = await fetch("/api/chat/conversations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ business_id: initialBusinessId }),
          });
          const json = await res.json();
          if (active && res.ok && json.success && json.data?.id) {
            setActiveId(json.data.id);
          } else if (active && !res.ok) {
            showToast({
              title: "Tidak dapat memulai percakapan",
              description: json?.error?.message ?? "Periksa kembali usaha tujuan.",
              variant: "error",
            });
          }
        } catch {
          // Ditangani oleh loadConversations
        }
      }
      if (active) {
        await loadConversations();
      }
    }
    void initChat();
    return () => {
      active = false;
    };
  }, [initialBusinessId, loadConversations, showToast]);

  const loadMessages = React.useCallback(
    async (convId: string) => {
      setLoadingMessages(true);
      setRateLimitedNotice(null);
      try {
        const res = await fetch(`/api/chat/conversations/${convId}/messages`);
        const json = await res.json();
        if (!res.ok || !json.success) {
          showToast({
            title: "Gagal memuat riwayat pesan",
            description: json?.error?.message ?? "Silakan coba ulang.",
            variant: "error",
          });
          return;
        }
        setMessages(json.data?.messages ?? []);
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, unread_count: 0 } : c))
        );
        emitChatUnreadRefresh();
      } catch {
        showToast({ title: "Gangguan koneksi saat membuka pesan", variant: "error" });
      } finally {
        setLoadingMessages(false);
      }
    },
    [showToast]
  );

  React.useEffect(() => {
    if (activeId) {
      void loadMessages(activeId);
    }
  }, [activeId, loadMessages]);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Langganan Supabase Realtime untuk pesan masuk dan status baca
  React.useEffect(() => {
    if (!activeId || !isSupabaseConfigured()) return;

    const supabase = createSupabaseBrowserClient();
    const topic = `chat-conv-${activeId}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    try {
      channel = supabase
        .channel(topic)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `conversation_id=eq.${activeId}`,
          },
          (payload) => {
            const incoming = payload.new as ChatMessage;
            setMessages((prev) => {
              if (prev.some((m) => m.id === incoming.id)) return prev;
              return [...prev, incoming];
            });
            if (currentUserId && incoming.sender_id !== currentUserId) {
              setRateLimitedNotice(null);
              // Tandai langsung sebagai terbaca karena room sedang terbuka
              void fetch(`/api/chat/conversations/${activeId}/messages`);
            }
            void loadConversations();
          }
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "messages",
            filter: `conversation_id=eq.${activeId}`,
          },
          (payload) => {
            const updated = payload.new as ChatMessage;
            setMessages((prev) =>
              prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m))
            );
          }
        );

      channel.subscribe();
    } catch {
      // Abaikan jika browser memblokir koneksi Realtime sementara
    }

    return () => {
      if (channel) {
        void supabase.removeChannel(channel).catch(() => undefined);
      }
    };
  }, [activeId, currentUserId, loadConversations]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!activeId) return;
    const trimmed = draft.trim();
    if (!trimmed) return;

    setSending(true);
    setRateLimitedNotice(null);
    try {
      const res = await fetch("/api/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversation_id: activeId,
          content: trimmed,
        }),
      });
      const json = await res.json();

      if (res.status === 429 || json?.error?.code === "RATE_LIMITED") {
        setRateLimitedNotice(
          json?.error?.message ??
            "Batas 5 pesan per menit sebelum dibalas telah tercapai. Tunggu balasan atau coba sebentar lagi."
        );
        return;
      }

      if (!res.ok || !json.success) {
        showToast({
          title: "Pesan gagal dikirim",
          description: json?.error?.message ?? "Periksa kembali isi pesan Anda.",
          variant: "error",
        });
        return;
      }

      const created: ChatMessage = json.data;
      setMessages((prev) =>
        prev.some((m) => m.id === created.id) ? prev : [...prev, created]
      );
      setDraft("");
      void loadConversations();
    } catch {
      showToast({
        title: "Gagal mengirim pesan",
        description: "Periksa koneksi internet Anda.",
        variant: "error",
      });
    } finally {
      setSending(false);
    }
  }

  const activeConversation = React.useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  return (
    <>
      {loadingList ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-[460px] rounded-2xl" />
          <Skeleton className="h-[460px] rounded-2xl md:col-span-2" />
        </div>
      ) : errorMessage ? (
        <ErrorState description={errorMessage} onRetry={loadConversations} />
      ) : conversations.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-7 w-7" />}
          title="Belum ada percakapan"
          description="Percakapan antara pengunjung dan pemilik usaha terverifikasi akan tampil di sini secara real-time."
          action={
            <Link href="/peta">
              <Button size="sm">Jelajahi Peta Usaha</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid min-h-[540px] grid-cols-1 gap-3 md:grid-cols-[310px_1fr]">
          {/* Panel Daftar Percakapan */}
          <Card
            className={`flex flex-col overflow-hidden p-2.5 sm:p-3 ${
              activeId ? "hidden md:flex" : "flex"
            }`}
          >
            <div className="mb-2 flex items-center justify-between px-1.5">
              <h2 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
                Daftar Percakapan ({conversations.length})
              </h2>
              {totalUnread > 0 && (
                <span className="rounded-full bg-[var(--color-primary)] px-2 py-0.5 text-[11px] font-bold text-white">
                  {totalUnread} baru
                </span>
              )}
            </div>

            <div className="flex-1 space-y-1.5 overflow-y-auto pr-0.5">
              {conversations.map((conv) => {
                const isSelected = conv.id === activeId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setActiveId(conv.id)}
                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl p-2.5 text-left transition ${
                      isSelected
                        ? "bg-[var(--color-primary)] text-white shadow-sm"
                        : "bg-white/60 text-[var(--color-ink)] hover:bg-white"
                    }`}
                  >
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-[var(--color-soft-tint)]">
                      {conv.business?.primary_photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={conv.business.primary_photo_url}
                          alt={conv.business.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[var(--color-primary)]">
                          <Store className="h-4 w-4" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="truncate text-[13px] font-bold sm:text-sm">
                          {conv.business?.name ?? "Usaha"}
                        </p>
                        {conv.unread_count > 0 && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                              isSelected
                                ? "bg-white text-[var(--color-primary)]"
                                : "bg-[var(--color-primary)] text-white"
                            }`}
                          >
                            {conv.unread_count}
                          </span>
                        )}
                      </div>
                      <p
                        className={`truncate text-xs ${
                          isSelected ? "text-white/85" : "text-[var(--color-ink-muted)]"
                        }`}
                      >
                        {conv.role_in_chat === "PEMILIK" ? "Dari Pembeli: " : "Toko: "}
                        {conv.counterpart_name}
                      </p>
                      {conv.last_message && (
                        <p
                          className={`mt-0.5 truncate text-xs ${
                            isSelected ? "text-white/75" : "text-slate-500"
                          }`}
                        >
                          {conv.last_message.content}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Panel Ruang Chat Aktif */}
          <Card
            className={`flex h-[560px] flex-col overflow-hidden p-0 ${
              activeId ? "flex" : "hidden md:flex"
            }`}
          >
            {!activeConversation ? (
              <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                <MessageSquare className="h-10 w-10 text-[var(--color-primary)]/60" />
                <p className="mt-3 text-sm font-bold text-[var(--color-ink)]">
                  Pilih Percakapan
                </p>
                <p className="mt-1 max-w-xs text-xs text-[var(--color-ink-muted)]">
                  Klik salah satu percakapan di sebelah kiri untuk membaca dan membalas pesan.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 bg-white/60 px-3.5 py-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveId(null)}
                      aria-label="Kembali ke daftar percakapan"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-[var(--color-ink)] sm:text-sm">
                        {activeConversation.business?.name}
                      </p>
                      <p className="truncate text-xs text-[var(--color-ink-muted)]">
                        {activeConversation.role_in_chat === "PEMILIK"
                          ? `Pembeli: ${activeConversation.counterpart_name}`
                          : `Pemilik: ${activeConversation.counterpart_name}`}
                      </p>
                    </div>
                  </div>
                  {activeConversation.business && (
                    <Link
                      href={`/usaha/${activeConversation.business.id}`}
                      target="_blank"
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white/80 px-2.5 py-1.5 text-[11px] font-semibold text-[var(--color-primary)] hover:bg-white"
                    >
                      Detail Usaha
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>

                <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5 sm:p-4">
                  {loadingMessages ? (
                    <div className="space-y-2">
                      <Skeleton className="h-12 w-2/3 rounded-2xl" />
                      <Skeleton className="ml-auto h-12 w-2/3 rounded-2xl" />
                    </div>
                  ) : messages.length === 0 ? (
                    <p className="py-12 text-center text-xs text-[var(--color-ink-muted)]">
                      Belum ada pesan. Mulailah menyapa dengan sopan.
                    </p>
                  ) : (
                    messages.map((msg) => {
                      const isMine =
                        currentUserId !== null && msg.sender_id === currentUserId;
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${
                            isMine ? "justify-end" : "justify-start"
                          }`}
                        >
                          <div
                            className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs shadow-xs sm:text-sm ${
                              isMine
                                ? "rounded-br-md bg-[var(--color-primary)] text-white"
                                : "rounded-bl-md border border-slate-200/80 bg-white/90 text-[var(--color-ink)]"
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">
                              {msg.content}
                            </p>
                            <div
                              className={`mt-1 flex items-center justify-end gap-1 text-[11px] ${
                                isMine ? "text-white/80" : "text-slate-400"
                              }`}
                            >
                              <span>{formatChatTime(msg.created_at)}</span>
                              {isMine &&
                                (msg.is_read ? (
                                  <CheckCheck className="h-3.5 w-3.5 text-emerald-200" />
                                ) : (
                                  <Check className="h-3.5 w-3.5" />
                                ))}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                {rateLimitedNotice && (
                  <div className="mx-3.5 mb-2 flex items-start gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-700">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1f6e55]" />
                    <span>{rateLimitedNotice}</span>
                  </div>
                )}

                <form
                  onSubmit={handleSend}
                  className="border-t border-slate-200/70 bg-white/70 p-3"
                >
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <textarea
                        rows={2}
                        maxLength={500}
                        placeholder="Tulis pesan teks singkat (maks. 500 karakter)..."
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            void handleSend(e);
                          }
                        }}
                        className="glass-input w-full resize-none rounded-xl px-3 py-2 text-xs text-[var(--color-ink)] outline-none sm:text-sm"
                      />
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--color-ink-muted)]">
                        <span>Tekan Enter untuk kirim</span>
                        <span>{draft.length}/500</span>
                      </div>
                    </div>
                    <Button
                      type="submit"
                      size="sm"
                      isLoading={sending}
                      disabled={!draft.trim()}
                      className="mb-4 shrink-0"
                    >
                      <Send className="h-4 w-4" />
                      Kirim
                    </Button>
                  </div>
                </form>
              </>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
