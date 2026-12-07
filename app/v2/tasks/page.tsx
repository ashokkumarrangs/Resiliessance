import { redirect } from "next/navigation";

export default function V2TasksIndexRedirect() {
  redirect("/v2/tasks/today");
}
