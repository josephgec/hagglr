import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { OllamaStatus } from "@/components/OllamaStatus";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Hagglr — sell your car",
  description: "A local-first agent that helps you sell your car.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="border-b border-[var(--border)] bg-[var(--card)]">
          <div className="mx-auto max-w-5xl flex items-center justify-between px-6 py-3">
            <div className="flex items-center gap-8">
              <Link href="/" className="font-semibold tracking-tight text-lg">
                Hagglr
              </Link>
              <nav className="flex gap-5 text-sm text-[var(--muted)]">
                <Link href="/" className="hover:text-[var(--foreground)]">Dashboard</Link>
                <Link href="/cars/new" className="hover:text-[var(--foreground)]">Add car</Link>
              </nav>
            </div>
            <OllamaStatus />
          </div>
        </header>
        <main className="flex-1 mx-auto w-full max-w-5xl px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
