import { EB_Garamond, Pinyon_Script } from "next/font/google";
import "./globals.scss";

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-eb-garamond",
});

// Script font: the « Ouvrez-moi » hint (Scene/MailboxArrow) and the venue name in the "script"
// layout of the Heading (debug trial).
const pinyonScript = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-script",
});

const SHARE = {
  title: "Marie et Jean · Save the Date",
  description:
    "Marie et Jean se marient le 3 juin 2028 au château de Villersexel. Laissez-nous votre adresse pour recevoir le faire-part.",
};

// Favicon: app/icon.png. Link preview image: app/opengraph-image.jpg (+ .alt.txt), added by Next.
// Without metadataBase, Next builds the image's absolute URL from the Vercel deployment's domain.
export const metadata = {
  title: "Save the Date",
  description: SHARE.description,
  openGraph: { ...SHARE, type: "website", locale: "fr_FR" },
  twitter: { ...SHARE, card: "summary_large_image" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${ebGaramond.variable} ${pinyonScript.variable}`}>
      <body>{children}</body>
    </html>
  );
}
