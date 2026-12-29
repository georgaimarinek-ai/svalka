import Link from "next/link";
import { Suspense } from "react";
import { HeaderSearch } from "@/components/HeaderSearch";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { UnreadBadge } from "@/components/UnreadBadge";
import { getCurrentUser } from "@/lib/auth/session";

const linkClass =
  "items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap hover:bg-surface";

export function Header() {
  return (
    <header className="sticky top-0 z-20 bg-page/95 backdrop-blur lg:border-b lg:border-line">
      <div className="mx-auto flex h-16 w-full max-w-[1360px] items-center gap-2 px-4 lg:h-[76px] lg:px-8">
        <Link href="/" className="mr-auto lg:mr-3">
          <Logo />
        </Link>
        <HeaderSearch />
        <Link href="/favorites" className={`${linkClass} hidden sm:flex`}>
          <Icon name="heart" size={18} className="hidden lg:block" />
          Избранное
        </Link>
        <Link href="/chats" className={`${linkClass} relative hidden sm:flex`}>
          <Icon name="chat" size={18} className="hidden lg:block" />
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
          className="hidden rounded-full bg-brand px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-white hover:bg-brand-dark sm:block lg:py-3"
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
        className={`${linkClass} flex bg-surface shadow-card sm:bg-transparent sm:shadow-none`}
      >
        {user.name || "Профиль"}
      </Link>
    );
  }
  return (
    <Link
      href="/login"
      className={`${linkClass} flex bg-surface font-semibold shadow-card sm:bg-transparent sm:font-medium sm:shadow-none`}
    >
      Войти
    </Link>
  );
}
