import { redirect } from "next/navigation";

export default function V2VehiclesIndexRedirect() {
  redirect("/v2/vehicles/fuel");
}
