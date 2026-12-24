import type React from 'react';
import type {
  InvestigationBoardEdge,
  InvestigationBoardNode,
  InvestigationBoardZone,
} from '@/lib/types';
import { CARD_W, ZONE_COLORS } from './constants';

export interface MinimapBounds {
  minX: number;
  minY: number;
  width: number;
  height: number;
  camMinX: number;
  camMinY: number;
  camW: number;
  camH: number;
}

interface BoardMinimapProps {
  minimapBounds: MinimapBounds;
  visibleZones: InvestigationBoardZone[];
  visibleEdges: InvestigationBoardEdge[];
  visibleTopLevelNodes: InvestigationBoardNode[];
  selectedNodeId: string | null;
  getNodeAnchor: (nodeId: string, towardX?: number) => { x: number; y: number } | null;
  onMinimapClick: (e: React.MouseEvent<SVGSVGElement>) => void;
}

export const BoardMinimap = ({
  minimapBounds,
  visibleZones,
  visibleEdges,
  visibleTopLevelNodes,
  selectedNodeId,
  getNodeAnchor,
  onMinimapClick,
}: BoardMinimapProps) => (
  <div
    onPointerDown={(e) => e.stopPropagation()}
    className="absolute bottom-2.5 left-2.5 z-20 rounded-sm border border-ink/35 bg-parchment-light/95 p-1 shadow-md"
  >
    <svg
      width={156}
      height={104}
      viewBox={`${minimapBounds.minX} ${minimapBounds.minY} ${minimapBounds.width} ${minimapBounds.height}`}
      onClick={onMinimapClick}
      className="block cursor-pointer bg-parchment rounded-[2px]"
    >
      {/* Spatial Zones */}
      {visibleZones.map((z) => {
        const zc = ZONE_COLORS[z.color ?? 'forest'] ?? ZONE_COLORS.forest;
        return (
          <rect
            key={z.id}
            x={z.x}
            y={z.y}
            width={z.width}
            height={z.height}
            rx={14}
            fill={zc.minimapFill}
            stroke={zc.border}
            strokeWidth={Math.max(4, minimapBounds.width / 140)}
          />
        );
      })}
      {/* Edges */}
      {visibleEdges.map((e) => {
        const a = getNodeAnchor(e.fromNodeId);
        const b = getNodeAnchor(e.toNodeId);
        if (!a || !b) return null;
        return (
          <line
            key={e.id}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke="#8b2635"
            strokeOpacity={0.5}
            strokeWidth={Math.max(4, minimapBounds.width / 120)}
          />
        );
      })}
      {/* Nodes */}
      {visibleTopLevelNodes.map((n) => (
        <rect
          key={n.id}
          x={n.x}
          y={n.y}
          width={CARD_W}
          height={n.isGroup ? 110 : 72}
          rx={12}
          fill={n.id === selectedNodeId ? '#8b2635' : '#2a1f16'}
          fillOpacity={n.hidden ? 0.35 : 0.8}
        />
      ))}
      {/* Camera viewport box */}
      <rect
        x={minimapBounds.camMinX}
        y={minimapBounds.camMinY}
        width={minimapBounds.camW}
        height={minimapBounds.camH}
        fill="rgba(139, 38, 53, 0.08)"
        stroke="#8b2635"
        strokeWidth={Math.max(6, minimapBounds.width / 90)}
      />
    </svg>
  </div>
);
