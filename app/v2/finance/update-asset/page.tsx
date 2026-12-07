import { redirect } from "next/navigation";

export default function V2UpdateAssetRedirect() {
  redirect("/v2/finance/capital/assets");
}
