import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ReportForm } from "@/components/ReportForm";
import { getCurrentUser } from "@/lib/auth/session";
import { getListing, getPublicUser } from "@/lib/listings/queries";

export const metadata: Metadata = { title: "Жалоба" };

export default function ReportPage({ searchParams }: PageProps<"/report">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Загрузка…</p>}>
      <Report searchParams={searchParams} />
    </Suspense>
  );
}

async function Report({
  searchParams,
}: {
  searchParams: PageProps<"/report">["searchParams"];
}) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const listingId = typeof params.listing === "string" ? params.listing : null;
  const userId = typeof params.user === "string" ? params.user : null;

  let subject: string;
  let name: string;
  let backHref: string;
  let target: { listingId: string } | { userId: string };
  if (listingId) {
    const listing = await getListing(listingId);
    if (!listing || listing.sellerId === user.id) notFound();
    subject = "Жалоба на объявление";
    name = listing.title;
    backHref = `/listings/${listing.id}`;
    target = { listingId: listing.id };
  } else if (userId) {
    const found = await getPublicUser(userId);
    if (!found || found.id === user.id) notFound();
    subject = "Жалоба на пользователя";
    name = found.name;
    backHref = `/users/${found.id}`;
    target = { userId: found.id };
  } else {
    notFound();
  }

  return (
    <section className="mx-auto max-w-md rounded-xl bg-surface p-5 shadow-card">
      <h1 className="text-2xl font-bold">{subject}</h1>
      <p className="mt-1 mb-4 truncate text-sm text-muted">{name}</p>
      <ReportForm target={target} backHref={backHref} />
    </section>
  );
}
