# Blueprint Tree for DeepSeek Harness

**Give AI a map to work from, and give yourself a map to review.**

[中文说明](https://github.com/meng-lx/dsh-blueprint-tree#readme)

Blueprint Tree is a visual workflow plugin for [DeepSeek Harness](https://github.com/deepseek-ai/dsh). Turn recurring workflows into executable diagrams: connect units to show where data comes from and what consumes it next. Organize related steps in nested blueprints to keep the parent flow readable, then open a unit to inspect its description and TypeScript method.

For example, draw **Import → Clean → Export**, with **Clean** as a nested blueprint. To change a cleaning rule, open that blueprint and inspect the relevant units. If the fields passed to **Export** change, check the downstream unit too. The diagram gives you a place to start reviewing without reconstructing the workflow from a conversation.

## Draw execution dependencies first

A connection first tells the engine when another unit can run; carrying data is a separate concern. Draw the order, branches, and joins first, then describe the data each step needs.

- **Ordinary edges** trigger downstream work, subject to any join requirements. They can carry the current output or no business data at all (`{}`).
- **Loop edges** trigger another iteration and can carry the output of the unit that took the loop, rather than stale inputs from ordinary edges.
- **Broadcasts** share data without scheduling readers or satisfying a join. A reader starts through its own workflow and reads the broadcast snapshot available at that time.

For example, **Validate → Export** can enforce an order without passing any business fields. A separate **Load Settings** unit can publish the output format. The next time **Export** runs, it can read that setting; publishing it does not start **Export**. If **Export** must wait for settings from this run, draw an execution dependency instead of relying on the broadcast alone.

## Get started

1. Install `dsh-blueprint-tree` from the DeepSeek Harness plugin store, then open **蓝图视图** (Blueprint View) in the right sidebar. The new view is included; no separate `dsh-blueprint-view` or `dsh-blueprint-workbench` installation is required.
2. Create a project, connect a few units, and describe what each one receives and returns. Double-click a nested blueprint to open it.
3. Open a unit to inspect or edit its method. Use **测试** (Test) on a selected unit before using **项目测试** (Project test) or **运行** (Run) on the whole workflow.

AI method generation uses your configured model and sends the unit description and related blueprint context, such as the names of connected units and upstream descriptions. Review and test generated code before using it with real data.

Use Blueprint Tree for workflows you need to run, revisit, and review. Keep Git for code diffs and rollback.

## License

MIT © 2026 meng-lx
