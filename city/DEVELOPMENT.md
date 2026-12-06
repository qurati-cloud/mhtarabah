# City development log

## 2026-12-06 — ground vehicle collision
Base: 5e9cd1db79ae5fe093765348c5b295c7c5d5d218. Earlier commits added door closing, clock, car cabins and taxi passengers. No separate log found in inspected tree.
- Oriented vehicle footprints, swept tests against registered blockers and parked vehicles, acceleration, steering, reverse and limited rebound; safe dismount and walking collision.
- Existing accounts, balance and saved progress untouched. Existing UI text unchanged. Only city files and shared cache version/precache city entries changed.
- Nine pure geometry checks passed in development; repeat with node city/vehicle-physics.test.mjs. WebGL/mobile play test pending.
- Remaining: car door and boarding animation, traffic AI and spawn avoidance, complete scenery blockers, aircraft collision, school, mosque and subsequent packages.

## 2026-12-06 — hinged car doors and boarding
- Replaced fixed side glazing with four hinged door models per car/taxi. Front doors open automatically during boarding and dismount; player moves and changes posture/scale instead of instantaneous teleport. Rear hinges exist but are not yet independently interactive.
- Reject unsafe door approaches and map travel onto vehicles. Keep flight state until a safe dismount is found. No progress/balance schema changes.
- Browser, visual clipping, boarding paths, taxi passenger animation and mobile input remain unverified; do not mark complete.

## 2026-12-06 — classroom and mosque
- Classroom board and six seated student models, configurable visible count, age grouping, multi-step teaching at the board and persisted phrase rotation/reward in existing life state. Fetches runner road-board document and shared runner text keys; no independent phrase list. School wage/duration/count exposed as existing dynamic text settings. Audio only when an HTTPS audio link already exists on the shared entry.
- Mosque reads 114 ordered names and Minshawi audio URL from existing Quran listening page; adds search/play/pause/resume/stop/next/autoplay. Existing culture lesson remains unchanged. Only one reciter is present in current Quran page.
- Pending actual browser, Firebase and mobile integration tests; dedicated numeric editor and shared phrase audio editor, separate classrooms and richer physical teaching still pending.

## 2026-12-06 — camera and school follow-up
- Camera ray is shortened in front of registered wall/door geometry; pedestrian collision follows current door angle even while closing/opening. Existing occlusion fallback remains. No changes to stairs geometry yet.
- School board no longer redraws when idle; stale-tab reward guard checks saved session and balance before paying. This is a local guard, not a server transaction. Numeric settings reject blank entries. Mosque includes the single available reciter in a selector and accepts Arabic digits in search.
- Actual rendering and concurrent-tab race tests remain pending.
