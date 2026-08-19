"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Input, Select, Button } from "@/components/ui";

export function RfqFilters({
  base,
  categories,
  defaults,
}: {
  base: string;
  categories: { value: string; label: string }[];
  defaults: { q?: string; categoria?: string; nda?: string; ambito?: string };
}) {
  const router = useRouter();
  const params = useSearchParams();

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`/${base}?${next.toString()}`);
  }

  return (
    <form
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        const input = new FormData(e.currentTarget).get("q");
        update("q", String(input ?? ""));
      }}
    >
      <Input name="q" placeholder="Buscar por folio, título o proceso…" defaultValue={defaults.q ?? ""} />
      <Select
        defaultValue={defaults.ambito ?? "abiertas"}
        onChange={(e) => update("ambito", e.target.value)}
        aria-label="Ámbito"
      >
        <option value="abiertas">Abiertas</option>
        <option value="todas">Todas</option>
        <option value="mias">Publicadas por mí</option>
        <option value="participo">Donde participo</option>
      </Select>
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
        defaultValue={defaults.nda ?? ""}
        onChange={(e) => update("nda", e.target.value)}
        aria-label="Confidencialidad"
      >
        <option value="">Con y sin NDA</option>
        <option value="si">Solo con NDA</option>
        <option value="no">Solo sin NDA</option>
      </Select>
      <Button type="submit" variant="outline">
        Buscar
      </Button>
    </form>
  );
}
