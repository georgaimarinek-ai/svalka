import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ChatLive } from "@/components/ChatLive";
import { LocalTime } from "@/components/LocalTime";
import { MessageForm } from "@/components/MessageForm";
import { ReviewForm } from "@/components/ReviewForm";
import { getCurrentUser } from "@/lib/auth/session";
import { getConversation, getMessages } from "@/lib/chat/queries";
import { formatPrice } from "@/lib/format";
import { getReviewDeal } from "@/lib/reviews/queries";
import { statusLabels } from "@/lib/listings/types";

export const metadata: Metadata = { title: "Переписка" };

export default function ChatPage({ params }: PageProps<"/chats/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Загрузка…</p>}>
      <Chat params={params} />
    </Suspense>
  );
}

async function Chat({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  // Чужую переписку показываем как несуществующую.
  const chat = await getConversation(id, user.id);
  if (!chat) notFound();
  const messages = await getMessages(chat.id, user.id);
  const deal = await getReviewDeal(chat.id, user.id);

  const price =
    chat.listingType === "free" || chat.listingPrice === null
      ? "Даром"
      : formatPrice(chat.listingPrice);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-3">
      <div className="flex items-center gap-2 text-sm">
        <Link href="/chats" className="font-medium text-brand">
          ← Все сообщения
        </Link>
        <Link
          href={`/users/${chat.otherId}`}
          className="ml-auto truncate font-semibold"
        >
          {chat.otherName}
        </Link>
      </div>

      <Link
        href={`/listings/${chat.listingId}`}
        className="flex items-center gap-3 rounded-xl bg-surface p-3 shadow-card hover:shadow-md"
      >
        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-page text-xl">
          {chat.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={chat.coverUrl} alt="" className="size-full object-cover" />
          ) : (
            <span aria-hidden>📦</span>
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{chat.listingTitle}</p>
          <p className="text-xs text-muted">
            {price}
            {chat.listingStatus !== "active" &&
              ` · ${statusLabels[chat.listingStatus]}`}
          </p>
        </div>
      </Link>

      {messages.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-surface p-6 text-center text-sm text-muted">
          Напишите первое сообщение. Не переводите предоплату незнакомым
          людям и не сообщайте коды из СМС.
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {messages.map((message) => (
            <li
              key={message.id}
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                message.fromMe
                  ? "self-end bg-brand-soft"
                  : "self-start bg-surface shadow-card"
              }`}
            >
              <p className="break-words whitespace-pre-line">{message.body}</p>
              <p className="mt-0.5 text-right text-[11px] text-muted">
                <LocalTime iso={message.createdAt.toISOString()} />
              </p>
            </li>
          ))}
        </ol>
      )}

      {deal && (
        <div className="rounded-xl bg-surface p-4 shadow-card">
          {deal.reviewed ? (
            <p className="text-sm text-muted">
              Вы оставили отзыв по этой сделке. Он виден в{" "}
              <Link
                href={`/users/${chat.otherId}`}
                className="font-medium text-brand"
              >
                профиле {chat.otherName}
              </Link>
              .
            </p>
          ) : (
            <ReviewForm conversationId={chat.id} targetName={chat.otherName} />
          )}
        </div>
      )}

      <div className="sticky bottom-[5.25rem] rounded-xl bg-page py-2 sm:bottom-0">
        <MessageForm conversationId={chat.id} />
      </div>
      <ChatLive conversationId={chat.id} messageCount={messages.length} />
    </div>
  );
}
