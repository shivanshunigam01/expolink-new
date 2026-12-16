import './globals.css';
import { Toaster } from '@/components/toast';

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: { default: 'ExpoLink: everything your stall needs', template: '%s | ExpoLink' },
  description: 'Order carpets, lighting, sound and flowers for your expo stall, and book expo tickets with a QR gate pass.',
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' };

// Runs before the first paint: once the splash has played in this visit, it never shows again.
const splashSeen = "try{if(sessionStorage.getItem('expolink-splash'))document.documentElement.dataset.splash='done'}catch(e){}";

export default function RootLayout({ children }) {
  return <html lang="en-IN" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: splashSeen }} /></head><body>{children}<Toaster /></body></html>;
}
