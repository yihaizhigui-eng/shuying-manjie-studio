"use client";

import { memo } from "react";
import { type EdgeProps, getBezierPath } from "reactflow";

function HairlineEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  style,
  selected,
}: EdgeProps) {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });
  return (
    <>
      <path
        id={id}
        d={edgePath}
        fill="none"
        className="react-flow__edge-path"
        markerEnd={markerEnd}
        style={{
          stroke: selected ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.5)",
          strokeWidth: 1.5,
          ...style,
        }}
      />
      <path d={edgePath} fill="none" strokeOpacity={0} strokeWidth={18} className="react-flow__edge-interaction" />
    </>
  );
}

export default memo(HairlineEdge);
