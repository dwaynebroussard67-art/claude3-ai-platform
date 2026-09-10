# Debugging Report — What Was Broken and What Was Fixed

A full audit of this repository (build, lint, types, runtime behavior of every API route
and every engine library) was performed on 2026-09-10. Everything below was verified by
actually running the app and calling the endpoints.

---

## Critical bugs (app was broken)

### 1. Build failed: `DATABASE_URL is required` at import time
`src/db/index.ts` threw an error the moment the module was loaded. Next.js evaluates API
route modules during `next build`, so **the project could not even be built** without a
database configured — and the `/api/health` route always returned `ok: false`.

**Fix:** the DB layer is now optional. `db`/`pool` are `null` when `DATABASE_URL` is absent,
and a new in-memory store (`src/lib/memory-store.ts`) mirrors the PostgreSQL schema so every
feature (chat history, evolved solutions, solved problems) keeps working. When
`DATABASE_URL` *is* set, the real PostgreSQL/Drizzle code path is used unchanged.

### 2. Constraint solver always crashed with 500
Two compounding bugs meant **no constraint problem could ever be solved**:

- `ConstraintSolver`'s constructor cloned the problem with
  `JSON.parse(JSON.stringify(problem))`, which **silently strips the `predicate` functions**
  from every constraint. Every `solve()` then failed with
  `TypeError: constraint.predicate is not a function` — even for the documented
  `Constraints.notEquals(...)` examples.
- The UI sent constraints as plain JSON (`{ type, variables, description }`) with no way to
  rebuild predicates server-side, so even a fixed clone couldn't have worked.

**Fix:** the constructor now deep-copies variables/domains while keeping constraint objects
(and their functions) intact. The API route rebuilds real predicates from the JSON-safe
descriptors (`global` → allDifferent, `binary` → notEquals, plus new `nqueens` and `sum`
types), with a clear 400 for unknown types.

### 3. The example problems weren't what they claimed to be
- "4x4 Sudoku" had 8 cells, 2 rows and 1 column constraint — not a Sudoku.
- "4-Queens" only enforced distinct rows — **no diagonal-attack constraints at all**.
- "Graph coloring" declared 5 nodes in the examples file but the UI used a different,
  incomplete 4-node graph.

**Fix:** `src/lib/examples.ts` now contains a real 16-cell 4x4 Sudoku (rows + columns +
2x2 boxes), a real 4-Queens (distinct rows + a new `queensNoAttack` diagonal constraint),
and the full 5-node graph. The UI uses these examples directly. Verified solutions:
Sudoku solved in 59 backtracks / 34 ms; 4-Queens in 41 backtracks / 5 ms; graph coloring
in 6 backtracks / 1 ms.

### 4. Claude chat could never work: retired model + fragile key handling
- The hardcoded model `claude-3-5-sonnet-20241022` was **retired by Anthropic on
  2025-10-28** — every chat request would have failed with an error.
- The Anthropic client was constructed at module scope with `apiKey: ''`, and `temperature`
  was always sent even though current models no longer accept it.

**Fix:** model is configurable via `CLAUDE_MODEL` (default `claude-sonnet-4-6`), the client
is created lazily after the API-key check, `temperature` is no longer sent, and upstream
errors (401/404/429) are mapped to helpful client-facing messages. The SDK was bumped
`0.107.0` → `0.124.0`.

### 5. Neuro-symbolic AND rule could blow up (OOM) and rules mis-parsed keys
The forward-chaining AND rule derived conjunctions *of conjunctions*
(`is_raining_and_is_cold_and_is_raining_and_...`), growing the knowledge base
combinatorially until the process ran out of memory. The transitivity/negation regexes
were also unanchored, so compound keys were mis-parsed.

**Fix:** AND derivation only combines atomic facts (keys without `_and_`), and the
transitivity/negation regexes are anchored and skip conjunction keys. Forward chaining now
reaches a fixpoint quickly (verified with a mixed knowledge base).

---

## Medium bugs

### 6. PWA was broken — manifest icons didn't exist
`manifest.json` referenced `/icon-192.png` and `/icon-512.png`, but `public/` contained
only `manifest.json`. Install-as-app would fail on every browser.

**Fix:** generated a proper icon set (`icon-512.png`, `icon-192.png`, `icon-180.png`,
`icon-32.png`) and wired `icon`/`apple-touch-icon`/`theme-color` into the layout.

### 7. Dashboard showed random fake numbers
`SystemDashboard` simulated all metrics with `Math.random()`, and "Recent Activity" was
hardcoded fiction. The other tabs worked, so the dashboard was the one honest-sounding but
fake surface.

**Fix:** the dashboard now polls real endpoints (`/api/health`, `/api/conversation`,
`/api/genetic/evolve`, `/api/constraint/solve`): live uptime, memory usage, DB status,
Anthropic key status, real counts and real recent activity. `/api/health` was expanded to
provide uptime/memory/DB/key/model info.

### 8. Tailwind classes built with string interpolation never rendered
`bg-${feature.color}-500/20`-style classes in `SystemDashboard` and `GettingStarted` are
invisible to Tailwind's scanner, so those elements had no background/text colors.

**Fix:** replaced with static class maps.

### 9. Hardcoded DB credentials in `drizzle.config.json`
`postgresql://postgres:postgres@127.0.0.1:5432/app_db` was committed and ignored
`DATABASE_URL`.

**Fix:** converted to `drizzle.config.ts`, reading `DATABASE_URL` with the old local URL
only as a fallback. Added `.env.example` documenting all supported variables.

---

## Small fixes

- **6 lint errors** (React hooks rules + unescaped JSX entities): fixed `setState`-in-effect
  patterns in `page.tsx` (removed unnecessary mounted gate), `GettingStarted.tsx`
  (`useSyncExternalStore` for the localStorage flag), and moved async fetches in
  `ClaudeChat`/`SystemDashboard` into timer callbacks. `npm run lint` now passes clean.
- **`GeneticProgramming.evolve`** returned `this.bestIndividual!` — could be `null`
  (e.g. `maxGenerations: 0`). Now returns `Individual | null`; the API route guards it and
  also rejects empty `testCases` with a 400.
- **`onKeyPress`** (deprecated in React 19) → `onKeyDown` in the chat input.
- **NeuroSymbolic UI** now actually uses the `NeuroSymbolicEngine` from `src/lib` instead of
  a divergent inline copy, so transitivity + AND + negation all work in the browser tab.
- **Removed unused imports** (`fromEvent` in reactive-streams) and a stray re-export in the
  conversation route.
- **`GET /api/genetic/evolve`** now sorts best-first (descending fitness).
- **Chat message routes** validate ids and required fields instead of crashing.

---

## Verified results

| Check | Result |
| --- | --- |
| `npm run lint` | ✅ clean |
| `npm run typecheck` | ✅ clean |
| `npm run build` | ✅ succeeds (previously failed) |
| `/api/health` | ✅ ok, reports DB/key/model/uptime |
| `/api/conversation` + messages | ✅ create/list/add/read |
| `/api/constraint/solve` (Sudoku, 4-Queens, Graph) | ✅ all solved with correct answers |
| `/api/genetic/evolve` (x²) | ✅ found `x*x` with fitness 1.0 in 7 generations (~250 ms) |
| `/api/claude` without a key | ✅ clean, actionable error message |
| PWA assets | ✅ all icons + manifest served |
| Neuro-symbolic engine (transitivity, AND, negation, backward chaining) | ✅ correct and terminating |
| Reactive streams (filter, replay, combine, state) | ✅ |
| Self-adaptive MAPE-K loop | ✅ adapts parameters on threshold violations |
