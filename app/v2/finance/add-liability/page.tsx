import { redirect } from "next/navigation";

export default function V2AddLiabilityRedirect() {
  redirect("/v2/finance/capital/liabilities");
}
