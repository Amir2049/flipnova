# Wrong Floor 3D — Master Architecture

## Document Status
- Version: 2 (added: Third-Party Tools review, from the "10 GitHub repos for an AAA game" video)
- Last Updated: 2026-12-08
- Engine: Unity 6.3 LTS (6000.3.29f1), C#, URP, PhysX
- GDDs Covered: none (workflow `minimal`); source of requirements is `design/game-brief.md`
- ADRs Referenced: none yet (ten required, listed below)
- Reference build: `prototypes/wrong-floor/` (browser one-shot). It answers design questions only; no code migrates from it.
- TD-ARCHITECTURE: 2026-12-08 — skipped — solo mode
- LP-FEASIBILITY: 2026-12-08 — skipped — solo mode

> ملخص بالعربي: اللعبة مقسومة أربع طبقات. **الأساس**: ساعة المحاكاة، تحميل الغرف، الأحداث، الحفظ، التحكم، والنص العربي. **القلب**: الجاذبية، الحركة، التفاعل، والكاميرا. **المميزات**: قوانين الطوابق كإضافات، والصدى، والمصعد، والمرافق. **العرض**: الواجهة والصوت والمؤثرات.
> المنطق كله C# عادي على ساعة ثابتة 60 مرة في الثانية، فبيتختبر ويتعاد بالظبط. وUnity بيرسم ويوصّل بس.

## Engine Knowledge Gap Summary
Unity 6.x is past the model's training baseline (~2022.3): **HIGH RISK**. Read `docs/engine-reference/unity/` before writing code.

| Domain | Risk | What it means here |
|--------|------|--------------------|
| Rendering (URP 17) | HIGH | Any custom pass (zone volumes, echo ghost) must use the render graph. Compatibility Mode is removed in 6.3. |
| Camera (Cinemachine 3) | HIGH | New namespace `Unity.Cinemachine` and `CinemachineCamera`. Roll to an arbitrary up still needs verifying (QQ-01). |
| UI text (Arabic RTL) | HIGH | UI Toolkit needs the Advanced Text Generator and a dynamic Arabic font. `languageDirection` only exists from 6.5. |
| Physics 3D | MEDIUM | `linearVelocity` and `linearDamping` renames. Gameplay movement avoids Rigidbody dynamics anyway (ADR-0005). |
| Input | MEDIUM | Input System package. The legacy Input Manager is not used. |
| Audio, Scenes, Serialization | LOW | Nothing post-cutoff was sourced. Verify the APIs when they are used. |

## Technical Requirements Baseline
Extracted from `design/game-brief.md`: 14 requirements, all **provisional** (the TR registry is absent).

| Req ID | System | Requirement | Domain |
|--------|--------|-------------|--------|
| TR-gravity-001 (provisional) | Gravity | Axis-aligned gravity in 6 directions per zone volume; a room default; devices switch a zone's direction | Core |
| TR-gravity-002 (provisional) | Gravity | Each body (player, crate) falls along the gravity at its centre; a change is immediate and announced | Core |
| TR-move-001 (provisional) | Movement | Third-person walk/run/jump relative to the camera and the current up; push crates sideways only | Physics |
| TR-camera-001 (provisional) | Camera | Behind-the-back camera, mouse/stick orbit, collision pull-in, smooth roll to the new up with forward preserved | Camera |
| TR-echo-001 (provisional) | Echo | Record up to 6 s of the player at the fixed tick, replay in a loop, the echo presses plates and switches, and nothing collides with it | Core |
| TR-rules-001 (provisional) | Interaction | Switches (toggle, timed), pressure plates (any body / crate only), doors and gates driven by conditions | Core |
| TR-room-001 (provisional) | Rooms | Floors of three rooms (learn, use, twist), exit conditions, restart room, respawn at the last safe ground | Core |
| TR-hub-001 (provisional) | Hub | Lobby and elevator between floors with display sequence and lines | Feature |
| TR-dialogue-001 (provisional) | Attendant | Event-triggered subtitled lines; dry nudge at 90 s stuck, plain hint at 135 s | Feature |
| TR-ui-001 (provisional) | UI | Arabic RTL title, HUD, pause, results, subtitles, elevator display | UI |
| TR-save-001 (provisional) | Save | Persist floor reached, run stats (time, falls, echoes), settings; checkpoint on room entry | Core |
| TR-audio-001 (provisional) | Audio | SFX for jump, land, gravity shift, switch, door, record, elevator; mute | Audio |
| TR-laws-001 (provisional) | Floor Laws | New floor laws (time, light, mirror, scale) plug in without changing Core | Core |
| TR-imprint-001 (provisional) | Rule Imprints | A learned rule can be carried to a later floor (thin stand-in first) | Feature |

## System Layer Map
```
┌──────────────────────────────────────────────────────────────────────────┐
│ PRESENTATION  UIScreens(UI Toolkit) · SubtitleView · ElevatorView · HUD  │
│               AudioDirector · ZoneVFX · EchoGhostView · CourierView       │
├──────────────────────────────────────────────────────────────────────────┤
│ FEATURE       FloorLaw plug-ins (GravityLaw, EchoLaw, later Time/Light…)  │
│               EchoRecorder/EchoPlayback · RoomDirector · HintTimer        │
│               ElevatorHub · Attendant (dialogue) · RunStats · Imprints    │
├──────────────────────────────────────────────────────────────────────────┤
│ CORE          GravityField · KinematicMover · PlayerController · Crates   │
│               Interaction (Switch, Plate, Door, Exit) · CameraRig         │
│               SafeGround/Respawn                                          │
├──────────────────────────────────────────────────────────────────────────┤
│ FOUNDATION    SimClock (fixed 60 Hz) · SimWorld (tick order) · EventBus   │
│               SceneFlow (additive room scenes) · InputService · SaveService│
│               TextService (Arabic, ATG) · Config (ScriptableObjects)      │
├──────────────────────────────────────────────────────────────────────────┤
│ PLATFORM      Unity 6.3 · URP · PhysX queries · Input System · OS         │
└──────────────────────────────────────────────────────────────────────────┘
```
Rule: a layer calls only downward. Upward communication goes through EventBus events. Core and Foundation systems in HIGH/MEDIUM domains: CameraRig (Cinemachine 3, HIGH), TextService (ATG, HIGH), KinematicMover (PhysX queries, MEDIUM), InputService (MEDIUM).

## Module Ownership

### Foundation
| Module | Owns | Exposes | Consumes | Engine APIs |
|--------|------|---------|----------|-------------|
| SimClock | tick count, accumulator, pause | `Tick` event, `TickIndex`, `Dt` | Unity `Update` time | `Time.unscaledDeltaTime` (LOW) |
| SimWorld | ordered list of `ISimTickable` | `Register/Unregister`, runs one tick | SimClock | none (plain C#) |
| EventBus | typed event channels | `Publish<T>`, `Subscribe<T>` | — | none |
| SceneFlow | which room scene is loaded | `LoadRoom(RoomId)`, `OnRoomReady` | RoomDefinition | `SceneManager.LoadSceneAsync(Additive)` (LOW, verify) |
| InputService | the current `InputFrame` | `Current` (sampled once per tick) | Input Actions asset | `UnityEngine.InputSystem` (MEDIUM) |
| SaveService | `SaveData` file | `Load`, `Save` | RunStats, Settings | `Application.persistentDataPath`, `JsonUtility` (LOW) |
| TextService | line tables (ar) | `Get(LineId)` | DialogueTable assets | UI Toolkit ATG, dynamic font (HIGH) |

### Core
| Module | Owns | Exposes | Consumes | Engine APIs |
|--------|------|---------|----------|-------------|
| GravityField | zones, their state index, room default | `GravityAt(pos)`, `SetZoneState`, `SetRoomDefault` | ZoneAuthoring | none |
| KinematicMover | nothing global; per-body box and velocity | `Move(body, delta) → hits` | collision layer, GravityField | `Physics.BoxCast`/`OverlapBox`/`ComputePenetration` (MEDIUM, verify) |
| PlayerController | player body state (pos, vel, grounded, facing) | `PlayerState` read-only | InputService, CameraRig basis, GravityField, KinematicMover | none |
| Crates | crate bodies | `CrateState` | GravityField, KinematicMover | none |
| Interaction | switch, plate, door, exit states | `Use(actor, pos)`, `IsPressed(id)`, conditions | bodies' bounds, echo bounds | none |
| CameraRig | camera up, forward, pitch, distance | basis for movement, `ViewPose` | PlayerState, GravityField | Cinemachine 3 or a custom rig (HIGH, QQ-01) |
| SafeGround | last safe pose and world state | `Respawn()` | PlayerState, GravityField, Interaction | none |

### Feature
| Module | Owns | Exposes | Consumes |
|--------|------|---------|----------|
| FloorLaw (per law) | that law's rules and state | `IFloorLaw` | Core modules, EventBus |
| EchoRecorder/Playback | recordings (`EchoFrame[]`), playhead | `IEchoService` | PlayerState, Interaction |
| RoomDirector | room timer, exit check, restart | `OnRoomCleared`, `RestartRoom` | Interaction, SceneFlow |
| HintTimer | stuck timer and hint level | events to Attendant | RoomDirector |
| ElevatorHub | ride state and display sequence | `Ride(to)` | SceneFlow, RoomDirector |
| Attendant | line queue | `Say(LineId)` | EventBus (gravity changed, fall, echo, hint) |
| RunStats | time, falls, echoes, restarts | read-only | EventBus |
| Imprints | learned rules list | `Has(LawId)` | RoomDirector (floor cleared) |

### Presentation
Views subscribe to events and read state. They never write gameplay state. They interpolate between ticks with the clock's alpha.

```
Presentation ──reads──▶ Feature ──calls──▶ Core ──calls──▶ Foundation ──▶ Unity
     ▲                     │                 │
     └──── EventBus ◀──────┴─────────────────┘
```

## Data Flow

### 1. Tick (fixed 60 Hz, single thread, main thread)
```
InputService.Sample ─▶ EchoRecorder.Capture(prev state) ─▶ FloorLaws.PreTick
 ─▶ GravityField resolve per body ─▶ PlayerController (move, jump, push)
 ─▶ Crates ─▶ EchoPlayback.Advance (+ replayed Use) ─▶ Interaction (plates, timers, doors)
 ─▶ RoomDirector (exit, fall/respawn, hints) ─▶ EventBus flush ─▶ RunStats
```
Then on each `Update`: CameraRig smooths the up and the orbit, and the views draw with the tick alpha. All calls are synchronous inside the tick. Events are queued during the tick and delivered at its end, so no system sees half a tick.

### 2. Events
`GravityChanged(body, dir)`, `PlatePressed(id)`, `SwitchUsed(id, actor)`, `DoorChanged(id, open)`, `EchoRecorded(frames)`, `PlayerFell`, `RoomCleared(id)`, `HintDue(level)`, `LineRequested(id)`. Producers are Core and Feature. Consumers are Feature and Presentation.

### 3. Save / load
SaveService writes `SaveData {version, floorReached, roomId, stats, imprints, settings}` as JSON on room entry and on quit. Mid-room state is never saved: a room always loads fresh, the same as the restart key.

### 4. Initialisation order
`Boot` scene: Config → SimClock → EventBus → InputService → SaveService → TextService → SceneFlow. Then the persistent `Game` scene with CameraRig, UI and Audio, then the first room loaded additively. The room's authoring components register with GravityField, Interaction and FloorLaws, and then SimWorld starts ticking.

## API Boundaries (C#)
```csharp
public enum GravityDir : byte { Down, Up, NegX, PosX, NegZ, PosZ }

public interface ISimTickable { int Order { get; } void Tick(in SimContext ctx); }   // ctx: tick index, dt, input
public readonly struct InputFrame { public readonly Vector2 Move, Look; public readonly bool Run, Jump, Use, Record, Restart; }

public interface IGravityField {
    GravityDir GravityAt(Vector3 worldPos);          // invariant: deterministic for the same state
    void SetZoneState(ZoneId id, int stateIndex);    // only called inside a tick
    void SetRoomDefault(GravityDir dir);
}
public interface IKinematicMover { MoveResult Move(BodyId body, Vector3 delta, GravityDir g); } // per-axis sweep, no tunnelling at max speed
public interface IInteraction {
    bool TryUse(Vector3 from, ActorKind who);       // player or echo; nearest within use radius
    bool IsPressed(PlateId id);
}
public interface IFloorLaw { LawId Id { get; } void Begin(RoomContext room); void Tick(in SimContext ctx); void End(); }
public interface IEchoService { bool IsRecording { get; } void ToggleRecording(); IReadOnlyList<EchoPlayback> Active { get; } }
public interface IAttendant { void Say(LineId id, Speaker who = Speaker.Attendant); }
public interface ISaveService { SaveData Load(); void Save(SaveData data); }
```
Invariants: gameplay state changes only inside `Tick`. Views read only. Every tunable value lives in a ScriptableObject config, never a literal. Gameplay randomness uses one seeded generator. Echo frames store positions and actions, not inputs.

## ADR Audit
No ADRs exist. Coverage: 0 of 14 requirements covered, 14 gaps, all listed below.

## Required ADRs
**Foundation (before any code):**
1. ADR-0001 Simulation clock and determinism: a custom fixed 60 Hz tick vs `FixedUpdate` → TR-echo-001, TR-gravity-002
2. ADR-0002 Scene and room structure: persistent Game scene plus additive room scenes → TR-room-001, TR-hub-001
3. ADR-0003 Event communication: typed C# EventBus vs ScriptableObject channels → TR-dialogue-001, TR-ui-001
4. ADR-0004 Arabic UI: UI Toolkit with ATG and a dynamic font, fallback plan → TR-ui-001

**Core:**
5. ADR-0005 Kinematic movement and collision under axis gravity (custom sweeps, no Rigidbody dynamics) → TR-move-001, TR-gravity-001/002
6. ADR-0006 Camera rig with gravity roll: Cinemachine 3 vs custom → TR-camera-001
7. ADR-0007 Echo recording format and replay rules → TR-echo-001, TR-rules-001

**Feature (before the system is built):**
8. ADR-0008 Floor Law plug-in model → TR-laws-001, TR-imprint-001
9. ADR-0009 Room authoring data: ScriptableObjects plus authoring components → TR-room-001, TR-rules-001
10. ADR-0010 Save format and versioning → TR-save-001

**Defer:** zone volume and echo ghost shaders (render graph), the audio mix.

## Third-Party Tools Review
Reviewed on 2026-12-08: the ten open-source repos from the video "10 GitHub repos to make an AAA game with Claude Code". Each one is judged against this game: an indoor puzzle game on Unity 6.3, with axis gravity and no open world, terrain, crowds or combat.

> ملخص: معظم المكتبات العشرة معمولة لـ Godot أو لمحرك C++ مكتوب من الصفر أو لألعاب العالم المفتوح. هناخد منهم اللي يفيد Wrong Floor بس.

| Repo | What it is | Verdict for Wrong Floor 3D | Why |
|------|-----------|----------------------------|-----|
| Material Maker | Procedural PBR texture tool (MIT, exports texture maps) | **ADOPT as an art tool** | Makes the floors' tile, wood, brass and stone textures with no painter. It runs outside the game, so nothing enters the build except PNGs |
| Effekseer | Particle effects editor and runtime | **CANDIDATE — spike first** | Could make the gravity-shift, echo and elevator effects. A Unity 6.3 / URP render-graph plugin is NOT SOURCEABLE this run (the search found no page). Fallback: Unity's own VFX Graph / Particle System |
| Recast/Detour (recastnavigation) | Navigation meshes, crowds | **USE UNITY'S BUILT-IN** if ever needed | No enemies or crowds in the slice. Rana's echo follows a recorded path, not a navmesh. Unity's AI Navigation package covers navmeshes |
| Jolt Physics | Multi-core rigid-body physics | **NOT USED** | ADR-0005 keeps movement kinematic for exact echo replay. Unity ships PhysX for the few rigid bodies we may want |
| ozz-animation | C++ skeletal animation runtime | **NOT USED** | Unity's Animator covers the courier, and the style is simple shapes |
| meshoptimizer | Mesh simplification and compression | **NOT USED** | Rooms are simple geometry with a small polygon budget |
| FastNoise2 | Fast noise generation (C++) | **NOT USED** | No procedural terrain. Unity.Mathematics has noise for small touches |
| Terrain3D | Terrain system for Godot 4 | **NOT APPLICABLE** | Godot only, and there is no outdoor terrain |
| Voxel Tools | Voxel module for Godot | **NOT APPLICABLE** | Godot only, and the world is not voxels |
| The Forge | Cross-platform C++ rendering framework | **NOT APPLICABLE** | It replaces an engine's renderer, and we use Unity URP |

Rule kept: a library enters only through an ADR or an Allowed Libraries entry, with its licence recorded.

## Architecture Principles
1. **The simulation is plain C# on a fixed tick.** It is deterministic, testable in EditMode, and Unity only draws it and feeds it input.
2. **A floor law is a plug-in.** A new floor adds one `IFloorLaw` and its authoring components, never an edit to Core.
3. **Readable rules beat realistic physics.** Axis-aligned gravity, box bodies and no hidden forces, so every puzzle can be reasoned about.
4. **Data, not code, describes rooms.** Rooms are scenes built from authoring components, and every number lives in config assets.
5. **The prototype is a reference, not a codebase.** Its findings inform the design; its code is rewritten.

## Open Questions
| ID | Summary | Priority | Resolution |
|----|---------|----------|-----------|
| QQ-01 | Can Cinemachine 3 roll smoothly to an arbitrary up (world-up override) with forward preserved, or do we write the rig? | High | ADR-0006 with a spike |
| QQ-02 | Does UI Toolkit ATG in 6.3 shape Arabic correctly in builds (the UUM-72549 fix)? | High | ADR-0004 with a spike |
| QQ-03 | Box vs capsule for the courier's body: does a box catch on edges when gravity turns? | Medium | ADR-0005 |
| QQ-04 | Rule Imprints design: what exactly is carried between floors? | Medium | design note, then ADR-0008 |
| QQ-05 | The Unity project is not created yet: it must be made in Unity Hub (6000.3.x, URP 3D template) at the repo root | High | the developer, before coding |
