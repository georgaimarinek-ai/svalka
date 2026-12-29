import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Golos_Text, Lora } from "next/font/google";
import { BottomNav } from "@/components/BottomNav";
import { Header } from "@/components/Header";
import { UnreadBadge } from "@/components/UnreadBadge";
import "./globals.css";

const golos = Golos_Text({
  variable: "--font-golos",
  subsets: ["cyrillic", "latin"],
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["cyrillic", "latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: {
    default: "Свалка — отдам даром и продам недорого",
    template: "%s — Свалка",
  },
  description:
    "Площадка объявлений, где люди отдают ненужные вещи даром или продают недорого. Размещение бесплатное.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#faf3e7",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={`${golos.variable} ${lora.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Header />
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 pt-2 pb-28 sm:pt-4 sm:pb-10 lg:px-8 lg:pt-6 lg:pb-12">
          {children}
        </main>
        <BottomNav
          chatBadge={
            <Suspense fallback={null}>
              <UnreadBadge />
            </Suspense>
          }
        />
      </body>
    </html>
  );
}
