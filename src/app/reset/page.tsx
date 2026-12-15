import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ResetForm } from "@/components/CodeForms";
import { readEmailParam } from "@/lib/auth/emailParam";

export const metadata: Metadata = { title: "Новый пароль" };

export default function ResetPage({ searchParams }: PageProps<"/reset">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Загрузка…</p>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  searchParams,
}: {
  searchParams: PageProps<"/reset">["searchParams"];
}) {
  const email = await readEmailParam(searchParams);
  if (!email) redirect("/forgot");
  return <ResetForm email={email} />;
}
