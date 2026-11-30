# Blueprint Tree for DeepSeek Harness

**AI writes fast. You can't read it all, can't review it all, and you've lost track of what it actually touched.**

**Blueprint Tree lets AI change one cell at a time. The edges define the blast radius, so it can't wander off.**

[中文说明](https://github.com/meng-lx/dsh-blueprint-tree#readme)

```
Start ─▶ Build ─▶ Step ─▶ Hit-test ─▶ End
                    ▲          │
                    └── only when hit ┘
```

- **A cell** is one deliverable you can describe in one sentence: when it runs, and what it hands over. If you can't say it in one sentence, split it; if two cells always change together, merge them.
- **An edge** says where data comes from: an upstream cell's output, a broadcast, or a nested blueprint's exit. The outside world (files, HTTP, subprocesses, an AI call, a human approval) is not a cell — it enters through the **host** step.

## What happens when you change one cell

Say you need to change `Hit-test`:

1. **The AI's input is clipped by the edges**: only this cell's upstream output fields and types, plus its own method body — not your whole repository.
2. **The edit lands in one method body.** The plugin replaces that cell only; to touch anything else, you first select another cell.
3. The cell turns yellow (changed, not re-run). You run just this cell, or just this chain.
4. **You don't read the whole diff — you read this cell's inputs, outputs, and what its consumers read.**

The contract is not a separate document: it is the field names and types declared in the upstream `return`, which the plugin reads from TypeScript. Miss a branch and you don't have to guess — the output feeds downstream, and the cell that can't find a field turns red first.

## Only four states

| You see | It means |
|---|---|
| Normal | last run succeeded |
| Reminder (yellow) | changed by you or the AI, not re-run |
| Error (red) | last run failed |
| Unusable | retired (by you) / invalid (can't reach start or end) / disconnected |

## Boundaries

It governs methods, runs, and tests on the plugin's path. It does not stop you from editing files around the diagram — if you do, the diagram drifts from the code; staying on the path is the one discipline this tool asks for. It does not generate architecture diagrams either.

Methods are TypeScript, but a cell can be a thin call (read config, start a script, send a request, call a service you already have) — you don't have to rewrite a legacy system. This plugin is grown this way itself: 20 blueprints, 86 units, 69 methods, maintained by one person.

First try: pick a nested blueprint of ~5 cells, get it running, then expand.

## Three levels

| View | What you see |
| --- | --- |
| Tree | Which sub-flows the project has. Each nested blueprint occupies one cell in its parent. |
| One blueprint | Order, branches, and joins of this flow, and which units depend on which. |
| One unit | What it does, what it receives, what it delivers, and its TypeScript method. |

## Draw execution dependencies first

A connection first tells the engine when another unit can run; carrying data is separate. Draw order, branches, and joins first, then describe the data each step needs.

- **Ordinary edges** trigger downstream work, subject to join requirements. They can carry the current output or no business data at all (`{}`).
- **Loop edges** trigger another iteration and can carry the output of the unit that took the loop, rather than stale inputs from ordinary edges.
- **Broadcasts** share data without scheduling readers or satisfying a join. A reader starts through its own workflow and reads the snapshot available at that time.

## Get started

1. Install `dsh-blueprint-tree` from the DeepSeek Harness plugin store, then open **蓝图视图** (Blueprint View) in the right sidebar. The view ships with the package; no separate `dsh-blueprint-view` or `dsh-blueprint-workbench` is needed.
2. Create a project, add units, connect them. Describe what each unit receives and returns; double-click a nested blueprint to open it.
3. Double-click a unit to inspect or edit its method, or let the AI write one. Use **测试** (Test) on a unit, then **项目测试** (Project test) or **运行** (Run) for the whole flow.

AI generation uses your configured model and sends the unit description plus related context (upstream names and descriptions). Review and test generated code before using it with real data.

## When it pays off

Use it for flows with real handoffs that you run and review repeatedly — data prep, batch jobs, multi-stage tools. One-off scripts don't need a diagram. Keep Git for diffs and rollback; passing tests is not a substitute for reviewing critical changes.

## License

MIT © 2026 meng-lx
