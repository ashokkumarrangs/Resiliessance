"use client";

import React, { useState } from "react";
import Header from "./header";
import Sidebar from "./sidebar";
import { usePathname } from "next/navigation";
import { DialogProvider } from "./dialog-provider";
import { PullToRefresh } from "./PullToRefresh";
import { FloatingActionButton } from "./fab/FloatingActionButton";
import { Toaster } from "sonner";

export default function Shell({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const pathname = usePathname();

  if (pathname?.startsWith("/v2")) {
    return <>{children}</>;
  }

  return (
    <DialogProvider>
      <div className="relative min-h-screen bg-background sm:max-w-md md:max-w-2xl lg:max-w-[1600px] sm:mx-auto shadow-zenith lg:shadow-none overflow-hidden flex flex-col lg:flex-row">
        {/* Docked on Desktop, Slide-over Drawer on Mobile */}
        <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

        {/* Main Content Column */}
        <div className="flex-1 flex flex-col min-w-0 min-h-screen relative overflow-hidden">
          <Header onMenuClick={() => setIsSidebarOpen(true)} />

          <main className="flex-1 overflow-y-auto no-scrollbar pt-[64px] w-full">
            <PullToRefresh>
              <div key={pathname} className="page-stagger-container min-h-full w-full">
                {children}
              </div>
            </PullToRefresh>
          </main>

          {/* Global floating action button — persists on all screens */}
          <FloatingActionButton />
        </div>
      </div>
      <Toaster position="bottom-right" richColors />
    </DialogProvider>
  );
}
