import { redirect } from "next/navigation";

export default function V2ViewReceivableRedirect() {
  redirect("/v2/finance/capital/receivables");
}
