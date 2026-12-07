import { redirect } from "next/navigation";

export default function V2SummaryIndexRedirect() {
  redirect("/v2/reports/summary/weekly");
}
