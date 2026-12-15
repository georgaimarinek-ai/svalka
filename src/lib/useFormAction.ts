"use client";

import { startTransition, useActionState, type FormEvent } from "react";

/**
 * useActionState для форм, которые не должны очищаться после ошибки.
 * React сбрасывает форму после серверного действия, из-за чего терялись
 * выбранные значения списков, пароль и галочки. Отправляем форму сами.
 * Без JavaScript форма работает через обычный action.
 */
export function useFormAction<State>(
  serverAction: (prev: State, formData: FormData) => Promise<State>,
  initialState: Awaited<State>,
) {
  const [state, action, pending] = useActionState(serverAction, initialState);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  }

  return { state, formProps: { action, onSubmit }, pending };
}
