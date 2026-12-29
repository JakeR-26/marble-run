/** Shared contract. Units: metres-ish. y is up. Marble radius = 0.5. Sim runs at TICK_RATE Hz. */
export const TICK_RATE = 120;
export const DT = 1 / TICK_RATE;
export const MARBLE_R = 0.5;
export const MAX_PLAYERS = 12;
export const MAX_RACES = 20;
/** Start line: the gate stands `gate` metres into the first ribbon, lanes are `lane` metres wide. */
export const START = { gate: 4, lane: 1.3 };

export type Vec3 = [number, number, number];

/** Input bitmask, one byte per marble. */
export const IN_BOOST = 1; // W: only does something while a boost allowance is live (after a respawn or when stuck)
export const IN_BRAKE = 2; // S
export const IN_LEFT = 4; // A
export const IN_RIGHT = 8; // D
export const IN_HOP = 16; // space: a very small hop, once per press
/** Top three bits: how much of the steering is held back, in eighths. 0 = all of it, as on a keyboard; a joystick pushed part of the way sets more. */
export const IN_EASE = 5, EASE_STEPS = 8;
/** Left and right at once (the UI never sends that as steering): put me back on the track. */
export const IN_RESET = IN_LEFT | IN_RIGHT;
/** Boost and brake at once (the UI never sends that as such): dash to the side that is being steered to, once per press. */
export const IN_DASH = IN_BOOST | IN_BRAKE;
export const IN_ALL = 255;
/** The host's sliders (steering, hop, dash) when a room opens: the feel all tracks were tuned with. */
export const STEER_DEFAULT = 0.5;

/**
 * A ribbon is a channel swept along a centre line. Sample i has a frame: P (channel bottom),
 * T (forward), N (right), U (up; T,N,U orthonormal, U = N x T). The cross-section is an arc of radius R that
 * touches P and is centred on P + U*R. Angle phi is measured from the bottom, positive to the right:
 *   S(phi) = P + U*R*(1-cos phi) + N*R*sin(phi),  phi in [-aL, aR].
 * R=40 is a nearly flat board, R=2.5 a gutter, aL=aR=PI a closed tube.
 * railL / railR: height of a thin rail standing on each edge, pointing at the arc's axis. 0 = open edge you can fall off.
 */
export interface Ribbon {
  id: number;
  name: string;
  n: number; // number of samples; there are n-1 segments
  P: Float32Array; T: Float32Array; N: Float32Array; U: Float32Array; // 3*n
  R: Float32Array; aL: Float32Array; aR: Float32Array; railL: Float32Array; railR: Float32Array; // n
  S: Float32Array; // cumulative arc length at each sample
  prog: Float32Array; // race progress at each sample (metres along the main line)
  style: string; // material hint for the visuals: 'main' | 'alt' | 'wood' | 'glass' | 'metal' | ...
}

/**
 * peg: post. bumper: kicks marbles away. spinner: bar turning flat over the floor. hammer: ball swinging across.
 * piston: post of radius r that rises h out of the floor and sinks again. slider: post sliding len to each side.  windmill: two crossed blades (half length len) turning upright across the way, hub h up.
 * flipper: pinball bar of length len hinged at pos. Motions are in src/sim/motion.ts.
 */
export type ObstacleKind = 'peg' | 'bumper' | 'spinner' | 'hammer' | 'piston' | 'slider' | 'windmill' | 'flipper';
/** World-space obstacle. All motion is a pure function of the tick, so every client agrees. */
export interface Obstacle {
  kind: ObstacleKind;
  pos: Vec3; // point on the ribbon surface
  up: Vec3; right: Vec3; fwd: Vec3;
  r: number; // peg/bumper: cylinder radius. spinner: bar thickness radius. hammer: ball radius
  h: number; // peg/bumper: height. spinner/hammer: height of the bar/ball centre above the surface
  len: number; // spinner: half length of the bar. hammer: swing amplitude to each side along `right`
  speed: number; // spinner: rad/s about up. hammer: rad/s of the sine
  phase: number;
}
/**
 * A patch on a ribbon that acts on marbles touching it. kind:
 * 'boost' (default) accelerates forward by accel (m/s2) up to maxSpeed. 'mud' slows by accel down to maxSpeed.
 * 'wind' pushes sideways by accel (+ right, - left). 'bounce' is a trampoline: throws marbles off the surface at accel m/s (7 = small hop, 12 = 1.1 s of flight).
 * 'belt' is a conveyor: pulls the speed along the track towards maxSpeed (negative = runs backwards) at accel. 'spin' is a turntable: swirls marbles
 * round the middle of the patch at accel rad/s (+ = clockwise from above). 'trap' is a trapdoor: no floor there while it is open.
 * 'cannon' throws every marble that rolls in, straight away: accel m/s forward, maxSpeed m/s up.
 */
export type PadKind = 'boost' | 'mud' | 'wind' | 'bounce' | 'belt' | 'spin' | 'trap' | 'cannon';
export interface Pad { kind?: PadKind; ribbon: number; s0: number; s1: number; x0: number; x1: number; /** arc offsets, right positive */ accel: number; maxSpeed: number; /** trap: seconds, and 0..1 offset */ period?: number; phase?: number }

export interface Track {
  id: string;
  name: string;
  blurb: string; // one line for the menu
  theme: ThemeId;
  ribbons: Ribbon[];
  obstacles: Obstacle[];
  pads: Pad[];
  length: number; // finish line progress
  spawns: Vec3[]; // 12 start positions
  spawnYaw: number;
  killY: number;
  min: Vec3; max: Vec3; // bounds of all ribbons
  parTime: number; // seconds, a decent bot's time
}
export type ThemeId = 'toybox' | 'candy' | 'volcano' | 'neon' | 'sky' | 'snow' | 'beach' | 'castle' | 'space' | 'jungle';

export const STATUS = { HELD: 0, RACING: 1, FALLING: 2, FINISHED: 3 } as const;

export type SimEventType = 'hit' | 'land' | 'wall' | 'peg' | 'bumper' | 'pad' | 'hop' | 'dash' | 'fall' | 'respawn' | 'shortcut' | 'finish' | 'go';
export interface SimEvent { type: SimEventType; tick: number; i: number; /** other marble or -1 */ j: number; strength: number; x: number; y: number; z: number }

/** ---- Customisation: small JSON object, sanitised by sanitizeLook() in src/render/skins.ts ---- */
export type PatternId = ExtraPatternId | 'solid' | 'swirl' | 'catseye' | 'stripes' | 'dots' | 'galaxy' | 'checker' | 'marbled' | 'beachball' | 'smiley' | 'star' | 'eightball'
  | 'zebra' | 'hearts' | 'bolt' | 'target' | 'peppermint' | 'honeycomb' | 'camo' | 'leopard' | 'web' | 'watermelon' | 'basketball' | 'football' | 'tennis' | 'donut' | 'eyeball' | 'pumpkin' | 'skull' | 'cat' | 'planet' | 'jupiter' | 'lava' | 'disco';
export type ExtraPatternId = 'spiral' | 'halves' | 'tartan' | 'terrazzo' | 'waves' | 'argyle' | 'clover' | 'crescent' | 'paws' | 'notes' | 'bricks' | 'ladybird' | 'bee' | 'baseball' | 'bowling' | 'volleyball' | 'cookie' | 'strawberry' | 'citrus'
  | 'tiger' | 'giraffe' | 'cow' | 'scales' | 'peacock' | 'kiwi' | 'sushi' | 'pizza' | 'panda' | 'fox' | 'frog' | 'pig' | 'robot' | 'alien' | 'ninja' | 'craters' | 'circuit' | 'stained' | 'aurora' | 'coderain' | 'supernova';
export type FinishId = 'glossy' | 'matte' | 'metal' | 'glass'
  | 'frosted' | 'glitter' | 'pearl' | 'crackle' | 'chrome' | 'holo' | 'gold'
  | 'satin' | 'stone' | 'sepia' | 'wood' | 'brushed' | 'negative' | 'neon' | 'ice' | 'pixel' | 'copper' | 'oil' | 'diamond';
export type TrailId = 'none' | 'ribbon' | 'sparkle' | 'smoke' | 'rainbow'
  | 'bubbles' | 'twin' | 'confetti' | 'snow' | 'slime' | 'comet' | 'helix' | 'fire' | 'coins' | 'stardust'
  | 'dotted' | 'racing' | 'leaves' | 'petals' | 'zigzag' | 'ink' | 'embers' | 'fireflies' | 'popcorn' | 'toxic' | 'echo' | 'sparks' | 'rings' | 'aurora' | 'dna' | 'fireworks';
export type HatId = ExtraHatId | 'none' | 'party' | 'crown' | 'propeller' | 'cone' | 'halo' | 'horns' | 'tophat' | 'duck'
  | 'bow' | 'beanie' | 'egg' | 'flower' | 'catears' | 'bunny' | 'chef' | 'cowboy' | 'gradcap' | 'boppers' | 'mushroom' | 'headphones' | 'santa' | 'sombrero' | 'cactus' | 'fin' | 'mohawk' | 'pirate' | 'viking' | 'cake' | 'antlers' | 'unicorn' | 'wizard' | 'ufo';
export type ExtraHatId = 'cap' | 'sweatband' | 'bucket' | 'fez' | 'sprout' | 'cherry' | 'paperhat' | 'beret' | 'hardhat' | 'bowler' | 'bulb' | 'goggles' | 'bearears' | 'boater' | 'icecream' | 'burger' | 'pineapple' | 'cheese' | 'froggy' | 'crab'
  | 'knight' | 'samurai' | 'jesterhat' | 'octopus' | 'snail' | 'penguin' | 'rocket' | 'snowman' | 'campfire' | 'castle' | 'rainbow' | 'dragon';
/** Not only looks: how it rolls too, see SIZES in src/sim/world.ts. */
export type SizeId = 'small' | 'medium' | 'large';
export interface MarbleLook { a: string; b: string; c: string; /** '#rrggbb' */ pattern: PatternId; finish: FinishId; trail: TrailId; hat: HatId; size: SizeId }

/** ---- Rendering ---- */
export interface MeshChunk {
  pos: Float32Array; // 3 per vertex, world space
  col: Uint8Array; // 4 per vertex RGBA; lighting is BAKED into colour. alpha <255 = translucent chunk
  idx: Uint32Array; // CCW front faces; the renderer draws both sides
  cx: number; cy: number; cz: number; rad: number; // bounding sphere
  translucent: boolean;
  far: number; // hide beyond this camera distance (scenery detail); Infinity = always
}
/** A small mesh in local space drawn many times (hats, obstacles, props that move). */
export interface ModelMesh { pos: Float32Array; col: Uint8Array; idx: Uint32Array; rad: number }
export interface SceneTheme {
  skyTop: Vec3; skyHorizon: Vec3; skyBottom: Vec3; // linear 0..1 sRGB values, used as is
  fog: Vec3; fogNear: number; fogFar: number;
  sun: Vec3; // unit vector toward the light
  ambient: number;
}
export interface MarbleDraw {
  x: number; y: number; z: number;
  qx: number; qy: number; qz: number; qw: number;
  r: number;
  skin: number; // index into the skin atlas passed to setSkins
  alpha: number; // 1 normal, <1 ghosted after a respawn
}
export interface ModelDraw { model: number; m: Float32Array; /** column-major 4x4 */ tint: number; /** 1 = as is */ }
/** Camera-facing particles and trail quads: 8 floats each: x,y,z,size,r,g,b,a (0..1). */
export interface Frame {
  eye: Vec3; view: Float32Array; proj: Float32Array; viewProj: Float32Array; // column-major, GL clip space
  time: number;
  marbles: MarbleDraw[]; marbleCount: number;
  models: ModelDraw[]; modelCount: number;
  particles: Float32Array; particleCount: number;
  /** The fog stands this many times further off than the theme says (default 1). */ haze?: number;
  shadows: Float32Array; shadowCount: number; // 8 floats: x,y,z, nx,ny,nz, radius, alpha. dark blobs lying on the track
}
export interface Skin { size: number; /** equirectangular: width=2*size,height=size, RGBA */ pixels: Uint8Array; gloss: number; metal: number; glass: number }
export interface Renderer {
  readonly kind: 'webgl' | 'software';
  setScene(theme: SceneTheme, chunks: MeshChunk[]): void;
  setModels(models: ModelMesh[]): void;
  setSkins(skins: Skin[]): void;
  /** CSS size and pixel scale (0.3..devicePixelRatio). Backing store is the renderer's business. */
  resize(cssW: number, cssH: number, scale: number): void;
  render(f: Frame): void;
  dispose(): void;
}

/** ---- Networking ---- */
/** Star topology: everyone talks to the host only. Peer ids are opaque strings; the host is always HOST_ID to clients. */
export interface Transport {
  readonly isHost: boolean;
  readonly code: string; // room code shown to players
  /** to: a peer id, or null for everyone connected. reliable=false may be dropped or reordered. */
  send(to: string | null, data: Uint8Array, reliable: boolean): void;
  onMessage: (from: string, data: Uint8Array) => void;
  onJoin: (peer: string) => void;
  onLeave: (peer: string) => void;
  /** fatal: the transport is finished. message is written for a player to read. */
  onClosed: (message: string) => void;
  /** smoothed round trip in ms, or -1 */
  rtt(peer: string): number;
  close(): void;
}
export const HOST_ID = 'host';

export interface PlayerInfo { slot: number; name: string; look: MarbleLook; bot: boolean; host: boolean; ready: boolean; points: number; ping: number; connected: boolean }
export interface RaceResult { slot: number; name: string; place: number; /** ms, -1 = did not finish */ time: number; falls: number; points: number }
export type Phase = 'lobby' | 'countdown' | 'race' | 'results';
export interface RoomState {
  phase: Phase; code: string; 
  /** the match: one track id per race, 1..MAX_RACES. trackId = playlist[round-1], rounds = playlist.length. When voting, only the races so far: the list grows by one at each start */ playlist: string[];
  /** everybody votes for the next track, instead of the host picking them all */ voting: boolean;
  /** the tracks to vote on in the lobby and between races (kept during the race that follows), else empty */ ballot: string[];
  /** slot -> index in ballot, or -1 */ votes: number[]; /** the track of the ballot that was drawn, or -1 while votes still count */ drawn: number;
  trackId: string; bots: number; // bots = fill up to this many racers
  /** how much marbles answer to left and right, 0..1: 0 = not at all, 0.5 = a slight lean, 1 = enough to tell good drivers from bad */ steer: number;
  /** how high marbles hop, 0..1: 0 = not at all */ hop: number; /** how quickly a dash comes back, 0..1: 0 = no dashes at all */ dash: number;
  /** knockout: the lowest on points drop out after each race and watch; the last race is a straight final */ knockout: boolean;
  /** slot -> 0 while still in, else the final place of somebody knocked out (99 = came too late to take part) */ out: number[];
  /** how many go out after the current race */ cuts: number;
  rounds: number; round: number; // a cup of `rounds` races; round is 1-based
  players: PlayerInfo[]; results: RaceResult[];
}

/** ---- Session: what the UI and the game loop talk to. Implemented in src/game/session.ts ---- */
export interface SessionLike {
  readonly state: RoomState; // replaced (new object) on every change
  readonly mySlot: number; readonly isHost: boolean;
  /** live simulation of the current race, or null in the lobby. slots -> marble index is identity */
  readonly world: import('./sim/world.ts').World | null;
  readonly track: Track | null;
  /** seconds since the gate opened; negative during the countdown */
  raceTime(): number;
  setInput(bits: number): void;
  /** Advance. Call every animation frame; a worker ticker also calls it when the tab is hidden. now = performance.now() */
  update(now: number): void;
  /** Smoothed pose for drawing marble i: writes x,y,z,qx,qy,qz,qw,vx,vy,vz (10 numbers) */
  pose(i: number, out: Float32Array): void;
  /** Sim events that are safe to show (not re-fired by re-simulation). */
  onEvent: (e: SimEvent) => void;
  onChange: () => void;
  onEmote: (slot: number, emote: number) => void; // 0..7
  /** Host: somebody with another version of the game was turned away. */
  onMismatch: () => void;
  /** The session is over; message is for the player. */
  onClosed: (message: string) => void;
  setName(name: string): void; setLook(look: MarbleLook): void; setReady(r: boolean): void; emote(n: number): void; /** For a track of the ballot. Can be changed until the race starts. */ vote(track: string): void; /** One to five stars. Can be changed at any time. */ rate(track: string, stars: number): void;
  // host only
  /** The whole match: one track per race (1..MAX_RACES, repeats allowed). Lobby, or races that have not started yet. */
  setPlaylist(ids: string[]): void; /** Lobby only: vote on the tracks or use the playlist; how many races when voting; knockout or points. */ setVoting(on: boolean): void; setRounds(n: number): void; setKnockout(on: boolean): void; setBots(fillTo: number): void; setFeel(f: { steer?: number; hop?: number; dash?: number }): void; start(): void; next(): void; toLobby(): void; kick(slot: number): void;
  leave(): void;
}
