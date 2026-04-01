import type { Citation, RunEvent } from '../types/events';

export interface StatusTransition {
  status: string;
  at: number;
  error?: string | null;
  message?: string | null;
  reason?: string | null;
}

export interface ToolTrailEntry {
  kind: 'call' | 'result';
  tool: string;
  input_summary?: string;
  output_summary?: string;
  at: number;
}

export interface PartialOutEntry {
  content: string;
  is_final: boolean;
  quality_score: number | null;
  at: number;
}

export interface TaskEntity {
  id: string;
  label: string;
  agent: string;
  spawnedBy: string;
  parallelGroup: string | null;
  dependsOn: string[];
  status: 'running' | 'complete' | 'failed' | 'cancelled';
  statusHistory: StatusTransition[];
  toolTrail: ToolTrailEntry[];
  partialOutputs: PartialOutEntry[];
}

export interface ThoughtEntry {
  taskId: string | null;
  thought: string;
  at: number;
}

export interface AgentRunState {
  phase: 'idle' | 'running' | 'complete' | 'error';
  runId: string | null;
  query: string;
  startTimeMs: number | null;
  endTimeMs: number | null;
  orderedTaskIds: string[];
  tasksById: Record<string, TaskEntity>;
  thoughts: ThoughtEntry[];
  finalOutput: { summary: string; citations: Citation[] } | null;
  runError: string | null;
  runDurationMs: number | null;
  reportedTaskCount: number | null;
}

export const initialAgentRunState: AgentRunState = {
  phase: 'idle',
  runId: null,
  query: '',
  startTimeMs: null,
  endTimeMs: null,
  orderedTaskIds: [],
  tasksById: {},
  thoughts: [],
  finalOutput: null,
  runError: null,
  runDurationMs: null,
  reportedTaskCount: null,
};

function upsertTask(
  state: AgentRunState,
  id: string,
  fn: (t: TaskEntity) => TaskEntity
): AgentRunState {
  const t = state.tasksById[id];
  if (!t) return state;
  return {
    ...state,
    tasksById: { ...state.tasksById, [id]: fn(t) },
  };
}

export function applyRunEvent(state: AgentRunState, event: RunEvent): AgentRunState {
  switch (event.type) {
    case 'run_started':
      return {
        ...initialAgentRunState,
        phase: 'running',
        runId: event.run_id,
        query: event.query,
        startTimeMs: event.timestamp,
      };

    case 'agent_thought':
      return {
        ...state,
        thoughts: [
          ...state.thoughts,
          { taskId: event.task_id, thought: event.thought, at: event.timestamp },
        ],
      };

    case 'task_spawned': {
      if (state.tasksById[event.task_id]) return state;
      const task: TaskEntity = {
        id: event.task_id,
        label: event.label,
        agent: event.agent,
        spawnedBy: event.spawned_by,
        parallelGroup: event.parallel_group,
        dependsOn: event.depends_on ?? [],
        status: 'running',
        statusHistory: [{ status: 'running', at: event.timestamp }],
        toolTrail: [],
        partialOutputs: [],
      };
      return {
        ...state,
        orderedTaskIds: [...state.orderedTaskIds, event.task_id],
        tasksById: { ...state.tasksById, [event.task_id]: task },
      };
    }

    case 'tool_call':
      return upsertTask(state, event.task_id, (t) => ({
        ...t,
        toolTrail: [
          ...t.toolTrail,
          {
            kind: 'call',
            tool: event.tool,
            input_summary: event.input_summary,
            at: event.timestamp,
          },
        ],
      }));

    case 'tool_result':
      return upsertTask(state, event.task_id, (t) => ({
        ...t,
        toolTrail: [
          ...t.toolTrail,
          {
            kind: 'result',
            tool: event.tool,
            output_summary: event.output_summary,
            at: event.timestamp,
          },
        ],
      }));

    case 'partial_output':
      return upsertTask(state, event.task_id, (t) => ({
        ...t,
        partialOutputs: [
          ...t.partialOutputs,
          {
            content: event.content,
            is_final: event.is_final,
            quality_score: event.quality_score,
            at: event.timestamp,
          },
        ],
      }));

    case 'task_update': {
      const { task_id, status, error, reason, message, timestamp } = event;
      return upsertTask(state, task_id, (t) => {
        let nextStatus = t.status;
        if (status === 'complete') nextStatus = 'complete';
        else if (status === 'failed') nextStatus = 'failed';
        else if (status === 'cancelled') nextStatus = 'cancelled';
        else if (status === 'running') nextStatus = 'running';

        return {
          ...t,
          status: nextStatus,
          statusHistory: [
            ...t.statusHistory,
            {
              status,
              at: timestamp,
              error,
              message,
              reason,
            },
          ],
        };
      });
    }

    case 'run_complete':
      return {
        ...state,
        phase: 'complete',
        endTimeMs: event.timestamp,
        runDurationMs: event.duration_ms,
        reportedTaskCount: event.task_count,
        finalOutput: event.output,
      };

    case 'run_error':
      return {
        ...state,
        phase: 'error',
        endTimeMs: event.timestamp,
        runError: event.message,
      };

    default:
      return state;
  }
}

export function getTasksInOrder(state: AgentRunState): TaskEntity[] {
  return state.orderedTaskIds.map((id) => state.tasksById[id]).filter(Boolean);
}
