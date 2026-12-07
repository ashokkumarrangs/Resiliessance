import { redirect } from "next/navigation";

export default function V2ViewAssetsRedirect() {
  redirect("/v2/finance/capital/assets");
}
