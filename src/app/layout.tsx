import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { cn } from "@/lib/utils";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MSRIT Study Planner",
  description:
    "Apple-inspired academic dashboard for M.S. Ramaiah Institute of Technology students — CIE readiness, study planning, syllabus checklists, quizzes, and campus hub.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body className={cn("min-h-screen font-sans antialiased selection:bg-apple-blue/20 selection:text-apple-blue")}>
        {children}
      </body>
    </html>
  );
}
