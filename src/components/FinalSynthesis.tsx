import React from 'react';
import { Copy, Check, FileText, Bookmark } from 'lucide-react';
import type { Citation } from '../types/events';
import { GlassCard } from './GlassCard';

interface FinalSynthesisProps {
  summary: string;
  citations?: Citation[];
}

export function FinalSynthesis({ summary, citations }: FinalSynthesisProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    const citeBlock =
      citations && citations.length > 0
        ? '\n\n' +
          citations
            .map((c) => `[${c.ref_id}] ${c.title} — ${c.source}, p.${c.page}`)
            .join('\n')
        : '';
    void navigator.clipboard.writeText(summary + citeBlock);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4 animate-fade-in-up-lg">
      <div className="flex items-center gap-2 text-indigo-400 font-medium">
        <Bookmark className="w-5 h-5 fill-current" />
        <span className="uppercase tracking-[0.2em] text-xs">Final result</span>
      </div>

      <GlassCard className="relative p-8 overflow-hidden border-indigo-500/25 bg-indigo-500/[0.07] shadow-lg shadow-indigo-950/40 ring-1 ring-indigo-500/10">
        <div className="absolute top-0 right-0 p-4">
          <button
            type="button"
            onClick={handleCopy}
            className="p-2 rounded-lg glass-button text-slate-100 flex items-center gap-2 text-xs"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="prose prose-invert max-w-none pr-12">
          <h2 className="text-2xl font-semibold mb-4 text-slate-50">Research summary</h2>
          <div className="text-slate-200 text-lg leading-relaxed whitespace-pre-wrap">{summary}</div>
        </div>

        {citations && citations.length > 0 && (
          <div className="mt-8 pt-8 border-t border-white/10">
            <h4 className="text-xs uppercase font-bold text-slate-500 tracking-widest mb-4 flex items-center gap-2">
              <FileText className="w-3 h-3" /> Citations
            </h4>
            <ul className="space-y-2">
              {citations.map((c) => (
                <li
                  key={c.ref_id}
                  className="text-sm text-slate-400 flex flex-wrap gap-x-2 gap-y-0.5 border-l-2 border-indigo-500/30 pl-3"
                >
                  <span className="text-indigo-400/90 font-mono text-xs">{c.ref_id}</span>
                  <span className="text-slate-300">{c.title}</span>
                  <span className="text-slate-500">
                    — {c.source}, p.{c.page}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
