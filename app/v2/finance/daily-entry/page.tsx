import { redirect } from "next/navigation";

export default function V2FinanceDailyEntryRedirect() {
  redirect("/v2/finance/transactions/expense");
}
