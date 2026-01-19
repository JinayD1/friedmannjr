/**
 * Graph Builder Utility
 *
 * Converts plan data into a graph structure for visualization.
 * Creates nodes for client, meetings, and recommendations with
 * edges connecting them in a hierarchical structure.
 *
 * Architecture Decision: This is a pure function that transforms
 * data structures. It can be called whenever the underlying data
 * changes to regenerate the graph.
 */

import {
  GraphData,
  GraphNode,
  GraphEdge,
  ClientProfile,
  Meeting,
  Plan,
  ClientGraphData,
  MeetingGraphData,
  RecommendationGraphData,
} from "@/types";

/**
 * Build a complete graph from client data, meetings, and plans
 */
export function buildGraphData(
  client: ClientProfile,
  meetings: Meeting[],
  plans: Record<string, Plan>
): GraphData {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];

  // Create client node (center of graph)
  const clientNode: GraphNode = {
    id: `client-${client.id}`,
    type: "client",
    label: client.name,
    sublabel: `Age ${client.age}, ${client.province}`,
    data: {
      clientId: client.id,
      name: client.name,
    } as ClientGraphData,
  };
  nodes.push(clientNode);

  // Create meeting nodes and connect to client
  meetings.forEach((meeting) => {
    const plan = plans[meeting.planId];
    if (!plan) return;

    const meetingNode: GraphNode = {
      id: `meeting-${meeting.id}`,
      type: "meeting",
      label: formatMeetingLabel(meeting),
      sublabel: formatMeetingType(meeting.type),
      data: {
        meetingId: meeting.id,
        planId: meeting.planId,
        date: meeting.date,
        type: meeting.type,
      } as MeetingGraphData,
    };
    nodes.push(meetingNode);

    // Edge from client to meeting
    edges.push({
      id: `edge-client-${meeting.id}`,
      source: clientNode.id,
      target: meetingNode.id,
    });

    // Create recommendation nodes and connect to meeting
    plan.recommendations.forEach((rec) => {
      const recNode: GraphNode = {
        id: `rec-${meeting.id}-${rec.id}`,
        type: "recommendation",
        label: truncate(rec.title, 20),
        sublabel: formatCategory(rec.category),
        data: {
          recommendationId: rec.id,
          meetingId: meeting.id,
          planId: meeting.planId,
          category: rec.category,
        } as RecommendationGraphData,
      };
      nodes.push(recNode);

      // Edge from meeting to recommendation
      edges.push({
        id: `edge-${meeting.id}-${rec.id}`,
        source: meetingNode.id,
        target: recNode.id,
      });
    });
  });

  return { nodes, edges };
}

/**
 * Format meeting date for display
 */
function formatMeetingLabel(meeting: Meeting): string {
  const date = new Date(meeting.date);
  const month = date.toLocaleString("en-CA", { month: "short" });
  const year = date.getFullYear();
  return `${month} ${year}`;
}

/**
 * Format meeting type for display
 */
function formatMeetingType(type: Meeting["type"]): string {
  const labels: Record<Meeting["type"], string> = {
    annual_review: "Annual Review",
    mid_year_checkin: "Check-In",
    initial_consultation: "Initial",
    special_review: "Special",
  };
  return labels[type];
}

/**
 * Format recommendation category for display
 */
function formatCategory(category: string): string {
  const labels: Record<string, string> = {
    rrsp: "RRSP",
    tfsa: "TFSA",
    tax_optimization: "Tax",
    income_splitting: "Income Split",
    estate_planning: "Estate",
    retirement: "Retirement",
  };
  return labels[category] || category;
}

/**
 * Truncate string with ellipsis
 */
function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + "...";
}

/**
 * Add a new meeting and its recommendations to an existing graph
 */
export function addMeetingToGraph(
  existingGraph: GraphData,
  clientNodeId: string,
  meeting: Meeting,
  plan: Plan
): GraphData {
  const nodes = [...existingGraph.nodes];
  const edges = [...existingGraph.edges];

  // Create meeting node
  const meetingNode: GraphNode = {
    id: `meeting-${meeting.id}`,
    type: "meeting",
    label: formatMeetingLabel(meeting),
    sublabel: formatMeetingType(meeting.type),
    data: {
      meetingId: meeting.id,
      planId: meeting.planId,
      date: meeting.date,
      type: meeting.type,
    } as MeetingGraphData,
  };
  nodes.push(meetingNode);

  // Edge from client to meeting
  edges.push({
    id: `edge-client-${meeting.id}`,
    source: clientNodeId,
    target: meetingNode.id,
  });

  // Create recommendation nodes
  plan.recommendations.forEach((rec) => {
    const recNode: GraphNode = {
      id: `rec-${meeting.id}-${rec.id}`,
      type: "recommendation",
      label: truncate(rec.title, 20),
      sublabel: formatCategory(rec.category),
      data: {
        recommendationId: rec.id,
        meetingId: meeting.id,
        planId: meeting.planId,
        category: rec.category,
      } as RecommendationGraphData,
    };
    nodes.push(recNode);

    edges.push({
      id: `edge-${meeting.id}-${rec.id}`,
      source: meetingNode.id,
      target: recNode.id,
    });
  });

  return { nodes, edges };
}
