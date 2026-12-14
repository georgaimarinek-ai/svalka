import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ListingForm } from "@/components/ListingForm";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Новое объявление" };

export default function NewListingPage() {
  return (
    <section className="mx-auto max-w-xl rounded-xl border border-line bg-surface p-5">
      <h1 className="text-xl font-bold">Новое объявление</h1>
      <p className="mt-1 mb-4 text-sm text-muted">
        Размещение бесплатное. Фото можно будет добавить позже.
      </p>
      <Suspense fallback={<p className="text-sm text-muted">Загрузка…</p>}>
        <AuthorizedForm />
      </Suspense>
    </section>
  );
}

async function AuthorizedForm() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <ListingForm />;
}
