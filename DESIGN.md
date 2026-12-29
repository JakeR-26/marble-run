# Marble Run: design

Browser party game. Up to 12 players, each a customisable marble, race down a marble run. Gravity and the course do
nearly all the work: A/D nudge very slightly, S brakes very slightly, W does something only just after a respawn (a short
boost so it is not a dead start). Carry too much speed into an open turn and you go over the edge and keep
falling until lower track catches you or you press R to go back. Some edges are worth leaving on purpose: you land on a lower part of the run.

Ships as ONE static `index.html` (no server of ours). Multiplayer is WebRTC, star topology: the player who made the room
simulates and everybody else predicts. Must hold 30+ fps with browser hardware acceleration OFF on an ordinary laptop, where WebGL is either a slow
software implementation or missing altogether; hence two renderers, no textures on scenery, lighting baked into vertex colours.

Read `src/types.ts` first: it is the contract. Then whichever of these you need:
- `src/sim/world.ts` physics; `src/sim/bot.ts` bots
- `src/track/builder.ts` turtle-style track DSL; `src/track/query.ts` spatial index and surface maths
- `tools/simtrack.ts` bot-race report for a track

## House rules
- TypeScript run directly by node 22 (`node file.ts`) and bundled by esbuild: import with the `.ts` extension, use `import type`, no enums / namespaces / parameter properties.
- `npx tsc --noEmit` must be clean. Tests: `npm test`. Scratch files go in `tmp/` (gitignored).
- No runtime dependencies besides peerjs and trystero (transport only). No allocation in per-frame/per-tick hot paths. No external URLs at runtime, except signalling/ICE.
- To test without a GPU in headless Chromium: `--enable-unsafe-swiftshader --use-angle=swiftshader` gives software WebGL2; `--disable-gpu --disable-software-rasterizer` gives no WebGL at all.
- Coordinates: y up, yaw 0 looks along +z, a ribbon's N points right of travel. Marble radius 0.5, race speed 10–30 m/s.

## Art direction
A lovingly made physical toy. Chunky, tactile, saturated, sunny. Think injection-moulded plastic and painted wood, big
friendly shapes, clean flat colour fields with baked soft light. Not neon-on-black by default, no purple gradients, no emoji as icons.
Game title: MARBLE RUN.

## Good to know
- `src/sim/motion.ts` holds how gadgets move. `src/track/tracks/catalog.ts` (generated) lists every track with a mini-map, so menus never build tracks.
- `b.start(shape, y)` builds the same start for everyone: 12 abreast behind flaps, a steep drop, 46 m, about 20 m/s at its end.

## Main exports
- `createTransportHost(): Promise<Transport>`, `createTransportClient(code): Promise<Transport>` from `src/net/index.ts`; `createLoopback()` for tests/solo: a host transport with no peers plus `connect()` returning linked client transports with configurable latency/jitter/loss.
- `src/game/room.ts` remembers the room of this tab. The code goes in the address (`#CODE`); a refresh leads back to the lobby. The host reopens the same code with a saved secret and the saved lobby settings (`HostSession.setup`); guests keep calling until the host is back, and reload once by themselves if the host has another version. A race under way when the host refreshes is lost.
- `createSession(transport, {name, look}): SessionLike` from `src/game/session.ts`
- `createGlRenderer(canvas): Renderer | null` (`src/render/gl.ts`), `createSoftRenderer(canvas): Renderer` (`src/render/soft.ts`)
- `src/render/math.ts`: `perspective(out,fovy,aspect,near,far)`, `lookAt(out,eye,target,up)`, `mul(out,a,b)`, `compose(out,pos,quat,scale)`, `frustumPlanes(out,viewProj)`; column-major Float32Array(16)
- `buildTrackMesh(track, themeId): MeshChunk[]`, `obstacleModels(themeId)`: `{ models: ModelMesh[], draw(track, timeSec, out: ModelDraw[], startCount, eye): number }` (`src/render/trackmesh.ts`)
- `buildScenery(track, themeId): MeshChunk[]` (`src/render/scenery.ts`), `THEMES: Record<ThemeId, SceneTheme>` (`src/render/themes.ts`)
- `makeSkin(look, size): Skin`, `sanitizeLook(any): MarbleLook`, `randomLook(seed?)`, `PATTERNS/FINISHES/TRAILS/HATS` lists of `{id,label}` (`src/render/skins.ts`); `hatModels(): { models: ModelMesh[], index(hat: HatId): number }` (`src/render/hats.ts`)
- `class Fx { constructor(max); event(e: SimEvent, look); trail(i, look, x,y,z, vx,vy,vz, dt); update(dt); particles: Float32Array; count: number; clear() }` (`src/render/fx.ts`)
- `class ChaseCam { update(dt, pose: Float32Array /*x,y,z,q4,v3*/, world: World, i: number, opts?); intro(t, track); eye: Vec3; view; proj; viewProj; fov; snap() }` (`src/render/camera.ts`)
- `class Sound { unlock(); setVolume(v); setMuted(b); event(e, isMe, distance); roll(speed, grounded, surfaceStyle); countdown(n); ui(kind); music(themeId|null); update(dt) }` (`src/audio/sound.ts`), all synthesised, no files
- `createUI(root: HTMLElement, h: UIHooks): UI` (`src/ui/index.ts`); `UIHooks`/`UI` are in `src/ui/types.ts`

## Unlocks, sizes, steering, hop
- Newer items live beside the first ones: patterns in `src/render/patterns.ts` (one paint function each, helpers in `paintkit.ts`), hats in `src/render/hats2.ts` (shapes in `hatkit.ts`, under 500 triangles each), trails in `fx.ts` (aim for 35 live particles or fewer, about 50 at most, at 18 m/s: twelve marbles share 430). A new item also needs its id in `src/types.ts`, a line in `skins.ts` and, for a trail, an icon in `src/ui/customise.ts`. Raise `GAME_PROTOCOL` with them, or older pages show the default look instead.
- `src/render/skins.ts` lists every item; `cost` = race points to unlock, none = free. `src/ui/store.ts` holds the wallet (browser storage, not enforced online). A race pays its points once, only when at least one other person is in it.
- `SIZES` in `src/sim/world.ts`: drag only differs on the ground, so jumps and cannons carry every size equally far. Drag is the knob that evens out finishing times; check with a mixed bot field on all tracks after touching it.
- `steer` (0..1, host, lobby) goes through `steerForce()`: 0.5 is the feel the tracks were tuned with. Sizes and steer are frozen into `RaceInfo` at the start of a race.
- Hop: `IN_HOP`, state in `F.HOP`, one per press. Every size reaches the same height (`TUNE.hop` metres); `fall` in `SIZES` is how much harder gravity pulls during a hop, so heavier marbles come down sooner and travel less far. Any new simulation state must live in `s`.
- Loops (`World.pressed()`: the road bends upwards tighter than `loopBend`): left and right follow the surface, so they stay left and right upside down, and they push harder the harder the bend presses, up to `loopMost` of it. Otherwise nothing gets off the side of a loop. Hops work there too, at half strength.
- Long spirals (`World.slung()`: the road bends one way for more than about 220 degrees, in full from about 290): on the outer half of the road, steering inwards also cancels most of the sideways pressure, so a marble comes off the outer wall in about a second at any size. Steering outwards and shorter bends are unchanged: too fast into a turn still throws you off.
- Timed hops (event `hop` with j = -2: gold sparks, a whoosh): pressed from `tapEarly` before to `tapLate` after touching down, a hop gives back the speed the landing cost and part of the energy of a big drop, but never what an earlier hop put in, so hopping along the flat gains nothing. Within `tapLate` of a lip (a ribbon that ends in mid-air), before or just after, it adds speed and height. A tap is remembered (`F.TAP`), holding the key is not a tap.
- Dash: `IN_DASH` (boost and brake at once, so the UI must never send both as steering) plus a direction, one per press, on the ground or in the air. Keys Q and E send the direction with it; on touch the Dash button uses the stick. The push is `dash` in `SIZES`, turned further forwards the faster the marble already goes (`dashTurn`). On the ground the sideways part is handed back afterwards by `grip()`; in the air it is kept. Hitting a marble during a dash adds `dashKick`, shared out by weight. The recharge is counted in `F.DASH`.
- Host sliders (`setFeel`): `steer`, `hop` and `dash`, 0..1 with 0.5 as the normal feel, frozen into `RaceInfo` at the start of a race. `hopHeight()` runs from no hop to 1.8 m, `rechargeTime()` from no dashing at 0 to one second at 1.
- Speedometer: `speed()` in `src/ui/hud.ts`, the speed of the marble the camera follows, falling included, in miles an hour (1 unit = 1 m). A dial on large screens, a small plate on phones.
- Bots dash into a neighbour or out of a bad bend, never towards an open edge.

## Voting and knockout
- `RoomState.voting` (default online, off in practice): `ballot` holds three tracks before every race, `votes` one tick per seat (`M_VOTE`, only in the lobby and results). A vote is a chance, not a win: `chances()` is each track's share of the votes, `drawTrack()` picks one, and `drawn` then closes the vote while everybody watches the draw (`DRAW_TIME`). `voteLeader()` is only the likeliest track, to prepare it early. `playlist` then only lists the races so far. With voting off the host's own line-up is used.
- `RoomState.knockout`: after each race `cuts` marbles go out, lowest points first; `out[slot]` is their final place, 0 = still in. The sums (`koRounds`, `koCuts`, `koPlan` in `src/game/protocol.ts`) give a final of 4 to 6 from a field of 7 or more, at most five races. Points restart at the final, so its finishing order decides the match. No bots join a knockout under way; somebody joining late takes over a bot that is still in, or watches.

## Ready
`HostSession.gather`: with at least two people in the lobby, the match starts `READY_TIME` after the last of them, host included, said so. The host can also start at once, so that nobody who has wandered off holds up the rest. Ready is cleared by every start.

## Keys and controllers
- `src/ui/controls.ts`: the actions, what each is on by default, the player's own choice (browser storage, two places per action for keys and two for a controller) and the names shown for them. Nothing else may name a key: hints ask `Controls.tag()`, which answers for whatever was used last. A new action goes in `ACTIONS`, `DEFAULTS` and `NAMES` in `binds.ts`; older saved settings get its usual key if that is free.
- `combine()` merges keyboard, controller and touch into the input byte, with one of them steering at a time. A stick steers in eighths like the one on phones.
- `src/ui/gamepad.ts` reads controllers once a frame, and only once one has been seen. A button held while the screen changes does nothing until it is pressed again. An axis counts only after it has been at rest, because some devices have one stuck at the end.
- Menus with a controller: `src/ui/navigate.ts` moves the focus to what lies in that direction, so a new screen works by itself as long as it is made of buttons and inputs. d-pad or left stick, A, B, bumpers for tabs, Start for the settings; these are fixed, so that nobody can lock themselves out. Text boxes open `src/ui/typing.ts`.
- While the shouts are up (View), the d-pad and the four round buttons pick one, for four seconds; the stick still steers.

## Touch controls
`src/ui/joystick.ts`: the stick appears under the thumb in the lower left of the screen. Inputs stay one byte: the top three bits (`IN_EASE`) hold back part of the steering in eighths, so keys and bots, which leave them at 0, always steer fully. Down slows, up is the boost after a fall, hop is a separate button.

The page never zooms (`src/ui/nozoom.ts`, plus the viewport tag and `touch-action` in `src/index.html`). `maximum-scale=1` also stops iPhones zooming in on a text box when it is tapped, which nobody could pinch back out of.

## Falling and resetting
- `F.LOST` counts the time off the track. Any track touched ends it, however far ahead. The land is solid too (`World.land()`, from `groundHeight`), so a marble may roll down a hillside onto a lower stretch.
- What puts a marble back: the reset key (`IN_RESET`, which is left and right at once, so the UI must never send both as steering), three seconds at rest, or `killY`. Quick resets do not raise `F.TRY`, otherwise tapping the key would carry a marble forward. Bots press reset themselves once `World.hopeless()`.
- `MatchState.places`: per race, slot -> place, negative = did not finish, 0 = not in it. The final screen shows it.

## Before and after a race

- Preview: the countdown starts `PREVIEW` seconds early (protocol.ts). Until then `ChaseCam.preview` is one unbroken shot: a light runs down the main road from gate to finish (`ChaseCam.trail`) while the camera goes round the outside of the course with it, then it flies home to where `lineup` begins. `planShot` picks side, tilt and distance once per track so that scenery stays out of the way, and the fog stands back for it (`Frame.haze`). It follows the road as laid and never points at shortcuts. It is only camera work: the world already ticks and the marbles are held as usual. `node tools/track/preview.ts <id>` draws it as a sheet and measures jumps, turning speed and blocked views.
- Replay: the host lists the three longest shortcuts by people as they happen (`MatchState.skips`, at least `bigCut` metres; several within `CHAIN` ms count as one). Every machine keeps the last seconds of what it showed (`game/replay.ts`), cuts out what the list names, and plays its own recordings before its own results, longest first, skippable. Somebody without a recording goes straight to the results.

## Star ratings
- `src/game/ratings.ts`: anybody may give the track just raced one to five stars, on the results and on the podium (`src/ui/stars.ts`). Averages show in the vote, in "Next up" and in the track browser, which can sort by them ("Top rated", where a few votes count for less than many).
- With no server, every browser keeps everybody's sheet (one per person, under a random id) and joining a room compares the two books: `M_RATE` and `M_RATED` carry either `have` (id -> version) or the sheets the other side lacks. So ratings spread from match to match. Never compared during a race. At most 300 people are remembered.
