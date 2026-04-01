# Agent Run Panel (mock)

Standalone React UI that replays a **timed mock event stream** for a multi-agent research run: task spawn, tools, partial outputs, retries, coordinator cancellation, and a final synthesized result.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## Switch fixtures

The mock stream is driven by JSON fixtures:

- Success (full narrative): [`src/mock/fixtures/run_success.json`](src/mock/fixtures/run_success.json)
- Error (partial run + `run_error`): [`src/mock/fixtures/run_error.json`](src/mock/fixtures/run_error.json)

In the UI, use **Success fixture** or **Error fixture**. The app imports these files directly; to try edits, change the JSON and save (hot reload).

Replay timing (compressed deltas between `timestamp` fields) lives in [`src/mock/replayFixture.ts`](src/mock/replayFixture.ts); [`src/hooks/useEventStream.ts`](src/hooks/useEventStream.ts) schedules events with cleanup on reset/unmount.

To add another scenario, duplicate a fixture, keep the [`src/types/events.ts`](src/types/events.ts) shapes, import it in [`src/components/AgentRunPanel.tsx`](src/components/AgentRunPanel.tsx), and wire a third button if needed.

## Stack

- React (hooks) + TypeScript + Vite  
- Tailwind CSS v4  
- No shadcn/MUI/Ant/Radix **component libraries** (only app-local components)  
- Lucide for icons; motion is plain CSS keyframes + Tailwind utilities in [`src/index.css`](src/index.css) (`animate-fade-in`, `animate-fade-in-up`, etc.)

## Product / UX decisions

See [`DECISIONS.md`](DECISIONS.md) for the five intentionally ambiguous areas (thoughts, parallel layout, partials, cancellation UX, dependencies).

## Known gaps (with more time)

- **Accessibility:** focus rings, broader `aria-live` coverage for streaming task/tool lines, and keyboard disclosure for task panels (header uses `aria-live="polite"` for status/query).  
- **Persistence:** no save/share of a run; everything is in-memory.  
- **Backpressure:** fixtures are finite; a real SSE/WebSocket client would need reconnect and ordering guarantees.  
- **Testing:** add reducer tests for `applyRunEvent` and a smoke test that replays fixtures without throwing.  
- **Citation links:** citations are structured but not hyperlinked to real URLs.

## Acknowledgements & tooling disclosure

**AI assistance:** Parts of this codebase and docs were written or refactored with **AI coding tools** (e.g. Cursor). The author reviewed outputs and owns product decisions documented in [`DECISIONS.md`](DECISIONS.md).

## Scripts

| Command        | Purpose        |
| -------------- | -------------- |
| `npm run dev`  | Dev server     |
| `npm run build`| Typecheck + production bundle |
| `npm run preview` | Preview production build |
| `npm run lint` | ESLint         |
