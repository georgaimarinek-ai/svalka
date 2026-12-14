import Link from "next/link";

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-3 px-4">
        <Link href="/" className="text-xl font-bold text-brand">
          Свалка
        </Link>
        <nav className="ml-auto hidden items-center gap-2 sm:flex">
          <Link
            href="/profile"
            className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-page"
          >
            Профиль
          </Link>
          <Link
            href="/login"
            className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-page"
          >
            Войти
          </Link>
          <Link
            href="/listings/new"
            className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
          >
            Разместить объявление
          </Link>
        </nav>
        <Link
          href="/login"
          className="ml-auto rounded-lg px-3 py-2 text-sm font-medium text-brand sm:hidden"
        >
          Войти
        </Link>
      </div>
    </header>
  );
}
