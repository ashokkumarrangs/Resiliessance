"use client";

import { Eye, EyeOff, Copy, Landmark, Pencil, Plus, RefreshCw, ShieldCheck } from "lucide-react";
import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Currency } from "@/components/currency";
import { PageWrapper } from "@/components/PageWrapper";
import { EXPENSE_TABS } from "@/lib/navigation";
import { SubNav } from "@/components/SubNav";
import { MasterPinModal } from "@/components/MasterPinModal";
import { decryptValue, isEncrypted, getSessionPin, copyToClipboardSecure } from "@/lib/vault";
import { toast } from "sonner";

interface Account {
  account_name: string;
  balance: string;
  type: string;
  account_no?: string;
  card_no?: string;
  card_pin?: string;
  card_cvv?: string;
  nb_user?: string;
  nb_pass?: string;
  mb_pass?: string;
  mb_mpin?: string;
  last_confirmed_at?: string;
}

export default function LiquidityPage() {
  const router = useRouter();
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pendingUnlockCallback, setPendingUnlockCallback] = useState<((pin: string) => void) | null>(null);

  const requirePin = (callback: (pin: string) => void) => {
    const existing = getSessionPin();
    if (existing) {
      callback(existing);
    } else {
      setPendingUnlockCallback(() => callback);
      setPinModalOpen(true);
    }
  };

  const handlePinSuccess = (pin: string) => {
    if (pendingUnlockCallback) {
      pendingUnlockCallback(pin);
      setPendingUnlockCallback(null);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('liquidity')
        .select('*')
        .order('balance', { ascending: false });
      
      if (error) throw error;
      setAccounts(data || []);
    } catch (error: any) {
      console.error("Error fetching accounts:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const totalBalance = accounts.reduce((s, a) => s + (parseFloat(a.balance) || 0), 0);
  const avgBalance = accounts.length > 0 ? totalBalance / accounts.length : 0;

  return (
    <PageWrapper
      title="Liquidity"
      reportHref="/reports/finance"
      sectionTabs={EXPENSE_TABS}
      activePath="/finance/liquidity"
    >
        <div className="flex items-center justify-center relative mb-6 w-full">
          <SubNav 
            items={["Overview", "Manage Accounts"]}
            activeItem="Overview"
            onChange={(val) => {
              if (val === "Manage Accounts") router.push("/finance/accounts");
            }}
            className="!mb-0 !mx-0"
          />
        </div>


        <div className="space-y-8 w-full">

      <div className="grid grid-cols-3 gap-2 md:gap-3 mb-8">
        <div className="bg-card rounded-2xl p-3 md:p-5 shadow-sm border border-border/40 text-center overflow-hidden flex flex-col justify-center min-w-0">
          <div className="text-[9px] md:text-[10px] text-muted-foreground/60 font-black uppercase tracking-widest mb-1.5 truncate">Accounts</div>
          <div className="text-sm sm:text-xl font-black text-primary truncate">{accounts.length}</div>
        </div>
        <div className="bg-card rounded-2xl p-3 md:p-5 shadow-sm border border-border/40 text-center overflow-hidden flex flex-col justify-center min-w-0">
          <div className="text-[9px] md:text-[10px] text-muted-foreground/60 font-black uppercase tracking-widest mb-1.5 truncate">Total</div>
          <div className="text-sm sm:text-xl font-black text-emerald-500 truncate"><Currency value={totalBalance} /></div>
        </div>
        <div className="bg-card rounded-2xl p-3 md:p-5 shadow-sm border border-border/40 text-center overflow-hidden flex flex-col justify-center min-w-0">
          <div className="text-[9px] md:text-[10px] text-muted-foreground/60 font-black uppercase tracking-widest mb-1.5 truncate">Avg</div>
          <div className="text-sm sm:text-xl font-black text-foreground truncate"><Currency value={avgBalance} /></div>
        </div>
      </div>


      <div className="grid grid-cols-2 gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 bg-card rounded-2xl animate-pulse border border-border/40" />
          ))
        ) : (
          <>
            {accounts.map((acc, i) => (
              <div
                key={i}
                onClick={() => setSelectedAccount(acc)}
                className="bg-card rounded-2xl p-6 shadow-sm border border-border/40 text-center cursor-pointer hover:-translate-y-1 transition-all flex flex-col justify-between items-center group relative overflow-hidden"
              >
                {/* Edit icon for directly editing this account */}
                <Link
                  href={`/finance/accounts?name=${encodeURIComponent(acc.account_name)}`}
                  onClick={(e) => e.stopPropagation()}
                  className="absolute top-3 right-3 p-1.5 bg-muted/20 hover:bg-muted/40 text-muted-foreground hover:text-primary rounded-lg transition-colors cursor-pointer z-10"
                  title="Edit Account"
                >
                  <Pencil size={12} />
                </Link>

                <div className="text-[9px] font-black text-primary-foreground bg-primary px-3 py-1.5 rounded-lg mb-4 uppercase tracking-widest">
                  {acc.type || 'Savings'}
                </div>
                <h3 className="text-sm font-black text-foreground mb-3 leading-tight truncate w-full px-2">
                  {acc.account_name}
                </h3>
                <div className="text-lg font-black text-primary">
                  <Currency value={acc.balance} />
                </div>
                {/* Decorative background element */}
                <div className="absolute -bottom-2 -right-2 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity text-muted-foreground">
                  <Landmark size={80} />
                </div>
              </div>
            ))}
          </>
        )}
      </div>
      </div>

      {/* Detail Overlay */}
      {selectedAccount && (
        <div 
          onClick={() => setSelectedAccount(null)}
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-end justify-center p-4 transition-all"
        >
          <div 
            onClick={e => e.stopPropagation()}
            className="bg-card w-full max-w-md rounded-2xl border border-border/40 shadow-2xl p-8 overflow-y-auto flex flex-col relative"
          >
            <div className="w-16 h-1.5 bg-muted rounded-full mx-auto mb-10" />
            
            <div className="flex justify-between items-start mb-8">
              <div>
                <div className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">{selectedAccount.type}</div>
                <h3 className="text-2xl font-black text-foreground leading-tight">
                  {selectedAccount.account_name}
                </h3>
              </div>
              <button onClick={() => setSelectedAccount(null)} className="p-3 bg-muted/20 hover:bg-muted/40 rounded-xl text-muted-foreground transition-colors">
                <Plus className="rotate-45" size={20} />
              </button>
            </div>

            <div className="space-y-3 mb-8">
              <div className="p-6 rounded-2xl bg-muted/20 border border-border/40">
                <div className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-widest mb-2">Available Balance</div>
                <div className="text-3xl font-black text-primary"><Currency value={selectedAccount.balance} /></div>
              </div>
              
              <div className="grid grid-cols-1 gap-2.5">
                <InfoRow label="Account Number" value={selectedAccount.account_no || 'Not set'} />
                <SecretRow label="Card Number" value={selectedAccount.card_no} onRequirePin={requirePin} />
                <SecretRow label="Card PIN" value={selectedAccount.card_pin} onRequirePin={requirePin} />
                <SecretRow label="Card CVV" value={selectedAccount.card_cvv} onRequirePin={requirePin} />
                <SecretRow label="Net Banking ID" value={selectedAccount.nb_user} onRequirePin={requirePin} />
                <SecretRow label="Net Banking Password" value={selectedAccount.nb_pass} onRequirePin={requirePin} />
                <SecretRow label="Mobile Banking MPIN" value={selectedAccount.mb_mpin} onRequirePin={requirePin} />
              </div>
            </div>

            <Link 
              href={`/finance/accounts?name=${encodeURIComponent(selectedAccount.account_name)}`}
              className="w-full h-14 bg-primary text-primary-foreground rounded-xl font-black text-center flex items-center justify-center hover:bg-primary/90 transition-all shadow-xl shadow-primary/20 text-sm"
            >
              Edit Account Details
            </Link>
          </div>
        </div>
      )}

      {/* Master PIN Unlock Modal */}
      <MasterPinModal
        isOpen={pinModalOpen}
        onSuccess={handlePinSuccess}
        onClose={() => {
          setPinModalOpen(false);
          setPendingUnlockCallback(null);
        }}
      />
    </PageWrapper>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-3 px-5 rounded-xl bg-muted/20 text-sm border border-border/40">
      <span className="font-bold text-muted-foreground/60 uppercase text-[10px] tracking-widest">{label}</span>
      <span className="font-black text-foreground font-mono text-xs">{value}</span>
    </div>
  );
}

function SecretRow({
  label,
  value,
  onRequirePin
}: {
  label: string;
  value?: string;
  onRequirePin: (callback: (pin: string) => void) => void;
}) {
  const [show, setShow] = useState(false);
  const [decrypted, setDecrypted] = useState<string | null>(null);

  if (!value || value === "Not set") return null;

  const handleReveal = async () => {
    if (show) {
      setShow(false);
      return;
    }

    if (isEncrypted(value)) {
      const activePin = getSessionPin();
      if (activePin) {
        try {
          const dec = await decryptValue(value, activePin);
          setDecrypted(dec);
          setShow(true);
        } catch {
          onRequirePin(async (pin) => {
            try {
              const dec = await decryptValue(value, pin);
              setDecrypted(dec);
              setShow(true);
            } catch {
              toast.error("Incorrect Master PIN");
            }
          });
        }
      } else {
        onRequirePin(async (pin) => {
          try {
            const dec = await decryptValue(value, pin);
            setDecrypted(dec);
            setShow(true);
          } catch {
            toast.error("Incorrect Master PIN");
          }
        });
      }
    } else {
      setDecrypted(value);
      setShow(true);
    }
  };

  const handleCopy = async () => {
    let textToCopy = decrypted;
    if (!textToCopy) {
      if (isEncrypted(value)) {
        const activePin = getSessionPin();
        if (activePin) {
          try {
            textToCopy = await decryptValue(value, activePin);
            setDecrypted(textToCopy);
          } catch {
            onRequirePin(async (pin) => {
              try {
                const dec = await decryptValue(value, pin);
                setDecrypted(dec);
                await copyToClipboardSecure(dec, label);
                toast.success(`${label} copied! Clipboard clears in 30s.`);
              } catch {
                toast.error("Incorrect Master PIN");
              }
            });
            return;
          }
        } else {
          onRequirePin(async (pin) => {
            try {
              const dec = await decryptValue(value, pin);
              setDecrypted(dec);
              await copyToClipboardSecure(dec, label);
              toast.success(`${label} copied! Clipboard clears in 30s.`);
            } catch {
              toast.error("Incorrect Master PIN");
            }
          });
          return;
        }
      } else {
        textToCopy = value;
      }
    }

    if (textToCopy) {
      await copyToClipboardSecure(textToCopy, label);
      toast.success(`${label} copied! Clipboard clears in 30s.`);
    }
  };

  const displayVal = show ? (decrypted || value) : "•••• •••• ••••";

  return (
    <div className="flex justify-between items-center py-3 px-5 rounded-xl bg-muted/20 text-sm border border-border/40">
      <span className="font-bold text-muted-foreground/60 uppercase text-[10px] tracking-widest">{label}</span>
      <div className="flex items-center gap-2">
        <span className={`font-mono text-xs font-black tracking-wider ${show ? "text-foreground" : "text-muted-foreground/40"}`}>
          {displayVal}
        </span>
        <button
          type="button"
          onClick={handleReveal}
          className="p-1.5 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
          title={show ? "Hide" : "Reveal"}
        >
          {show ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="p-1.5 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
          title="Copy"
        >
          <Copy size={15} />
        </button>
      </div>
    </div>
  );
}
