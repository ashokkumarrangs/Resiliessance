import { supabase } from "@/lib/supabase";
import { PetProfile, PetLog } from "@/lib/types";
import { fetchQuery, mutateQuery } from "./base";

export const petService = {
  async getPets(): Promise<PetProfile[]> {
    return fetchQuery<PetProfile[]>(
      () => supabase.from("pet_profile").select("*"),
      "pets_config"
    );
  },

  async savePet(pet: Partial<PetProfile>): Promise<boolean> {
    return mutateQuery(
      () =>
        pet.id
          ? supabase.from("pet_profile").update(pet).eq("id", pet.id)
          : supabase.from("pet_profile").insert([pet]),
      "pets_config"
    );
  },

  async deletePet(id: string): Promise<boolean> {
    return mutateQuery(
      () => supabase.from("pet_profile").delete().eq("id", id),
      "pets_config"
    );
  },

  async getLogs(petId?: string): Promise<PetLog[]> {
    let query = supabase.from("pet_logs").select("*").order("date", { ascending: false });
    if (petId) {
      query = query.eq("pet_id", petId);
    }
    const { data, error } = await query;
    if (error || !data) return [];
    return data;
  },

  async addLog(log: Omit<PetLog, "id">): Promise<PetLog | null> {
    const { data, error } = await supabase.from("pet_logs").insert([log]).select().single();
    if (error || !data) return null;
    return data;
  }
};
