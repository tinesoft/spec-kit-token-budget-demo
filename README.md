# spec-tk-budget-demo

> A live demo of the **Spec Kit `token-budget` extension** — showing how to cut SDD artifact token costs by 20–50% without losing a single requirement, decision, or contract ID.

This repository walks through the complete Spec-Driven Development lifecycle for a [Photo Album Organizer](specs/001-photo-album-organizer/) feature: specification → clarification → planning → task generation → implementation. At each stage, the `token-budget` extension fires automatically to compact artifacts, scope reading manifests, and suppress narrative padding — demonstrating real token savings on real SDD output.

---

## Why Token Budget?

SDD has a structural property that makes naive output compression insufficient: **earlier artifacts get re-read on every later turn**.

A 5,000-token `plan.md` costs tokens once at generation time, then again at `/speckit-tasks`, again at every turn of `/speckit-implement`, and again at `/speckit-analyze`. Compacting it at the source **compounds** across every downstream phase.

The extension targets four leverage points in order of impact:

| # | Command | Mechanism | Typical savings |
|---|---------|-----------|----------------|
| 1 | `compact` | Rewrites artifacts in place; strips scaffolding and prose padding | **40–50%** per artifact, compounding each phase |
| 2 | `scope` | Names exactly which files to read/skim/skip for the next phase | **3k–10k tokens** per turn skipped |
| 3 | `concise` | Suppresses agent narration prose during SDD steps | **5–15%** output, faster turns |
| 4 | *(slim)* | Compresses shell output (git, pytest, logs) piped through helper | **80–90%** per call on noisy commands |

---

## The Four Commands

### `/speckit-token-budget-compact`

Rewrites SDD artifacts in place — losslessly. Template scaffolding, HTML comment blocks, redundant cross-references, and prose padding are removed. Every requirement ID (`FR-001`, `T042`), fenced code block, and contract schema is **preserved verbatim**. Originals are backed up as `<artifact>.full.md` on first run; re-running against the backup prevents lossy compounding.

```
/speckit-token-budget-compact                  # compact all artifacts
/speckit-token-budget-compact spec             # compact spec.md only
/speckit-token-budget-compact --level=aggressive
/speckit-token-budget-compact tasks --dry-run
```

**Compaction levels:**

| Level | What it removes |
|-------|----------------|
| `light` | Template instructions, HTML comments, blank-line runs |
| `medium` *(default)* | + prose paragraphs collapsed to bullets, multi-sentence requirements to one sentence |
| `aggressive` | + "Rationale", "Alternatives Considered", "Background" sections |

**Example output** (from this repo, after generating all SDD artifacts):

```
spec.md            3,171 → 2,708 tokens   (-14.6%)   [backup: spec.full.md]
plan.md            1,603 → 1,368 tokens   (-14.7%)   [backup: plan.full.md]
research.md        1,715 →   887 tokens   (-48.3%)   [backup: research.full.md]
data-model.md      1,783 → 1,370 tokens   (-23.2%)   [backup: data-model.full.md]
contracts/api.md   1,663 →   940 tokens   (-43.5%)   [backup: contracts/api.full.md]
quickstart.md        806 →   540 tokens   (-33.0%)   [backup: quickstart.full.md]
tasks.md           5,319 → 4,388 tokens   (-17.5%)   [backup: tasks.full.md]
─────────────────────────────────────────────────
total             16,060 → 11,201 tokens   (-30.3%)
```

---

### `/speckit-token-budget-usage`

Read-only dashboard. Shows per-artifact token counts, savings vs the `.full.md` backup, and projected context budgets for every upcoming phase. Never modifies artifacts.

```
/speckit-token-budget-usage               # active feature
/speckit-token-budget-usage --all         # all features under specs/
/speckit-token-budget-usage --feature=001-photo-album-organizer
```

**Example output** (from this repo):

```
Token Budget — feature: photo-album-organizer
Path: specs/001-photo-album-organizer/

Artifact                   tokens     vs full       status
──────────────────────────────────────────────────────────────────
constitution.md             1,216          —        baseline
spec.md                     2,708     -14.6%        compacted (medium)
plan.md                     1,368     -14.7%        compacted (medium)
research.md                   887     -48.3%        compacted (medium)
data-model.md               1,370     -23.2%        compacted (medium)
quickstart.md                 540     -33.0%        compacted (medium)
tasks.md                    4,388     -17.5%        compacted (medium)
contracts/api.md              940     -43.5%        compacted (medium)
──────────────────────────────────────────────────────────────────
total                      13,417     -22.3% vs uncompacted

Projected phase budgets
                           current    if aggressive compact (heuristic ~45% of original)
plan       (done)               —                        —
tasks      (done)               —                        —
implement  (next)           8,066                   ~4,670
analyze                     8,464                   ~4,540
checklist                   2,708                   ~1,430

Backups present: spec.full.md, plan.full.md, research.full.md,
                 data-model.full.md, quickstart.full.md, tasks.full.md,
                 contracts/api.full.md
Concise mode: on  (memory file: CLAUDE.md)
```

Recommendations fire only when warranted: if any artifact exceeds 5,000 tokens uncompacted, or if total context exceeds 12k tokens with concise mode off.

---

### `/speckit-token-budget-concise`

Toggles a concise-output directive in the project's agent memory file. When on, agents skip narration ("I'll create...", "Let me...", "Here's what I did") during `/speckit.*` commands and output only the artifact diff or structured result. State is reversible — stored between unique markers, removable by hand or by running `concise off`.

```
/speckit-token-budget-concise on
/speckit-token-budget-concise off
/speckit-token-budget-concise status
/speckit-token-budget-concise on --file=AGENTS.md
```

Auto-detects the active agent and writes to the appropriate memory file:

| Agent detected | Default memory file |
|---------------|---------------------|
| Multiple agents | `AGENTS.md` (open standard, read by all) |
| Claude Code | `CLAUDE.md` |
| Cursor | `.cursor/rules/token-budget.mdc` |
| Gemini CLI | `GEMINI.md` |
| Windsurf | `.windsurf/rules/token-budget.md` |
| *(none of the above)* | Creates `AGENTS.md` |

**Example output:**

```
✓ Concise mode enabled in CLAUDE.md.
```

The directive block written to the memory file:

```markdown
<!-- BEGIN token-budget concise-mode -->

## Token Budget — concise mode (active)

When executing any `/speckit.*` command, follow these output rules:

- Do not narrate plans, intentions, or steps. Run them.
- Do not announce file writes. Just write.
- After completing the command, output only:
  1. The list of files created or changed, one per line.
  2. Any blocking question or unmet assumption, in one sentence.
  3. The single line "Done." if there is nothing else to report.
- Override on request: if the user asks "explain" or "why", answer normally.

<!-- END token-budget concise-mode -->
```

---

### `/speckit-token-budget-scope`

Pre-flight context budget command. Produces a focused reading manifest naming exactly which files and sections the agent should load for the next SDD phase (`plan`, `tasks`, `implement`, `analyze`, or `checklist`). Artifacts are categorised as **Read in full**, **Skim only**, or **Skip**, respecting a configurable `max_total_tokens` soft cap (default 12,000).

Run this **before** `/speckit-plan`, `/speckit-tasks`, or `/speckit-implement` to prevent re-reading unnecessary documentation.

```
/speckit-token-budget-scope           # auto-detects next phase from git state
```

---

## Demo Walkthrough

This repo's SDD workflow fires the extension automatically via hooks. Here's where each command runs and what it saved:

```
/speckit-specify   ──► generates spec.md
                   └── [after_specify hook] compact spec.md          3,171 → 2,708 (-14.6%)

/speckit-clarify   ──► refines spec.md with 4 answered questions
                   └── [after_clarify hook] compact spec.md          (incremental, already compacted)

/speckit-plan      ──► generates plan.md, research.md, data-model.md,
                   │   contracts/api.md, quickstart.md
                   └── [after_plan hook] compact all plan artifacts
                           plan.md            1,603 → 1,368 (-14.7%)
                           research.md        1,715 →   887 (-48.3%)
                           data-model.md      1,783 → 1,370 (-23.2%)
                           contracts/api.md   1,663 →   940 (-43.5%)
                           quickstart.md        806 →   540 (-33.0%)

/speckit-tasks     ──► generates tasks.md (42 tasks, 8 phases)
                   └── [after_tasks hook] compact tasks.md           5,319 → 4,388 (-17.5%)

/speckit-implement ──► executes all 42 tasks; builds the full app
                   └── [after_implement hook] git commit

Total savings across all artifacts: 17,276 → 13,417 tokens  (-22.3%)
Implement phase context window:      16,060 → 8,066 tokens   (-49.8% vs uncompacted)
```

### Git history of this demo

```
a2922a3  chore: enable concise mode output rules
51e84d9  chore(token-budget): compact after tasks
d0cdafd  [Spec Kit] Add tasks
b26e2b9  chore(token-budget): compact after plan
9965869  [Spec Kit] Add implementation plan
4cda97a  [Spec Kit] Clarify specification
27f397d  [Spec Kit] Add specification
fd83d2b  feat(token-budget): add token budget extension
093038c  docs: add project constitution v1.0.0
```

---

## Configuration

All options live in `.specify/extensions/token-budget/token-budget-config.yml`. Environment variables override any key: `SPECKIT_TOKEN_BUDGET_<DOTTED_KEY>=<value>`.

```yaml
compact:
  level: "medium"                    # light | medium | aggressive

  # Lines containing these IDs are always kept verbatim
  preserve_id_patterns:
    - "FR-[0-9]+"
    - "T[0-9]+"
    - "AC-[0-9]+"

  # These headings always survive compaction
  preserve_sections:
    - "Functional Requirements"
    - "Constitution Check"
    - "Tasks"
    - "Contracts"

  preserve_code_blocks: true         # never touch fenced code blocks
  keep_full_backup: true             # save <artifact>.full.md on first compact

scope:
  max_total_tokens: 12000            # soft cap for per-phase reading manifest

  # Which artifacts each phase needs
  phase_inputs:
    plan:      ["constitution.md", "spec.md"]
    tasks:     ["plan.md", "data-model.md", "contracts/", "research.md"]
    implement: ["tasks.md", "plan.md", "data-model.md", "contracts/"]
    analyze:   ["spec.md", "plan.md", "tasks.md"]
    checklist: ["spec.md"]

concise:
  enabled_by_default: false

  # Memory file resolution order (first existing file wins)
  memory_files:
    - "AGENTS.md"                              # open standard (preferred)
    - "CLAUDE.md"                              # Claude Code
    - ".cursor/rules/token-budget.mdc"         # Cursor
    - "GEMINI.md"                              # Gemini CLI
    - ".windsurf/rules/token-budget.md"        # Windsurf
    # ... (full list in config file)

  prefer_agent: ""                   # "" = prefer AGENTS.md when multiple detected
```

---

## Hook Integration

The extension registers hooks in `.specify/extensions.yml` so token optimization is automatic — no manual invocation needed during normal SDD workflow:

| SDD Stage | Hook | Command | Optional? |
|-----------|------|---------|-----------|
| After `/speckit-specify` | `after_specify` | `compact` | Yes |
| After `/speckit-specify` | `after_specify` | `compact spec` | Yes |
| Before `/speckit-plan` | `before_plan` | `compact` (outstanding) | Yes |
| Before `/speckit-plan` | `before_plan` | `scope` | Yes |
| After `/speckit-plan` | `after_plan` | `compact` | Yes |
| Before `/speckit-tasks` | `before_tasks` | `scope` | Yes |
| After `/speckit-tasks` | `after_tasks` | `compact tasks` | Yes |
| Before `/speckit-implement` | `before_implement` | `scope` | Yes |

All token-budget hooks are **optional** — they appear as prompts you can accept or skip. The git hooks (commit before/after each stage) are mandatory in this demo's configuration.

---

## The Worked Example

Browse the complete SDD artifact set for the Photo Album Organizer feature:

```
specs/001-photo-album-organizer/
├── spec.md               ← feature requirements, 5 user stories, 20 FRs
│   spec.full.md          ← original before compaction
├── plan.md               ← architecture, tech stack, constitution check
│   plan.full.md
├── research.md           ← technology decisions, alternatives
│   research.full.md
├── data-model.md         ← SQLite schema, entity relationships
│   data-model.full.md
├── quickstart.md         ← setup and run guide
│   quickstart.full.md
├── tasks.md              ← 42 tasks across 8 phases (all marked [x])
│   tasks.full.md
├── contracts/
│   ├── api.md            ← REST API contract (11 endpoints)
│   └── api.full.md
└── checklists/
    └── requirements.md   ← spec quality checklist (16/16 ✓)
```

**What the demo implements** (in `src/` and `server/`):
- Vite SPA — vanilla HTML/CSS/JS, hash-based routing, no framework
- Node.js + Express REST API with better-sqlite3
- Native HTML5 drag-and-drop with full keyboard fallback (WCAG 2.1 AA)
- Custom lightbox with focus trap and keyboard navigation
- 30 passing unit tests (Vitest), 86.7% line coverage

---

## Getting Started

To use the `token-budget` extension in your own Spec Kit project, add it to `.specify/extensions.yml`:

```yaml
installed:
  - token-budget

hooks:
  after_specify:
    - extension: token-budget
      command: speckit.token-budget.compact
      enabled: true
      optional: true
  before_implement:
    - extension: token-budget
      command: speckit.token-budget.scope
      enabled: true
      optional: true
```

Then run any of the four commands directly at any point in your workflow:

```bash
/speckit-token-budget-usage            # see where your tokens are going
/speckit-token-budget-compact          # compact all artifacts now
/speckit-token-budget-concise on       # enable terse mode
/speckit-token-budget-scope            # get a focused reading list for the next phase
```
