import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Golos_Text } from "next/font/google";
import { BottomNav } from "@/components/BottomNav";
import { Header } from "@/components/Header";
import { UnreadBadge } from "@/components/UnreadBadge";
import "./globals.css";

const golos = Golos_Text({
  variable: "--font-golos",
  subsets: ["cyrillic", "latin"],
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
  themeColor: "#15803d",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={`${golos.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Header />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-4 pb-24 sm:pb-10">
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
