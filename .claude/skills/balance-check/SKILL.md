---
name: balance-check
description: "Find balance outliers, broken progressions, degenerate strategies and economy imbalances in a game's formulas and data tables. 'Check game balance'."
argument-hint: "[system-name|path-to-data-file]"
user-invocable: true
---

<!-- Adapted from Donchitos/Claude-Code-Game-Studios (MIT, see LICENSE).
     Removed: the config-loading shell preamble, the studio's design/registry and
     design/gdd folder assumptions, and the fixed save path. -->

# Balance Check

## Insufficient input — check this before producing any report

**If the inputs this skill needs do not exist, the answer is "could not run" —
not a filled-in report.** Check first, and stop if the check fails.

1. List the inputs this skill reads (data tables, prior reports, simulation output,
   test results, source code).
2. For each, record `FOUND` or `ABSENT` — not "assumed present".
3. If any input required for a section is ABSENT, that section is
   **`NOT ASSESSED — NO DATA`**. Do not estimate it, do not infer it from an
   adjacent artifact.
4. If **every** required input is ABSENT, stop and report
   **`NOT ASSESSED — NO DATA`** as the whole verdict, naming what was missing.

**A verdict of `NOT ASSESSED` is a success.** It is the correct answer when there is
no data. **Absence of evidence is never evidence of absence**: a scan that finds no
matches because there are no files to scan has not verified anything.

---

## Phase 1: Identify Balance Domain

Determine the balance domain from `$ARGUMENTS`:

- **Combat** → weapon/ability DPS, time-to-kill, damage type interactions, boss pattern windows
- **Economy** → resource faucets/sinks, acquisition rates, item pricing
- **Progression** → XP/power curves, dead zones, power spikes
- **Loot** → rarity distribution, pity timers, inventory pressure
- **File path given** → load that file directly and infer domain from content

If no argument, ask the user which system to check.

---

## Phase 2: Read Data and Targets

Find where the numbers live. In this project, CLAUDE.md names the one table each mode's
balance is tuned in (for example the story-combat number table, the climb table, the
roguelike tables) and the checking tools that simulate runs (`tools/*_check.js --stat`,
`tools/balance.py`). Prefer running those existing simulators for measured numbers over
estimating by hand. Note every file read and every command run — they go in the Data
Sources section.

Targets ("what is correct") come from, in order: the user's stated intent, comments or
docs next to the table, previous balance reports/baselines in the repo. If there are no
targets for a domain, the sections that judge against targets are
`NOT ASSESSED — NO DATA`; say what was missing.

---

## Phase 3: Perform Analysis

**Every domain: compare each value with its target.** A value outside its target is a
row in Outliers Detected. A value with no target anywhere is neither in range nor an
outlier: list it under Values That Need Attention as `no stated range — not judged`.

Then run domain-specific checks:

**Combat balance:**
- Calculate DPS for all weapons/abilities at each power tier
- Check time-to-kill at each tier
- Identify any options that dominate all others (strictly better)
- Check if defensive options can create unkillable states
- Check telegraph/reaction windows against human reaction time and input latency
- Verify damage type/resistance interactions are balanced

**Economy balance:**
- Map all resource faucets and sinks with flow rates
- Project resource accumulation over time
- Check for infinite resource loops
- Verify sinks scale with generation
- Check if any items are never worth purchasing

**Progression balance:**
- Plot the XP curve and power curve
- Check for dead zones (no meaningful progression for too long)
- Check for power spikes (sudden jumps in capability)
- Verify content gates align with expected player power
- Check if skip/grind strategies break intended pacing

**Loot balance:**
- Calculate expected time to acquire each rarity tier
- Check pity timer math
- Verify no loot is strictly useless at any stage
- Check inventory pressure vs acquisition rate

---

## Phase 4: Output the Analysis

```
## Balance Check: [System Name]

### Data Sources Analyzed
- [List of files read and commands run]

### Health Summary: [NOT ASSESSED / HEALTHY / CONCERNS / CRITICAL ISSUES]

### Outliers Detected
| Item/Value | Expected Range | Actual | Issue |
|-----------|---------------|--------|-------|

### Degenerate Strategies Found
- [Strategy description and why it is problematic]

### Progression Analysis
[Table showing progression curve health]

### Recommendations
| Priority | Issue | Suggested Fix | Impact |
|----------|-------|--------------|--------|

### Values That Need Attention
[Specific values with suggested adjustments and rationale]
```

Choose the Health Summary by the worst finding, first match wins:
- **CRITICAL ISSUES** — a degenerate strategy, a progression that stalls or cannot be
  completed, or an economy loop with no sink
- **CONCERNS** — outliers or curve problems a tuning pass can fix
- **NOT ASSESSED** — nothing to analyze, or a section lacked targets; name which
- **HEALTHY** — every value judged against a stated target, no outliers, no
  degenerate strategies

---

## Phase 5: Fix & Verify Cycle

After presenting the report, ask the user:
- `[A] Fix the highest-priority issue now`
- `[B] Save the report` (ask where before writing)
- `[C] Stop here`

If [A]: change the value in the table where it is defined (not in exported copies),
follow the project's rules for regenerating derived data and running checks, then re-run
the same simulation to show the before/after numbers and confirm no new outliers.
