import { Suspense } from "react";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import ReduxProvider from "@/redux/provider";
import AuthProvider from "@/components/AuthProvider";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import PlayerBar from "@/components/PlayerBar";
import QueueDrawer from "@/components/QueueDrawer";
import PlaylistModal from "@/components/PlaylistModal";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata = {
  title: "Rmusic",
  description: "Stream music, build playlists, and manage your library.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`dark ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-[#09090b] text-zinc-100 antialiased min-h-screen">
        <ReduxProvider>
          <AuthProvider>
            <Toaster
              position="top-center"
              toastOptions={{
                style: {
                  background: "#18181b",
                  color: "#f4f4f5",
                  border: "1px solid #27272a",
                  borderRadius: "8px",
                  boxShadow: "none",
                  fontSize: "13px",
                },
              }}
            />
            <div className="flex min-h-screen">
              <Sidebar />
              <div className="flex-1 flex flex-col min-w-0 bg-[#09090b]">
                <Suspense
                  fallback={
                    <div className="h-14 sm:h-16 border-b border-zinc-800" />
                  }
                >
                  <Navbar />
                </Suspense>
                <main className="flex-1 px-3.5 sm:px-8 py-4 sm:py-6 pb-36 md:pb-28 max-w-6xl w-full mx-auto">
                  {children}
                </main>
              </div>
            </div>
            <PlayerBar />
            <QueueDrawer />
            <PlaylistModal />
          </AuthProvider>
        </ReduxProvider>
      </body>
    </html>
  );
}
