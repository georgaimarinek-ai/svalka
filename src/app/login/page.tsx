import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Вход и регистрация" };

export default function Page() {
  return <ComingSoon title="Вход и регистрация" text="Вход по email появится на следующем шаге." />;
}
