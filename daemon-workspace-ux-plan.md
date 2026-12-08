# Daemon Workspace UX Implementation Plan

## Purpose

Daemon is an AI marketing agency product for the Egyptian market, currently at the interactive-demo stage. The workspace demo uses a sample project, Morrow Coffee, with a conversation, a campaign map, and an ad preview, with output in Egyptian Arabic, Arabic, and English.

The goal of this plan is to make the workspace feel like directing a working team, not browsing static screens. The demo wins or loses in the first two minutes: the visitor should write a goal, watch the team work, approve a plan, and see a finished ad without getting lost.

## Principles

- **Conversation drives everything.** Every result appears in its place in the workspace as the conversation progresses.
- **Nothing launches without your approval.** This is the core promise of the product, so approval is the hero of the workspace, not a final step hidden in a map.
- **Frontend only, demo data only.** All effort estimates in this plan assume frontend work with sample data, with no real backend, publishing, or analytics integration. Estimates are initial and should be recalibrated after the first task ships.
- **One status language everywhere.** The same statuses and colours are used in the conversation, the campaign map, the approvals inbox, and the preview.

## Priority overview

| Phase | Focus | Priority |
| --- | --- | --- |
| Phase 0 | Quick fixes | P0 |
| Phase 1 | Core demo loop | P0 |
| Phase 2 | Live preview and version comparison | P1 |
| Phase 3 | Interactive map, unified statuses, agency view | P1 |
| Phase 4 | Post-publish results | P2 |

If time is short before the next demo, ship only these three:

1. Approvals inbox plus persistent progress bar (Tasks 1.1 and 1.2)
2. Live conversation with quick-action buttons (Tasks 1.3 and 1.4)
3. Guided "Try it yourself" checklist (Task 1.5)

For this cut, Tasks 1.1 and 1.2 need only `stage`, `status` and `approvals` from the state contract below; Task 1.3 adds `activity`, and Task 1.5 adds the small `checklist` field. Versions, unified map statuses and client switching can wait.

## Implementation notes

These notes define the contracts the tasks rely on. Read them before starting any task, because several "Done when" criteria depend on state that is shared across views.

### Current code map

The demo is a React 19 + Vite frontend in `frontend/` with TypeScript and React Router. Workspace data lives in browser localStorage (`daemon.workspace.v1`) and is exposed through `useWorkspace()` in `src/state/WorkspaceProvider.tsx` (`data`, `update`, `updateProject`, `storageError`). The shell is `src/pages/WorkspacePage.tsx` with three views: `chat`, `map`, `preview`. View components live in `src/components/`, styles in `src/styles/`. Playwright E2E runs with `npm run test:e2e`; axe is available for accessibility checks.

Starting points relevant to Phase 0 and 1:

- `WorkspacePage.tsx` already derives the header status from `plan.approvedVersion` vs `plan.version` ("Awaiting approval", "Changes need review", "Approved · demo"). Reuse that derivation instead of adding another status string.
- The map is lazy-loaded behind `Suspense`, and its fallback is one text line ("Opening your campaign workspace…"), not a skeleton. Task 0.2 upgrades this fallback; define the skeleton once and reuse it for other async surfaces.
- `applyDemoRequest()` in `src/data/workspace.ts` is the current deterministic stand-in for the agent: it parses budget, duration, reel and language changes from free text and records them as `PlanChange` entries. Task 1.3 extends this model with a timed sequence rather than replacing it.
- There are separate localStorage reads/writes in `workspace.ts`, `WorkspaceProvider.tsx` and `CampaignCanvas.tsx`. New shared state goes through the provider; do not add a fourth cache.
- RTL is already applied per element in `CampaignMap.tsx`, `CampaignPreview.tsx` and chat messages (`dir="auto"`). Consolidate into one direction helper instead of scattering more `dir` attributes.
- The literal name "Adam" is not present in `src/` at the time of writing. Task 0.1 is to verify that no demo reply greets the visitor by an unprovided name, including seeded conversations. If it is already gone, close the task rather than reimplementing it.

### Shared state contract

Goal: one source of truth for status and content, so a decision updates every view without view-local copies.

Add to `Project` in `src/data/workspace.ts` by extending `schema: 1` additively with defaults on read, matching the `canvasLayout` pattern. Reserve a schema bump for a breaking change.

- `stage: CampaignStage` — `brief | strategy | content | visuals | approval | published`. Drives the Task 1.2 progress bar and the Task 4.1 results unlock.
- `status: ItemStatus` — `draft | in_review | approved | published`. The only status enum in the product, used by map cards, the approvals inbox, conversation replies and preview badges (Task 3.1). Always rendered as Draft / In Review / Approved / Published with fixed colours from one CSS custom-property block.
- `approvals: ApprovalItem[]` — `{ id, projectId, node, title, description, status, version, createdAt, resolvedAt? }`. One record per item needing a decision; this is the Task 1.1 inbox.
- `versions: Record<string, ContentVersion[]>` — keyed by artifact id (copy, image, strategy, ...), with `{ id, artifactId, version, content, source, createdAt }` and `selectedVersion` per artifact. Deferred to Phase 2; Task 2.2 reads and writes only through these fields.
- `activity: ActivityStep[]` — `{ id, role, label, state: pending | active | done, startedAt?, finishedAt? }` for the visible team workflow in Task 1.3.
- `checklist: { seen, dismissed, completed: string[] }` for Task 1.5.

Rules:

- All mutations go through `update` / `updateProject`. Components never write localStorage directly.
- A decision is one atomic update that changes the item status, the derived header status, the relevant plan field and the artifact version together. Define a small set of reducer actions — `approve`, `edit`, `reject`, `regenerate`, `selectVersion`, `advanceStage`, `resetDemo` — instead of ad-hoc setters, so every view behaves identically.
- Status rendering is a single `StatusBadge` helper used in all four surfaces. No component hardcodes a status colour or label.
- Derived state stays derived: header status, progress bar stage and inbox count are computed from stored fields, never stored separately.
- `CampaignCanvas.tsx` currently keeps its own cache; move it into the provider before Task 0.2 so the map skeleton and the map share one data source.
- E2E tests assert the shared-state promise: after each decision, the same status appears in conversation, map, inbox and preview.

### Scripted demo flow (Task 1.3)

Define the script before timing the estimate.

| Beat | Trigger | Visible result | Target |
| --- | --- | --- | --- |
| 1 | Visitor sends the sample goal | User message; researcher starts | 0–2s |
| 2 | Timer | Researcher done, note lands in outputs | 2–4s |
| 3 | Timer | Strategist active, then plan card in map | 4–6s |
| 4 | Timer | Writer active, then copy artifact | 6–8s |
| 5 | Timer | Designer active, then image in preview | 8–10s |
| 6 | Timer | Approver active, item appears in inbox | 10–12s |

- Happy path: sending "Launch our autumn drinks with a warm, local Instagram campaign" starts the sequence automatically.
- Each step writes an agent reply in chat, updates the role indicator in `activity`, and produces a real artifact the visitor can open when its state is `done`.
- Roles: Researcher → Strategist → Writer → Designer → Approver.
- Off-script input: if the message matches neither the sample goal nor a quick action, fall back to the existing `applyDemoRequest()` response. Never leave the visitor with no reply.
- Controls: skip and replay; clicking a role opens its artifact. All timers are cancellable on reset or navigation.
- Keep the whole sequence under 12s so the five-minute script stays on time.

### Language and RTL

- `plan.language` is the single switch for generated content. One `directionFor(language)` helper returns `rtl` for Egyptian Arabic and Arabic, `ltr` for English.
- The UI chrome stays `dir="ltr" lang="en"` because the demo interface is English. Set `dir` and `lang` only on Arabic output (copy in the map, captions in the preview) via `directionFor()`. Keep `dir="auto"` for free-text user messages. Do not set the shell direction from the output language: mixing English chrome with an RTL shell reorders punctuation, e.g. a trailing period moves to the front of a heading.
- Arabic copy runs roughly 20–30% longer: buttons, cards, badges and the phone mockup wrap or scroll, never truncate without an affordance (covers Task 0.3).
- Define one Arabic font stack and one Latin font stack as CSS custom properties. Numbers such as budget and dates stay Latin.
- The tone switch in Task 1.4 (Egyptian Arabic ↔ Arabic) changes content only; switching to English flips generated content to LTR, while the UI chrome stays LTR throughout.
- Test both RTL and LTR in the pre-demo checklist.

### Responsive rules

- Narrow width: the progress bar becomes a compact label (current stage + step count), the approvals inbox becomes a stacked list with inline actions, and A/B comparison stacks vertically with a clear selected state.
- No horizontal page scroll. Internal scroll is allowed only inside the map and the phone mockup.
- Every card and preview text either wraps, stacks or scrolls internally; nothing is cut off without a way to reach it.
- Verify at a narrow mobile width and at desktop width for each of the three views.

### Loading, empty and error states

One rule per surface makes the "no empty screen" checklist item achievable:

| Surface | Loading | Empty | Error |
| --- | --- | --- | --- |
| Map | Skeleton frame on open (Task 0.2) | Message plus a button to create an item | Retry action |
| Approvals inbox | Count placeholder | "Nothing waiting for approval"; hide count at zero | Retry action |
| Preview | Mockup with skeleton copy, never blank | Sample content shown | Keep last good content, show notice |
| Results | Locked message until `stage = published` | No empty chart | Use labelled sample data |
| Storage | — | Sample project on missing snapshot | Existing `storageError` notice; demo stays usable in memory |

### Dependencies and sequencing

| Task | Depends on |
| --- | --- |
| 1.2, 1.1 | State contract: `stage`, `status`, `approvals`, `StatusBadge` |
| 1.3 | State contract: `activity`, `applyDemoRequest()` |
| 1.4 | Task 1.3 conversation flow |
| 1.5 | Tasks 1.1–1.3 (steps must be completable) |
| 2.1 | Task 1.3 artifacts |
| 2.2 | Task 2.1 plus `versions` |
| 3.1 | Task 1.1 plus unified `status` |
| 3.2 | Task 1.1 (per-client approvals) |
| 4.1 | Task 1.2 `stage = published`, Task 1.1 |

Recommended order: 0.1 → 0.2 → 0.3 → state contract → 1.2 → 1.1 → 1.3 → 1.4 → 1.5 → 2.1 → 2.2 → 3.1 → 3.2 → 4.1.

### Demo reset and session behaviour

- Add `resetDemo()` to the provider: clear `daemon.workspace.v1`, restore `initialWorkspace()`, cancel sequence timers, and reset transient UI state (view, selected node, checklist dismissal).
- Expose a "Reset demo" button with confirmation in the workspace header, reachable in every view and by keyboard.
- Checklist dismissal lives in sessionStorage; core workspace state remains in localStorage. Document which state survives a reload.
- A presenter can replay the script from beat 1 without a page reload.

### Verification

- Regression cover lives in `frontend/tests/phase0.spec.ts` and `frontend/tests/phase1.spec.ts` (including publish and reset). Add one spec per Phase 2–4 task plus one full-script spec following the five-minute demo script.
- Before a demo run `npm run check`, `npm run build`, `npm run test:e2e`, and an axe scan.
- Recalibrate the effort estimates after Task 1.1 ships, because it establishes the state contract that Tasks 2.2 and 3.1 depend on.

## Phase 0 — Quick fixes

> Status: verified complete on 8 Dec 2026. All three "Done when" criteria were checked at 375px and 1280px in a real browser; regression cover is in `frontend/tests/phase0.spec.ts`.

### Task 0.1 — Remove the hardcoded name "Adam"

- **What:** Remove the personal name "Adam" from the demo conversation reply. Address the visitor by the project name, or use no name at all.
- **Why:** The name appears with no context and breaks immersion. The visitor has never introduced themselves, so being greeted by a stranger's name makes the demo feel like someone else's account.
- **Effort:** Small — under half a day.
- **Done when:** No demo reply greets the visitor with a name they did not provide, and the conversation still reads naturally without it.

### Task 0.2 — Campaign map opens instantly with a loading skeleton

- **What:** Render the campaign map tab immediately on click and show a skeleton layout while its content loads, instead of leaving the visitor waiting on the previous view.
- **Why:** The current delay makes the map feel broken at exactly the moment the visitor wants to see the plan.
- **Effort:** Small — half a day.
- **Done when:** Clicking the campaign map shows the map frame and skeleton with no perceptible blank delay, on desktop and mobile widths.

### Task 0.3 — Fix clipping in the campaign map and ad preview at narrow widths

- **What:** Fix the card in the campaign map that is cut off on open and the text that is clipped in the ad preview at narrow widths. Cards and preview text should wrap, stack, or scroll internally instead of being cut.
- **Why:** Clipping is visible in the first screen a mobile visitor sees and undermines an otherwise coherent design.
- **Effort:** Small to medium — half a day to one day.
- **Done when:** At a narrow mobile width, every campaign map card is fully visible and reachable, and no ad preview text is truncated without a way to read it.

## Phase 1 — Core demo loop

> Status: implemented on 8 Dec 2026. All five tasks plus publish and reset are covered by `frontend/tests/phase1.spec.ts`; the full 10-test suite passes. The state contract was added additively to `schema: 1`; `versions` remains deferred to Phase 2.

### Task 1.1 — "Waiting for your approval" inbox

- **What:** Add a dedicated approvals inbox that collects everything that needs a decision in one place, with a visible count. Each item can be approved, edited, or rejected in place, without opening another screen.
- **Why:** This is the most important screen in the product because it is the product promise itself: nothing launches without the user's approval. Today approval is only a late step inside the campaign map, so the promise is easy to miss.
- **Effort:** Medium — two to three days.
- **Done when:** Every item that needs a decision appears in the inbox with a live count; approving, editing, or rejecting an item updates its status everywhere in the workspace; and the inbox empties visibly as decisions are made.

### Task 1.2 — Persistent progress bar

- **What:** Add a progress bar pinned at the top of the workspace showing the campaign stages: Brief → Strategy → Content → Visuals → Approval → Published. The current stage is highlighted and completed stages are marked.
- **Why:** The campaign map is currently hidden inside a tab, and visitors lose track of where the campaign is. A permanent bar answers "where am I?" at a glance.
- **Effort:** Small to medium — one day.
- **Done when:** The bar is visible from every workspace view, the current stage matches the actual state of the sample campaign, and the bar advances as the visitor completes the demo flow.

### Task 1.3 — Live conversation with visible team activity

- **What:** When the visitor writes a goal, show the team working step by step with live indicators: the researcher is researching, the writer is writing, the designer is preparing visuals. Each finished result lands in its place in the workspace.
- **Why:** This feeling — leading a team that is visibly working — is the heart of the product. Without it, the workspace reads as a set of pre-made screens.
- **Effort:** Medium to large — three to four days for a scripted demo sequence.
- **Done when:** Sending the sample goal triggers a sequenced, visible work flow with named roles and progress states, and each step completes into a real workspace artifact the visitor can open.

### Task 1.4 — Quick-action buttons under every AI reply

- **What:** Add ready-made action buttons under each AI reply, for example: "Good, continue", "Make it shorter", "Switch the tone to Egyptian Arabic", and "Change the image". Buttons adapt to the type of reply they sit under.
- **Why:** Visitors stall when they have to invent the next prompt. One-tap actions keep the demo moving and show off the range of edits the product can make.
- **Effort:** Medium — one to two days, reusing the conversation flow from Task 1.3.
- **Done when:** Every AI reply in the demo flow offers at least three relevant actions, and each button produces a visible, plausible change in the conversation or the preview.

### Task 1.5 — Guided "Try it yourself" checklist

- **What:** Add a short guided checklist for first-time visitors: "Try it yourself: write a goal → approve the plan → see the ad." Steps tick off automatically as the visitor completes them, and the checklist can be dismissed.
- **Why:** A demo is won or lost in the first two minutes. Guidance turns a passive visitor into a participant who reaches the payoff.
- **Effort:** Small to medium — one day.
- **Done when:** A new visitor sees the checklist on entry, each step checks itself when completed in any order the flow allows, and dismissing it keeps it dismissed for the session.

## Phase 2 — Live preview and version comparison

> Status: implemented on 8 Dec 2026, covered by `frontend/tests/phase2.spec.ts` (2 passing tests).

### Task 2.1 — Live, editable preview

- **What:** Make the ad preview live and editable. Any change to copy or image is reflected immediately in a realistic phone mockup that looks like a real Instagram or Facebook post, with a fast switcher between platforms.
- **Why:** Instant visual feedback is what makes editing feel real. A static preview forces the visitor to imagine the result instead of seeing it.
- **Effort:** Medium to large — three days.
- **Done when:** Editing headline, body copy, or image in the workspace updates the phone mockup with no reload, and switching platform reflows the same content into that platform's format.

### Task 2.2 — Regenerate and A/B version comparison

- **What:** Give every piece of content a regenerate action. Keep versions side by side in an A/B view so the visitor can compare and pick one; the picked version becomes the current version everywhere.
- **Why:** Choosing between versions is the clearest "wow" moment in a demo. It proves the system produces options, not a single take-it-or-leave-it output.
- **Effort:** Medium — two days.
- **Done when:** Regenerating creates a new version without losing the old one, both versions can be viewed side by side, and selecting one updates the preview, the campaign map, and the approvals inbox consistently.

## Phase 3 — Organisation and the agency view

> Status: implemented on 8 Dec 2026, covered by `frontend/tests/phase3.spec.ts` (2 passing tests).

### Task 3.1 — Interactive campaign map with unified statuses

- **What:** Turn the campaign map from a display into a working surface. Every card opens in place and can be edited and approved from the card itself. Use one consistent status system with fixed colours across the whole product: Draft, In Review, Approved, Published.
- **Why:** A read-only map duplicates the conversation and the inbox. An actionable map becomes the planning view, and unified statuses stop the visitor from relearning the interface in each view.
- **Effort:** Medium to large — three days.
- **Done when:** Every map card can be opened, edited, and approved in place; the same four statuses with the same colours appear in the map, inbox, conversation, and preview; and no view uses a different label for the same state.

### Task 3.2 — Client switcher and per-client campaign list

- **What:** Add a clear client switcher and a campaign list per client. Keep Morrow Coffee as the fully worked sample, and add at least one additional client shell so switching is demonstrable.
- **Why:** The demo currently has a single project, so the agency story is invisible. Agencies are a stated audience, and they judge the product on how it handles many clients at once.
- **Effort:** Medium — two to three days.
- **Done when:** Switching client changes the project, campaigns, and approvals consistently; each client shows its own campaign list; and the Business (single-brand) view remains simple when only one client is selected.

## Phase 4 — Post-publish results

> Status: implemented on 8 Dec 2026, covered by `frontend/tests/phase4.spec.ts` (1 passing test).

### Task 4.1 — Results dashboard after publishing

- **What:** After the "Published" stage, show a simple results dashboard with clearly labelled sample metrics, such as reach and engagement, for the published campaign.
- **Why:** The demo currently stops at the preview. Results complete the story arc — goal, plan, content, approval, publishing, outcome — and the outcome is what makes a client imagine paying for the product.
- **Effort:** Medium — two days.
- **Done when:** Completing the demo flow to Published unlocks a results view tied to that campaign, and every metric on it is visibly labelled as sample data.

## Five-minute demo script

Use this script for a guided live demo. It follows the core loop built in Phase 1.

| Time | Step | What to show |
| --- | --- | --- |
| 0:00–0:30 | Opening | Open the workspace on Morrow Coffee. Point to the progress bar and the guided checklist. State the promise: nothing launches without approval. |
| 0:30–1:30 | Goal and team at work | Type the sample goal in the conversation. Let the team indicators run: research, writing, design. Narrate roles, do not click ahead. |
| 1:30–2:30 | Plan and map | Open the campaign map. Show the stages, open one card, and point out the unified statuses. |
| 2:30–3:30 | Approval | Go to the approvals inbox. Approve one item, edit one item, and reject one item, all in place. Show the count going down. |
| 3:30–4:30 | Preview and versions | Open the live preview. Make one quick-action edit, switch platform, then regenerate and compare versions A/B and pick one. |
| 4:30–5:00 | Close | Publish, open the results dashboard, and restate the promise: one message in, a full campaign out, nothing launched without approval. |

## Pre-demo checklist

- [x] No demo reply greets the visitor as "Adam" or any other unprovided name.
- [x] The campaign map opens instantly with a skeleton, with no blank delay.
- [x] At a narrow mobile width, no campaign card or ad preview text is clipped.
- [ ] The progress bar is visible in every workspace view and matches the campaign state.
- [ ] The approvals inbox count matches the number of items waiting for a decision.
- [ ] Every AI reply in the demo flow has working quick-action buttons.
- [ ] The guided checklist ticks off each step and stays dismissed after dismissal.
- [ ] Editing copy or image updates the live preview with no reload, on both platforms.
- [ ] Regenerate keeps the previous version, and picking a version updates every view.
- [ ] Statuses and colours are identical in the map, inbox, conversation, and preview.
- [ ] Switching client changes the project, campaigns, and approvals consistently.
- [ ] RTL and LTR layouts both hold at mobile and desktop widths, with no horizontal page scroll.
- [ ] Off-script input gets a plausible reply and never stalls the flow.
- [ ] "Reset demo" restores the sample project from any view and replays from beat 1.
- [ ] Every surface shows its defined loading, empty and error state; no blank screen.
- [ ] The full five-minute script runs end to end with no dead end and no empty screen.
- [ ] Sample metrics on the results dashboard are labelled as sample data.
- [ ] `npm run check`, `npm run build`, `npm run test:e2e` and an axe scan pass.
