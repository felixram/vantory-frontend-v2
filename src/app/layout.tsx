import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import type { Metadata } from "next";
import { Work_Sans } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { Providers } from "./providers";
import { DEMO_MODE_COOKIE } from "@/lib/demo/mode";

const workSans = Work_Sans({
  variable: "--font-work-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Vantory — Inventory Management Made Simple",
  description:
    "Manage your items, track providers, save orders, and get powerful analytics all in one place.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isDemoMode = (await cookies()).get(DEMO_MODE_COOKIE)?.value === "1";

  return (
    <html lang="en" className={`${workSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-zinc-950 text-white">
        <ClerkProvider
          appearance={{
            theme: dark,
            variables: {
              colorPrimary: "#22d3ee", // cyan-400, matches the app's accent
              colorBackground: "#09090b", // zinc-950
              colorInput: "#18181b", // zinc-900
              colorInputForeground: "#ffffff",
              colorForeground: "#ffffff",
              colorMutedForeground: "#a1a1aa", // zinc-400
              colorNeutral: "#ffffff",
              borderRadius: "0.5rem",
            },
            elements: {
              card: "border border-zinc-800/60",
            },
          }}
        >
          <Providers isDemoMode={isDemoMode}>{children}</Providers>
        </ClerkProvider>
      </body>
    </html>
  );
}