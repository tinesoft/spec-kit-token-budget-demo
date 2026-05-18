<!--
SYNC IMPACT REPORT
==================
Version change: (none — initial authoring) → 1.0.0
Added principles:
  - I. Code Quality (new)
  - II. Testing Standards (new)
  - III. User Experience Consistency (new)
  - IV. Performance Requirements (new)
Added sections:
  - Quality Gates
  - Development Workflow
Templates status:
  - .specify/templates/plan-template.md ✅ Constitution Check section already present; gates align with principles
  - .specify/templates/spec-template.md ✅ Success Criteria section supports measurable perf/UX outcomes
  - .specify/templates/tasks-template.md ✅ Phase structure supports test-first and quality gate tasks
Deferred TODOs: none
-->

# Spec Kit Token Budget Demo Constitution

## Core Principles

### I. Code Quality

Every contribution MUST be clean, readable, and maintainable.

- Code MUST pass linting and formatting checks before review.
- Functions and modules MUST have a single, clear responsibility.
- Dead code, commented-out blocks, and unused imports MUST be removed before merging.
- All pull requests MUST receive at least one peer review and address all comments before merge.
- Complexity MUST be justified — if a simpler approach exists, it MUST be preferred.

### II. Testing Standards

All features MUST be covered by automated tests before they are considered complete.

- Unit tests MUST cover all pure functions and isolated logic.
- Integration tests MUST cover all user-facing flows and inter-module contracts.
- Tests MUST be written before or alongside implementation (test-first approach strongly preferred).
- The test suite MUST pass fully (zero failures) on every pull request; broken tests MUST NOT be merged.
- Minimum line coverage target: **80%** for new code. Coverage regressions MUST be justified.

### III. User Experience Consistency

Every user-facing surface MUST behave predictably and accessibly.

- UI components MUST follow the established design system and reuse shared patterns; one-offs require explicit approval.
- All interactive elements MUST have clearly defined loading, error, and empty states.
- Interfaces MUST meet WCAG 2.1 AA accessibility standards.
- User flows introduced in one feature MUST NOT silently break existing flows; regression testing is mandatory.

### IV. Performance Requirements

Features MUST meet defined performance budgets before shipping.

- Page/view initial load MUST complete within **2 seconds** on a mid-range device (simulated 4G).
- Critical API calls MUST respond within **500 ms** at p95 under normal load.
- Bundle size increases of more than **10 KB (gzipped)** per PR require explicit justification.
- Any change that introduces a measured performance regression MUST include a profiling report and a remediation plan.

## Quality Gates

Features MUST pass all of the following gates before they can be merged to the main branch:

- **Gate 1 — Code Quality**: Linting, formatting, and peer review complete with no outstanding blockers.
- **Gate 2 — Test Coverage**: All tests pass; coverage at or above the 80% threshold for new code.
- **Gate 3 — UX Consistency**: Design review confirms adherence to design system; no regression in existing flows.
- **Gate 4 — Performance**: Load and response time benchmarks meet targets; no unexplained bundle size increase.

Features that do not pass all gates MUST NOT be merged. Exceptions require written approval from the project lead and MUST be tracked as follow-up issues.

## Development Workflow

- Branch from `main`; follow the `###-feature-name` naming convention established by the project tooling.
- Each feature MUST have a `spec.md` capturing requirements before implementation begins.
- Implementation planning (plan, tasks) MUST reference and comply with the principles in this constitution.
- Constitution compliance MUST be verified during PR review (use the "Constitution Check" section in `plan.md`).
- Violations of any Core Principle that cannot be resolved during review MUST be escalated, not silently bypassed.

## Governance

This constitution supersedes all other informal practices or conventions. Amendments require:

1. A written proposal describing the change and its rationale.
2. Review by at least two contributors.
3. Version bump per the semantic versioning policy below (MAJOR / MINOR / PATCH).
4. Update to this file and propagation to all dependent templates.

**Versioning policy**:
- **MAJOR**: Principle removed, redefined, or governance structure changed incompatibly.
- **MINOR**: New principle or section added; existing principle materially expanded.
- **PATCH**: Wording clarification, typo fix, or non-semantic refinement.

All PRs and code reviews MUST verify compliance with the Core Principles. Runtime development guidance is in `CLAUDE.md`.

**Version**: 1.0.0 | **Ratified**: 2026-05-18 | **Last Amended**: 2026-05-18
