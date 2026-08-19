"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button, Input, Select } from "@/components/ui";

export function DirectoryFilters({
  categories,
  cities,
  defaults,
}: {
  categories: { value: string; label: string }[];
  cities: string[];
  defaults: { q?: string; categoria?: string; ciudad?: string; nda?: string };
}) {
  const router = useRouter();
  const params = useSearchParams();

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`/talleres?${next.toString()}`);
  }

  return (
    <form
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        update("q", String(new FormData(e.currentTarget).get("q") ?? ""));
      }}
    >
      <Input name="q" placeholder="Buscar taller o proceso…" defaultValue={defaults.q ?? ""} />
      <Select
        defaultValue={defaults.categoria ?? ""}
        onChange={(e) => update("categoria", e.target.value)}
        aria-label="Proceso"
      >
        <option value="">Todos los procesos</option>
        {categories.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </Select>
      <Select
        defaultValue={defaults.ciudad ?? ""}
        onChange={(e) => update("ciudad", e.target.value)}
        aria-label="Ciudad"
      >
        <option value="">Todo Chihuahua</option>
        {cities.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </Select>
      <Select
        defaultValue={defaults.nda ?? ""}
        onChange={(e) => update("nda", e.target.value)}
        aria-label="NDA"
      >
        <option value="">Cualquiera</option>
        <option value="si">Acepta trabajo bajo NDA</option>
      </Select>
      <Button type="submit" variant="outline">
        Buscar
      </Button>
    </form>
  );
}
