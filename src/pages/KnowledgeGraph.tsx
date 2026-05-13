import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Network } from "lucide-react";

const nodes = [
  { id: "doc1", label: "Employee Handbook", type: "Document", x: 400, y: 80 },
  { id: "doc2", label: "Q3 Sales Report", type: "Document", x: 120, y: 240 },
  { id: "doc3", label: "API Spec v2", type: "Document", x: 680, y: 240 },
  { id: "e1", label: "Acme Corp", type: "Organization", x: 240, y: 400 },
  { id: "e2", label: "Jane Doe", type: "Person", x: 420, y: 460 },
  { id: "e3", label: "GraphQL", type: "Technology", x: 600, y: 400 },
  { id: "e4", label: "Onboarding", type: "Concept", x: 540, y: 160 },
  { id: "e5", label: "Revenue", type: "Metric", x: 60, y: 380 },
];

const edges: [string, string, string][] = [
  ["doc1", "e4", "describes"],
  ["doc1", "e2", "mentions"],
  ["doc2", "e1", "about"],
  ["doc2", "e5", "reports"],
  ["doc3", "e3", "uses"],
  ["doc3", "e2", "authored_by"],
  ["e1", "e2", "employs"],
  ["e4", "e2", "assigned_to"],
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
  const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));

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
        <div className="flex gap-2">
          <Badge variant="secondary">GraphRAG</Badge>
          <Badge variant="secondary">Semantic Search</Badge>
          <Badge variant="secondary">Knowledge Graph</Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Entity Relationship Map (Mock)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="w-full overflow-auto rounded-md border bg-muted/20">
            <svg viewBox="0 0 800 540" className="w-full h-[540px]">
              {edges.map(([a, b, label], i) => {
                const na = nodeMap[a];
                const nb = nodeMap[b];
                const mx = (na.x + nb.x) / 2;
                const my = (na.y + nb.y) / 2;
                return (
                  <g key={i}>
                    <line
                      x1={na.x}
                      y1={na.y}
                      x2={nb.x}
                      y2={nb.y}
                      stroke="hsl(var(--border))"
                      strokeWidth={1.5}
                    />
                    <text x={mx} y={my} fontSize={10} fill="hsl(var(--muted-foreground))" textAnchor="middle">
                      {label}
                    </text>
                  </g>
                );
              })}
              {nodes.map((n) => (
                <g key={n.id}>
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={n.type === "Document" ? 28 : 22}
                    fill={typeColors[n.type]}
                    fillOpacity={0.18}
                    stroke={typeColors[n.type]}
                    strokeWidth={2}
                  />
                  <text x={n.x} y={n.y + 4} fontSize={11} fontWeight={600} textAnchor="middle" fill="hsl(var(--foreground))">
                    {n.label}
                  </text>
                  <text x={n.x} y={n.y + 44} fontSize={9} textAnchor="middle" fill="hsl(var(--muted-foreground))">
                    {n.type}
                  </text>
                </g>
              ))}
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
    </div>
  );
}
