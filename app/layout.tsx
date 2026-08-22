export const metadata = {
  title: 'Heap Reading Analytics',
  description: 'Chrome reading analytics dashboard and server for the internship project.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
