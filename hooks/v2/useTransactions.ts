"use client";

/**
 * Finance Transactions & Money Overview data/mutation hook for V2 (S3 & S3a).
 * Copied/adapted from app/finance/transactions/TransactionsForm.tsx and
 * app/finance/net-worth/page.tsx with exact balance sync & atomic rollback.
 */

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatINR, todayISO } from "@/lib/v2/format";

export type TxnType = "Expense" | "Income" | "Transfer";

export interface TxnRow {
  id: string;
  date: string;
  time: string | null;
  amount: number;
  type: TxnType;
  account: string;
  category: string;
  subcategory: string | null;
  particular: string | null;
  vendor: string | null;
  place: string | null;
  tags: string[] | null;
  notes: string | null;
  created_at?: string;
}

export interface LiquidityRow {
  id?: string;
  account_name: string;
  type: string;
  balance: number;
  tags: string[] | null;
}

export interface VehicleOpt {
  id: string;
  vehicle_name: string;
  registration_number: string | null;
  initial_odometer: number | null;
  lastOdometer: number;
  lastFullTankOdo: number | null;
  intermediateLitersSinceFullTank: number;
}

export interface PetOpt {
  id: string;
  name: string;
  species: string | null;
}

export interface SaveTxnPayload {
  id?: string; // present when editing
  prevRow?: TxnRow;
  type: TxnType;
  date: string;
  time: string;
  amount: number;
  account: string;
  to_account?: string;
  category: string;
  subcategory?: string;
  particular?: string;
  vendor?: string;
  place?: string;
  tags?: string[];
  notes?: string;
  vehicleFuel?: {
    vehicle_id: string;
    odometer: number;
    liters: number;
    station: string;
    full_tank: boolean;
  };
  petCare?: {
    pet_id: string;
    pet_category: string;
    pet_log_type: string;
    pet_next_due_date: string;
    pet_notes: string;
  };
}

export const PET_CARE_PRESETS: Record<string, string[]> = {
  Grooming: ["Bath", "Nail Trim", "Teeth Brushing", "Ear Cleaning", "Haircut", "Coat Brushing"],
  Activities: ["Beach Trip", "Park Visit", "Hike", "Playdate", "Swimming"],
  Wellness: ["Flea/Tick Meds", "Heartworm Meds", "Vaccination", "Deworming", "Checkup", "Vet Visit"],
  Training: ["Training Session", "Behavioral Incident"],
  Supplies: ["Food", "Toys", "Accessories", "Medicine"],
};

export function useTransactionOptions() {
  const [accounts, setAccounts] = useState<LiquidityRow[]>([]);
  const [history, setHistory] = useState<TxnRow[]>([]);
  const [vehicles, setVehicles] = useState<VehicleOpt[]>([]);
  const [pets, setPets] = useState<PetOpt[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const [accsRes, histRes, vehRes, fuelRes, petsRes] = await Promise.all([
        supabase.from("liquidity").select("id, account_name, type, balance, tags").order("account_name"),
        supabase
          .from("history_expenses")
          .select("*")
          .order("date", { ascending: false })
          .order("id", { ascending: false })
          .limit(1000),
        supabase
          .from("vehicle_config")
          .select("id, vehicle_name, registration_number, initial_odometer")
          .order("vehicle_name"),
        supabase
          .from("vehicle_fuel_logs")
          .select("vehicle_id, odometer, liters, full_tank")
          .order("odometer", { ascending: false }),
        supabase.from("pet_profile").select("id, name, species").order("name"),
      ]);

      setAccounts(
        (accsRes.data || []).map((a) => ({
          ...a,
          balance: parseFloat(String(a.balance)) || 0,
        }))
      );
      setHistory(
        (histRes.data || []).map((h) => ({
          ...h,
          amount: parseFloat(String(h.amount)) || 0,
        }))
      );

      const allFuel = fuelRes.data || [];
      setVehicles(
        (vehRes.data || []).map((v) => {
          const vFuel = allFuel.filter((f) => f.vehicle_id === v.id);
          const maxOdo = vFuel[0]?.odometer ?? v.initial_odometer ?? 0;
          const lastFT = vFuel.find((f) => f.full_tank);
          const interLiters = lastFT
            ? vFuel
                .filter((f) => f.odometer > lastFT.odometer)
                .reduce((s, f) => s + (f.liters || 0), 0)
            : 0;
          return {
            id: v.id,
            vehicle_name: v.vehicle_name,
            registration_number: v.registration_number || null,
            initial_odometer: v.initial_odometer || 0,
            lastOdometer: maxOdo,
            lastFullTankOdo: lastFT ? lastFT.odometer : null,
            intermediateLitersSinceFullTank: interLiters,
          };
        })
      );
      setPets(petsRes.data || []);
      setLoaded(true);
    } catch {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const saveTransaction = useCallback(
    async (input: SaveTxnPayload): Promise<{ toastMessage: string; undo: () => Promise<void> }> => {
      const isTransfer = input.type === "Transfer";
      const amount = input.amount;

      // Edit existing transaction
      if (input.id && input.prevRow) {
        const prev = input.prevRow;
        const { error: updErr } = await supabase
          .from("history_expenses")
          .update({
            date: input.date,
            time: input.time,
            amount,
            type: input.type,
            account: input.account,
            category: isTransfer ? "Transfer" : input.category,
            subcategory: isTransfer
              ? input.to_account
                ? `To: ${input.to_account}`
                : ""
              : input.subcategory || "",
            particular: isTransfer
              ? `Transfer to ${input.to_account}`
              : input.particular || "",
            vendor: isTransfer ? "" : input.vendor || "",
            place: isTransfer ? "" : input.place || "",
            tags: input.tags || [],
            notes: input.notes || "",
          })
          .eq("id", input.id);
        if (updErr) throw updErr;

        // Revert previous balance impact & apply new impact
        const adjustAccount = async (accName: string, delta: number) => {
          const { data: acc } = await supabase
            .from("liquidity")
            .select("balance")
            .eq("account_name", accName)
            .single();
          if (acc) {
            await supabase
              .from("liquidity")
              .update({ balance: (parseFloat(String(acc.balance)) || 0) + delta })
              .eq("account_name", accName);
          }
        };

        // Revert old
        if (prev.type === "Expense") await adjustAccount(prev.account, prev.amount);
        else if (prev.type === "Income") await adjustAccount(prev.account, -prev.amount);
        else if (prev.type === "Transfer") {
          await adjustAccount(prev.account, prev.amount);
          const oldTo = prev.subcategory?.replace(/^To:\s*/, "");
          if (oldTo) await adjustAccount(oldTo, -prev.amount);
        }

        // Apply new
        if (input.type === "Expense") await adjustAccount(input.account, -amount);
        else if (input.type === "Income") await adjustAccount(input.account, amount);
        else if (input.type === "Transfer" && input.to_account) {
          await adjustAccount(input.account, -amount);
          await adjustAccount(input.to_account, amount);
        }

        window.dispatchEvent(new CustomEvent("v2-data-changed"));
        return {
          toastMessage: `${input.type} updated · ${input.account}`,
          undo: async () => {
            await supabase
              .from("history_expenses")
              .update({
                date: prev.date,
                time: prev.time,
                amount: prev.amount,
                type: prev.type,
                account: prev.account,
                category: prev.category,
                subcategory: prev.subcategory,
                particular: prev.particular,
                vendor: prev.vendor,
                place: prev.place,
                tags: prev.tags,
                notes: prev.notes,
              })
              .eq("id", prev.id);
            // Reverse new, restore old
            if (input.type === "Expense") await adjustAccount(input.account, amount);
            else if (input.type === "Income") await adjustAccount(input.account, -amount);
            else if (input.type === "Transfer" && input.to_account) {
              await adjustAccount(input.account, amount);
              await adjustAccount(input.to_account, -amount);
            }
            if (prev.type === "Expense") await adjustAccount(prev.account, -prev.amount);
            else if (prev.type === "Income") await adjustAccount(prev.account, prev.amount);
            else if (prev.type === "Transfer") {
              await adjustAccount(prev.account, -prev.amount);
              const oldTo = prev.subcategory?.replace(/^To:\s*/, "");
              if (oldTo) await adjustAccount(oldTo, prev.amount);
            }
            window.dispatchEvent(new CustomEvent("v2-data-changed"));
          },
        };
      }

      // Create new transaction with atomic rollback
      const payload = {
        date: input.date || todayISO(),
        time: input.time,
        amount,
        type: input.type,
        account: input.account,
        category: isTransfer ? "Transfer" : input.category,
        subcategory: isTransfer
          ? input.to_account
            ? `To: ${input.to_account}`
            : ""
          : input.subcategory || "",
        particular: isTransfer
          ? `Transfer to ${input.to_account}`
          : input.particular || "",
        vendor: isTransfer ? "" : input.vendor || "",
        place: isTransfer ? "" : input.place || "",
        tags: isTransfer ? ["transfer"] : input.tags || [],
        notes: isTransfer
          ? `${input.notes ? input.notes + " | " : ""}Transferred to ${input.to_account}`
          : input.notes || "",
      };

      const { data: insertedHist, error: histErr } = await supabase
        .from("history_expenses")
        .insert(payload)
        .select("id")
        .single();
      if (histErr || !insertedHist) throw histErr || new Error("Insert failed");

      let srcUpdated = false;
      let dstUpdated = false;
      let prevSrcBal = 0;
      let prevDstBal = 0;
      let insertedFuelId: string | null = null;
      let insertedPetId: string | null = null;

      try {
        // 2. Source balance
        const { data: srcAcc, error: srcErr } = await supabase
          .from("liquidity")
          .select("balance")
          .eq("account_name", input.account)
          .single();
        if (srcErr || !srcAcc) throw srcErr || new Error("Account not found");
        prevSrcBal = parseFloat(String(srcAcc.balance)) || 0;
        const nextSrcBal =
          input.type === "Income" ? prevSrcBal + amount : prevSrcBal - amount;
        const { error: updErr } = await supabase
          .from("liquidity")
          .update({ balance: nextSrcBal })
          .eq("account_name", input.account);
        if (updErr) throw updErr;
        srcUpdated = true;

        // 3. Destination balance on transfer
        if (isTransfer && input.to_account) {
          const { data: dstAcc, error: dstErr } = await supabase
            .from("liquidity")
            .select("balance")
            .eq("account_name", input.to_account)
            .single();
          if (dstErr || !dstAcc) throw dstErr || new Error("Destination account not found");
          prevDstBal = parseFloat(String(dstAcc.balance)) || 0;
          const { error: dstUpdErr } = await supabase
            .from("liquidity")
            .update({ balance: prevDstBal + amount })
            .eq("account_name", input.to_account);
          if (dstUpdErr) throw dstUpdErr;
          dstUpdated = true;
        }

        // 4. Vehicle fuel log
        if (input.vehicleFuel) {
          const vf = input.vehicleFuel;
          const veh = vehicles.find((v) => v.id === vf.vehicle_id);
          const prevOdo = veh?.lastOdometer ?? 0;
          if (vf.odometer < prevOdo && prevOdo !== 0) {
            throw new Error(
              `Odometer can’t be lower than the last reading (${prevOdo.toLocaleString("en-IN")} km).`
            );
          }
          const tripDist = vf.odometer - prevOdo;
          const tripMileage =
            tripDist > 0 && vf.liters > 0
              ? Number((tripDist / vf.liters).toFixed(2))
              : 0;

          let ftMileage: number | null = null;
          if (vf.full_tank && veh?.lastFullTankOdo !== null && veh?.lastFullTankOdo !== undefined) {
            const ftDist = vf.odometer - veh.lastFullTankOdo;
            const totalLiters = (veh.intermediateLitersSinceFullTank || 0) + vf.liters;
            ftMileage =
              ftDist > 0 && totalLiters > 0
                ? Number((ftDist / totalLiters).toFixed(2))
                : null;
          }

          const { data: fuelRow, error: fuelErr } = await supabase
            .from("vehicle_fuel_logs")
            .insert([
              {
                vehicle_id: vf.vehicle_id,
                date: payload.date,
                time: payload.time,
                odometer: vf.odometer,
                liters: vf.liters,
                amount,
                station: vf.station || payload.vendor || "",
                full_tank: vf.full_tank,
                mileage: tripMileage,
                full_tank_mileage: ftMileage,
                expense_id: insertedHist.id,
              },
            ])
            .select("id")
            .single();
          if (fuelErr) throw fuelErr;
          insertedFuelId = fuelRow?.id || null;
        }

        // 5. Pet log
        if (input.petCare) {
          const pc = input.petCare;
          const { data: petRow, error: petErr } = await supabase
            .from("pet_logs")
            .insert([
              {
                pet_id: pc.pet_id,
                date: payload.date,
                time: payload.time,
                category: pc.pet_category,
                log_type: pc.pet_log_type,
                notes: pc.pet_notes || payload.notes || "",
                cost: amount,
                next_due_date: pc.pet_next_due_date || null,
                expense_id: insertedHist.id,
              },
            ])
            .select("id")
            .single();
          if (petErr) throw petErr;
          insertedPetId = petRow?.id || null;
        }
      } catch (err) {
        // Atomic rollback
        if (insertedFuelId) {
          await supabase.from("vehicle_fuel_logs").delete().eq("id", insertedFuelId);
        }
        if (insertedPetId) {
          await supabase.from("pet_logs").delete().eq("id", insertedPetId);
        }
        if (dstUpdated && input.to_account) {
          await supabase
            .from("liquidity")
            .update({ balance: prevDstBal })
            .eq("account_name", input.to_account);
        }
        if (srcUpdated) {
          await supabase
            .from("liquidity")
            .update({ balance: prevSrcBal })
            .eq("account_name", input.account);
        }
        await supabase.from("history_expenses").delete().eq("id", insertedHist.id);
        throw err;
      }

      window.dispatchEvent(new CustomEvent("v2-data-changed"));

      const toastMessage =
        input.type === "Expense"
          ? `Expense saved · ${input.account} ${formatINR(-amount)}`
          : input.type === "Income"
          ? `Income saved · ${input.account} ${formatINR(amount, { sign: true })}`
          : `Transfer saved · ${input.account} → ${input.to_account} ${formatINR(amount)}`;

      const undo = async () => {
        if (insertedFuelId) {
          await supabase.from("vehicle_fuel_logs").delete().eq("id", insertedFuelId);
        }
        if (insertedPetId) {
          await supabase.from("pet_logs").delete().eq("id", insertedPetId);
        }
        await supabase.from("history_expenses").delete().eq("id", insertedHist.id);
        const { data: curSrc } = await supabase
          .from("liquidity")
          .select("balance")
          .eq("account_name", input.account)
          .single();
        if (curSrc) {
          const cur = parseFloat(String(curSrc.balance)) || 0;
          const reverted = input.type === "Income" ? cur - amount : cur + amount;
          await supabase
            .from("liquidity")
            .update({ balance: reverted })
            .eq("account_name", input.account);
        }
        if (isTransfer && input.to_account) {
          const { data: curDst } = await supabase
            .from("liquidity")
            .select("balance")
            .eq("account_name", input.to_account)
            .single();
          if (curDst) {
            const cur = parseFloat(String(curDst.balance)) || 0;
            await supabase
              .from("liquidity")
              .update({ balance: cur - amount })
              .eq("account_name", input.to_account);
          }
        }
        window.dispatchEvent(new CustomEvent("v2-data-changed"));
      };

      return { toastMessage, undo };
    },
    [vehicles]
  );

  const deleteTransaction = useCallback(async (row: TxnRow) => {
    await supabase.from("vehicle_fuel_logs").delete().eq("expense_id", row.id);
    await supabase.from("pet_logs").delete().eq("expense_id", row.id);
    const { error } = await supabase.from("history_expenses").delete().eq("id", row.id);
    if (error) throw error;

    const adjust = async (accName: string, delta: number) => {
      const { data: acc } = await supabase
        .from("liquidity")
        .select("balance")
        .eq("account_name", accName)
        .single();
      if (acc) {
        await supabase
          .from("liquidity")
          .update({ balance: (parseFloat(String(acc.balance)) || 0) + delta })
          .eq("account_name", accName);
      }
    };

    if (row.type === "Expense") await adjust(row.account, row.amount);
    else if (row.type === "Income") await adjust(row.account, -row.amount);
    else if (row.type === "Transfer") {
      await adjust(row.account, row.amount);
      const toAcc = row.subcategory?.replace(/^To:\s*/, "");
      if (toAcc) await adjust(toAcc, -row.amount);
    }

    window.dispatchEvent(new CustomEvent("v2-data-changed"));
  }, []);

  return {
    accounts,
    history,
    vehicles,
    pets,
    loaded,
    reload: load,
    saveTransaction,
    deleteTransaction,
  };
}
