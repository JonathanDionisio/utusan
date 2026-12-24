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
