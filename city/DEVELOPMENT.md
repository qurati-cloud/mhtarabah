# City development log

## 2026-12-06 — ground vehicle collision
Base: 5e9cd1db79ae5fe093765348c5b295c7c5d5d218. Earlier commits added door closing, clock, car cabins and taxi passengers. No separate log found in inspected tree.
- Oriented vehicle footprints, swept tests against registered blockers and parked vehicles, acceleration, steering, reverse and limited rebound; safe dismount and walking collision.
- Existing accounts, balance and saved progress untouched. Existing UI text unchanged. Only city files and shared cache version/precache city entries changed.
- Nine pure geometry checks passed in development; repeat with node city/vehicle-physics.test.mjs. WebGL/mobile play test pending.
- Remaining: car door and boarding animation, traffic AI and spawn avoidance, complete scenery blockers, aircraft collision, school, mosque and subsequent packages.
