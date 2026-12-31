import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BriefReady — Evidence-Linked Requirement Clarification Workspace',
  description:
    'Turn informal client requests into evidence-linked, editable project briefs. Separate Confirmed scope from Unclear wording, Missing decisions, Exclusions, and Contradictions.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f7f8fa] text-slate-900 antialiased">{children}</body>
    </html>
  );
}
