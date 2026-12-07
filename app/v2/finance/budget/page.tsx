import { redirect } from "next/navigation";

export default function V2BudgetRedirect() {
  redirect("/v2/finance/current-budget");
}
