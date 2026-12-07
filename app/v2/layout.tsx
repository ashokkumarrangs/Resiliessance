import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./v2-tokens.css";
import { cn } from "@/lib/utils";
import { V2ThemeProvider } from "@/lib/v2/theme";
import { V2Toaster } from "@/components/v2/ui/Toaster";
import { V2Shell } from "@/components/v2/shell/V2Shell";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  title: "Resiliessance — Life OS (V2)",
  description:
    "Comprehensive personal operating system for habits, finance, workout, nutrition, tasks, and vehicles.",
  icons: {
    icon: "/logo.svg",
  },
};

const PRE_HYDRATION_SCRIPT = `(function(){try{var r=document.getElementById("rs-v2-root");if(!r)return;var t=localStorage.getItem("resiliessance_v2_ui_theme")||"system";var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d)r.classList.add("dark");else r.classList.remove("dark");var bg=getComputedStyle(r).getPropertyValue("--rs-canvas").trim();if(bg){document.documentElement.style.backgroundColor=bg;document.body.style.backgroundColor=bg;}}catch(e){}})();`;

export default function V2Layout({ children }: { children: React.ReactNode }) {
  return (
    <div
      id="rs-v2-root"
      className={cn("rs-v2", inter.variable, spaceGrotesk.variable)}
    >
      <script dangerouslySetInnerHTML={{ __html: PRE_HYDRATION_SCRIPT }} />
      <V2ThemeProvider>
        <V2Shell>{children}</V2Shell>
        <V2Toaster />
      </V2ThemeProvider>
    </div>
  );
}
