import { redirect } from "next/navigation";

export default function V2HabitsIndexRedirect() {
  redirect("/v2/habits/daily-log");
}
