import type {
  WorkflowGraph,
  WorkflowNode,
  WorkflowEdge,
  WaitConfig,
  ConditionConfig,
} from './types';

export class WorkflowGraphError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = 'WorkflowGraphError';
  }
}

/**
 * Normalizes a workflow graph for consistent execution:
 *  - Injects a TRIGGER node if declared as root `trigger: { ... }`
 *  - Normalizes `config` into specific node configs (`actionConfig`, `waitConfig`, `conditionConfig`)
 */
export function normalizeWorkflowGraph(rawGraph: WorkflowGraph): WorkflowGraph {
  const nodes = [...(rawGraph.nodes || [])];
  const hasTrigger = nodes.some((n) => n.type === 'TRIGGER');

  if (!hasTrigger && rawGraph.trigger) {
    nodes.unshift({
      id: 'TRIGGER',
      name: 'Trigger',
      type: 'TRIGGER',
      triggerType: rawGraph.trigger.type,
      triggerConfig: rawGraph.trigger.filters || rawGraph.trigger.config || {},
    });
  }

  const normalizedNodes = nodes.map((node) => {
    const rawConfig = (node as { config?: Record<string, unknown> }).config;
    if (!rawConfig) return node;

    if (node.type === 'ACTION' && !node.actionConfig) {
      return { ...node, actionConfig: rawConfig };
    }
    if (node.type === 'WAIT' && !node.waitConfig) {
      return { ...node, waitConfig: rawConfig as unknown as WaitConfig };
    }
    if (node.type === 'CONDITION' && !node.conditionConfig) {
      return { ...node, conditionConfig: rawConfig as unknown as ConditionConfig };
    }
    return node;
  });

  return {
    ...rawGraph,
    nodes: normalizedNodes,
  };
}

/**
 * Validates a workflow graph:
 *  1. Must contain at least one TRIGGER node.
 *  2. Node IDs must be unique.
 *  3. Edge source and target must point to existing nodes.
 *  4. Must be acyclic (DAG).
 */
export function validateWorkflowGraph(rawGraph: WorkflowGraph): {
  valid: boolean;
  errors: string[];
} {
  const graph = normalizeWorkflowGraph(rawGraph);
  const errors: string[] = [];

  if (!graph.nodes || !Array.isArray(graph.nodes)) {
    return { valid: false, errors: ['Graph must contain a nodes array'] };
  }

  const nodeMap = new Map<string, WorkflowNode>();
  let triggerCount = 0;

  for (const node of graph.nodes) {
    if (!node.id) {
      errors.push('All nodes must have an id');
      continue;
    }
    if (nodeMap.has(node.id)) {
      errors.push(`Duplicate node id: ${node.id}`);
    }
    nodeMap.set(node.id, node);

    if (node.type === 'TRIGGER') {
      triggerCount++;
    }
  }

  if (triggerCount === 0) {
    errors.push('Workflow graph must contain at least one TRIGGER node');
  } else if (triggerCount > 1) {
    errors.push('Workflow graph currently supports only a single TRIGGER node');
  }

  const edges = graph.edges || [];
  for (const edge of edges) {
    if (!nodeMap.has(edge.source)) {
      errors.push(`Edge references non-existent source node: ${edge.source}`);
    }
    if (!nodeMap.has(edge.target)) {
      errors.push(`Edge references non-existent target node: ${edge.target}`);
    }
  }

  // Cycle detection via Kahn's algorithm (topological sort)
  if (errors.length === 0) {
    const inDegree = new Map<string, number>();
    const adjacency = new Map<string, string[]>();

    for (const node of graph.nodes) {
      inDegree.set(node.id, 0);
      adjacency.set(node.id, []);
    }

    for (const edge of edges) {
      inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
      adjacency.get(edge.source)?.push(edge.target);
    }

    const queue: string[] = [];
    for (const [nodeId, deg] of inDegree.entries()) {
      if (deg === 0) queue.push(nodeId);
    }

    let visitedCount = 0;
    while (queue.length > 0) {
      const current = queue.shift()!;
      visitedCount++;

      const neighbors = adjacency.get(current) || [];
      for (const neighbor of neighbors) {
        const newDeg = (inDegree.get(neighbor) ?? 1) - 1;
        inDegree.set(neighbor, newDeg);
        if (newDeg === 0) {
          queue.push(neighbor);
        }
      }
    }

    if (visitedCount !== graph.nodes.length) {
      errors.push('Workflow contains a cycle; workflows must be a Directed Acyclic Graph (DAG)');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Finds the trigger node of a graph.
 */
export function getTriggerNode(rawGraph: WorkflowGraph): WorkflowNode | null {
  const graph = normalizeWorkflowGraph(rawGraph);
  return graph.nodes.find((n) => n.type === 'TRIGGER') ?? null;
}

/**
 * Returns outgoing edges from a given node, optionally matching a sourceHandle
 * ('TRUE', 'FALSE', 'DEFAULT').
 */
export function getOutgoingEdges(
  graph: WorkflowGraph,
  sourceNodeId: string,
  sourceHandle?: string,
): WorkflowEdge[] {
  return (graph.edges || []).filter((e) => {
    if (e.source !== sourceNodeId) return false;
    if (sourceHandle && sourceHandle !== 'DEFAULT') {
      return e.sourceHandle?.toUpperCase() === sourceHandle.toUpperCase();
    }
    if (sourceHandle === 'DEFAULT' && e.sourceHandle && e.sourceHandle !== 'DEFAULT') {
      return false;
    }
    return true;
  });
}

/**
 * Resolves the next target node(s) given a current node and an optional branch key.
 */
export function getNextNodes(
  graph: WorkflowGraph,
  currentNodeId: string,
  branchKey: string = 'DEFAULT',
): WorkflowNode[] {
  const outgoing = getOutgoingEdges(graph, currentNodeId, branchKey);
  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));

  return outgoing.map((e) => nodeMap.get(e.target)).filter((n): n is WorkflowNode => !!n);
}
