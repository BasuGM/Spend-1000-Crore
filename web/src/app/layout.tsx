import type { Metadata, Viewport } from "next";
import "../design/spend.css";
import "../styles/components.css";
import { SessionProvider } from "../components/SessionProvider.tsx";
import { sitePath } from "../lib/paths.ts";

export const metadata: Metadata = {
  title: "Spend ₹10,000 Crore",
  description:
    "You have ₹10,000 crore. Can you spend it all? An interactive exploration of Indian purchasing power.",
  icons: {
    icon: sitePath("/assets/spend-mark.svg"),
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fffaf0",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN">
      <body>
        <div className="spend">
          <SessionProvider>{children}</SessionProvider>
        </div>
      </body>
    </html>
  );
}
