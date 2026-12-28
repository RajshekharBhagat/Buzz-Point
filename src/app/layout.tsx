import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Pixelify_Sans } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import NavBar from "@/components/NavBar";
import { Toaster } from "@/components/ui/toaster";
import AuthProvider from "@/context/AuthProvider";
import QueryProvider from "@/context/QueryProvider";

const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans" });
const pixel = Pixelify_Sans({ subsets: ["latin"], variable: "--font-pixel" });

export const metadata: Metadata = {
  title: { default: "BuzzPoint", template: "%s | BuzzPoint" },
  description: "A community you can watch being alive.",
};

export const viewport: Viewport = {
  themeColor: "#2b1205",
  interactiveWidget: "resizes-content", // keeps the reply box above a phone's keyboard
};

export default function RootLayout({
  children,
  authModal,
}: Readonly<{
  children: React.ReactNode;
  authModal: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={cn(sans.variable, pixel.variable)}>
        <AuthProvider>
          <QueryProvider>
            <NavBar />
            <main id="main" tabIndex={-1} className="outline-none">
              {children}
            </main>
            {authModal}
            <Toaster />
          </QueryProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
