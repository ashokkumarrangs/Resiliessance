import { supabase } from "@/lib/supabase";
import { SkillItem, SkillLogEntry } from "@/lib/types";
import { fetchQuery, mutateQuery } from "./base";

export const skillService = {
  async getSkills(): Promise<SkillItem[]> {
    return fetchQuery<SkillItem[]>(
      () => supabase.from("skill_items").select("*"),
      "skills_config"
    );
  },

  async saveSkill(skill: Partial<SkillItem>): Promise<boolean> {
    return mutateQuery(
      () =>
        skill.id
          ? supabase.from("skill_items").update(skill).eq("id", skill.id)
          : supabase.from("skill_items").insert([skill]),
      "skills_config"
    );
  },

  async deleteSkill(id: string): Promise<boolean> {
    return mutateQuery(
      () => supabase.from("skill_items").delete().eq("id", id),
      "skills_config"
    );
  },

  async getSkillLogs(dateStr?: string): Promise<SkillLogEntry[]> {
    let query = supabase.from("skill_logs").select("*").order("date", { ascending: false });
    if (dateStr) {
      query = query.eq("date", dateStr);
    }
    const { data, error } = await query;
    if (error || !data) return [];
    return data;
  },

  async addSkillLog(log: Omit<SkillLogEntry, "id">): Promise<SkillLogEntry | null> {
    const { data, error } = await supabase.from("skill_logs").insert([log]).select().single();
    if (error || !data) return null;
    return data;
  },

  async deleteSkillLog(id: string): Promise<boolean> {
    const { error } = await supabase.from("skill_logs").delete().eq("id", id);
    return !error;
  }
};
