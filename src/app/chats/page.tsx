import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LocalTime } from "@/components/LocalTime";
import { getCurrentUser } from "@/lib/auth/session";
import { getConversations } from "@/lib/chat/queries";
import { statusLabels } from "@/lib/listings/types";

export const metadata: Metadata = { title: "Сообщения" };

export default function ChatsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-3 text-xl font-bold">Сообщения</h1>
      <Suspense fallback={<p className="text-sm text-muted">Загрузка…</p>}>
        <Chats />
      </Suspense>
    </div>
  );
}

async function Chats() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const conversations = await getConversations(user.id);

  if (conversations.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line bg-surface p-6 text-center text-sm text-muted">
        Переписок пока нет. Откройте объявление и нажмите «Написать».
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {conversations.map((chat) => (
        <li key={chat.id}>
          <Link
            href={`/chats/${chat.id}`}
            className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3 hover:border-brand"
          >
            <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-page text-2xl">
              {chat.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={chat.coverUrl}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                />
              ) : (
                <span aria-hidden>📦</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <p className="truncate text-sm font-semibold">
                  {chat.otherName}
                </p>
                <p className="ml-auto shrink-0 text-xs text-muted">
                  <LocalTime iso={chat.lastMessageAt.toISOString()} />
                </p>
              </div>
              <p className="truncate text-xs text-muted">
                {chat.listingTitle}
                {chat.listingStatus !== "active" &&
                  ` · ${statusLabels[chat.listingStatus]}`}
              </p>
              <p
                className={`truncate text-sm ${
                  chat.unread > 0 ? "font-semibold" : "text-ink/80"
                }`}
              >
                {chat.lastFromMe && "Вы: "}
                {chat.lastBody}
              </p>
            </div>
            {chat.unread > 0 && (
              <span
                aria-label={`Непрочитанных: ${chat.unread}`}
                className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-bold text-white"
              >
                {chat.unread}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
