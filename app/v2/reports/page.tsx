import { redirect } from "next/navigation";

export default function V2ReportsIndexRedirect() {
  redirect("/v2/reports/all");
}
