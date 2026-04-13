# AI Agent Workflow Log

## Agents Used
- Cursor Agent (Codex): primary implementation of backend, frontend, tests, and docs.

## Prompts & Outputs
- Example 1
  - Prompt: "Implement FuelEU backend endpoints with hexagonal architecture and formulas for CB, banking, and pooling."
  - Generated output (adapted): service classes for routes comparison, CB computation, banking operations, and pool creation with greedy allocation.

- Example 2
  - Prompt refinement: "The initial frontend scaffold is vanilla TypeScript; convert it to React + Tailwind tabs connected to backend APIs."
  - Generated output (adapted): React app with `Routes`, `Compare`, `Banking`, `Pooling` tabs, filters, compliance chart, and action states.

## Validation / Corrections
- Corrected scaffold mismatch (vanilla Vite -> React app entrypoint).
- Fixed build issues:
  - updated `index.html` to load `main.tsx`
  - adjusted backend `tsconfig` for build/test split
  - added `@types/pg` for PostgreSQL type safety
- Ran backend tests and frontend production build to verify generated code.

## Observations
- Where agent saved time:
  - Fast generation of repetitive API and UI wiring
  - Quick setup of test skeletons and route handlers
- Where it failed or hallucinated:
  - Assumed default React Vite scaffold; actual template was vanilla
  - Tailwind init required version correction (`tailwindcss@3`)
- Combined approach:
  - Agent-generated baseline code
  - Manual validation and targeted fixes from build/test feedback loop

## Best Practices Followed
- Kept domain/use-case logic in framework-independent core folders.
- Used small iterative prompts and immediate runtime validation.
- Avoided trusting generated output blindly; corrected based on compiler/test results.
