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

export const metadata: Metadata = {
  title: "Quizio",
  description: "A daily trivia quiz to play with your friends, plus practice games for geography, history, science and more.",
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
