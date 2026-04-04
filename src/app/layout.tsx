import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import InputScrollBlocker from "@/components/InputScrollBlocker";
import FeedbackButton from "@/components/feedback/FeedbackButton";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    template: "%s | Raquel Boutique Admin",
    default: "Raquel Boutique Admin",
  },
  description: "Panel de administración para Raquel Boutique",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        <InputScrollBlocker />
        {children}
        <FeedbackButton />
      </body>
    </html>
  );
}
