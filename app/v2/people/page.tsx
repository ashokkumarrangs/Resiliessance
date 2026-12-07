import { redirect } from "next/navigation";

export default function V2PeopleIndexRedirect() {
  redirect("/v2/people/directory");
}
