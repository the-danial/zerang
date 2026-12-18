"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  Send,
  CalendarClock,
  MapPin,
  KeyRound,
  CheckCircle2,
  MessageSquare,
} from "lucide-react";
import { CAMPUS_SPOTS, formatFaDateTime } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

type Room = {
  id: string;
  title: string;
  members: string[];
  last: { content: string; type: string } | null;
};

type Message = {
  id: string;
  type: string;
  content: string;
  createdAt: string;
  metadataJson: string | null;
  sender: { id: string; name: string; avatarColor: string } | null;
};

type Me = {
  user: { id: string; name: string } | null;
};

export default function ChatPage() {
  const me = useQuery<Me>({
    queryKey: ["me"],
    queryFn: () => fetch("/api/auth/me").then((r) => r.json()),
  });
  const rooms = useQuery<{ rooms: Room[] }>({
    queryKey: ["rooms"],
    queryFn: () => fetch("/api/chat/rooms").then((r) => r.json()),
    refetchInterval: 2500,
    enabled: Boolean(me.data?.user),
  });

  const [roomId, setRoomId] = useState<string | null>(null);
  const availableRooms = rooms.data?.rooms ?? [];
  const active =
    roomId && availableRooms.some((r) => r.id === roomId)
      ? roomId
      : availableRooms[0]?.id ?? null;

  if (!me.isLoading && !me.data?.user) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm text-ink-soft">برای دسترسی به چت زنجیره‌ها وارد شوید.</p>
        <Link href="/login" className="mt-4 inline-block rounded-xl bg-brand px-4 py-2 text-xs font-medium text-white">
          ورود
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">چت داخلی زنجیره‌ها و جلسات</h1>
        <p className="text-xs text-ink-soft">
          هماهنگی زمان، انتخاب مکان پردیس و ثبت خودکار رویدادهای امانت و چک‌این
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <aside className="card max-h-[72vh] overflow-auto p-2.5">
          <p className="px-2 py-1.5 text-[11px] font-semibold text-ink-soft">اتاق‌های فعال</p>
          {rooms.isLoading && <div className="h-24 animate-pulse rounded-xl bg-surface-muted" />}
          {availableRooms.map((r) => (
            <button
              key={r.id}
              onClick={() => setRoomId(r.id)}
              className={`mb-1 w-full rounded-xl px-3 py-2.5 text-start text-sm transition ${
                active === r.id
                  ? "bg-brand text-white shadow-xs"
                  : "hover:bg-surface-muted text-ink"
              }`}
            >
              <span className="block truncate font-semibold">{r.title}</span>
              <span
                className={`mt-0.5 block truncate text-[11px] ${
                  active === r.id ? "text-white/80" : "text-ink-soft"
                }`}
              >
                {r.last?.content ?? "بدون پیام"}
              </span>
            </button>
          ))}
          {rooms.data && availableRooms.length === 0 && (
            <p className="px-2 py-3 text-xs text-ink-soft">
              هنوز اتاقی ندارید. یک زنجیره بپذیرید یا از اکسپلور جلسه رزرو کنید.
            </p>
          )}
        </aside>

        {active ? (
          <Thread roomId={active} myUserId={me.data?.user?.id ?? ""} />
        ) : (
          <div className="card flex min-h-[60vh] flex-col items-center justify-center p-8 text-center text-sm text-ink-soft">
            <MessageSquare size={28} className="mb-2 text-ink-soft/60" />
            یک اتاق گفتگو را از فهرست انتخاب کنید.
          </div>
        )}
      </div>
    </div>
  );
}

function Thread({ roomId, myUserId }: { roomId: string; myUserId: string }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const bottomRef = useRef<HTMLDivElement>(null);

  const thread = useQuery<{
    messages: Message[];
    room: { id: string; title: string; mySessionId: string | null };
  }>({
    queryKey: ["thread", roomId],
    queryFn: () => fetch(`/api/chat/${roomId}/messages`).then((r) => r.json()),
    refetchInterval: 2500,
  });

  const [text, setText] = useState("");

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread.data?.messages?.length]);

  const send = useMutation({
    mutationFn: (payload: { type: string; content: string; metadata?: Record<string, string> }) =>
      fetch(`/api/chat/${roomId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).then((r) => r.json()),
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["thread", roomId] });
      qc.invalidateQueries({ queryKey: ["rooms"] });
    },
  });

  const acceptProposal = useMutation({
    mutationFn: (messageId: string) =>
      fetch(`/api/chat/${roomId}/messages`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId, action: "ACCEPT_TIME" }),
      }).then((r) => r.json()),
    onSuccess: () => {
      toast("پیشنهاد زمان تایید شد", "success");
      qc.invalidateQueries({ queryKey: ["thread", roomId] });
    },
  });

  return (
    <section className="card flex h-[72vh] flex-col overflow-hidden">
      <header className="flex items-center justify-between border-b border-line px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-ink">{thread.data?.room?.title ?? "گفتگو"}</h2>
          <p className="text-[11px] text-ink-soft">به‌روزرسانی زنده هر ۲.۵ ثانیه</p>
        </div>
        {thread.data?.room?.mySessionId && (
          <Link
            href={`/sessions/${thread.data.room.mySessionId}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-white"
          >
            <KeyRound size={13} />
            نمایش / ورود کد چک‌این ۶ رقمی
          </Link>
        )}
      </header>

      <div className="flex-1 space-y-2.5 overflow-auto px-4 py-3">
        {(thread.data?.messages ?? []).map((m) => (
          <Bubble
            key={m.id}
            message={m}
            isMine={m.sender?.id === myUserId}
            onAcceptTime={(id) => acceptProposal.mutate(id)}
          />
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-line bg-surface-muted/40 px-3 py-2">
        <button
          type="button"
          onClick={() =>
            send.mutate({
              type: "TIME_PROPOSAL",
              content: "چهارشنبه ۱۶:۳۰ — کتابخانه مرکزی",
              metadata: { day: "چهارشنبه", time: "16:30", spot: "کتابخانه مرکزی", status: "pending" },
            })
          }
          className="inline-flex items-center gap-1 rounded-full border border-amber/35 bg-amber-soft/75 px-3 py-1 text-[11px] font-medium text-amber-ink hover:bg-amber-soft"
        >
          <CalendarClock size={12} />
          پیشنهاد زمان
        </button>

        {CAMPUS_SPOTS.map((spot) => (
          <button
            key={spot}
            type="button"
            onClick={() => send.mutate({ type: "SPOT_SUGGESTION", content: spot, metadata: { spot } })}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] text-ink-soft hover:border-brand/40 hover:text-ink"
          >
            <MapPin size={11} />
            {spot}
          </button>
        ))}
      </div>

      <form
        className="flex gap-2 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim() || send.isPending) return;
          send.mutate({ type: "TEXT", content: text.trim() });
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="input-editorial flex-1"
          placeholder="پیام خود را به اعضای زنجیره بنویسید..."
        />
        <button
          disabled={send.isPending}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover disabled:opacity-60"
        >
          <Send size={14} />
          ارسال
        </button>
      </form>
    </section>
  );
}

function Bubble({
  message,
  isMine,
  onAcceptTime,
}: {
  message: Message;
  isMine: boolean;
  onAcceptTime: (id: string) => void;
}) {
  if (message.type === "SYSTEM") {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-emerald/30 bg-emerald-soft px-3.5 py-2 text-center text-xs font-medium text-emerald-ink">
        {message.content}
      </div>
    );
  }

  let meta: { status?: string; acceptedBy?: string } = {};
  try {
    if (message.metadataJson) meta = JSON.parse(message.metadataJson);
  } catch {
    meta = {};
  }

  if (message.type === "TIME_PROPOSAL" || message.type === "SPOT_SUGGESTION") {
    const isTime = message.type === "TIME_PROPOSAL";
    const accepted = meta.status === "accepted";

    return (
      <div className={`flex ${isMine ? "justify-start" : "justify-end"}`}>
        <div className="max-w-sm rounded-2xl border border-amber/40 bg-amber-soft/65 px-3.5 py-2.5 text-sm">
          <div className="flex items-center justify-between gap-3 text-[11px] font-semibold text-amber-ink">
            <span>{isTime ? "پیشنهاد زمان جلسه" : "پیشنهاد مکان پردیس"}</span>
            <span className="tabular text-ink-soft">{formatFaDateTime(message.createdAt)}</span>
          </div>
          <p className="mt-1 font-medium text-ink">{message.content}</p>
          <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-ink-soft">{message.sender?.name}</span>
            {isTime && (
              accepted ? (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-ink">
                  <CheckCircle2 size={12} />
                  تایید شد ({meta.acceptedBy ?? "اعضا"})
                </span>
              ) : (
                <button
                  onClick={() => onAcceptTime(message.id)}
                  className="rounded-lg bg-brand px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-brand-hover"
                >
                  تایید زمان (۱ کلیک)
                </button>
              )
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-end gap-2 ${isMine ? "justify-start" : "justify-end"}`}>
      {isMine && message.sender && (
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
          style={{ background: message.sender.avatarColor }}
        >
          {message.sender.name.slice(0, 1)}
        </span>
      )}
      <div
        className={`max-w-sm rounded-2xl px-3.5 py-2.5 text-sm ${
          isMine
            ? "bg-brand text-white"
            : "border border-line bg-surface-muted/70 text-ink"
        }`}
      >
        <div className="mb-0.5 flex items-center justify-between gap-3 text-[10px] opacity-80">
          <span className="font-semibold">{message.sender?.name ?? "سیستم"}</span>
          <span className="tabular">{formatFaDateTime(message.createdAt)}</span>
        </div>
        <p className="leading-6">{message.content}</p>
      </div>
    </div>
  );
}
