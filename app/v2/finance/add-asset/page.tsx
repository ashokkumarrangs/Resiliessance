import { redirect } from "next/navigation";

export default function V2AddAssetRedirect() {
  redirect("/v2/finance/capital/assets");
}
