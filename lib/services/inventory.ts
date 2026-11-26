import { supabase } from "@/lib/supabase";
import { InventoryItem } from "@/lib/types";
import { fetchQuery, mutateQuery } from "./base";

export const inventoryService = {
  async getItems(): Promise<InventoryItem[]> {
    return fetchQuery<InventoryItem[]>(
      () => supabase.from("inventory_items").select("*"),
      "inventory_items"
    );
  },

  async saveItem(item: Partial<InventoryItem>): Promise<boolean> {
    return mutateQuery(
      () =>
        item.id
          ? supabase.from("inventory_items").update(item).eq("id", item.id)
          : supabase.from("inventory_items").insert([item]),
      "inventory_items"
    );
  },

  async deleteItem(id: string): Promise<boolean> {
    return mutateQuery(
      () => supabase.from("inventory_items").delete().eq("id", id),
      "inventory_items"
    );
  },

  async getLocations() {
    const { data, error } = await supabase.from("inventory_locations").select("*");
    if (error || !data) return [];
    return data;
  }
};
