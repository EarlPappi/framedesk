import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FrameDesk",
  description: "Manage, publish and distribute media content across workspaces.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
