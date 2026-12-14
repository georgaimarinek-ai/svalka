"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { markRead } from "@/lib/chat/actions";

const REFRESH_MS = 5000;

/**
 * Держит открытую переписку свежей: раз в несколько секунд перечитывает
 * сообщения, отмечает их прочитанными и прокручивает к последнему.
 * Сторонний realtime-сервис не нужен.
 */
export function ChatLive({
  conversationId,
  messageCount,
}: {
  conversationId: string;
  messageCount: number;
}) {
  const router = useRouter();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [router]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
    void markRead(conversationId);
  }, [conversationId, messageCount]);

  return <div ref={bottomRef} />;
}
