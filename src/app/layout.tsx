import type { Metadata, Viewport } from "next";
import { Gabarito } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import UsernameModal from "@/components/ui/UsernameModal";

const gabarito = Gabarito({
  variable: "--font-gabarito",
  subsets: ["latin", "latin-ext"],
});

export const viewport: Viewport = {
  viewportFit: 'cover',
};

const description = "Four questions and a finale, new every day. See who knows more: you or your friends.";

export const metadata: Metadata = {
  metadataBase: new URL("https://quizio-lilac.vercel.app"),
  title: "Quizio",
  description,
  openGraph: { title: "Quizio, a daily quiz to play with friends", description, siteName: "Quizio", type: "website" },
  twitter: { card: "summary_large_image" },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "Quizio",
    statusBarStyle: "default",
  },
};

// Runs before first paint. The quiz day changes at midnight UTC, so the color does too.
const themeScript = `(function(){var d=document.documentElement;d.dataset.day=new Date().getUTCDay();try{if(localStorage.getItem('quizio-theme')==='dark')d.classList.add('dark')}catch(e){}})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${gabarito.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <AuthProvider>
            <UsernameModal />
            {children}
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
