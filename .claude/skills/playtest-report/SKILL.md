---
name: playtest-report
description: "Structured playtest report template, or turn existing playtest notes (the owner's play impressions) into structured, prioritized feedback: design changes, balance, bugs, polish."
argument-hint: "[new|analyze path-to-notes]"
user-invocable: true
---

<!-- Adapted from Donchitos/Claude-Code-Game-Studios (MIT, see LICENSE).
     Removed: the config-loading shell preamble, director-gate sub-agent review,
     routing to studio skills that are not installed, and the fixed save path. -->

# Playtest Report

## Phase 1: Parse Arguments

Determine the mode:

- `new` → output a blank playtest report template (Phase 2A) and stop.
- `analyze [path or pasted notes]` → read raw notes and fill in the template with structured findings.
- No argument → ask: `[A] New blank template` / `[B] Analyze notes (give a path or paste them)`

---

## Phase 2A: New Template Mode

Generate this template and output it to the user:

```markdown
# Playtest Report

## Session Info
- **Date**: [Date]
- **Build**: [Version/Commit]
- **Duration**: [Time played]
- **Tester**: [Name/ID]
- **Platform**: [PC/Mobile]
- **Input Method**: [KB+M / Gamepad / Touch]
- **Session Type**: [First time / Returning / Targeted test]

## Test Focus
[What specific features or flows were being tested]

## First Impressions (First 5 minutes)
- **Understood the goal?** [Yes/No/Partially]
- **Understood the controls?** [Yes/No/Partially]
- **Emotional response**: [Engaged/Confused/Bored/Frustrated/Excited]
- **Notes**: [Observations]

## Gameplay Flow
### What worked well
- [Observation 1]

### Pain points
- [Issue 1 -- Severity: High/Medium/Low]

### Confusion points
- [Where the player was confused and why]

### Moments of delight
- [What surprised or pleased the player]

## Bugs Encountered
| # | Description | Severity | Reproducible |
|---|-------------|----------|-------------|

## Feature-Specific Feedback
### [Feature 1]
- **Understood purpose?** [Yes/No]
- **Found engaging?** [Yes/No]
- **Suggestions**: [Tester suggestions]

## Quantitative Data (if available)
- **Deaths**: [Count and locations]
- **Time per area**: [Breakdown]
- **Items used**: [What and when]
- **Features discovered vs missed**: [List]

## Overall Assessment
- **Would play again?** [Yes/No/Maybe]
- **Difficulty**: [Too Easy / Just Right / Too Hard]
- **Pacing**: [Too Slow / Good / Too Fast]
- **Session length preference**: [Shorter / Good / Longer]

## Top 3 Priorities from this session
1. [Most important finding]
2. [Second priority]
3. [Third priority]
```

---

## Phase 2B: Analyze Mode

Read the raw notes. Cross-reference with the code and data that define the intended
experience (for this project: the mode's script/data files named in CLAUDE.md). Read large
files by section rather than whole. Fill in the template above with structured findings.
Flag any playtest observations that conflict with design intent.

An observation that describes a defect — a crash, a framerate drop, a softlock,
something that plainly breaks rather than plays badly — goes in the **Bugs
Encountered** table, not under Gameplay Flow → Pain points. Pain points are for how the
game feels to play.

Keep the tester's own words for each finding next to your interpretation, so nothing the
owner said gets lost or softened.

---

## Phase 3: Action Routing

Categorize all findings into four buckets:

- **Design changes needed** — fun issues, player confusion, broken mechanics, observations that conflict with the intended experience
- **Balance adjustments** — numbers feel wrong, difficulty too spiked or too flat (use the `balance-check` skill before tuning)
- **Bug reports** — clear implementation defects that are reproducible
- **Polish items** — not blocking progress, but friction or feel issues for later (see `game-feel`)

Present the categorized list with a suggested order of work. Follow the project's own
rules for planning and approval before changing any code.

---

## Phase 4: Save Report (optional)

Only if the user wants a file: ask where to save it before writing. Do not create new
folders in the repository without asking.

Verdict: **COMPLETE** — playtest report generated.
