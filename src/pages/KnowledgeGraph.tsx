import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Network } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type FilterMode = "all" | "documents" | "entities" | string;

type NodeT = { id: string; label: string; type: string; x: number; y: number };

const nodes: NodeT[] = [
  { id: "doc1", label: "HR Policy Guide", type: "Document", x: 400, y: 90 },
  { id: "e1", label: "HR", type: "Concept", x: 160, y: 250 },
  { id: "e2", label: "Employee", type: "Person", x: 640, y: 250 },
  { id: "e3", label: "Policy", type: "Concept", x: 260, y: 440 },
  { id: "e4", label: "Authentication", type: "Concept", x: 540, y: 440 },
];

const edges: [string, string, string][] = [
  ["doc1", "e1", "defines"],
  ["doc1", "e2", "mentions"],
  ["doc1", "e3", "describes"],
  ["e1", "e2", "manages"],
  ["e1", "e3", "enforces"],
  ["e2", "e4", "uses"],
  ["e3", "e4", "requires"],
];

const typeColors: Record<string, string> = {
  Document: "hsl(var(--primary))",
  Organization: "hsl(var(--accent-foreground, var(--primary)))",
  Person: "#10b981",
  Technology: "#f59e0b",
  Concept: "#8b5cf6",
  Metric: "#ef4444",
};

export default function KnowledgeGraph() {
  const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n])) as Record<string, NodeT>;
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [filter, setFilter] = useState<FilterMode>("all");

  const selected = selectedId ? nodeMap[selectedId] : null;
  const allRelated = useMemo(
    () =>
      selected
        ? edges
            .filter(([a, b]) => a === selected.id || b === selected.id)
            .map(([a, b, label]) => {
              const otherId = a === selected.id ? b : a;
              return { node: nodeMap[otherId], label, direction: a === selected.id ? "→" : "←" };
            })
        : [],
    [selected, nodeMap]
  );

  const availableTypes = useMemo(
    () => Array.from(new Set(allRelated.map((r) => r.node.type))),
    [allRelated]
  );

  const related = allRelated.filter((r) => {
    if (filter === "all") return true;
    if (filter === "documents") return r.node.type === "Document";
    if (filter === "entities") return r.node.type !== "Document";
    return r.node.type === filter;
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Network className="h-6 w-6 text-primary" /> Knowledge Graph
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Visualizing semantic relationships extracted from your documents via GraphRAG.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Badge variant="secondary">GraphRAG</Badge>
          <Badge variant="secondary">Hybrid Retrieval</Badge>
          <Badge variant="secondary">Relationship Mapping</Badge>
          <Badge variant="secondary">Semantic Retrieval System</Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Entity Relationship Map (Mock)</CardTitle>
          <p className="text-xs text-muted-foreground">Click a node to view its related documents and entities.</p>
        </CardHeader>
        <CardContent>
          <div className="w-full overflow-auto rounded-md border bg-muted/20">
            <svg viewBox="0 0 800 540" className="w-full h-[540px]">
              <defs>
                <filter id="kg-glow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="3" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {edges.map(([a, b, label], i) => {
                const na = nodeMap[a];
                const nb = nodeMap[b];
                const mx = (na.x + nb.x) / 2;
                const my = (na.y + nb.y) / 2;
                const highlighted =
                  selectedId && (a === selectedId || b === selectedId);
                return (
                  <g key={i}>
                    <line
                      x1={na.x}
                      y1={na.y}
                      x2={nb.x}
                      y2={nb.y}
                      stroke="hsl(var(--primary))"
                      strokeOpacity={highlighted ? 0.9 : 0.55}
                      strokeWidth={highlighted ? 3 : 2}
                      filter="url(#kg-glow)"
                    />
                    <text x={mx} y={my} fontSize={10} fill="hsl(var(--muted-foreground))" textAnchor="middle">
                      {label}
                    </text>
                  </g>
                );
              })}
              {nodes.map((n) => {
                const isSelected = n.id === selectedId;
                return (
                  <g
                    key={n.id}
                    onClick={() => setSelectedId(n.id)}
                    style={{ cursor: "pointer" }}
                  >
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={n.type === "Document" ? 28 : 22}
                      fill={typeColors[n.type]}
                      fillOpacity={isSelected ? 0.35 : 0.18}
                      stroke={typeColors[n.type]}
                      strokeWidth={isSelected ? 3.5 : 2}
                    />
                    <text x={n.x} y={n.y + 4} fontSize={11} fontWeight={600} textAnchor="middle" fill="hsl(var(--foreground))" pointerEvents="none">
                      {n.label}
                    </text>
                    <text x={n.x} y={n.y + 44} fontSize={9} textAnchor="middle" fill="hsl(var(--muted-foreground))" pointerEvents="none">
                      {n.type}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
            {Object.entries(typeColors).map(([type, color]) => (
              <div key={type} className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full" style={{ background: color }} />
                {type}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={!!selected}
        onOpenChange={(o) => {
          if (!o) {
            setSelectedId(null);
            setFilter("all");
          }
        }}
      >
        <DialogContent className="max-w-lg">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ background: typeColors[selected.type] }}
                  />
                  {selected.label}
                </DialogTitle>
                <DialogDescription>
                  <Badge variant="secondary" className="mr-2">{selected.type}</Badge>
                  {related.length} of {allRelated.length} {allRelated.length === 1 ? "connection" : "connections"} shown.
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-wrap gap-1.5 border-b pb-3">
                {([
                  { key: "all", label: `All (${allRelated.length})` },
                  {
                    key: "documents",
                    label: `Documents (${allRelated.filter((r) => r.node.type === "Document").length})`,
                  },
                  {
                    key: "entities",
                    label: `Entities (${allRelated.filter((r) => r.node.type !== "Document").length})`,
                  },
                ] as { key: FilterMode; label: string }[]).map((opt) => (
                  <Button
                    key={opt.key}
                    size="sm"
                    variant={filter === opt.key ? "default" : "outline"}
                    className="h-7 text-xs"
                    onClick={() => setFilter(opt.key)}
                  >
                    {opt.label}
                  </Button>
                ))}
                {availableTypes
                  .filter((t) => t !== "Document")
                  .map((t) => {
                    const count = allRelated.filter((r) => r.node.type === t).length;
                    return (
                      <Button
                        key={t}
                        size="sm"
                        variant={filter === t ? "default" : "outline"}
                        className="h-7 text-xs"
                        onClick={() => setFilter(t)}
                      >
                        <span
                          className="inline-block h-2 w-2 rounded-full mr-1.5"
                          style={{ background: typeColors[t] }}
                        />
                        {t} ({count})
                      </Button>
                    );
                  })}
              </div>

              <div className="space-y-4 mt-2">
                {([
                  { key: "Documents", items: related.filter((r) => r.node.type === "Document") },
                  { key: "Entities", items: related.filter((r) => r.node.type !== "Document") },
                ] as const).map((section) => {
                  if (section.items.length === 0) return null;
                  return (
                    <div key={section.key}>
                      <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2 flex items-center gap-2">
                        {section.key}
                        <Badge variant="outline" className="text-[10px]">{section.items.length}</Badge>
                      </h4>
                      <ul className="space-y-1.5">
                        {section.items.map((r, i) => (
                          <li
                            key={i}
                            className="flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2 text-sm cursor-pointer hover:bg-muted/60 transition"
                            onClick={() => setSelectedId(r.node.id)}
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-full"
                                style={{ background: typeColors[r.node.type] }}
                              />
                              <span className="font-medium">{r.node.label}</span>
                              <Badge variant="outline" className="text-[10px]">{r.node.type}</Badge>
                            </span>
                            <span className="text-xs text-muted-foreground italic">
                              {r.direction} {r.label}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
                {related.length === 0 && (
                  <p className="text-sm text-muted-foreground">No relationships found for this node.</p>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
