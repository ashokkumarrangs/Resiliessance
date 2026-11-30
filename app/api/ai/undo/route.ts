import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const serverPasscode = process.env.APP_PASSCODE;
    const clientPasscode = req.headers.get("x-app-passcode");

    if (serverPasscode && serverPasscode.trim()) {
      if (!clientPasscode || clientPasscode.trim() !== serverPasscode.trim()) {
        return NextResponse.json(
          { ok: false, error: "Invalid passcode." },
          { status: 401 }
        );
      }
    }

    const body = await req.json().catch(() => ({}));
    const { batchId } = body;

    if (!batchId) {
      return NextResponse.json(
        { ok: false, error: "batchId is required." },
        { status: 400 }
      );
    }

    // Fetch batch log
    const { data: batch, error: fetchErr } = await supabase
      .from("ai_batch_logs")
      .select("*")
      .eq("id", batchId)
      .single();

    if (fetchErr || !batch) {
      return NextResponse.json(
        { ok: false, error: "Batch not found or already removed." },
        { status: 404 }
      );
    }

    if (batch.is_reverted) {
      return NextResponse.json(
        { ok: false, error: "This batch has already been undone." },
        { status: 400 }
      );
    }

    const createdItems: { table: string; id: string | number }[] = Array.isArray(
      batch.created_items
    )
      ? batch.created_items
      : [];

    const errors: string[] = [];

    // Delete created records in reverse order
    for (const item of [...createdItems].reverse()) {
      try {
        if (!item.table || item.id === undefined || item.id === null) continue;

        // If reversing a financial record, restore the account liquidity balance
        if (item.table === "history_expenses") {
          try {
            const { data: exp } = await supabase
              .from("history_expenses")
              .select("amount, type, account, subcategory")
              .eq("id", item.id)
              .maybeSingle();

            if (exp && exp.account && exp.amount) {
              const amt = parseFloat(exp.amount) || 0;
              const { data: acc } = await supabase
                .from("liquidity")
                .select("balance")
                .eq("account_name", exp.account)
                .maybeSingle();

              if (acc) {
                const curBal = parseFloat(acc.balance) || 0;
                let newBal = curBal;
                if (exp.type === "Expense") newBal += amt; // refund expense
                else if (exp.type === "Income") newBal -= amt; // revoke income
                else if (exp.type === "Transfer") {
                  newBal += amt; // return to source
                  // Also reverse from destination account if known
                  const destName = exp.subcategory?.replace(/^To:\s*/i, "").trim();
                  if (destName) {
                    const { data: dstAcc } = await supabase
                      .from("liquidity")
                      .select("balance")
                      .eq("account_name", destName)
                      .maybeSingle();
                    if (dstAcc) {
                      const dstBal = parseFloat(dstAcc.balance) || 0;
                      await supabase
                        .from("liquidity")
                        .update({ balance: dstBal - amt })
                        .eq("account_name", destName);
                    }
                  }
                }

                await supabase
                  .from("liquidity")
                  .update({ balance: newBal })
                  .eq("account_name", exp.account);
              }
            }
          } catch (liqErr) {
            console.warn("Failed to revert liquidity for undone transaction:", liqErr);
          }
        }

        const { error: delErr } = await supabase
          .from(item.table)
          .delete()
          .eq("id", item.id);

        if (delErr) {
          console.warn(`Failed to delete row ${item.id} from ${item.table}:`, delErr);
          errors.push(`${item.table}: ${delErr.message}`);
        }
      } catch (err: any) {
        errors.push(`${item.table}: ${err.message}`);
      }
    }

    // Mark batch as reverted
    await supabase
      .from("ai_batch_logs")
      .update({ is_reverted: true })
      .eq("id", batchId);

    return NextResponse.json({
      ok: true,
      message: `Batch undone successfully (${createdItems.length} items removed).`,
      revertedCount: createdItems.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (err: any) {
    console.error("Error in /api/ai/undo:", err);
    return NextResponse.json({ ok: false, error: err?.message }, { status: 500 });
  }
}
