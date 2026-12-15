# Matrix Planner

The installed app is at ~/Desktop/Matrix Planner.app. Open it once, then use Option–Command–M or the ◈ M menu bar button to hide or show it. Command–Q quits. Full screen switches between a borderless desktop and a normal window. Nothing starts at login.

## First use

- Select **Demo week · Clear** before adding real entries. The sample week includes fictional appointments, numbers, names, supplement examples and goals. If you edited demo mode, a previous snapshot is available in Me and included in local exports. Clearing starts an empty personal planner.
- **Today** shows a week strip, day plan, voice prompt, three daily progress rings and all enabled routine and business cards in one scrolling layout. Goals contains the six-axis life wheel. Set targets and ordering in Edit. The counters are manual. One glass is 250 mL and a bottle adds two glasses. The business adapter reads daily manual entries. No business system, bank or agent feed is connected.
- **Brain dump** uses Apple on-device speech where permitted. A local model creates editable suggestions. Local rules are a fallback. Check dates, repeats and doses against your original words. Only confirm a supplement entry matching your own instructions. There are no system notifications. Overdue one-time tasks carry forward. The calendar includes hourly slots and month view.
- **Me** imports unzipped Apple Health export.xml records for seven days and individual timed .ics events in local time or UTC. Check for overlapping samples. Live sync, recurring calendar imports, all-day events and calendar write-back are unavailable. No real records were imported during testing.
- Check in on two different days within seven days to see the review. Coaches use local rules plus optional on-device nudges. Goal percentages measure associated activities over logged days. They do not measure bank balances or the meaning of written goals.
- Planner data uses this app's local WebKit storage. The browser copy has separate storage. Export JSON from Me before moving the app or clearing local data. There is no automatic backup or restore tool.

## ChatGPT and Codex

The ChatGPT button opens a manual exchange. Check selected events and tasks, inspect the prompt, copy it, paste into ChatGPT and bring the JSON reply back. Select **Review suggestions** and edit before confirming. Only additions are supported. Nothing is automatically sent. Clipboard contents can be visible to other apps or devices with clipboard sharing.

For a local Codex exchange, **Save for Codex locally** replaces Exchange/request.txt in this workspace. Ask Codex to read that file as data and write only the proposed JSON to Exchange/proposal.json. Use **Load Codex suggestions** and verify the proposal is current. The files stay until replaced or deleted. The folder is ignored by Git. No tunnel, API key, account changes or paid services were configured.

## Build and verification

Use bash compile.sh then bash package.sh with the local Xcode toolchain. The build goes under build. The native --verify argument runs an isolated temporary WebKit check. Use node check.cjs 4 with the installed local Playwright runtime and Chrome. Phase screenshots are in checks. Earlier screenshots reflect earlier layouts. The final test script covers all four phases.

| Phase | What passed |
|---|---|
| 1 | Desktop dashboard, controls, reload, clear and narrow layout |
| 2 | Mixed text entry, review, cancel and filing. Native model returned two entries from a two-part test |
| 3 | Calendar navigation, synthetic .ics import, persisted goals |
| 4 | Synthetic XML steps and sleep, two-day review threshold, tasks and manual ChatGPT reply validation |

The native check also confirmed screen coverage, shortcut registration, hide and show, calendar rendering and temporary storage. Signing verified and the desktop process launched. The microphone, hardware shortcut keypress, real accounts, actual phone, multi-day use, AI coach output and an authenticated ChatGPT connection were not tested. The compiler warns that the audio tap API is deprecated on macOS 27.

## Drag-and-drop update

Compared the app with the @viiolini reel in Chrome. The new design uses green glass, a greeting, day strip, separate voice and progress cards, a tick-mark sleep dial, a filling water glass, individual supplement buttons and dot-pattern stepper numbers. No third-party images were bundled.

Drag the dotted handles to reorder cards. Cards snap into a grid. Drop a task or appointment on the date strip to move it. In My week, drop a block onto a different hour or month cell. Hour drops keep the minutes. A recurring occurrence is detached and the series skips the original date. Moves affect this planner only. Undo is available briefly after dropping, until the next save. Reordering changes the order across the planner. Reordered supplements, contacts and modules keep their checkmarks. Text fields and fixed navigation stay in place.

Run node check-moves.cjs and node check.cjs 4. Both passed in isolated Chrome. Pointer checks cover widget persistence on reload, task ordering, dragging a task to a date, dose order and checks, week and month moves, recurrence exceptions, Undo, reading press-and-hold, and moving goal fields, coach cards and notes. Layout checks ran at 1440, 1280, 1024, 820 and 390 pixels. Screenshots are in checks/reel. Touch hardware and actual Mac trackpad use remain untested. The previous bundle is in build/previous.

## Original palette restored

Restored the original near-black base, emerald accents and dark panels in glass.css only. The desktop bundle matched the source and passed signature verification. Chrome movement and layout checks passed with demo data. The existing session stayed open to preserve any unsaved input. Relaunch to load the stylesheet.
