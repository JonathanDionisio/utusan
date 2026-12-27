# Making the player sprite in Aseprite

1. Draw every frame on the SAME canvas size (for example 32 x 48 px). Put the feet at the bottom edge.
   Draw the side view facing RIGHT. The game mirrors it for walking left (set PLAYER_SPRITE.facing in js/config.js if you draw it facing left).
   The `_up` and `_down` views are never mirrored, so draw them as they should look.
2. In the timeline, add Tags (right-click the frames > New Tag, or press F2 on a selection):
   - `idle`  (required, 1 or more frames)
   - `walk`  (required)
   - optional: `walk_up`, `walk_down` (and `idle_up`, `idle_down`) if you draw the front/back views
3. Set each frame's duration (double-click the frame) in milliseconds, for example 130 for walking.
4. File > Export Sprite Sheet:
   - Layout: Sheet Type "By Rows" or "Horizontal Strip"
   - Sprite: do NOT tick "Trim Sprite" or "Trim Cels" (every frame must keep the same size)
   - Borders: leave padding at 0
   - Output: tick "Output File" -> player.png, and "JSON Data" -> player.json, format "Array"
   - Meta: tick "Tags"
5. Put both files in this folder (replace the placeholders) and refresh the game (Ctrl+Shift+R).
   If the files are missing or broken, the game falls back to the sprite drawn in code.

# NPC portraits (the faces beside the dialogue box)

Put all the faces on ONE canvas in Aseprite, then export `portraits.png` and `portraits.json` into this folder.
Easiest way: use the Slice tool (press S) and drag a slice around each face, then
File > Export Sprite Sheet > Output: PNG + JSON Data (Array), Meta: tick **Slices**.
Each slice becomes one portrait, so faces can be different sizes and anywhere on the canvas.

Other ways: export one frame per face (JSON as usual), or set `PORTRAIT_SHEET.cell` in js/config.js to the size of
one equal-sized cell, for example `[64, 64]`, and the game cuts the picture into a grid and skips empty cells.

Every NPC gets a different face (shuffled each game). To give a person a fixed face, fill in `NPC_PORTRAITS` in js/config.js.
If the files are missing, the game draws a simple face from each NPC's colors instead.
