import { redirect } from "next/navigation";

export default function V2WorkoutHistoryIndexRedirect() {
  redirect("/v2/workout/history/day");
}
