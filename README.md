# Pabili Po!

A 3D/2D errand game for the browser.

## Run it
Browsers block ES modules from `file://`, so serve the folder:

    cd pabili-po
    python3 serve.py                 # then open http://localhost:8000

serve.py is a tiny server that tells the browser not to cache files, so new versions always show up.
If something looks like an old version, hard-refresh once (Ctrl+Shift+R) or use a private window.

## Where things are
| File | Job |
|---|---|
| serve.py | Local web server with caching turned off |
| index.html | Page structure: HUD, dialog, shop, start screen |
| css/style.css | Look of the HTML panels |
| js/config.js | Data to tweak: stores, names, limits, dialogue lines |
| js/utils.js | Small helpers (random, clamp, getElementById) |
| js/state.js | The game's memory (score, current chore...) |
| js/engine.js | Three.js scene, camera, lights, sprite/texture helpers |
| js/sprites.js | 2D art drawn with canvas code |
| models/houses.glb | The 3D house designs (6 houses in one file) |
| js/models.js | Loads the .glb, splits it into houses, merges meshes |
| js/lib/GLTFLoader.js | Three.js helper that reads .glb files |
| js/animation.js | Plays Aseprite sprite-sheet animations |
| sprites/player.png + player.json | The player's sprite sheet (placeholder: replace with your Aseprite export) |
| js/npc.js | NPC people and their 3 idle animations (one shared base class) |
| js/portraits.js | NPC face pictures beside the dialogue box and in shops |
| js/audio.js | All sound: playSound('name'), music, mute (works with or without sound files) |
| sounds/ | Optional sound files (see sounds/README.md) |
| js/world.js | Buildings, barricades, collision |
| js/entities.js | Player, dogs, bullies: movement and chasing |
| js/children.js | Children you must fetch: they flee, follow, and escape |
| js/coins.js | Random coins and bills on the street |
| js/scoreboard.js | Saves and loads high scores (localStorage) |
| js/timer.js | Countdown clock and win/lose decision |
| js/vehicles.js | Cars and motorbikes: drive, turn at barricades, stun on hit |
| js/ui.js | Shows dialogs, shop, HUD, toasts |
| js/tasks.js | Game rules: chores, repeat/cancel, buying, rewards |
| js/input.js | Keyboard + joystick to a movement vector |
| js/main.js | Wires everything and runs the game loop |

Import order (no circles): utils, config, state > engine > sprites > world > entities > ui > timer > tasks > main
