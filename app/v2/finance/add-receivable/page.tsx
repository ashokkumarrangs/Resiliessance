import { redirect } from "next/navigation";

export default function V2AddReceivableRedirect() {
  redirect("/v2/finance/capital/receivables");
}
