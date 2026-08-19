import type { ReactNode } from "react";

/**
 * Render minimo de Markdown para los textos legales de la plataforma
 * (plantillas de NDA y politicas). Deliberadamente no interpreta HTML: el
 * contenido se trata como texto y solo se reconocen encabezados, listas,
 * negritas, cursivas y reglas horizontales. Asi, aunque un taller redacte sus
 * propias clausulas, no puede inyectar marcado en la pagina.
 */

function inline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const key = `${keyPrefix}-i${i++}`;
    if (match[1]) nodes.push(<strong key={key}>{match[1]}</strong>);
    else if (match[2]) nodes.push(<em key={key}>{match[2]}</em>);
    else if (match[3])
      nodes.push(
        <code key={key} className="rounded bg-steel-100 px-1 font-mono text-[0.9em]">
          {match[3]}
        </code>,
      );
    last = pattern.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function Markdown({ source, className }: { source: string; className?: string }) {
  const lines = source.split("\n");
  const blocks: ReactNode[] = [];
  let listBuffer: string[] = [];
  let paragraphBuffer: string[] = [];
  let key = 0;

  function flushList() {
    if (listBuffer.length === 0) return;
    const items = [...listBuffer];
    listBuffer = [];
    blocks.push(
      <ul key={`ul-${key++}`} className="my-3 list-disc space-y-1 pl-6">
        {items.map((item, idx) => (
          <li key={idx}>{inline(item, `li-${key}-${idx}`)}</li>
        ))}
      </ul>,
    );
  }

  function flushParagraph() {
    if (paragraphBuffer.length === 0) return;
    const text = paragraphBuffer.join(" ");
    paragraphBuffer = [];
    blocks.push(
      <p key={`p-${key++}`} className="my-3 leading-relaxed">
        {inline(text, `p-${key}`)}
      </p>,
    );
  }

  for (const raw of lines) {
    const line = raw.trimEnd();

    if (line.trim() === "") {
      flushList();
      flushParagraph();
      continue;
    }
    if (/^---+$/.test(line.trim())) {
      flushList();
      flushParagraph();
      blocks.push(<hr key={`hr-${key++}`} className="my-6 border-steel-200" />);
      continue;
    }

    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    if (heading) {
      flushList();
      flushParagraph();
      const level = heading[1].length;
      const content = inline(heading[2], `h-${key}`);
      const classes = [
        "mt-8 mb-3 text-xl font-bold tracking-tight",
        "mt-7 mb-3 text-lg font-semibold",
        "mt-6 mb-2 text-base font-semibold",
        "mt-4 mb-2 text-sm font-semibold uppercase tracking-wide",
      ][level - 1];
      const Tag = (["h1", "h2", "h3", "h4"] as const)[level - 1];
      blocks.push(
        <Tag key={`h-${key++}`} className={classes}>
          {content}
        </Tag>,
      );
      continue;
    }

    const bullet = /^[-*]\s+(.*)$/.exec(line.trim());
    if (bullet) {
      flushParagraph();
      listBuffer.push(bullet[1]);
      continue;
    }

    flushList();
    paragraphBuffer.push(line.trim());
  }
  flushList();
  flushParagraph();

  return <div className={className}>{blocks}</div>;
}
