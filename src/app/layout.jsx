import './globals.css';
import { Toaster } from 'sonner';

export const metadata = {
  title: 'DigiTweets — Influencer Marketing ERP (Admin, Client & Influencer Panels)',
  description:
    'End-to-end Influencer Campaign Management ERP with Super Admin, Client Portal, and Influencer Dashboard.',
  icons: {
    icon: '/digitweets-logo.png',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <Toaster position="top-right" richColors />
        {children}
      </body>
    </html>
  );
}
