import Link from "next/link";
import { Suspense } from "react";
import { UnreadBadge } from "@/components/UnreadBadge";
import { getCurrentUser } from "@/lib/auth/session";

const linkClass = "rounded-lg px-3 py-2 text-sm font-medium hover:bg-page";

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-2 px-4">
        <Link href="/" className="mr-auto text-xl font-bold text-brand">
          Свалка
        </Link>
        <Link href="/favorites" className={`${linkClass} hidden sm:block`}>
          Избранное
        </Link>
        <Link href="/chats" className={`${linkClass} relative hidden sm:block`}>
          Сообщения
          <Suspense fallback={null}>
            <UnreadBadge />
          </Suspense>
        </Link>
        <Suspense fallback={null}>
          <AccountLink />
        </Suspense>
        <Link
          href="/listings/new"
          className="hidden rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark sm:block"
        >
          Разместить объявление
        </Link>
      </div>
    </header>
  );
}

async function AccountLink() {
  const user = await getCurrentUser();
  if (user) {
    return (
      <Link href="/profile" className={linkClass}>
        {user.name || "Профиль"}
      </Link>
    );
  }
  return (
    <Link href="/login" className={`${linkClass} text-brand sm:text-ink`}>
      Войти
    </Link>
  );
}
