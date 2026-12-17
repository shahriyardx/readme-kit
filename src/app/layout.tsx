import "@fontsource-variable/inter";
import "./style.css";
export const metadata = {
  title: "ReadmeKit — GitHub cards and README builder",
  description:
    "Build GitHub READMEs with live star charts, profile cards, badges and contribution graphs. Choose a template, arrange sections and copy the Markdown.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
