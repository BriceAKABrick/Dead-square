# Guide for AI agents working on Dead Square

Third-person zombie shooter for phones, set in the real downtown of Crown Point, Indiana, on a snowy Christmas-time night. Plain JavaScript, custom WebGL2 renderer, no libraries, no bundler, no build step.

## What the owner wants

- The town is the real Crown Point. Keep streets and building placement accurate to the map and Street View.
- Not flat-looking graphics. Rich lighting, reflections and detail matter.
- Gameplay must not feel bland: every new feature needs animation, sound and HUD feedback.
- Gun sounds are real recordings and match each gun's fire rate.
- Phone first: touch controls, portrait and landscape. The owner usually works from a phone, so explain things simply.
- Original names for power-ups, drinks and characters. No names from other games, and no real business names.

## How it fits together

Classic `<script>` tags, not modules. `index.html` loads them in order, and every top-level `const`/`let` in `src/game/` is shared by all the game files. So:

- **No imports or exports.** Just use the name.
- **A name can be declared at top level only once** across `src/game/`, `src/data/` and the globals `GL`, `W`, `TOWN`, `MODELS`, `SOUNDS`.
- **A new file needs a `<script>` tag in `index.html`**, before `main.js`.
- Code that runs while loading can only use names from earlier files. Code inside functions can use anything.

| File | What is in it |
|---|---|
| `src/game/config.js` | **Start here.** Guns, enemies, missions, power-ups, drinks, prices, gate and box positions |
| `src/game/missions.js` | `begin(id)`, the five missions, the Rounds director, shop placement, win and lose |
| `src/game/combat.js` | `hurtZ`, `hurtP`, `boom`, `shoot`, `reload`, aim assist |
| `src/game/simulation.js` | `update(dt)`: movement, zombie AI, pickups |
| `src/game/spawning.js` | `spawn(kind)` through a boarded doorway, or `spawn(kind, [x, z])` out of the snow (the Bride only) |
| `src/game/barriers.js` | Boarded doorways: finding the spots, tearing, climbing, boarding up, drawing |
| `src/game/shops.js` | Mystery box, wall guns, drinks, forge, tree trap, dash |
| `src/game/powerups.js` | `dropPw`, `grant` |
| `src/game/streets.js` | Barricades and paid gates |
| `src/game/audio.js` | `SND.*` for every sound, `play(name)` for recordings |
| `src/game/characters.js` | Skeleton poses. `drawZ` zombies, `drawP` player |
| `src/game/guns-art.js`, `props.js`, `draw-world.js` | Things drawn from boxes and tubes |
| `src/game/feedback.js` | `float`, `feed`, `slam`, `flashC` |
| `src/game/hud.js`, `menus.js`, `input.js`, `camera.js`, `save.js`, `main.js` | As named |
| `src/world.js` | Builds the town once at load: textures, buildings, collision, pathfinding (`W.*`) |
| `src/engine.js` | Renderer (`GL.*`) and shaders |
| `src/data/town.js` | Street, building and courthouse outlines |
| `src/data/models.js`, `src/data/sounds.js` | **Generated and huge. Never open or hand-edit.** |

### Names you will see everywhere

- `G` current match (`G.rounds` is true in Rounds mode), `P` player, `Z` zombies, `T` time in seconds.
- `FX` particles, `BEAMS` tracers, arcs and rings, `DROP` pickups, `NADE` thrown bombs, `ALLY` survivors.
- `sv` saved progress. `mode` is `menu`, `play`, `pause` or `card`.
- Gun fields: `n` name, `d` damage, `rpm`, `sp` spread, `p` pellets, `m` magazine, `rl` reload seconds, `rg` range.
- Doorway fields (`ENT` list): `b` boards still up, `fx`,`fz` the ground in front. A zombie still in a doorway has `z.en`.
- Zombie fields: `gait` 0 shuffle, 1 jog, 2 sprint, `sw` swing in progress, `am` which attack, `sg` staggered, `up` rising from the ground (0 to 1), `dn` knocked down, `cr` crawling, `dead` seconds since death.
- Units are metres. `x` is east, `z` is south, and `[0, 0]` is the centre of the courthouse.

### Drawing

Everything is redrawn each frame, so call these from a draw function:

- `GL.bx(M, x,y,z, sx,sy,sz, [r,g,b], e)` box. `GL.tb(M, x,y,z, radius, length, color, e)` tube.
- `e` above 0 glows. `e` below 0 is metal, where -0.1 is shiny and -0.5 is dull.
- `GL.pt(x,y,z, size, r,g,b, 2)` soft glow. `glow(x,y,z, radius, color, strength)` a real light. Only 8 lights are used at once.
- `jt(parent, x,y,z, rx,ry,rz)` makes the placement matrix `M`. `sc(M, k)` scales it.

## Recipes

- **Tune a gun, enemy or price:** edit `config.js`. If you change `rpm`, listen to it, because the recording is replayed per shot.
- **Add a power-up:** add it to `PW` in `config.js`, its effect in `grant` (`powerups.js`), its 3D icon in `icon` (`props.js`) and, if it is timed, its HUD icon in `ICO` (`hud.js`).
- **Add a drink:** `PK` in `config.js`, effect in `perk` and `lose` (`shops.js`), placement in `begin` (`missions.js`), its sign in `drawPerk` (`props.js`), its icon in `ICO` (`hud.js`) and its letter on the minimap (`hud.js`).
- **Add a gun:** add it to the end of `GUNS` in `config.js`, so saves keep working. The per-gun lists must grow with it: `RES`, `FN`, `VO` in `audio.js`, `gun` in `guns-art.js`, and the hand positions in `drawP`. Also check places that list gun numbers, such as the mystery box in `shops.js`.
- **Add a mission:** `CALLS` in `config.js`, its setup in `begin` and its rules in `mission` (`missions.js`).
- **Block or open an area:** add to `GATES`. After changing collision at runtime, call `block(...)` so zombies path around it.
- **Rebuild characters:** `cd tools && node bake.js`. Rewrites `src/data/models.js`.
- **Rebuild sounds:** see the notes at the top of `tools/sounds.py`.

## How the dead behave

- They only enter through set doorways: walk up inside, tear six boards off, climb the sill, then hunt. Up to two tear at once. They swipe through gaps at a player who stands too close.
- Later rounds jog, then sprint (`JOG`, `SPRINT` in `config.js`). The last two of a round always sprint.
- They turn at a limited rate, so a crowd forms a train the player can lead around. Attacks wind up for `SWING` seconds and can be backed out of. In Rounds an ordinary hit takes `ROUNDHIT` health.
- Heavy hits stagger them. Blasts and body shots can leave crawlers.
- `ENTGAP` sets how many doorways there are. Bigger number, fewer doorways.

## Rules that prevent known bugs


- Anything solid a zombie can touch must also be in the path grid (`block`), or zombies get stuck on it and the round never ends.
- `WALL` and shop positions must be reachable, and the square must stay sealed until a gate is bought. The test checks the seal.
- Save data lives under the key `dead-square-1`. Only add fields. Never rename or reorder them.
- Keep the OpenStreetMap credit in the menu.
- Sound can only start after a tap. `audio()` handles that.

## Testing

```
npm install --no-save playwright && npx playwright install chromium
npm test                 # bots play all five missions and Rounds
npm test -- --shots      # also saves screenshots to tests/shots
```

Run it after every gameplay change. In the browser console, `DS` gives direct control: `DS.begin('r')`, `DS.G.pts = 99999`, `DS.grant('bell')`, `DS.dropPw(x, z, 'frz')`, `DS.give(4)`, `DS.spawn('brute')`.

Automated tests cannot judge phone frame rate, sound balance or fun. Ask the owner to play and report.

Run `npm run format` before committing. Pushing to `main` deploys to Vercel once the repo is connected.

## Ideas for next, in order

1. Fixes from the owner's own playtesting.
2. Courthouse interior as a paid unlock in Rounds: halls, courtroom, clock tower.
3. A main quest that gives Rounds an ending.
4. Hit reactions by body part, and a special enemy round.
5. Stats page, daily challenges, outfits.
6. Two-player co-op.
