"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Dog, Plus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Button,
  Card,
  CardHeader,
  DateInput,
  Field,
  Input,
  RouteTabs,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";

export default function V2PetsAddPage() {
  const router = useRouter();
  const [pets, setPets] = useState<Array<{ id: string; name: string }>>([]);
  const [name, setName] = useState("");
  const [breed, setBreed] = useState("");
  const [dob, setDob] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from("pet_profile")
      .select("id, name")
      .order("name")
      .then(({ data }) => {
        if (data) setPets(data);
      });
  }, []);

  const tabs = [
    ...pets.map((p) => ({
      href: `/v2/pets/pets/${p.id}`,
      label: p.name,
      matchExact: true,
    })),
    { href: "/v2/pets/add", label: "Add pet", matchExact: true },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      v2Toast.error("Pet name is required");
      return;
    }
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("pet_profile")
        .insert({
          name: name.trim(),
          breed: breed.trim() || null,
          dob: dob || null,
        })
        .select()
        .single();
      if (error) throw error;
      v2Toast.success(`Added ${name.trim()}`);
      router.push(data?.id ? `/v2/pets/pets/${data.id}` : "/v2/pets");
    } catch (err: any) {
      v2Toast.error(err?.message || "Could not add pet");
    } finally {
      setSaving(false);
    }
  };

  return (
    <V2Page title="Pets" breadcrumb="Life">
      <div className="space-y-4">
        <RouteTabs items={tabs} aria-label="Pet profiles" />

        <Card>
          <CardHeader
            title="Add pet profile"
            overline="Pet companion"
            action={<Dog className="w-5 h-5 text-brand" />}
          />
          <form onSubmit={handleSubmit} className="space-y-3.5 max-w-[480px]">
            <Field label="Pet name" required>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Bruno"
                required
              />
            </Field>
            <Field label="Breed">
              <Input
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                placeholder="e.g. Golden Retriever"
              />
            </Field>
            <Field label="Date of birth">
              <DateInput value={dob} onChange={(e) => setDob(e.target.value)} />
            </Field>
            <Button type="submit" variant="primary" loading={saving}>
              <Plus className="w-4 h-4" />
              Create pet profile
            </Button>
          </form>
        </Card>
      </div>
    </V2Page>
  );
}
