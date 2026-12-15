import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { VerifyForm } from "@/components/CodeForms";
import { readEmailParam } from "@/lib/auth/emailParam";

export const metadata: Metadata = { title: "Подтверждение почты" };

export default function VerifyPage({ searchParams }: PageProps<"/verify">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Загрузка…</p>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  searchParams,
}: {
  searchParams: PageProps<"/verify">["searchParams"];
}) {
  const email = await readEmailParam(searchParams);
  if (!email) redirect("/register");
  return <VerifyForm email={email} />;
}
