import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { LiquidGlassBackdrop } from "@/components/layout/LiquidGlassBackdrop";
import { PwaRegistrar } from "@/components/pwa/PwaRegistrar";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-body-face",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono-face",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Peta Perekonomian NU Sidoarjo",
    template: "%s | Peta Perekonomian NU Sidoarjo",
  },
  description:
    "Platform pendataan, verifikasi, dan pemetaan interaktif usaha warga Nahdlatul Ulama di 18 kecamatan Kabupaten Sidoarjo bersama PCNU dan LPNU Sidoarjo.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Peta Perekonomian NU Sidoarjo",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <LiquidGlassBackdrop />
        <ToastProvider>
          <PwaRegistrar />
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
