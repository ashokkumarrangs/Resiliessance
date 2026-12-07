import { redirect } from "next/navigation";

export default function V2FinanceTransactionsRedirect() {
  redirect("/v2/finance/transactions/expense");
}
