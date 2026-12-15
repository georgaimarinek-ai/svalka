import Link from "next/link";
import { Suspense } from "react";
import { UnreadBadge } from "@/components/UnreadBadge";
import { getCurrentUser } from "@/lib/auth/session";

const linkClass =
  "rounded-full px-3.5 py-2 text-sm font-medium hover:bg-surface";

export function Header() {
  return (
    <header className="sticky top-0 z-20 bg-page/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-2 px-4">
        <Link
          href="/"
          className="mr-auto font-display text-[26px] leading-none font-bold tracking-tight"
        >
          Свалка<span className="text-brand">.</span>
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
          className="hidden rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark sm:block"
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
      <Link
        href="/profile"
        className={`${linkClass} bg-surface shadow-card sm:bg-transparent sm:shadow-none`}
      >
        {user.name || "Профиль"}
      </Link>
    );
  }
  return (
    <Link
      href="/login"
      className={`${linkClass} bg-surface font-semibold shadow-card sm:bg-transparent sm:font-medium sm:shadow-none`}
    >
      Войти
    </Link>
  );
}
