import { redirect } from "next/navigation";

export default function V2NutritionIndexRedirect() {
  redirect("/v2/nutrition/logs");
}
