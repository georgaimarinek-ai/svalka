import Link from "next/link";

export function ComingSoon({
  title,
  text,
}: {
  title: string;
  text: string;
}) {
  return (
    <section className="mx-auto max-w-md rounded-xl bg-surface shadow-card p-6 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-muted">{text}</p>
      <Link
        href="/"
        className="mt-5 inline-block rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
      >
        На главную
      </Link>
    </section>
  );
}
