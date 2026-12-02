import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://coco-libre-gallery.vercel.app"),
  title: "COCO Gallery",
  description: "포근한 하늘 아래, 눈 위에 남겨진 이야기 - COCO Gallery",
  openGraph: {
    title: "COCO Gallery",
    description: "포근한 하늘 아래, 눈 위에 남겨진 이야기 - COCO Gallery",
    url: "https://coco-libre-gallery.vercel.app",
    siteName: "COCO Gallery",
    images: [
      {
        url: "/album/photo-2-clean.jpg",
        width: 2196,
        height: 3224,
        alt: "포근한 하늘 아래, 눈 위에 남겨진 이야기",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "COCO Gallery",
    description: "포근한 하늘 아래, 눈 위에 남겨진 이야기 - COCO Gallery",
    images: ["/album/photo-2-clean.jpg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
