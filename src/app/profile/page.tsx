import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Профиль" };

export default function Page() {
  return <ComingSoon title="Профиль" text="Здесь будут ваши объявления и отзывы." />;
}
