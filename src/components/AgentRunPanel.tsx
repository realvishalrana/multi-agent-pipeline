import { useEffect, useMemo, useState } from 'react';
import { Play, RotateCcw, AlertTriangle, Search, Activity, Clock, Layers } from 'lucide-react';
import { useEventStream } from '../hooks/useEventStream';
import { getTasksInOrder } from '../run/applyRunEvent';
import type { TaskEntity, ThoughtEntry } from '../run/applyRunEvent';
import type { RunEvent } from '../types/events';
import { TaskCard } from './TaskCard';
import { FinalSynthesis } from './FinalSynthesis';
import { GlassCard } from './GlassCard';

import runSuccess from '../mock/fixtures/run_success.json';
import runError from '../mock/fixtures/run_error.json';

const successEvents = runSuccess as RunEvent[];
const errorEvents = runError as RunEvent[];

type Cluster =
  | { kind: 'single'; task: TaskEntity }
  | { kind: 'parallel'; groupId: string; tasks: TaskEntity[] };

function clusterByParallelGroup(tasks: TaskEntity[]): Cluster[] {
  const out: Cluster[] = [];
  let i = 0;
  while (i < tasks.length) {
    const t = tasks[i];
    const gid = t.parallelGroup;
    if (gid) {
      const chunk: TaskEntity[] = [t];
      i += 1;
      while (i < tasks.length && tasks[i].parallelGroup === gid) {
        chunk.push(tasks[i]);
        i += 1;
      }
      out.push({ kind: 'parallel', groupId: gid, tasks: chunk });
    } else {
      out.push({ kind: 'single', task: t });
      i += 1;
    }
  }
  return out;
}

function formatElapsed(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '0:00';
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

function useElapsedTicker(active: boolean, startMs: number | null, freezeMs: number | null) {
  const [liveMs, setLiveMs] = useState(0);
  useEffect(() => {
    if (startMs == null || freezeMs != null || !active) return;
    const update = () => setLiveMs(Math.max(0, Date.now() - startMs));
    const t = window.setTimeout(update, 0);
    const id = window.setInterval(update, 250);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(id);
    };
  }, [active, startMs, freezeMs]);

  if (startMs == null) return 0;
  if (freezeMs != null) return Math.max(0, freezeMs - startMs);
  return liveMs;
}

export function AgentRunPanel() {
  const { state, isStreaming, runStream, reset } = useEventStream();
  const tasks = useMemo(() => getTasksInOrder(state), [state]);
  const clusters = useMemo(() => clusterByParallelGroup(tasks), [tasks]);

  const coordinatorThoughts = useMemo(
    () => state.thoughts.filter((t) => t.taskId === 'coordinator' || t.taskId === null),
    [state.thoughts]
  );

  const thoughtMap = useMemo(() => {
    const m = new Map<string, ThoughtEntry[]>();
    for (const th of state.thoughts) {
      if (th.taskId === null || th.taskId === 'coordinator') continue;
      const k = th.taskId;
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(th);
    }
    return m;
  }, [state.thoughts]);

  const runLabel = useMemo(() => {
    if (state.phase === 'idle') return 'idle';
    if (state.phase === 'running') return 'running';
    if (state.phase === 'complete') return 'complete';
    return 'failed';
  }, [state.phase]);

  const elapsedRunning = state.phase === 'running' || isStreaming;
  const freezeElapsed =
    state.phase === 'complete' || state.phase === 'error' ? state.endTimeMs : null;
  const elapsedMs = useElapsedTicker(
    elapsedRunning && state.startTimeMs != null,
    state.startTimeMs,
    freezeElapsed
  );

  const handleStartSuccess = () => {
    reset();
    runStream(successEvents);
  };

  const handleStartError = () => {
    reset();
    runStream(errorEvents);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-28">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 flex items-center justify-center border border-indigo-400/30">
            <Activity className={`w-6 h-6 text-indigo-400 ${isStreaming ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">Agent run panel</h1>
            <p className="text-xs text-slate-500 uppercase tracking-widest font-medium">
              Mock stream · fixtures
            </p>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            disabled={isStreaming}
            onClick={reset}
            className="p-3 glass-button rounded-xl text-slate-400 hover:text-slate-100 disabled:opacity-30"
            title="Reset"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={isStreaming}
            onClick={handleStartSuccess}
            className="px-5 py-2.5 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl font-semibold shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-2 disabled:bg-slate-700 disabled:text-slate-500 text-sm"
          >
            <Play className="w-4 h-4 fill-current" />
            Success fixture
          </button>
          <button
            type="button"
            disabled={isStreaming}
            onClick={handleStartError}
            className="px-5 py-2.5 bg-rose-500/90 hover:bg-rose-500 text-white rounded-xl font-semibold shadow-lg shadow-rose-900/30 transition-all flex items-center gap-2 disabled:bg-slate-700 disabled:text-slate-500 text-sm"
          >
            <AlertTriangle className="w-4 h-4" />
            Error fixture
          </button>
        </div>
      </div>

      {state.phase === 'idle' ? (
        <GlassCard className="p-12 text-center border-dashed border-2 border-white/5 bg-transparent">
          <Search className="w-16 h-16 text-slate-700 mx-auto mb-6" />
          <h2 className="text-2xl font-semibold text-slate-300 mb-2">No active run</h2>
          <p className="text-slate-500 mb-8 max-w-md mx-auto">
            Start a mock run to watch tasks, tools, retries, and the final synthesis. Two fixtures are
            bundled: success (full narrative) and error (partial run + run_error).
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <button
              type="button"
              onClick={handleStartSuccess}
              className="px-5 py-2 glass-button rounded-lg text-sm text-indigo-300 font-medium"
            >
              Play success
            </button>
            <button
              type="button"
              onClick={handleStartError}
              className="px-5 py-2 glass-button rounded-lg text-sm text-rose-300 font-medium"
            >
              Play error
            </button>
          </div>
        </GlassCard>
      ) : (
        <div className="space-y-6 animate-fade-in">
          <GlassCard
            className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4 bg-slate-900/50"
            aria-live="polite"
          >
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shrink-0">
              <Search className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[10px] text-slate-500 uppercase font-bold mb-0.5 tracking-tight">
                Query
              </div>
              <div className="text-slate-100 font-medium break-words">{state.query}</div>
            </div>
            <div className="flex flex-wrap gap-4 sm:gap-6 sm:border-l sm:border-white/5 sm:pl-6">
              <div>
                <div className="text-[10px] text-slate-500 font-bold tracking-tight">STATUS</div>
                <div
                  className={`text-xs font-bold uppercase tracking-widest ${
                    runLabel === 'running'
                      ? 'text-indigo-400'
                      : runLabel === 'complete'
                        ? 'text-emerald-400'
                        : runLabel === 'failed'
                          ? 'text-rose-400'
                          : 'text-slate-500'
                  }`}
                >
                  {runLabel}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 font-bold tracking-tight flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Elapsed
                </div>
                <div className="text-slate-200 font-mono text-sm tabular-nums">
                  {formatElapsed(elapsedMs)}
                  {state.phase === 'complete' && state.runDurationMs != null && (
                    <span className="text-slate-500 text-xs ml-2">
                      (reported {formatElapsed(state.runDurationMs)})
                    </span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 font-bold tracking-tight">TASKS</div>
                <div className="text-slate-200 tabular-nums">{tasks.length}</div>
              </div>
            </div>
          </GlassCard>

          {state.phase === 'complete' && state.finalOutput && (
            <FinalSynthesis summary={state.finalOutput.summary} citations={state.finalOutput.citations} />
          )}

          {coordinatorThoughts.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                <Layers className="w-4 h-4" /> Coordinator
              </div>
              <GlassCard className="p-4 border-amber-500/15 bg-amber-500/[0.04]">
                <ul className="space-y-2 text-sm text-slate-400 italic">
                  {coordinatorThoughts.map((th, i) => (
                    <li key={`${th.at}-${i}`} className="border-l-2 border-amber-500/25 pl-3">
                      {th.thought}
                    </li>
                  ))}
                </ul>
              </GlassCard>
            </div>
          )}

          <div className="space-y-4">
            <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-widest">
              <Activity className="w-4 h-4" /> Tasks
            </div>

            {clusters.map((c, idx) =>
              c.kind === 'single' ? (
                <TaskCard
                  key={c.task.id}
                  task={c.task}
                  thoughtsForTask={thoughtMap.get(c.task.id) ?? []}
                />
              ) : (
                <div key={`pg-${c.groupId}-${idx}`} className="space-y-2">
                  <div className="text-[11px] text-indigo-400/90 font-semibold uppercase tracking-wider flex items-center gap-2">
                    <span className="inline-block w-2 h-2 rounded-full bg-indigo-400/80" />
                    Parallel · {c.groupId}
                  </div>
                  <div
                    className={
                      c.tasks.length > 1
                        ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'
                        : 'space-y-1'
                    }
                  >
                    {c.tasks.map((t) => (
                      <TaskCard
                        key={t.id}
                        task={t}
                        thoughtsForTask={thoughtMap.get(t.id) ?? []}
                      />
                    ))}
                  </div>
                </div>
              )
            )}
          </div>

          {state.phase === 'error' && state.runError && (
            <GlassCard className="p-6 border-rose-500/25 bg-rose-500/[0.06]">
              <div className="flex items-center gap-3 text-rose-400 mb-3">
                <AlertTriangle className="w-6 h-6 shrink-0" />
                <h3 className="font-bold">Run failed</h3>
              </div>
              <p className="text-slate-300 text-sm leading-relaxed">{state.runError}</p>
            </GlassCard>
          )}

          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-10 max-w-[min(100%,42rem)] w-[calc(100%-2rem)]">
            <GlassCard className="px-4 py-3 flex items-center gap-3 bg-slate-950/90 border-white/10 backdrop-blur-md">
              <Activity
                className={`w-4 h-4 shrink-0 ${isStreaming ? 'text-indigo-400 animate-pulse' : 'text-slate-500'}`}
              />
              <span className="text-sm text-slate-300 flex-1 min-w-0 truncate">
                {isStreaming
                  ? 'Streaming mock events…'
                  : state.phase === 'complete'
                    ? 'Run complete.'
                    : state.phase === 'error'
                      ? 'Run ended with an error.'
                      : 'Idle.'}
              </span>
              <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
                {formatElapsed(elapsedMs)}
              </span>
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  );
}
