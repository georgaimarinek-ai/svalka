"use client";

import { useSyncExternalStore } from "react";

const timeFormatter = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit",
  minute: "2-digit",
});
const dayFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
});

function format(date: Date): string {
  const sameDay = date.toDateString() === new Date().toDateString();
  return sameDay
    ? timeFormatter.format(date)
    : `${dayFormatter.format(date)}, ${timeFormatter.format(date)}`;
}

const subscribe = () => () => {};

/**
 * Время в часовом поясе посетителя. Сервер пояса не знает, поэтому
 * до загрузки скрипта на месте времени пусто.
 */
export function LocalTime({ iso }: { iso: string }) {
  const text = useSyncExternalStore(
    subscribe,
    () => format(new Date(iso)),
    () => "",
  );
  return <time dateTime={iso}>{text}</time>;
}
