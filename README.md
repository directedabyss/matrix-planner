# Matrix Planner

A local-first planner with a weekly calendar, draggable widgets, health logs, business dashboards and a dark green interface.

## Try it

Open web/index.html in a modern browser. Use **Me → Sample data** to switch between fictional examples and a blank personal workspace. Each workspace saves separately on the device. Switching reloads the app and closes session reports. Use Integrations → Export JSON for a personal backup. Avoid sharing exports, screenshots with personal entries or build folders.

## Build on a Mac

Use macOS 26 or later with Xcode and its command-line tools. Run these commands in the project folder.

```sh
bash compile.sh
bash package.sh
open "build/Matrix Planner.app"
```

The local Mac build uses ad hoc signing. Press Option–Command–M to show or hide it. The Mac build supports optional Calendar and Reminders reads with permission. Speech and local AI features depend on device support. Account report cards use user-selected files. No service credentials are bundled. The optional Codex handoff uses Documents/Matrix Planner Community/Exchange.

## Phone

Open Matrix Pocket.xcodeproj in Xcode to build the companion. An unsigned build can be checked with bash pocket-build.sh. Device installation needs signing. Transfer selected tasks and events manually with the Phone companion card.

## Privacy

Only source and fictional examples are included. Local storage is separate from the original edition. Reports and imported data may contain sensitive information. Review selections before exporting or sharing.
