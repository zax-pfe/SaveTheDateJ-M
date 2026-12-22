import type { Metadata } from "next";
import { EB_Garamond } from "next/font/google";
import "./globals.css";

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-eb-garamond",
});

// Private: never in search engines.
export const metadata: Metadata = {
  title: "Les invités · Marie et Jean",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${ebGaramond.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
