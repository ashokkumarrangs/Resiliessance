import { redirect } from "next/navigation";

export default function V2ViewLiabilityRedirect() {
  redirect("/v2/finance/capital/liabilities");
}
