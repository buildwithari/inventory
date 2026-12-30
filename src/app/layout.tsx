import type { Metadata, Viewport } from "next";
import { Lora, Pacifico } from "next/font/google";
import "./globals.css";

const body = Lora({ variable: "--font-body", subsets: ["latin"] });
const title = Pacifico({ variable: "--font-title", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "Inventory",
  description: "Fridge and wardrobe, kept tidy.",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "Inventory", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#8fa98a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${title.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
