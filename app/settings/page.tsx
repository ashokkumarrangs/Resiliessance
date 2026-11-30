"use client";

import React, { useEffect, useState } from "react";
import { PageWrapper } from "@/components/PageWrapper";
import { useTheme } from "next-themes";
import { 
  Bell, 
  BellOff, 
  Smartphone, 
  Key, 
  Send, 
  CheckCircle, 
  XCircle, 
  HelpCircle, 
  Info, 
  Copy, 
  Check, 
  ExternalLink,
  RefreshCw,
  Sun,
  Moon,
  Monitor,
  Palette,
  Database,
  Download,
  HardDrive,
  FileJson,
  Bot,
  Sparkles,
  ShieldCheck,
  RotateCw,
  Cpu,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { PasscodeModal, getStoredPasscode, clearStoredPasscode } from "@/components/ai/PasscodeModal";
import { getClientActiveModel, setClientActiveModel } from "@/lib/ai/model-preference";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isSupported, setIsSupported] = useState<boolean | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscription, setSubscription] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSendingTest, setIsSendingTest] = useState(false);
  
  // VAPID key check/generation state
  const [vapidPublicKey, setVapidPublicKey] = useState<string>("");
  const [isGeneratingVapid, setIsGeneratingVapid] = useState(false);
  const [generatedVapid, setGeneratedVapid] = useState<{ publicKey: string; privateKey: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Test Notification state
  const [testTitle, setTestTitle] = useState("Hello from Resiliessance! 👋");
  const [testBody, setTestBody] = useState("Web Push is working perfectly on your iPhone!");
  const [deviceName, setDeviceName] = useState("");

  // Backup Export state
  const [isExporting, setIsExporting] = useState(false);
  const [lastBackupDate, setLastBackupDate] = useState<string | null>(null);

  // AI Voice Agent State
  const [aiStats, setAiStats] = useState<{
    model: string;
    todayUsed: number;
    limit: number;
    remaining: number;
  } | null>(null);
  const [hasPasscode, setHasPasscode] = useState(false);
  const [isAiPasscodeModalOpen, setIsAiPasscodeModalOpen] = useState(false);
  const [isLoadingAiStats, setIsLoadingAiStats] = useState(false);
  const [activeModel, setActiveModel] = useState<string>("gemini-3.5-flash-lite");

  const handleModelSelect = (newModel: string) => {
    setClientActiveModel(newModel);
    setActiveModel(newModel);
    toast.success(
      newModel.includes("pro")
        ? "AI Voice Agent switched to Gemini Pro (Deep Reasoning mode)"
        : "AI Voice Agent switched to Gemini Flash (Fast mode)"
    );
  };

  const fetchAiStats = async () => {
    setIsLoadingAiStats(true);
    try {
      const res = await fetch("/api/ai/stats");
      const data = await res.json();
      if (data.ok) {
        setAiStats({
          model: data.model,
          todayUsed: data.todayUsed,
          limit: data.limit,
          remaining: data.remaining,
        });
      }
    } catch (err) {
      console.error("Failed to load AI stats:", err);
    } finally {
      setIsLoadingAiStats(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      setLastBackupDate(localStorage.getItem("resiliessance_last_backup"));
    }
    // Set default device name based on user agent on client side
    if (typeof window !== "undefined") {
      const ua = window.navigator.userAgent;
      if (/iPhone/.test(ua)) setDeviceName("iPhone");
      else if (/iPad/.test(ua)) setDeviceName("iPad");
      else if (/Macintosh/.test(ua)) setDeviceName("Mac");
      else if (/Android/.test(ua)) setDeviceName("Android Device");
      else setDeviceName("Desktop Browser");
    }

    setHasPasscode(Boolean(getStoredPasscode()));
    setActiveModel(getClientActiveModel());
    fetchAiStats();

    // Fetch VAPID public key dynamically from the server at runtime
    const fetchVapidKey = async () => {
      try {
        const res = await fetch("/api/push/config");
        const data = await res.json();
        if (data.publicKey) {
          setVapidPublicKey(data.publicKey);
        }
      } catch (err) {
        console.error("Error fetching VAPID key dynamically:", err);
      }
    };
    fetchVapidKey();
  }, []);

  useEffect(() => {
    const checkSupportAndSubscription = async () => {
      setIsLoading(true);
      
      const supported = 
        typeof window !== "undefined" && 
        "serviceWorker" in navigator && 
        "PushManager" in window;
      
      setIsSupported(supported);

      if (supported) {
        setPermission(Notification.permission);
        try {
          // Register SW to verify active registration
          const registration = await navigator.serviceWorker.register("/sw.js");
          const sub = await registration.pushManager.getSubscription();
          if (sub) {
            setSubscription(sub);
            setIsSubscribed(true);
          } else {
            setSubscription(null);
            setIsSubscribed(false);
          }
        } catch (err) {
          console.error("Error checking push subscription:", err);
        }
      }
      setIsLoading(false);
    };

    checkSupportAndSubscription();
  }, []);

  // Helper: Convert Base64 URL VAPID key to Uint8Array
  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/\-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  const handleSubscribe = async () => {
    if (!isSupported) return;
    
    setIsLoading(true);
    try {
      // 1. Request Permission (must be triggered by direct user gesture on iOS)
      const status = await Notification.requestPermission();
      setPermission(status);

      if (status !== "granted") {
        toast.error("Notification permission denied. Please reset permissions in your settings.");
        setIsLoading(false);
        return;
      }

      // 2. Fetch VAPID public key
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || vapidPublicKey;
      if (!publicKey) {
        toast.error("VAPID Public Key is not configured. Generate one below first.");
        setIsLoading(false);
        return;
      }

      // 3. Register SW (if not active already)
      const registration = await navigator.serviceWorker.ready;
      
      // 4. Subscribe to Push Manager
      const options = {
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      };

      const newSub = await registration.pushManager.subscribe(options);
      setSubscription(newSub);
      setIsSubscribed(true);

      // 5. Send subscription to our server/database
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: newSub,
          deviceName: deviceName || "Unknown Device",
        }),
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Failed to register subscription on server");

      toast.success("Successfully registered for push notifications! 🎉");
    } catch (err: any) {
      console.error("Subscription failed:", err);
      toast.error(`Subscription failed: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnsubscribe = async () => {
    if (!subscription) return;
    
    setIsLoading(true);
    try {
      // 1. Unsubscribe from Push Manager
      await subscription.unsubscribe();
      
      // 2. Call backend to remove endpoint
      const res = await fetch(`/api/push/subscribe?endpoint=${encodeURIComponent(subscription.endpoint)}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const resData = await res.json();
        throw new Error(resData.error || "Failed to remove subscription from database");
      }

      setSubscription(null);
      setIsSubscribed(false);
      toast.success("Push notifications disabled.");
    } catch (err: any) {
      console.error("Unsubscription failed:", err);
      toast.error(`Failed to unsubscribe: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendTestNotification = async () => {
    if (!isSubscribed || !subscription) {
      toast.error("Subscribe first before sending a test notification!");
      return;
    }

    setIsSendingTest(true);
    try {
      const res = await fetch("/api/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription,
          title: testTitle,
          messageBody: testBody,
          url: "/settings",
          tag: "settings-test",
        }),
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Failed to send notification");

      toast.success("Test notification request sent! It should arrive shortly. 📲");
    } catch (err: any) {
      console.error("Test send failed:", err);
      toast.error(`Notification failed: ${err.message}`);
    } finally {
      setIsSendingTest(false);
    }
  };

  const generateVapidKeys = async () => {
    setIsGeneratingVapid(true);
    try {
      const keyPair = await window.crypto.subtle.generateKey(
        { name: 'ECDSA', namedCurve: 'P-256' },
        true,
        ['sign', 'verify']
      );
      const rawPublicKey = await window.crypto.subtle.exportKey('raw', keyPair.publicKey);
      const jwkPrivateKey = await window.crypto.subtle.exportKey('jwk', keyPair.privateKey);

      const bufferToBase64Url = (buffer: ArrayBuffer): string => {
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      };

      const publicKeyBase64 = bufferToBase64Url(rawPublicKey);
      const privateKeyBase64 = jwkPrivateKey.d || '';

      setGeneratedVapid({
        publicKey: publicKeyBase64,
        privateKey: privateKeyBase64,
      });
      toast.success("New VAPID Keys generated securely in browser!");
    } catch (err: any) {
      toast.error(`Generation failed: ${err.message}`);
    } finally {
      setIsGeneratingVapid(false);
    }
  };

  const copyToClipboard = (text: string, type: "public" | "private") => {
    navigator.clipboard.writeText(text);
    setCopiedKey(type);
    toast.success(`${type === "public" ? "Public" : "Private"} key copied to clipboard!`);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleExportBackup = async () => {
    setIsExporting(true);
    try {
      const res = await fetch("/api/export-backup");
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const today = new Date().toISOString().split("T")[0];
      a.download = `resiliessance-backup-${today}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      const timestamp = new Date().toLocaleString();
      setLastBackupDate(timestamp);
      if (typeof window !== "undefined") {
        localStorage.setItem("resiliessance_last_backup", timestamp);
      }
      toast.success("Complete Life OS backup downloaded! 📦");
    } catch (err: any) {
      toast.error(err.message || "Failed to download backup");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <PageWrapper>
      <div className="max-w-xl mx-auto space-y-6 pb-12 px-4">
        {/* Header Block */}
        <div>
          <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
            <Smartphone className="text-primary" size={24} />
            System Settings
          </h1>
          <p className="text-xs font-bold text-muted-foreground/60 mt-1">
            Configure appearance, PWA notifications, and system properties.
          </p>
        </div>

        {/* 0. Appearance & OLED Theme Card */}
        {mounted && (
          <div className="bg-card border border-border/40 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Palette className="text-primary" size={18} />
                <h2 className="text-sm font-black uppercase tracking-wider text-card-foreground">
                  Appearance & Theme
                </h2>
              </div>
              <span className="text-[10px] font-mono bg-muted text-muted-foreground px-2 py-0.5 rounded-md font-semibold">
                Hotkey: D
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`flex flex-col items-center justify-center gap-2 p-3.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  theme === "light"
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-muted/40 text-foreground border-border/50 hover:bg-muted"
                }`}
              >
                <Sun size={20} className={theme === "light" ? "text-primary-foreground" : "text-amber-500"} />
                <span>Light</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`flex flex-col items-center justify-center gap-2 p-3.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  theme === "dark"
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-muted/40 text-foreground border-border/50 hover:bg-muted"
                }`}
              >
                <Moon size={20} className={theme === "dark" ? "text-primary-foreground" : "text-indigo-400"} />
                <span>OLED Dark</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme("system")}
                className={`flex flex-col items-center justify-center gap-2 p-3.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  theme === "system"
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-muted/40 text-foreground border-border/50 hover:bg-muted"
                }`}
              >
                <Monitor size={20} className={theme === "system" ? "text-primary-foreground" : "text-muted-foreground"} />
                <span>System Auto</span>
              </button>
            </div>

            <p className="text-[11px] text-muted-foreground/70 leading-relaxed">
              OLED Dark mode uses pure black backgrounds to optimize power efficiency on OLED screens and minimize eye fatigue at night.
            </p>
          </div>
        )}

        {/* 0.3 AI Voice Agent Card */}
        <div className="bg-card border border-border/40 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Bot className="text-primary" size={18} />
              <h2 className="text-sm font-black uppercase tracking-wider text-card-foreground">
                AI Voice Agent
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono bg-primary/10 text-primary px-2 py-0.5 rounded-md font-bold">
                {aiStats?.model || "gemini-3.5-flash-lite"}
              </span>
              <button
                onClick={fetchAiStats}
                disabled={isLoadingAiStats}
                className="w-7 h-7 rounded-lg bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
                title="Refresh AI Stats"
              >
                <RotateCw size={13} className={isLoadingAiStats ? "animate-spin" : ""} />
              </button>
            </div>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            Multi-module natural language understanding powered by Google Gemini REST API. Converts your day&apos;s speech or text into structured entries for review before saving.
          </p>

          {/* Active Model Mode Switcher */}
          <div className="p-3 rounded-xl bg-muted/40 border border-border/50 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-foreground flex items-center gap-1.5">
                <Bot size={14} className="text-primary" />
                <span>AI Processing Engine</span>
              </span>
              <span className="text-[10px] text-muted-foreground">Select Mode</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleModelSelect("gemini-3.5-flash-lite")}
                className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                  !activeModel.includes("pro")
                    ? "bg-primary/10 border-primary text-foreground ring-1 ring-primary/30"
                    : "bg-background border-border/60 text-muted-foreground hover:bg-muted/60"
                }`}
              >
                <div className="text-xs font-black flex items-center gap-1">
                  <Zap size={12} className="text-amber-500" />
                  <span>Flash Mode</span>
                </div>
                <div className="text-[10px] text-emerald-500 font-bold mt-0.5">
                  1,500 reqs/day
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleModelSelect("gemini-2.5-pro")}
                className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                  activeModel.includes("pro")
                    ? "bg-primary/10 border-primary text-foreground ring-1 ring-primary/30"
                    : "bg-background border-border/60 text-muted-foreground hover:bg-muted/60"
                }`}
              >
                <div className="text-xs font-black flex items-center gap-1">
                  <Sparkles size={12} className="text-purple-500" />
                  <span>Pro Mode</span>
                </div>
                <div className="text-[10px] text-purple-500 font-bold mt-0.5">
                  50 reqs/day
                </div>
              </button>
            </div>
          </div>

          {/* Daily Quota Counter Bar */}
          <div className="p-3.5 rounded-xl bg-muted/40 border border-border/50 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-foreground">Today&apos;s Quota Usage</span>
              <span className="font-mono font-bold text-primary">
                {aiStats ? `${aiStats.todayUsed} / ${aiStats.limit} used` : "Loading..."}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-500"
                style={{
                  width: `${aiStats ? Math.min(100, (aiStats.todayUsed / aiStats.limit) * 100) : 0}%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Free-tier quota protection</span>
              <span>{aiStats?.remaining ?? 50} requests remaining</span>
            </div>
          </div>

          {/* Passcode Management */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className={hasPasscode ? "text-emerald-500" : "text-amber-500"} />
              <span className="text-xs font-semibold text-foreground">
                {hasPasscode ? "Passcode Saved on this Device" : "No Passcode Saved"}
              </span>
            </div>
            <div className="flex gap-2">
              {hasPasscode && (
                <button
                  type="button"
                  onClick={() => {
                    clearStoredPasscode();
                    setHasPasscode(false);
                    toast.info("Device passcode cleared.");
                  }}
                  className="px-2.5 py-1 text-xs font-bold text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsAiPasscodeModalOpen(true)}
                className="px-3 py-1 rounded-xl bg-muted border border-border text-xs font-bold text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
              >
                {hasPasscode ? "Change Passcode" : "Set Passcode"}
              </button>
            </div>
          </div>

          {/* Tokens Usage & Pricing Simulator Link */}
          <div className="pt-2 border-t border-border/40 flex items-center justify-between gap-2">
            <span className="text-[11px] text-muted-foreground">
              Monitor token consumption, quotas & simulate multi-model pricing
            </span>
            <Link
              href="/tokens-usage"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 text-xs font-bold transition-colors shrink-0"
            >
              <Cpu size={13} />
              <span>Tokens Usage →</span>
            </Link>
          </div>
        </div>

        {/* 0.5 Data Sovereignty & Offline Backup Card */}
        <div className="bg-card border border-border/40 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Database className="text-emerald-500" size={18} />
              <h2 className="text-sm font-black uppercase tracking-wider text-card-foreground">
                Data Ownership & Local Backup
              </h2>
            </div>
            <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-md font-semibold">
              Zero Lock-In
            </span>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            Download a complete, offline JSON archive of all 25+ database tables (Finance, Habits, Tasks, Workouts, Second Brain, Vehicles, Pets, Skills, and People).
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
            <button
              onClick={handleExportBackup}
              disabled={isExporting}
              className="flex items-center justify-center gap-2 px-5 py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-black text-xs rounded-xl shadow-sm transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isExporting ? (
                <>
                  <RefreshCw className="animate-spin" size={15} />
                  <span>Packaging Tables...</span>
                </>
              ) : (
                <>
                  <Download size={15} />
                  <span>Download Full Backup (.JSON)</span>
                </>
              )}
            </button>

            {lastBackupDate && (
              <span className="text-[11px] text-muted-foreground/70 text-center sm:text-right font-medium">
                Last exported: {lastBackupDate}
              </span>
            )}
          </div>
        </div>

        {/* 1. iOS installation Help Card */}
        <div className="bg-card border border-border/40 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <Info className="text-sky-500" size={18} />
            <h2 className="text-sm font-black uppercase tracking-wider text-card-foreground">
              iOS PWA Setup Guide
            </h2>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Apple requires you to add this website to your Home Screen as an App before you can subscribe to push notifications.
          </p>
          <div className="space-y-2.5 text-xs text-muted-foreground">
            <div className="flex items-start gap-2">
              <span className="flex items-center justify-center bg-muted text-foreground font-black rounded-md w-5 h-5 shrink-0">1</span>
              <span>Open this site in the **Safari browser** on your iPhone.</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="flex items-center justify-center bg-muted text-foreground font-black rounded-md w-5 h-5 shrink-0">2</span>
              <span>Tap the **Share** button <span className="inline-block px-1.5 py-0.5 rounded bg-muted text-[10px] font-black border border-border/30">Share ⎙</span> at the bottom of Safari.</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="flex items-center justify-center bg-muted text-foreground font-black rounded-md w-5 h-5 shrink-0">3</span>
              <span>Scroll down and select **"Add to Home Screen"**.</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="flex items-center justify-center bg-muted text-foreground font-black rounded-md w-5 h-5 shrink-0">4</span>
              <span>Close Safari, open the **Resiliessance** app from your home screen, and subscribe below.</span>
            </div>
          </div>
        </div>

        {/* 2. Notification Toggle Card */}
        <div className="bg-card border border-border/40 rounded-2xl p-5 shadow-sm space-y-5">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2.5">
              <Bell className="text-primary" size={18} />
              <h2 className="text-sm font-black uppercase tracking-wider text-card-foreground">
                Push Notifications
              </h2>
            </div>
            {isLoading && <RefreshCw size={14} className="animate-spin text-muted-foreground" />}
          </div>

          {/* Status grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-muted/30 border border-border/10 rounded-xl p-3 space-y-1">
              <span className="text-[10px] font-black uppercase text-muted-foreground/50 tracking-wider">Device Support</span>
              <div className="flex items-center gap-1.5 font-bold mt-1">
                {isSupported === null ? (
                  <span className="text-muted-foreground">Checking...</span>
                ) : isSupported ? (
                  <>
                    <CheckCircle className="text-emerald-500" size={14} />
                    <span className="text-emerald-500">Supported</span>
                  </>
                ) : (
                  <>
                    <XCircle className="text-rose-500" size={14} />
                    <span className="text-rose-500">Unsupported</span>
                  </>
                )}
              </div>
            </div>

            <div className="bg-muted/30 border border-border/10 rounded-xl p-3 space-y-1">
              <span className="text-[10px] font-black uppercase text-muted-foreground/50 tracking-wider">iOS Permission</span>
              <div className="flex items-center gap-1.5 font-bold mt-1">
                {permission === null ? (
                  <span className="text-muted-foreground">Unknown</span>
                ) : permission === "granted" ? (
                  <>
                    <CheckCircle className="text-emerald-500" size={14} />
                    <span className="text-emerald-500">Allowed</span>
                  </>
                ) : permission === "denied" ? (
                  <>
                    <XCircle className="text-rose-500" size={14} />
                    <span className="text-rose-500">Blocked</span>
                  </>
                ) : (
                  <>
                    <HelpCircle className="text-amber-500" size={14} />
                    <span className="text-amber-500">Not Requested</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Subscribe Toggle Button */}
          {isSupported && (
            <div className="pt-2">
              {isSubscribed ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-bold">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle size={16} /> Device is Subscribed to Push
                    </span>
                    <button 
                      onClick={handleUnsubscribe}
                      disabled={isLoading}
                      className="text-[10px] font-black tracking-wider uppercase bg-emerald-500 text-white hover:bg-emerald-600 px-3 py-1 rounded-lg transition"
                    >
                      Disable
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={handleSubscribe}
                  disabled={isLoading || !vapidPublicKey}
                  className="w-full bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-primary-foreground font-black text-xs tracking-wider uppercase py-3 rounded-xl shadow-lg shadow-primary/10 flex items-center justify-center gap-2 transition"
                >
                  <Bell size={15} />
                  Enable Push Notifications
                </button>
              )}
              {!vapidPublicKey && (
                <p className="text-[10px] font-bold text-rose-500 mt-2 text-center">
                  ⚠️ Environment Key (VAPID Public Key) is missing. Generate & configure keys below.
                </p>
              )}
            </div>
          )}

          {!isSupported && isSupported !== null && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 p-4 rounded-xl text-xs leading-relaxed space-y-1">
              <p className="font-black">Why is Push Notifications Unsupported?</p>
              <p className="text-muted-foreground">
                1. If you are on an iPhone, you must use Safari to **"Add to Home Screen"** and open the app from the Home Screen.
                2. On desktop, ensure you are using a modern browser (Chrome, Safari, Firefox) and serving the site over secure HTTPS.
              </p>
            </div>
          )}
        </div>

        {/* 3. Send Test Notification Console */}
        {isSubscribed && (
          <div className="bg-card border border-border/40 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5">
              <Send className="text-primary" size={18} />
              <h2 className="text-sm font-black uppercase tracking-wider text-card-foreground">
                Test Push Notification
              </h2>
            </div>
            
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-muted-foreground/60 tracking-wider">Device Custom Label</label>
                <input
                  type="text"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  placeholder="e.g. My iPhone 15"
                  className="w-full px-3 py-2 text-xs bg-muted/40 border border-border/20 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary/45 font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-muted-foreground/60 tracking-wider">Notification Title</label>
                <input
                  type="text"
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-muted/40 border border-border/20 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary/45 font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-muted-foreground/60 tracking-wider">Notification Body</label>
                <textarea
                  value={testBody}
                  onChange={(e) => setTestBody(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 text-xs bg-muted/40 border border-border/20 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary/45 font-bold resize-none"
                />
              </div>

              <button
                onClick={handleSendTestNotification}
                disabled={isSendingTest}
                className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-black text-xs tracking-wider uppercase py-2.5 rounded-xl flex items-center justify-center gap-2 transition"
              >
                {isSendingTest ? <RefreshCw className="animate-spin" size={14} /> : <Send size={14} />}
                Send Test Push to this iPhone
              </button>
            </div>
          </div>
        )}

        {/* 4. VAPID Key Generator */}
        <div className="bg-card border border-border/40 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <Key className="text-primary" size={18} />
            <h2 className="text-sm font-black uppercase tracking-wider text-card-foreground">
              VAPID Keys Management
            </h2>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Web push subscriptions are signed with a public VAPID key and decrypted on the server with a private key. Use this generator to create keys if they aren't configured yet.
          </p>

          <button
            onClick={generateVapidKeys}
            disabled={isGeneratingVapid}
            className="bg-muted hover:bg-muted/80 text-foreground font-black text-xs tracking-wider uppercase px-4 py-2 rounded-xl transition flex items-center gap-2"
          >
            {isGeneratingVapid ? <RefreshCw className="animate-spin" size={14} /> : <Key size={14} />}
            Generate New Keypair
          </button>

          {generatedVapid && (
            <div className="space-y-3 bg-muted/30 border border-border/10 rounded-xl p-3.5 mt-3 text-xs">
              <div className="space-y-1.5">
                <span className="text-[9px] font-black uppercase text-muted-foreground/60 tracking-wider">Public Key (NEXT_PUBLIC_VAPID_PUBLIC_KEY)</span>
                <div className="flex items-center gap-2 bg-card border border-border/30 rounded-lg p-2 font-mono text-[9px] select-all break-all relative">
                  <span className="flex-1">{generatedVapid.publicKey}</span>
                  <button 
                    onClick={() => copyToClipboard(generatedVapid.publicKey, "public")}
                    className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground shrink-0 transition"
                  >
                    {copiedKey === "public" ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[9px] font-black uppercase text-muted-foreground/60 tracking-wider">Private Key (VAPID_PRIVATE_KEY)</span>
                <div className="flex items-center gap-2 bg-card border border-border/30 rounded-lg p-2 font-mono text-[9px] select-all break-all relative">
                  <span className="flex-1">{generatedVapid.privateKey}</span>
                  <button 
                    onClick={() => copyToClipboard(generatedVapid.privateKey, "private")}
                    className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground shrink-0 transition"
                  >
                    {copiedKey === "private" ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  </button>
                </div>
              </div>

              <div className="bg-amber-500/10 border border-amber-500/20 text-amber-500/90 rounded-xl p-3 text-[11px] leading-relaxed font-bold">
                ⚠️ **Next Action Required:** Add these environment variables to your `.env.local` file (and rebuild/deploy your app) so that the push notification server can start using them.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* AI Agent Passcode Modal */}
      <PasscodeModal
        isOpen={isAiPasscodeModalOpen}
        onClose={() => setIsAiPasscodeModalOpen(false)}
        onSuccess={() => {
          setHasPasscode(true);
          toast.success("Passcode successfully updated on this device.");
        }}
      />
    </PageWrapper>
  );
}
