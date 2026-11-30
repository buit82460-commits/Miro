import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";
import "@/features/design-system/styles/tactile-ds.css";
import "@xyflow/react/dist/style.css";

export const metadata: Metadata = {
  title: "Miro. — Tactile Intelligent Workspace (KANS 377 Prototype)",
  description:
    "Command. Execute. Observe. Control. Personal AI Operating Workspace combining natural-language collaboration, direct tool operation, and autonomous workflows.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased miro-ds-root" data-art-variant="tactile" suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
