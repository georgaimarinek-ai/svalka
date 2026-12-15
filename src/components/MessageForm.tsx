"use client";

import { useActionState, useEffect, useRef } from "react";
import { sendMessage, type SendMessageState } from "@/lib/chat/actions";
import { MAX_MESSAGE_LENGTH } from "@/lib/chat/limits";

export function MessageForm({ conversationId }: { conversationId: string }) {
  const [state, action, pending] = useActionState<SendMessageState, FormData>(
    sendMessage,
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (state.sentAt) inputRef.current?.focus();
  }, [state.sentAt]);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-1">
      <input type="hidden" name="conversationId" value={conversationId} />
      <div className="flex items-end gap-2">
        <textarea
          ref={inputRef}
          name="body"
          rows={2}
          required
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder="Сообщение"
          aria-label="Сообщение"
          // При ошибке React очищает форму: возвращаем набранный текст.
          defaultValue={state.error ? state.draft : ""}
          key={state.sentAt ?? "draft"}
          onKeyDown={(event) => {
            // Enter отправляет, Shift+Enter переносит строку.
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              formRef.current?.requestSubmit();
            }
          }}
          className="w-full resize-none rounded-lg border border-line bg-surface px-3 py-2.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {pending ? "…" : "Отправить"}
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
