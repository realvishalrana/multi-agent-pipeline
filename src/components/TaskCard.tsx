import React from 'react';
import {
  CheckCircle2,
  CircleDashed,
  AlertCircle,
  SkipForward,
  Code,
  Lightbulb,
  ChevronDown,
  ChevronRight,
  Bot,
  GitBranch,
  ListOrdered,
} from 'lucide-react';
import type { TaskEntity, ThoughtEntry, ToolTrailEntry } from '../run/applyRunEvent';
import { GlassCard } from './GlassCard';

interface TaskCardProps {
  task: TaskEntity;
  isParallel?: boolean;
  thoughtsForTask: ThoughtEntry[];
}

export function TaskCard({ task, isParallel, thoughtsForTask }: TaskCardProps) {
  const [isExpanded, setIsExpanded] = React.useState(true);

  const isCancelledSufficient =
    task.status === 'cancelled' &&
    task.statusHistory.some((h) => h.status === 'cancelled' && h.reason === 'sufficient_data');

  const hadFailureThenRecovery =
    task.status === 'complete' && task.statusHistory.some((h) => h.status === 'failed');

  const getStatusIcon = () => {
    if (isCancelledSufficient) {
      return <SkipForward className="w-5 h-5 text-teal-400" />;
    }
    switch (task.status) {
      case 'running':
        return <CircleDashed className="w-5 h-5 text-indigo-400 animate-spin" />;
      case 'complete':
        return <CheckCircle2 className="w-5 h-5 text-emerald-400" />;
      case 'failed':
        return <AlertCircle className="w-5 h-5 text-rose-400" />;
      case 'cancelled':
        return <SkipForward className="w-5 h-5 text-slate-400" />;
      default:
        return <CircleDashed className="w-5 h-5 text-slate-500" />;
    }
  };

  const getStatusLabel = () => {
    if (isCancelledSufficient) return 'Stopped early — enough data elsewhere';
    if (task.status === 'cancelled' && !isCancelledSufficient) return 'Cancelled';
    if (task.status === 'failed') return 'Failed';
    if (task.status === 'complete' && hadFailureThenRecovery) return 'Complete (after retry)';
    if (task.status === 'complete') return 'Complete';
    if (task.status === 'running') return 'Running';
    return task.status;
  };

  const lastTransition = task.statusHistory[task.statusHistory.length - 1];

  return (
    <div className={`relative animate-fade-in-up ${isParallel ? 'ml-6 md:ml-8' : ''}`}>
      {isParallel && (
        <div
          className="absolute left-[-1.25rem] md:left-[-1.75rem] top-2 bottom-2 w-px bg-gradient-to-b from-indigo-500/40 via-indigo-500/20 to-transparent rounded-full"
          aria-hidden
        />
      )}

      <GlassCard
        className={`mb-3 overflow-hidden group ${
          task.status === 'running' ? 'border-indigo-500/30 ring-1 ring-indigo-500/15' : ''
        }`}
        variant={isCancelledSufficient ? 'accent' : 'light'}
      >
        <div
          className="p-4 flex items-start justify-between gap-3 cursor-pointer"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-start gap-3 min-w-0">
            {getStatusIcon()}
            <div className="min-w-0">
              <h3 className="font-semibold text-slate-100 leading-snug">{task.label}</h3>
              <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <Bot className="w-3 h-3 shrink-0" />
                  {task.agent}
                </span>
                <span className="text-slate-600">·</span>
                <span
                  className={
                    isCancelledSufficient
                      ? 'text-teal-400/90 font-medium'
                      : task.status === 'failed'
                        ? 'text-rose-400'
                        : 'text-slate-400'
                  }
                >
                  {getStatusLabel()}
                </span>
              </p>
              {task.dependsOn.length > 0 && (
                <p className="text-[11px] text-slate-500 mt-2 flex items-start gap-1.5">
                  <GitBranch className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-600" />
                  <span>
                    After: {task.dependsOn.join(', ')}
                  </span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isCancelledSufficient && lastTransition?.message && (
              <span className="hidden sm:inline text-[10px] text-teal-400/80 max-w-[14rem] text-right leading-snug">
                {lastTransition.message}
              </span>
            )}
            <button
              type="button"
              className="text-slate-500 group-hover:text-slate-300 transition-colors p-1"
              aria-expanded={isExpanded}
            >
              {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div
          className={`grid transition-[grid-template-rows] duration-300 ease-out ${
            isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="px-4 pb-4 border-t border-white/5">
              <div className="space-y-4 pt-3">
                {thoughtsForTask.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[10px] uppercase tracking-widest text-amber-500/80 font-semibold flex items-center gap-1.5">
                      <Lightbulb className="w-3 h-3" />
                      Agent thought
                    </div>
                    {thoughtsForTask.map((th, i) => (
                      <p
                        key={`${th.at}-${i}`}
                        className="text-sm text-slate-400 italic border-l-2 border-amber-500/30 pl-3"
                      >
                        {th.thought}
                      </p>
                    ))}
                  </div>
                )}

                {task.toolTrail.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[10px] uppercase tracking-widest text-indigo-400/80 font-semibold flex items-center gap-1.5">
                      <Code className="w-3 h-3" />
                      Tools
                    </div>
                    <div className="space-y-2">
                      {task.toolTrail.map((entry, idx) => (
                        <ToolRow key={`${entry.tool}-${entry.at}-${idx}`} entry={entry} />
                      ))}
                    </div>
                  </div>
                )}

                {task.partialOutputs.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[10px] uppercase tracking-widest text-emerald-400/70 font-semibold flex items-center gap-1.5">
                      <ListOrdered className="w-3 h-3" />
                      Output
                    </div>
                    {task.partialOutputs.map((po, idx) => (
                      <div
                        key={`${po.at}-${idx}`}
                        className={`rounded-lg px-3 py-2 text-sm ${
                          po.is_final
                            ? 'bg-emerald-500/10 border border-emerald-500/20 text-slate-200'
                            : 'bg-white/[0.03] border border-white/5 text-slate-400'
                        }`}
                      >
                        <div className="flex justify-between gap-2 text-[10px] uppercase tracking-tight text-slate-500 mb-1">
                          <span>{po.is_final ? 'Final' : 'Intermediate'}</span>
                          {po.quality_score != null && (
                            <span className="text-emerald-400/90 tabular-nums">
                              q={po.quality_score.toFixed(2)}
                            </span>
                          )}
                        </div>
                        <p className="leading-relaxed whitespace-pre-wrap">{po.content}</p>
                      </div>
                    ))}
                  </div>
                )}

                {task.statusHistory.length > 1 && (
                  <div className="text-[11px] text-slate-500 space-y-1">
                    <span className="uppercase tracking-wider text-slate-600">Status log</span>
                    <ul className="font-mono space-y-0.5">
                      {task.statusHistory.map((h, i) => (
                        <li key={`${h.at}-${i}`}>
                          {h.status}
                          {h.error ? ` — ${h.error}` : ''}
                          {h.reason ? ` [${h.reason}]` : ''}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}

function ToolRow({ entry }: { entry: ToolTrailEntry }) {
  if (entry.kind === 'call') {
    return (
      <div className="rounded-lg bg-black/30 border border-white/5 p-2.5 text-xs">
        <div className="text-indigo-400 font-medium mb-1">→ {entry.tool}</div>
        <pre className="text-[11px] text-slate-400 whitespace-pre-wrap font-mono leading-relaxed">
          {entry.input_summary}
        </pre>
      </div>
    );
  }
  return (
    <div className="rounded-lg bg-slate-900/50 border border-white/5 p-2.5 text-xs text-slate-300">
      <div className="text-emerald-400/90 font-medium mb-1">← {entry.tool}</div>
      <p className="leading-relaxed">{entry.output_summary}</p>
    </div>
  );
}
