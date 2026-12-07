import { redirect } from "next/navigation";

export default function V2NutritionLibraryIndexRedirect() {
  redirect("/v2/nutrition/library/foods");
}
