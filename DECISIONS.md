# Product decisions (under-specified requirements)

## 1. Agent thoughts — visibility

**Decision:** Show coordinator thoughts in a dedicated “Coordinator” block above the task list (after the final summary when the run has completed). Per-task `agent_thought` events appear inside that task’s expanded panel under an “Agent thought” heading. System-level thoughts (`task_id: null`) are merged into the coordinator block so `task_id: null` is exercised in fixtures without orphan UI.

**Why:** The primary user here is someone judging *trust* in the final answer, not debugging internals. Surfacing the planner’s intent at a glance builds confidence without turning the panel into a raw log. Keeping task-scoped thoughts inline preserves traceability when a user expands a specific step.

**What would change this:** If the product were positioned as a developer console, we would default thoughts to a collapsible global “Debug” drawer, gate them behind a toggle, or ship a “verbose” URL flag so analysts stay clean by default.

---

## 2. Parallel task layout in a vertical list

**Decision:** Consecutive tasks that share the same non-null `parallel_group` are wrapped in a labeled section (“Parallel · {groupId}”). On `sm+` breakpoints the group uses a responsive **grid** (2 columns on small, 3 on large) so three simultaneous peers read as parallel columns; sequential tasks stay full-width. Spawn timestamps for peers in the success fixture are identical to reflect “simultaneous” spawn.

**Why:** A strict timeline is still readable top-to-bottom; the wrapper plus grid signals *concurrency* without implying strict interleaving order inside the group. Sequential `t_001` stays ungrouped above the parallel block.

**What would change this:** If user research showed confusion about ordering, we could add intra-group timestamps on each card or a compact horizontal sub-row for the group on large screens only.

---

## 3. Partial outputs (`is_final: false`)

**Decision:** Append every partial to the task’s “Output” list. Intermediates use muted styling; finals use stronger contrast and show `quality_score` when present. Nothing is discarded when the final arrives.

**Why:** Streaming intermediates mirror how the user *experiences* the run in real time and justify the eventual summary. Collapsing to a single line would save space but would break the “watch it unfold” requirement.

**What would change this:** For very chatty tasks, we could collapse intermediates into a “N intermediate updates” disclosure after the run completes, while keeping them expanded during streaming.

---

## 4. Cancelled with `reason: "sufficient_data"`

**Decision:** Treat as a **positive early-stop**: label “Stopped early — enough data elsewhere”, teal-forward icon (`SkipForward`), no red/error styling. Show the server `message` as supporting text when present.

**Why:** The spec explicitly says this is not a failure. Visually aligning it with errors would undermine trust. “Skipped” or “pruned” metaphors match coordinator intent.

**What would change this:** If compliance required an immutable audit trail, we might add a neutral “Cancelled (policy)” variant keyed off a different `reason` value while keeping `sufficient_data` visually reassuring.

---

## 5. Task dependencies (`depends_on`) vs incomplete upstream tasks

**Decision:** Render tasks in strict spawn order. For each task, show a single line “After: t_001, t_002, …” listing `depends_on` so ordering is never contradictory. Do **not** show a warning when a listed dependency was cancelled (e.g. `t_004`): the synthesis task’s `depends_on` omits `t_004` by design, and the coordinator’s cancellation copy explains peer coverage.

**Why:** The UI must not contradict DAG semantics; a short textual hint is enough without a graph. Drawing attention to “missing” cancelled peers would falsely imply failure when the coordinator already rationalized the stop.

**What would change this:** If we integrated real backend dependency resolution, we could replace the static string with resolved labels (“After: Apple fetch, Microsoft fetch, …”) or edge-state icons when a dependency genuinely failed (not `sufficient_data`).
