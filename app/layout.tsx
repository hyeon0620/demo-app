export const metadata = {
  title: "2wins 勉強会 デモアプリ",
  description: "GitHub Actions & Vercel デプロイ入門",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
