import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import "./globals.css";

const sora = Sora({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-sora", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Bihar Builders | Architecture, construction and interior design",
  description:
    "Bihar Builders designs, builds and finishes homes, malls, hotels, hospitals, schools and industrial buildings. Architecture, construction and interior design.",
};

export const viewport: Viewport = { themeColor: "#092c50" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sora.variable} ${inter.variable}`}>
      <body>
        <noscript>
          <style>{"#loader{display:none}.rise{opacity:1!important}"}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
