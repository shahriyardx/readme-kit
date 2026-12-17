import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./style.css";

const title = "ReadmeKit — GitHub cards and README builder";
const description =
  "Build GitHub READMEs with live star charts, profile cards, badges and contribution graphs. Choose a template, arrange sections and copy the Markdown.";

export const metadata: Metadata = {
  // Read at build time; social images need an absolute URL.
  metadataBase: new URL(process.env.BETTER_AUTH_URL || "http://localhost:3000"),
  title,
  description,
  applicationName: "ReadmeKit",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "ReadmeKit",
    url: "/",
    title,
    description,
  },
  twitter: { card: "summary_large_image", title, description },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
