import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { CommandPalette } from "@/components/command-palette";
import { Providers } from "@/components/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description =
  "A concept for Rox: an account-aware agent that reads your CRM, inbox and calls, then hands you a sourced brief and the next move.";

export const metadata: Metadata = {
  title: "Command — AI by Rox",
  description,
  openGraph: {
    title: "Command — AI by Rox",
    description,
    siteName: "Command",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/assets/images/og-command.png",
        width: 1200,
        height: 630,
        alt: "Command - AI by Rox",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Command — AI by Rox",
    description,
    images: ["/assets/images/og-command.png"],
  },
  icons: {
    icon: "/assets/logos/rox.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#121212",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}>
        <Providers>
          <SidebarProvider>
            <AppSidebar />
            <main className="flex h-svh min-w-0 flex-1 flex-col">{children}</main>
            <CommandPalette />
          </SidebarProvider>
        </Providers>
      </body>
    </html>
  );
}
