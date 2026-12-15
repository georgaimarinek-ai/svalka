import { getCurrentUser } from "@/lib/auth/session";
import { getUnreadCount } from "@/lib/chat/queries";

/** Кружок с числом переписок, где есть непрочитанное. Вызывать в <Suspense>. */
export async function UnreadBadge() {
  const user = await getCurrentUser();
  if (!user) return null;
  const count = await getUnreadCount(user.id);
  if (count === 0) return null;
  return (
    <span
      aria-label={`Непрочитанных переписок: ${count}`}
      className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-none font-bold text-white"
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}
