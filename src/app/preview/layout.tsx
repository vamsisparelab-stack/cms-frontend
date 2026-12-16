import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
export const metadata = { robots: { index: false, follow: false } };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="light" className="landing-root scheme-light scroll-smooth scroll-pt-[88px]"
      suppressHydrationWarning
    >
      <head>

      </head>
      {/* Browser extensions can add attributes to body before React hydrates. */}
      <body
        suppressHydrationWarning
        className="bg-(--mint-bg) font-sans text-(--ink) antialiased transition-[background-color,color] duration-350 ease-[ease] selection:bg-(--green) selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
