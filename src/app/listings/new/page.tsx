import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Новое объявление" };

export default function Page() {
  return <ComingSoon title="Новое объявление" text="Форма с фото, категорией и ценой появится на следующем шаге." />;
}
