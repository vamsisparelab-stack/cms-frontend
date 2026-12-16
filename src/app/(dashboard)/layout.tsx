import CmsTheme from "@/components/admin/CmsTheme";
import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "../globals.css";
import "./studio.css";
export const metadata: Metadata = {
  title: "SpareLab Admin",
  description: "Private content editing dashboard.",
  robots: { index: false, follow: false },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <CmsTheme>{children}</CmsTheme>
      </body>
    </html>
  );
}
