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

## 2026-12-06 — architectural roofs and interior cutaway
- Added complete roof geometry to the nine existing accessible buildings (gable, flat, commercial), mosque dome attached to roof, and permanent shelter/roofs in all twelve districts. Ground-level street facades closed to roof height. Rooftop terrace stair shelter stays with terrace.
- Roof visibility uses the actual occupied room, a small boundary hysteresis, and ground/vehicle state. Upper home floors cut away only when below them; outside and on roof they remain visible. Stair destination floor remains visible during traversal. Camera height capped in rooms.
- 14 pure visibility conditions passed in development; repeat with node city/roof-visibility.test.mjs. Actual WebGL/mobile appearance and stair traversal still unverified. No balance, account, or other game changes.

- Roof follow-up: corrected outward-facing gable end triangles and closed the facade gap above room doors; registered lintels for camera collision.

## 2026-12-06 — traffic and taxi routes
- Added up to twelve lightweight autonomous cars on six closed lane circuits, acceleration/braking, look-ahead, swept movement and checked spawn positions. Player collision checks include active traffic; autonomous traffic also checks the player on foot. District trees registered as blockers. Count and speed are editable numeric text settings.
- Expanded taxi destinations from four to thirteen, persisted route/fare and parked taxi pose, preserved active legacy destination and original fare, local stale-tab payout guard and deterministic rider rotation. Prices editable via existing text settings. No resets of existing state.
- Seven pure traffic checks passed in development. Browser/mobile driving, traffic circuit obstructions/deadlocks, multi-tab race conditions, parking recovery and passenger animations remain pending. No other game logic changed.

## 2026-12-06 — taxi passenger, separate classrooms, stair access
- Added rear-door boarding/alighting sequence for each rotating taxi rider; check clearance at three points per side; keep active passenger seated when driver leaves; reward after exit animation. Existing route and fare state retained.
- Added separate adult school building, board and students; selected class controls the physical room and prevents completing the active class in the other building. School labels registered.
- Improved stair landing spacing, moved basement shelving away from access, blocked walking through stairwell on all floors, bounded interpolation. Verified source anchors only; actual vehicle seating, passenger path, stairs, classroom geometry and phone rendering still need browser playtest.

## 2026-12-06 — daily needs and home routine
- Added five gentle needs (satiety, hydration, energy, hygiene, rest), HUD panel, editable clock/decay rates, per-child/per-character local storage for new needs, sleep recovery and night-to-morning wakeup, food/drink/handwashing/fully-clothed hygiene animations, pantry and daily meal choices. Existing home delivery still counts and food is additionally stored in pantry. Basic meals remain available without purchases; no punishment or blocked gameplay at low needs.
- Added emissive night lamp fixtures in house and accessible rooms; no additional dynamic lights for performance. Nine pure needs checks passed; actual WebGL, mobile, persistence and interactions pending. Existing wallet and legacy city state unchanged in structure; new needs not yet cloud-synced. Family/avatar expansion follows.

## 2026-12-06 — mosque surah list
- Replaced the closed surah dropdown with a visible scrollable ordered list of all 114 chapters from the existing Quran catalogue. Direct tap plays a chapter; search only filters the same rows, selected state follows next/autoplay, and pause/resume/stop remain. Added editable UI labels and responsive two-column/single-column list. Browser audio/mobile visual testing pending.

## 2026-12-06 — six avatars and family rooms
- Added four new selectable avatar categories alongside Mohammad/Habiba, editable default clothes/shoes, three modest trim styles, per-profile local outfit storage and reset; original character defaults retained. Added family NPCs and daily activity panel with saved completion, no currency payouts, upstairs furnished bedrooms, beds, wardrobes and collision footprints. Current family activity completion is a panel interaction, not a fully animated task; separate rooms have partial partitions. Browser and cloud sync tests pending. Eight simple state/validation checks ran; additional node test file supplied. Existing wallet and other games untouched.

## 2026-12-06 — farm production and sales
- Added eight physical crop plots with seed selection, watering, clock-based growth, visible growth stages and harvest. Three animal pens contain moving chickens, cows and sheep; feed/wait/collect eggs, milk, wool. Farm market sells one or all products into the existing balance; added local income/expense history for new earn/spend calls. Configurable growth, yield, animal delay and product prices use editable text keys. Existing district farm challenge retained.
- Farm state is appended to the legacy city save (not yet per-profile/cloud); 17 pure state checks passed. Browser/mobile geometry, accessible farm path, multi-tab sales and full ledger coverage remain pending. No other games touched.

## 2026-12-06 — owned cars, showroom and service bays
- Added three buyable car variants in a roofed showroom and retained the free starter car. Ownership, position, fuel, wear and cleanliness are persisted in legacy city state; unowned cars cannot be driven. Three roofed service bays, fuel/condition HUD, editable service fees and purchase prices. Low fuel/wear slows car but does not strand the child. Buying/services and existing shop/cart expenses now create ledger entries. Fifteen pure garage checks passed. Browser layout, car placement, service interaction, cross-tab and per-child/cloud migration remain pending. No other game logic changed.

## 2026-12-06 — supermarket jobs and promotions
- Added physical supermarket racks, milk cooler, supply crate, customer models, and contextual job markers; stock tasks require visiting pickup and product locations in sequence, and shelf contents change with completion. Cashier uses the existing change-counting exercise. Added bakery, library and post work stations. Jobs persist, with configurable wages, rank thresholds and bonuses, and local repeat-payment guard. Sixteen state checks passed. Browser playtest, real object carry animation, customer queues, full cross-tab atomicity and cloud saves remain pending. No other game changes.

## 2026-12-06 — apartment ownership and furniture
- Two three-level residential blocks with four inspectable apartments, lobby offices, animated elevator-level travel, apartment ownership, designated residence, furniture shop and five furniture types, placement/removal in predefined slots, collision footprints for placed furniture and existing television panel reuse. Costs editable and debit existing balance; ownership/inventory saved locally. 14 pure property state checks passed. Physical elevator cabin motion/doors, move-in spawn, separate property radio screen, browser geometry/mobile tests and cloud save migration remain pending. No other game changes.

## 2026-12-06 — airports and scheduled flights
- Three airports, two additional physical runways and terminals, selectable destination and role, guided air routes with climb/cruise/descent, pilot takeoff and landing confirmation, attendant service with persisted per-passenger tips and completion wage, passenger ticket debited once; unfinished session resumes from origin after reload, not exact mid-air position. Single aircraft repositioned to requested origin before boarding. Editable fares, wages, tips and route speed. 16 pure state/route checks passed. Manual pilot steering, safe physical airport approach/exit, multi-tab transaction atomicity, visual/mobile and cloud sync tests remain pending. Existing data and other games retained.

## 2026-12-06 — city phone, daily missions and destination guidance
- Added phone menu reusing map, wallet, needs, family, activity guide and wardrobe; three rotating daily missions from seven activity types, real-event progress and once-per-day manual claim, editable bonus. Legacy daily buttons remain. Direction/distance HUD and world marker for chosen map destination; direct bearing only, not obstacle-aware GPS. Local daily state stored alongside legacy wallet; no new cloud sync. 13 pure tests passed. Phone UI/mobile, camera direction and simultaneous tabs still need interactive testing. Other games unchanged.

## 2026-12-06 — environmental effects and adaptive graphics
- Added deterministic clear/cloudy/rain cycle tied to game clock, gradual sky/fog/lighting, low-cost rain particles and clouds, optional locally generated wind/rain noise (off by default, silenced during Quran, TV and dialogs), quality controls in phone and adaptive render resolution. Added nearby pedestrians with bounded paths, vehicle/player avoidance, distance and quality-based visibility. Broad-phase rejection of distant static blockers and wall raycasts. Ten pure weather/quality checks passed; WebGL/mobile frame rates, NPC path geometry and audio audibility not measured. New settings persisted locally; other games and wallet untouched.

## 2026-12-06 — profile isolation and save integration
- City life/wallet, clock, lesson progress and household now use a per-family/per-child local envelope. Guest retains original keys. Old shared progress is preserved and may be copied once with explicit consent to the selected child. Cloud document uses existing verified-family path and revision-checked transactions, with local fallback and visible conflict/status messages. Added only the city key to Firestore rules; rules deployment and real account/cloud testing are NOT verified. Fixed legacy taxi payout eligibility and duplicate flight tips checks. Eight main modules syntax-checked before this change; changed JS syntax checked and nine pure save-decision checks passed. No release sign-off: browser playthrough, mobile performance, cloud rules deployment and remaining physical interaction details are outstanding.

## Rahhala development — professions 344
- Separate branch from city main. Existing five careers: variable stock orders, cashier orders and number of customers by rank, bakery delivery, library categories, postal color destinations. Physical carry indicator and timed work gestures, cashier queue movement and job guide. 3081 executed assertions across 240 simulated shifts and 240 change orders, syntax checked modified JS. No browser interaction or visual tests; no deployment from development branch. Existing city main untouched. Other careers and world expansion pending.

## 2026-12-07 — Rahhala profession progression 345
- Direct main release per user. Added saved grower/keeper supply contracts with rotating products, increasing quantities by rank, editable base quantities and bonus, stock deduction once and payment on delivery. Job guide includes teacher, taxi, pilots and cabin crew with rank/count; wages increase by rank without changing previously accepted job fares or flight wages. Teaching, taxi and finished crew shifts count toward daily work; farm harvest/collection now always save even if not today's mission. Fixed farm animals initially appearing at world origin; added saved job step recheck and integer job wage. 811 farm assertions and 3081 existing job assertions executed; changed JS syntax checked. Browser/device, full storage conflict and cloud deployment tests remain outstanding. Existing wallet/profile keys retained, other games unchanged. Still package 1; world expansion not started.

## 2026-12-07 — Rahhala 346: profession interaction and guarded payouts
- Work poses by action, visible watering can/trowel/basket, animated planting/watering/harvesting/feeding/collection, differentiated bakery/library/post equipment and carry pose. Teacher gestures, pupils respond and raise a hand, phrase completion exercise with choices derived from lesson (existing editable shared content); single-word phrases bypass question. Taxi must stop before disembarkation; actual destination parking saved; career map uses current taxi location. Deterministic varied cabin orders for new flight sessions, preserve legacy orders, guided pilot throttle, return items on failed service payout. Save adapter now reports write success, rejects stale local writes, retains previous local value if persistence fails; actions check writable status, selected job/flight/taxi/school rewards rollback on failed local save. 3603 job/lesson/pose/taxi assertions and 320 aviation assertions run; modified files syntax checked. No real browser/device, collision route, concurrency/cloud-rule deployment, fully manual piloting or visual verification. Farm and other career reward transactions not fully atomic across devices. Packages 1.3–1.7 improved but not final acceptance. No other games touched.

## 2026-12-07 — Rahhala 347: expanded world foundation (2.1–2.4)
- World bounds 10x original width and depth (100x area); existing buildings, core road network and old coordinates preserved. Deterministic clipped 96-unit sectors outside the core, shared mesh resources, up to 9/25 active outer sectors by quality; continuous arterial roads, sparse grass and 12 named outer travel pads. These are foundation regions, not completed biomes. Added three map scales, nearby minimap, region labels, fast travel and safe ground-floor position save in existing per-child envelope, previous saves retained. 9964 atlas assertions and 10 save assertions executed; JS syntax checked. No actual WebGL/phone FPS, browser, deployment or cloud testing; central city remains eagerly built, no expanded regional buildings/terrain yet. Position resumes at last safe on-foot ground-floor point rather than in a vehicle or upstairs. Other games unchanged. 1.7 final real-device QA still pending.

## 2026-12-07 — Rahhala 348: terrain and infrastructure (3.1–3.4)
- Streamed indexed height meshes, smooth road/core transitions, six hill/mountain fields, river, elliptical lake, decorative waterfall, seven level river bridges, two passable covered road tunnels with side-wall collision and lamps, roadside markers. Ground-following walking/vehicles, steep grade checks, water barriers, six map destinations and water overlays. 41012 terrain assertions executed and changed JS syntax checked. No browser/device/WebGL test; physical camera/tunnel, terrain mesh seams, car orientation, actual frame rate and live deployment unverified. Waterfall is decorative; no swimming yet. Core city and existing saves preserved; other games unchanged. Outer traffic and regional content pending.
