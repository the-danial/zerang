"use client";

import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Star } from "lucide-react";

export type GraphNodeData = {
  id: string;
  name: string;
  major: string;
  avatarColor: string;
  level: number;
  trustScore: number;
};

export type GraphEdgeData = {
  id: string;
  sessionId?: string;
  source: string;
  target: string;
  skillId: string;
  skillTitle: string;
  tier: number;
  score: number;
  status?: string; // SCHEDULED | CHECKED_IN | COMPLETED | CANCELLED | PROPOSED
  creditAmount?: number;
  providerName?: string;
  receiverName?: string;
};

export type GraphCycle = {
  userIds: string[];
  score: number;
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
};

function PersonNode({ data }: NodeProps) {
  const d = data as GraphNodeData & { isMe?: boolean };
  const initial = d.name.trim().slice(0, 1);

  return (
    <div
      className={`min-w-44 rounded-2xl border-2 bg-surface px-3.5 py-2.5 shadow-[3px_3px_0_#111827] transition ${
        d.isMe ? "border-spark ring-2 ring-spark/25" : "border-ink"
      }`}
    >
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !border-0 !bg-brand" />
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !border-0 !bg-brand" />
      <Handle type="target" id="r" position={Position.Right} className="!h-2 !w-2 !border-0 !bg-brand" />
      <Handle type="source" id="l" position={Position.Left} className="!h-2 !w-2 !border-0 !bg-brand" />

      <div className="flex items-center gap-2.5">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-ink text-sm font-bold text-white"
          style={{ background: d.avatarColor }}
        >
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-bold text-ink">{d.name}</p>
            {d.isMe && (
              <span className="rounded-md bg-spark-soft px-1.5 py-0.5 text-[9px] font-bold text-spark">
                شما
              </span>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-ink-soft">
            {d.major && <span className="truncate">{d.major}</span>}
            <span className="rounded-full bg-amber-soft px-1.5 py-0.5 text-[10px] font-bold text-amber-ink">
              سطح {d.level}
            </span>
            <span className="flex items-center gap-0.5 tabular font-bold">
              <Star size={10} className="fill-amber text-amber" />
              {d.trustScore.toFixed(1)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

const nodeTypes = { person: PersonNode };

function edgeAppearance(status?: string) {
  switch (status) {
    case "COMPLETED":
      return {
        stroke: "#059669",
        animated: false,
        badgeBg: "#D1FAE5",
        badgeText: "#047857",
        strokeWidth: 2.6,
      };
    case "CHECKED_IN":
    case "LOCKED_ESCROW":
    case "IN_PROGRESS":
    case "SCHEDULED":
      return {
        stroke: "#1D4ED8",
        animated: true,
        badgeBg: "#DBEAFE",
        badgeText: "#1E3A8A",
        strokeWidth: 2.4,
      };
    case "CANCELLED":
    case "DEGRADED":
      return {
        stroke: "#E11D48",
        animated: false,
        badgeBg: "#FFE4E6",
        badgeText: "#BE123C",
        strokeWidth: 2,
      };
    default:
      return {
        stroke: "#FF5C1B",
        animated: true,
        badgeBg: "#FFEDD5",
        badgeText: "#9A3412",
        strokeWidth: 2.2,
      };
  }
}

export function CycleGraph({
  cycle,
  currentUserId,
  onSelectEdge,
}: {
  cycle: GraphCycle | null;
  currentUserId?: string;
  onSelectEdge?: (edge: GraphEdgeData) => void;
}) {
  if (!cycle || cycle.nodes.length === 0) {
    return (
      <div className="flex h-80 items-center justify-center rounded-2xl border border-dashed border-line bg-surface-muted/40 text-sm text-ink-soft">
        هنوز زنجیره‌ای برای نمایش نیست. دکمه «کشف زنجیره تازه» را بزنید.
      </div>
    );
  }

  const radiusX = cycle.nodes.length === 2 ? 190 : 225;
  const radiusY = cycle.nodes.length === 2 ? 40 : 135;

  const nodes: Node[] = cycle.nodes.map((n, i) => {
    const angle = (Math.PI * 2 * i) / cycle.nodes.length - Math.PI / 2;
    return {
      id: n.id,
      type: "person",
      position: {
        x: 260 + radiusX * Math.cos(angle),
        y: 150 + radiusY * Math.sin(angle),
      },
      data: { ...n, isMe: n.id === currentUserId },
    };
  });

  const edges: Edge[] = cycle.edges.map((e) => {
    const app = edgeAppearance(e.status);
    return {
      id: e.id,
      source: e.source,
      target: e.target,
      label: e.skillTitle,
      animated: app.animated,
      type: "default",
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: app.stroke,
        width: 18,
        height: 18,
      },
      style: {
        stroke: app.stroke,
        strokeWidth: app.strokeWidth,
        cursor: onSelectEdge ? "pointer" : "default",
      },
      labelStyle: {
        fill: app.badgeText,
        fontSize: 11,
        fontWeight: 600,
        fontFamily: "inherit",
      },
      labelBgStyle: {
        fill: app.badgeBg,
        fillOpacity: 0.95,
      },
      labelBgPadding: [8, 4] as [number, number],
      labelBgBorderRadius: 8,
    };
  });

  return (
    <div className="space-y-2">
      <div className="h-88 overflow-hidden rounded-2xl border border-line bg-canvas">
        <ReactFlow
          key={cycle.userIds.join("-") + cycle.edges.map((e) => e.status ?? "").join(",")}
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.18 }}
          proOptions={{ hideAttribution: true }}
          nodesDraggable={false}
          nodesConnectable={false}
          panOnDrag
          zoomOnScroll={false}
          onEdgeClick={(_ev, edge) => {
            const match = cycle.edges.find((e) => e.id === edge.id);
            if (match && onSelectEdge) onSelectEdge(match);
          }}
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="rgba(79, 70, 229, 0.14)" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-ink-soft">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-slate-500" />
            در انتظار تایید
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-brand" />
            امانت قفل / در جریان
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald" />
            تسویه‌شده
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-rose" />
            لغو / بدقولی
          </span>
        </div>
        {onSelectEdge && <span>برای جزئیات هر جلسه، روی یال کلیک کنید</span>}
      </div>
    </div>
  );
}
