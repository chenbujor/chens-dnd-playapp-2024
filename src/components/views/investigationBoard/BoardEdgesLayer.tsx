import type React from 'react';
import type {
  InvestigationBoardEdge,
  InvestigationEdgeAttachment,
  InvestigationEdgeColor,
} from '@/lib/types';
import { cn } from '@/lib/utils';
import { EDGE_COLORS, type ResolvedNodeInfo } from './constants';

export interface EdgeLabelDragStartInfo {
  edgeId: string;
  ax: number;
  ay: number;
  cx: number;
  cy: number;
  bx: number;
  by: number;
  curved: boolean;
  clientX: number;
  clientY: number;
  pointerId: number;
}

interface BoardEdgesLayerProps {
  visibleEdges: InvestigationBoardEdge[];
  edgeCurveOffsets: Map<string, number>;
  selectedEdgeId: string | null;
  hoveredEdgeId: string | null;
  draggingEdgeLabel: { edgeId: string; t: number } | null;
  sheetEditMode: boolean;
  connectingFromId: string | null;
  connectingFromIds: string[] | null;
  cursorWorld: { x: number; y: number } | null;
  boxSelect: { x1: number; y1: number; x2: number; y2: number } | null;
  lassoPoints: { x: number; y: number }[] | null;
  zoom: number;
  getNodeAnchor: (nodeId: string, towardX?: number) => { x: number; y: number } | null;
  isNodeOld: (nodeId: string) => boolean;
  resolveAttachment: (att: InvestigationEdgeAttachment) => ResolvedNodeInfo;
  onHoverEdge: (edgeId: string | null) => void;
  onSelectEdge: (edgeId: string) => void;
  onSelectEdgeFromLabel: (edgeId: string) => void;
  onSelectAttachment: (att: InvestigationEdgeAttachment, edgeId: string) => void;
  onStartEdgeLabelDrag: (info: EdgeLabelDragStartInfo) => void;
  onResetEdgeLabelPos: (edgeId: string) => void;
}

export const BoardEdgesLayer = ({
  visibleEdges,
  edgeCurveOffsets,
  selectedEdgeId,
  hoveredEdgeId,
  draggingEdgeLabel,
  sheetEditMode,
  connectingFromId,
  connectingFromIds,
  cursorWorld,
  boxSelect,
  lassoPoints,
  zoom,
  getNodeAnchor,
  isNodeOld,
  resolveAttachment,
  onHoverEdge,
  onSelectEdge,
  onSelectEdgeFromLabel,
  onSelectAttachment,
  onStartEdgeLabelDrag,
  onResetEdgeLabelPos,
}: BoardEdgesLayerProps) => (
  <svg
    className="pointer-events-none absolute left-0 top-0 overflow-visible z-30"
    width="1"
    height="1"
  >
    <defs>
      {(Object.keys(EDGE_COLORS) as InvestigationEdgeColor[]).map((ck) => (
        <marker
          key={ck}
          id={`arrow-${ck}`}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill={EDGE_COLORS[ck].stroke} />
        </marker>
      ))}
    </defs>

    {visibleEdges.map((edge) => {
      // First pass anchor lookup to determine left/right side for stacked members
      const roughA = getNodeAnchor(edge.fromNodeId);
      const roughB = getNodeAnchor(edge.toNodeId);
      if (!roughA || !roughB) return null;
      const a = getNodeAnchor(edge.fromNodeId, roughB.x) ?? roughA;
      const b = getNodeAnchor(edge.toNodeId, roughA.x) ?? roughB;

      const isEdgeOld = Boolean(edge.old || isNodeOld(edge.fromNodeId) || isNodeOld(edge.toNodeId));
      const colorKey: InvestigationEdgeColor = isEdgeOld ? 'royal' : (edge.color ?? 'oxblood');
      const palette = EDGE_COLORS[colorKey] ?? EDGE_COLORS.oxblood;
      const isSelected = selectedEdgeId === edge.id;
      const isHovered = hoveredEdgeId === edge.id;
      const curveOffset = edgeCurveOffsets.get(edge.id) ?? 0;

      // Canonical direction so opposite-direction parallel edges bow cleanly apart
      const canonForward = edge.fromNodeId <= edge.toNodeId;
      const dxCanon = canonForward ? b.x - a.x : a.x - b.x;
      const dyCanon = canonForward ? b.y - a.y : a.y - b.y;
      const len = Math.max(1, Math.hypot(dxCanon, dyCanon));
      const nx = -dyCanon / len;
      const ny = dxCanon / len;

      const cx = (a.x + b.x) / 2 + nx * curveOffset;
      const cy = (a.y + b.y) / 2 + ny * curveOffset;
      const pathD =
        curveOffset === 0
          ? `M ${a.x} ${a.y} L ${b.x} ${b.y}`
          : `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;

      // Label position along the line/curve (default 0.5 midpoint, slideable 0.1..0.9)
      const labelT =
        draggingEdgeLabel?.edgeId === edge.id
          ? draggingEdgeLabel.t
          : Math.max(0.1, Math.min(0.9, edge.labelPos ?? 0.5));
      const omt = 1 - labelT;
      const midX =
        curveOffset === 0
          ? a.x + (b.x - a.x) * labelT
          : omt * omt * a.x + 2 * omt * labelT * cx + labelT * labelT * b.x;
      const midY =
        curveOffset === 0
          ? a.y + (b.y - a.y) * labelT
          : omt * omt * a.y + 2 * omt * labelT * cy + labelT * labelT * b.y;
      const angleRad = Math.atan2(b.y - a.y, b.x - a.x);
      let angleDeg = (angleRad * 180) / Math.PI;
      if (angleDeg > 90 || angleDeg < -90) angleDeg += 180;
      const attachments = edge.attachedRefs ?? [];

      return (
        <g key={edge.id} className={cn((edge.old || edge.hidden) && 'opacity-55')}>
          {/* Invisible wide click hit area */}
          <path
            d={pathD}
            fill="none"
            stroke="transparent"
            strokeWidth={18}
            className="pointer-events-auto cursor-pointer"
            onMouseEnter={() => onHoverEdge(edge.id)}
            onMouseLeave={() => onHoverEdge(null)}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onSelectEdge(edge.id);
            }}
          />
          {/* Visible string (straight or curved) */}
          <path
            d={pathD}
            fill="none"
            stroke={palette.stroke}
            strokeWidth={isSelected ? 4.2 : isHovered ? 3.6 : 2.6}
            strokeDasharray={edge.style === 'dashed' || edge.old || edge.hidden ? '7 5' : undefined}
            markerEnd={
              edge.arrow === 'to' || edge.arrow === 'both' ? `url(#arrow-${colorKey})` : undefined
            }
            markerStart={edge.arrow === 'both' ? `url(#arrow-${colorKey})` : undefined}
            className="pointer-events-none"
          />
          {/* Anchor pin dots */}
          <circle cx={a.x} cy={a.y} r={3.2} fill={palette.stroke} className="pointer-events-none" />
          <circle cx={b.x} cy={b.y} r={3.2} fill={palette.stroke} className="pointer-events-none" />

          {/* Slideable label pill along the connection line */}
          {edge.label && (
            <g
              transform={`translate(${midX}, ${midY}) rotate(${curveOffset === 0 && Math.abs(angleDeg) < 35 ? angleDeg : 0})`}
              className={cn(
                'pointer-events-auto',
                sheetEditMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
              )}
              onMouseEnter={() => onHoverEdge(edge.id)}
              onMouseLeave={() => onHoverEdge(null)}
              onPointerDown={(e: React.PointerEvent) => {
                e.stopPropagation();
                if (sheetEditMode && e.button === 0) {
                  onStartEdgeLabelDrag({
                    edgeId: edge.id,
                    ax: a.x,
                    ay: a.y,
                    cx,
                    cy,
                    bx: b.x,
                    by: b.y,
                    curved: curveOffset !== 0,
                    clientX: e.clientX,
                    clientY: e.clientY,
                    pointerId: e.pointerId,
                  });
                }
              }}
              onDoubleClick={(e) => {
                if (!sheetEditMode) return;
                e.stopPropagation();
                onResetEdgeLabelPos(edge.id);
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectEdgeFromLabel(edge.id);
              }}
            >
              <title>
                {sheetEditMode
                  ? 'Drag along the line to slide label · Double-click to re-center'
                  : edge.label}
              </title>
              <rect
                x={-Math.max(44, edge.label.length * 6.2 + 14) / 2}
                y={-10}
                width={Math.max(44, edge.label.length * 6.2 + 14)}
                height={20}
                rx={3}
                fill={palette.badgeBg}
                stroke={isSelected ? '#2a1f16' : palette.badgeBorder}
                strokeWidth={isSelected ? 2 : 1.2}
              />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fill={palette.badgeText}
                fontSize="9.5"
                fontWeight="700"
                letterSpacing="0.04em"
                className="font-display uppercase select-none"
              >
                {edge.label}
              </text>
            </g>
          )}

          {/* Attached article / item chips riding on the connection */}
          {attachments.map((att, aIdx) => {
            const attInfo = resolveAttachment(att);
            const chipText = `📎 ${attInfo.title}`;
            const chipW = Math.max(58, Math.min(165, chipText.length * 5.8 + 14));
            const yOff = (edge.label ? 19 : 0) + aIdx * 20;
            return (
              <g
                key={`${att.kind}:${att.refId}`}
                transform={`translate(${midX}, ${midY + yOff})`}
                className="pointer-events-auto cursor-pointer"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectAttachment(att, edge.id);
                }}
              >
                <rect
                  x={-chipW / 2}
                  y={-9}
                  width={chipW}
                  height={18}
                  rx={3}
                  fill="#f8f2e4"
                  stroke="#8b2635"
                  strokeWidth={1.1}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#2a1f16"
                  fontSize="8.8"
                  fontWeight="600"
                  className="font-display select-none"
                >
                  {chipText.length > 24 ? `${chipText.slice(0, 23)}…` : chipText}
                </text>
              </g>
            );
          })}
        </g>
      );
    })}

    {/* Live rubber-band line(s) while connecting */}
    {connectingFromId &&
      cursorWorld &&
      (() => {
        const start = getNodeAnchor(connectingFromId, cursorWorld.x);
        if (!start) return null;
        return (
          <line
            x1={start.x}
            y1={start.y}
            x2={cursorWorld.x}
            y2={cursorWorld.y}
            stroke="#8b2635"
            strokeWidth={2.5}
            strokeDasharray="6 4"
          />
        );
      })()}
    {connectingFromIds &&
      cursorWorld &&
      connectingFromIds.map((fid) => {
        const start = getNodeAnchor(fid, cursorWorld.x);
        if (!start) return null;
        return (
          <line
            key={`mass-rubber-${fid}`}
            x1={start.x}
            y1={start.y}
            x2={cursorWorld.x}
            y2={cursorWorld.y}
            stroke="#8b2635"
            strokeWidth={2.2}
            strokeDasharray="6 4"
          />
        );
      })}

    {/* Box Select Marquee */}
    {boxSelect && (
      <rect
        x={Math.min(boxSelect.x1, boxSelect.x2)}
        y={Math.min(boxSelect.y1, boxSelect.y2)}
        width={Math.abs(boxSelect.x2 - boxSelect.x1)}
        height={Math.abs(boxSelect.y2 - boxSelect.y1)}
        fill="rgba(139, 38, 53, 0.12)"
        stroke="#8b2635"
        strokeWidth={2 / zoom}
        strokeDasharray={`${6 / zoom} ${4 / zoom}`}
      />
    )}

    {/* Lasso Select Polygon */}
    {lassoPoints && lassoPoints.length >= 2 && (
      <polygon
        points={lassoPoints.map((p) => `${p.x},${p.y}`).join(' ')}
        fill="rgba(139, 38, 53, 0.12)"
        stroke="#8b2635"
        strokeWidth={2 / zoom}
        strokeDasharray={`${6 / zoom} ${4 / zoom}`}
      />
    )}
  </svg>
);
