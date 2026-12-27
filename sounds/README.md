# Sound files (all optional)

Without any files the game plays built-in synthesized sounds and a little looping tune.
To use your own sounds, put files here with these exact names (change the names or format in `SOUNDS` / `MUSIC` in js/config.js):

| Name in code | File | Played when |
|---|---|---|
| click | click.wav | any button is pressed |
| hover | hover.wav | the mouse enters a button |
| interact | interact.wav | you press E / the E prompt at a door or shop |
| step | step.wav | each footstep while walking (keep it very short) |
| dogBite | dog-bite.wav | a dog catches you |
| bullyHit | bully-hit.wav | a bully catches you |
| carHit | car-hit.wav | a car or motorbike hits you |
| catchKid | catch-kid.wav | you catch the child |
| coin | coin.wav | you pick up money |
| timeUp | time-up.wav | the timer runs out |
| (music) | music.mp3 | background music, loops |

Tips: wav, mp3 and ogg all work. Keep effects under about 1 second and music under a few MB.
Make every effect about the same loudness, then balance them with `volume` per sound and the `AUDIO` mixer in js/config.js.
Free tools and libraries: jsfxr / sfxr (make retro effects in the browser), freesound.org, kenney.nl (CC0 packs). Check each license.

To play a sound anywhere in the code:  `import { playSound } from './audio.js';`  then  `playSound('coin');`
To add a NEW sound: add a line to `SOUNDS` in js/config.js, then call `playSound('yourName')`.
Keys: M mutes or unmutes (there is also a speaker button). Esc pauses the music with the game.
