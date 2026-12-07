"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  BellOff,
  Coins,
  Cpu,
  Download,
  KeyRound,
  LogIn,
  Monitor,
  Moon,
  Send,
  Shield,
  Sun,
  User,
} from "lucide-react";
import { V2Page } from "@/components/v2/shell/PageContext";
import { useV2Shell } from "@/components/v2/shell/ShellContext";
import { useV2Theme, type V2Theme } from "@/lib/v2/theme";
import {
  AVAILABLE_MODELS,
  getClientActiveModel,
  setClientActiveModel,
} from "@/lib/ai/model-preference";
import {
  AppPasscodeModal,
  clearStoredAiPasscode,
  getStoredAiPasscode,
} from "@/components/v2/rs/AppPasscodeModal";
import {
  Banner,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  Pill,
  SegmentedControl,
  v2Toast,
} from "@/components/v2/ui";

const formatCount = (n: number) => Math.round(n).toLocaleString("en-IN");

interface AiStats {
  model: string;
  todayUsed: number;
  limit: number;
  remaining: number;
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function V2SettingsPage() {
  const { userFirstName, setUserFirstName } = useV2Shell();
  const { theme, resolvedTheme, setTheme } = useV2Theme();

  const [nameInput, setNameInput] = useState(userFirstName);
  const [activeModel, setActiveModelState] = useState("gemini-3.5-flash-lite");
  const [hasPasscode, setHasPasscode] = useState(false);
  const [passcodeModalOpen, setPasscodeModalOpen] = useState(false);
  const [aiStats, setAiStats] = useState<AiStats | null>(null);

  // Push notification state
  const [pushSupported, setPushSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [deviceName, setDeviceName] = useState("This browser");
  const [testTitle, setTestTitle] = useState("Resiliessance ping");
  const [testBody, setTestBody] = useState("Notifications are connected on this device.");
  const [pushBusy, setPushBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);

  useEffect(() => {
    setNameInput(userFirstName);
  }, [userFirstName]);

  const loadAiState = useCallback(async () => {
    const model = getClientActiveModel();
    setActiveModelState(model);
    setHasPasscode(Boolean(getStoredAiPasscode()));
    try {
      const res = await fetch(`/api/ai/stats?model=${encodeURIComponent(model)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.ok) {
          setAiStats({
            model: data.model,
            todayUsed: Number(data.todayUsed || 0),
            limit: Number(data.limit || 0),
            remaining: Number(data.remaining || 0),
          });
        }
      }
    } catch {
      // ignore non-fatal stats fetch error
    }
  }, []);

  const checkPushState = useCallback(async () => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setPushSupported(false);
      return;
    }
    setPushSupported(true);
    setPermission(Notification.permission);
    const ua = navigator.userAgent;
    if (/iPhone|iPad/i.test(ua)) setDeviceName("iPhone / iPad");
    else if (/Android/i.test(ua)) setDeviceName("Android device");
    else if (/Mac/i.test(ua)) setDeviceName("Mac browser");

    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        setSubscription(existing);
        setIsSubscribed(true);
      }
    } catch {
      // ignore SW registration failure in unsupported contexts
    }
  }, []);

  useEffect(() => {
    loadAiState();
    checkPushState();
  }, [loadAiState, checkPushState]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) {
      v2Toast.error("Enter a display name");
      return;
    }
    setUserFirstName(cleaned);
    v2Toast.success("Display name updated");
  };

  const handleSelectModel = (modelId: string) => {
    setClientActiveModel(modelId);
    setActiveModelState(modelId);
    v2Toast.success("Default AI model updated");
    loadAiState();
  };

  const handleClearPasscode = () => {
    clearStoredAiPasscode();
    setHasPasscode(false);
    v2Toast.info("Saved passcode cleared from this device");
  };

  const handleSubscribe = async () => {
    if (!pushSupported) return;
    setPushBusy(true);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") {
        v2Toast.error("Notification permission was not granted");
        return;
      }

      const cfgRes = await fetch("/api/push/config");
      const cfgData = await cfgRes.json();
      if (!cfgRes.ok || !cfgData.publicKey) {
        throw new Error(cfgData.error || "Push VAPID key not configured");
      }

      const reg = await navigator.serviceWorker.ready;
      const newSub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(cfgData.publicKey),
      });

      const subRes = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: newSub,
          deviceName: deviceName.trim() || "Browser device",
        }),
      });
      const subData = await subRes.json();
      if (!subRes.ok) {
        throw new Error(subData.error || "Failed to register push subscription");
      }

      setSubscription(newSub);
      setIsSubscribed(true);
      v2Toast.success("Push notifications enabled on this device");
    } catch (err) {
      v2Toast.error(err instanceof Error ? err.message : "Could not enable push notifications");
    } finally {
      setPushBusy(false);
    }
  };

  const handleUnsubscribe = async () => {
    if (!subscription) return;
    setPushBusy(true);
    try {
      await subscription.unsubscribe();
      await fetch(
        `/api/push/subscribe?endpoint=${encodeURIComponent(subscription.endpoint)}`,
        { method: "DELETE" }
      );
      setSubscription(null);
      setIsSubscribed(false);
      v2Toast.info("Push notifications disabled");
    } catch (err) {
      v2Toast.error(err instanceof Error ? err.message : "Failed to unsubscribe");
    } finally {
      setPushBusy(false);
    }
  };

  const handleTestPush = async () => {
    if (!subscription) {
      v2Toast.error("Subscribe on this device before sending a test alert");
      return;
    }
    setTestBusy(true);
    try {
      const res = await fetch("/api/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription,
          title: testTitle.trim() || "Resiliessance",
          messageBody: testBody.trim() || "Test alert",
          url: "/v2/settings",
          tag: "v2-settings-test",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send test push");
      v2Toast.success("Test notification sent");
    } catch (err) {
      v2Toast.error(err instanceof Error ? err.message : "Test push failed");
    } finally {
      setTestBusy(false);
    }
  };

  const handleDownloadBackup = async () => {
    setBackupBusy(true);
    try {
      const res = await fetch("/api/export-backup");
      if (!res.ok) throw new Error("Backup export failed");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `resiliessance-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      v2Toast.success("Database backup downloaded");
    } catch (err) {
      v2Toast.error(err instanceof Error ? err.message : "Could not export backup");
    } finally {
      setBackupBusy(false);
    }
  };

  return (
    <V2Page
      title="Settings"
      breadcrumb="System"
      actions={
        <Link href="/v2/tokens-usage">
          <Button variant="secondary" size="sm">
            <Coins size={15} />
            AI usage &amp; cost
          </Button>
        </Link>
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Profile & Greeting */}
        <Card>
          <CardHeader
            overline="Identity"
            title="Profile & greeting"
            action={<User size={16} className="text-muted" />}
          />
          <form onSubmit={handleSaveName} className="mt-4 space-y-4">
            <Field
              label="First name"
              htmlFor="v2-profile-name"
              hint="Used in your Today greeting and header."
            >
              <Input
                id="v2-profile-name"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Your first name"
              />
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href="/v2/sign-in">
                <Button type="button" variant="ghost" size="sm">
                  <LogIn size={14} />
                  Sign-in screen
                </Button>
              </Link>
              <Button type="submit" variant="primary" size="sm">
                Save name
              </Button>
            </div>
          </form>
        </Card>

        {/* Appearance */}
        <Card>
          <CardHeader
            overline="Theme"
            title="Appearance"
            action={
              <Pill variant="neutral">
                Active: {resolvedTheme === "dark" ? "Dark" : "Light"}
              </Pill>
            }
          />
          <div className="mt-4 space-y-4">
            <p className="rs-sm text-ink-2">
              V2 manages its own theme independently from V1. Press{" "}
              <span className="font-mono text-ink">D</span> anywhere outside inputs to toggle.
            </p>
            <SegmentedControl<V2Theme>
              full
              value={theme}
              onChange={(val) => setTheme(val)}
              aria-label="V2 theme preference"
              options={[
                {
                  value: "light",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <Sun size={14} />
                      Light
                    </span>
                  ),
                },
                {
                  value: "dark",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <Moon size={14} />
                      Dark
                    </span>
                  ),
                },
                {
                  value: "system",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <Monitor size={14} />
                      System
                    </span>
                  ),
                },
              ]}
            />
          </div>
        </Card>

        {/* AI Agent Configuration */}
        <Card>
          <CardHeader
            overline="Intelligence"
            title="AI agent & passcode"
            action={
              aiStats ? (
                <Pill variant={aiStats.remaining <= 5 ? "warn" : "ok"}>
                  {formatCount(aiStats.todayUsed)} / {formatCount(aiStats.limit)} today
                </Pill>
              ) : (
                <Cpu size={16} className="text-muted" />
              )
            }
          />
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {AVAILABLE_MODELS.map((m) => {
                const selected = activeModel === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectModel(m.id)}
                    className={`rounded-[var(--rs-r-lg)] border p-3 text-left transition-colors cursor-pointer ${
                      selected
                        ? "border-brand bg-brand-soft"
                        : "border-line bg-surface hover:bg-sunk"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rs-sm font-semibold text-ink">{m.name}</span>
                      {selected && <Pill variant="acc">Active</Pill>}
                    </div>
                    <p className="mt-1 rs-xs text-ink-2">{m.description}</p>
                    <p className="mt-1.5 rs-xs text-subtle tabular-nums">
                      {m.badge} · {m.speed}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--rs-r-lg)] border border-line bg-sunk p-3">
              <div className="flex items-center gap-2.5">
                <KeyRound size={16} className="text-brand" />
                <div>
                  <p className="rs-sm font-medium text-ink">AI capture passcode</p>
                  <p className="rs-xs text-subtle">
                    {hasPasscode ? "Saved on this device" : "Not saved on this device yet"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {hasPasscode && (
                  <Button variant="ghost" size="sm" onClick={handleClearPasscode}>
                    Clear
                  </Button>
                )}
                <Button variant="secondary" size="sm" onClick={() => setPasscodeModalOpen(true)}>
                  {hasPasscode ? "Update" : "Set passcode"}
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Web Push Notifications */}
        <Card>
          <CardHeader
            overline="Alerts"
            title="Web push notifications"
            action={
              <Pill variant={isSubscribed ? "ok" : "neutral"}>
                {isSubscribed ? "Subscribed" : "Off"}
              </Pill>
            }
          />
          <div className="mt-4 space-y-4">
            {!pushSupported ? (
              <Banner variant="warn">
                Web Push is not supported in this browser context. On iOS, add the site to your Home
                Screen first.
              </Banner>
            ) : (
              <>
                <div className="flex flex-wrap items-end gap-2">
                  <Field label="Device label" htmlFor="v2-push-device" className="flex-1 min-w-[180px]">
                    <Input
                      id="v2-push-device"
                      value={deviceName}
                      onChange={(e) => setDeviceName(e.target.value)}
                      placeholder="Mac browser"
                    />
                  </Field>
                  {isSubscribed ? (
                    <Button
                      variant="secondary"
                      onClick={handleUnsubscribe}
                      loading={pushBusy}
                    >
                      <BellOff size={15} />
                      Disable push
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      onClick={handleSubscribe}
                      loading={pushBusy}
                    >
                      <Bell size={15} />
                      Enable push
                    </Button>
                  )}
                </div>

                <p className="rs-xs text-subtle">
                  Browser permission: <span className="font-medium text-ink-2">{permission}</span>
                </p>

                {isSubscribed && (
                  <div className="space-y-3 rounded-[var(--rs-r-lg)] border border-line bg-sunk p-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Field label="Test title" htmlFor="v2-push-title">
                        <Input
                          id="v2-push-title"
                          inputSize="compact"
                          value={testTitle}
                          onChange={(e) => setTestTitle(e.target.value)}
                        />
                      </Field>
                      <Field label="Test message" htmlFor="v2-push-body">
                        <Input
                          id="v2-push-body"
                          inputSize="compact"
                          value={testBody}
                          onChange={(e) => setTestBody(e.target.value)}
                        />
                      </Field>
                    </div>
                    <div className="flex justify-end">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleTestPush}
                        loading={testBusy}
                      >
                        <Send size={14} />
                        Send test notification
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </Card>

        {/* Data & Security */}
        <Card className="lg:col-span-2">
          <CardHeader
            overline="Data"
            title="Backup & security"
            action={<Shield size={16} className="text-muted" />}
          />
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="rs-sm font-medium text-ink">Export complete JSON backup</p>
              <p className="rs-xs text-ink-2">
                Downloads a snapshot of your habits, finance ledger, workouts, nutrition, and life
                modules from <span className="font-mono">/api/export-backup</span>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link href="/v2/finance/vault">
                <Button variant="secondary" size="sm">
                  <Shield size={14} />
                  Master PIN &amp; vault
                </Button>
              </Link>
              <Button variant="primary" size="sm" onClick={handleDownloadBackup} loading={backupBusy}>
                <Download size={14} />
                Download JSON backup
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <AppPasscodeModal
        open={passcodeModalOpen}
        onClose={() => setPasscodeModalOpen(false)}
        onSuccess={() => setHasPasscode(true)}
      />
    </V2Page>
  );
}
