import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logout } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Профиль" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Загрузка…</p>}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <section className="mx-auto max-w-md rounded-xl border border-line bg-surface p-5">
      <h1 className="text-xl font-bold">{user.name}</h1>
      <p className="mt-1 text-sm text-muted">{user.email}</p>
      <p className="mt-4 text-sm text-muted">
        Здесь появятся ваши объявления и отзывы.
      </p>
      <form action={logout} className="mt-5">
        <button
          type="submit"
          className="rounded-lg border border-line px-4 py-2.5 text-sm font-medium hover:bg-page"
        >
          Выйти
        </button>
      </form>
    </section>
  );
}
