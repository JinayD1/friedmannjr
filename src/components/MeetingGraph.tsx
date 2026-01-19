"use client";

import { useMemo, useState, useRef, useCallback } from "react";
import {
  GraphData,
  GraphNode,
  Recommendation,
  Plan,
  MeetingGraphData,
  RecommendationGraphData,
} from "@/types";

interface MeetingGraphProps {
  graphData: GraphData;
  plans: Record<string, Plan>;
  onRecommendationClick: (recommendation: Recommendation, plan: Plan) => void;
  onMeetingClick: (planId: string) => void;
}

/**
 * Meeting History Graph Component
 *
 * Visualizes advisor-client interactions as a 2D network graph:
 * - Center: Client node (large, prominent)
 * - First ring: Meeting nodes arranged radially
 * - Second ring: Recommendation nodes connected to their meetings
 *
 * Architecture Decision: Uses pure SVG for rendering to avoid heavy
 * dependencies. The layout is computed using simple radial positioning.
 * This keeps the bundle small and renders cleanly at any resolution.
 *
 * Interaction: Clicking nodes triggers navigation to the relevant
 * plan overview or opens the explainability panel for recommendations.
 * Pan and zoom supported via mouse drag and scroll wheel.
 */
export default function MeetingGraph({
  graphData,
  plans,
  onRecommendationClick,
  onMeetingClick,
}: MeetingGraphProps) {
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  // Pan and zoom state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);

  // Canvas dimensions
  const width = 800;
  const height = 600;
  const centerX = width / 2;
  const centerY = height / 2;

  // Radii for different node layers
  const meetingRadius = 180;
  const recommendationRadius = 320;

  // Compute positions for all nodes
  const positionedNodes = useMemo(() => {
    const clientNode = graphData.nodes.find((n) => n.type === "client");
    const meetingNodes = graphData.nodes.filter((n) => n.type === "meeting");
    const recommendationNodes = graphData.nodes.filter((n) => n.type === "recommendation");

    const positioned: Record<string, { x: number; y: number; node: GraphNode }> = {};

    // Position client at center
    if (clientNode) {
      positioned[clientNode.id] = { x: centerX, y: centerY, node: clientNode };
    }

    // Position meetings in a circle around the client
    meetingNodes.forEach((node, index) => {
      const angle = (2 * Math.PI * index) / meetingNodes.length - Math.PI / 2;
      positioned[node.id] = {
        x: centerX + meetingRadius * Math.cos(angle),
        y: centerY + meetingRadius * Math.sin(angle),
        node,
      };
    });

    // Position recommendations around their parent meetings
    meetingNodes.forEach((meeting) => {
      const meetingPos = positioned[meeting.id];
      const childRecs = recommendationNodes.filter((rec) => {
        const recData = rec.data as RecommendationGraphData;
        return recData.meetingId === (meeting.data as MeetingGraphData).meetingId;
      });

      if (childRecs.length === 0) return;

      // Calculate the angle from center to meeting
      const meetingAngle = Math.atan2(
        meetingPos.y - centerY,
        meetingPos.x - centerX
      );

      // Spread recommendations in an arc around the meeting
      const arcSpread = Math.PI / 3; // 60 degrees total spread
      const startAngle = meetingAngle - arcSpread / 2;

      childRecs.forEach((rec, index) => {
        const angleOffset = childRecs.length > 1
          ? (arcSpread * index) / (childRecs.length - 1)
          : arcSpread / 2;
        const angle = startAngle + angleOffset;

        positioned[rec.id] = {
          x: centerX + recommendationRadius * Math.cos(angle),
          y: centerY + recommendationRadius * Math.sin(angle),
          node: rec,
        };
      });
    });

    return positioned;
  }, [graphData, centerX, centerY]);

  // Handle mouse wheel for zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom((prev) => Math.min(Math.max(prev * delta, 0.3), 3));
  }, []);

  // Handle mouse down for pan start
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Only start panning if not clicking on a node
    if ((e.target as SVGElement).tagName === "svg" || (e.target as SVGElement).tagName === "line") {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  }, [pan]);

  // Handle mouse move for panning
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isPanning) return;
    setPan({
      x: e.clientX - panStart.x,
      y: e.clientY - panStart.y,
    });
  }, [isPanning, panStart]);

  // Handle mouse up to stop panning
  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  // Handle mouse leave to stop panning
  const handleMouseLeave = useCallback(() => {
    setIsPanning(false);
  }, []);

  // Reset view to default
  const handleResetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  // Handle node clicks
  const handleNodeClick = (node: GraphNode) => {
    setSelectedNode(node.id);

    if (node.type === "meeting") {
      const meetingData = node.data as MeetingGraphData;
      onMeetingClick(meetingData.planId);
    } else if (node.type === "recommendation") {
      const recData = node.data as RecommendationGraphData;
      const plan = plans[recData.planId];
      if (plan) {
        const recommendation = plan.recommendations.find(
          (r) => r.id === recData.recommendationId
        );
        if (recommendation) {
          onRecommendationClick(recommendation, plan);
        }
      }
    }
  };

  // Get node styling based on type
  const getNodeStyle = (node: GraphNode) => {
    const isHovered = hoveredNode === node.id;
    const isSelected = selectedNode === node.id;

    const baseStyles = {
      client: {
        fill: "#1d4ed8",
        stroke: "#1e40af",
        radius: 45,
        textColor: "#ffffff",
      },
      meeting: {
        fill: isHovered || isSelected ? "#3b82f6" : "#60a5fa",
        stroke: "#2563eb",
        radius: 35,
        textColor: "#ffffff",
      },
      recommendation: {
        fill: isHovered || isSelected ? "#10b981" : "#34d399",
        stroke: "#059669",
        radius: 28,
        textColor: "#ffffff",
      },
    };

    return baseStyles[node.type];
  };

  // Render edges
  const renderEdges = () => {
    return graphData.edges.map((edge) => {
      const source = positionedNodes[edge.source];
      const target = positionedNodes[edge.target];
      if (!source || !target) return null;

      const isHighlighted =
        hoveredNode === edge.source || hoveredNode === edge.target;

      return (
        <line
          key={edge.id}
          x1={source.x}
          y1={source.y}
          x2={target.x}
          y2={target.y}
          stroke={isHighlighted ? "#3b82f6" : "#d4d4d4"}
          strokeWidth={isHighlighted ? 2 : 1}
          strokeDasharray={edge.source.includes("client") ? "none" : "4,2"}
        />
      );
    });
  };

  // Render nodes
  const renderNodes = () => {
    return Object.values(positionedNodes).map(({ x, y, node }) => {
      const style = getNodeStyle(node);
      const isHovered = hoveredNode === node.id;

      return (
        <g
          key={node.id}
          transform={`translate(${x}, ${y})`}
          className="cursor-pointer"
          onMouseEnter={() => setHoveredNode(node.id)}
          onMouseLeave={() => setHoveredNode(null)}
          onClick={() => handleNodeClick(node)}
        >
          {/* Node circle with hover effect */}
          <circle
            r={style.radius}
            fill={style.fill}
            stroke={style.stroke}
            strokeWidth={isHovered ? 3 : 2}
            className="transition-all duration-150"
          />

          {/* Node icon based on type */}
          {node.type === "client" && (
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fill={style.textColor}
              fontSize="24"
            >
              👤
            </text>
          )}

          {node.type === "meeting" && (
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fill={style.textColor}
              fontSize="18"
            >
              📅
            </text>
          )}

          {node.type === "recommendation" && (
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fill={style.textColor}
              fontSize="16"
            >
              💡
            </text>
          )}

          {/* Label below node */}
          <text
            y={style.radius + 16}
            textAnchor="middle"
            fill="#374151"
            fontSize="11"
            fontWeight="500"
            className="pointer-events-none"
          >
            {truncateLabel(node.label, 18)}
          </text>

          {/* Sublabel for additional context */}
          {node.sublabel && (
            <text
              y={style.radius + 30}
              textAnchor="middle"
              fill="#6b7280"
              fontSize="10"
              className="pointer-events-none"
            >
              {node.sublabel}
            </text>
          )}
        </g>
      );
    });
  };

  // Truncate long labels
  const truncateLabel = (label: string, maxLength: number) => {
    if (label.length <= maxLength) return label;
    return label.slice(0, maxLength - 3) + "...";
  };

  if (graphData.nodes.length === 0) {
    return (
      <div className="card p-8 text-center">
        <div className="text-neutral-400 mb-4">
          <svg
            className="w-16 h-16 mx-auto"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l5.447 2.724A1 1 0 0021 18.382V7.618a1 1 0 00-1.447-.894L15 4m0 13V4m0 0L9 7"
            />
          </svg>
        </div>
        <h3 className="font-medium text-neutral-700 mb-2">No Meeting History</h3>
        <p className="text-sm text-neutral-500">
          Add an advisor plan in the Plan Ingestion tab to populate this graph.
        </p>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      {/* Graph Header */}
      <div className="p-4 border-b border-neutral-200 bg-neutral-50">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h3 className="font-medium text-neutral-900">Meeting History Graph</h3>
            <p className="text-sm text-neutral-500">
              Drag to pan, scroll to zoom. Click nodes to view details.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            {/* Legend */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-full bg-blue-600" />
                <span className="text-neutral-600">Client</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-full bg-blue-400" />
                <span className="text-neutral-600">Meeting</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-full bg-green-400" />
                <span className="text-neutral-600">Recommendation</span>
              </div>
            </div>
            {/* Zoom controls */}
            <div className="flex items-center gap-1 border-l border-neutral-300 pl-3">
              <button
                onClick={() => setZoom((z) => Math.min(z * 1.2, 3))}
                className="w-7 h-7 flex items-center justify-center rounded hover:bg-neutral-200 text-neutral-600"
                title="Zoom in"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v12m6-6H6" />
                </svg>
              </button>
              <span className="text-neutral-500 w-12 text-center">{Math.round(zoom * 100)}%</span>
              <button
                onClick={() => setZoom((z) => Math.max(z * 0.8, 0.3))}
                className="w-7 h-7 flex items-center justify-center rounded hover:bg-neutral-200 text-neutral-600"
                title="Zoom out"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 12H6" />
                </svg>
              </button>
              <button
                onClick={handleResetView}
                className="ml-1 px-2 h-7 flex items-center justify-center rounded hover:bg-neutral-200 text-neutral-600"
                title="Reset view"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* SVG Graph */}
      <div
        className="p-4 bg-white flex justify-center overflow-hidden"
        style={{ cursor: isPanning ? "grabbing" : "grab" }}
      >
        <svg
          ref={svgRef}
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="max-w-full select-none"
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
        >
          {/* Apply pan and zoom transform */}
          <g transform={`translate(${pan.x + width / 2}, ${pan.y + height / 2}) scale(${zoom}) translate(${-width / 2}, ${-height / 2})`}>
            {/* Render edges first (behind nodes) */}
            <g className="edges">{renderEdges()}</g>

            {/* Render nodes on top */}
            <g className="nodes">{renderNodes()}</g>
          </g>
        </svg>
      </div>

      {/* Hover tooltip */}
      {hoveredNode && positionedNodes[hoveredNode] && (
        <div className="px-4 pb-4">
          <div className="bg-neutral-100 rounded-lg p-3 text-sm">
            <p className="font-medium text-neutral-800">
              {positionedNodes[hoveredNode].node.label}
            </p>
            {positionedNodes[hoveredNode].node.sublabel && (
              <p className="text-neutral-600 mt-1">
                {positionedNodes[hoveredNode].node.sublabel}
              </p>
            )}
            <p className="text-primary-600 mt-2 text-xs">Click to view details</p>
          </div>
        </div>
      )}
    </div>
  );
}
