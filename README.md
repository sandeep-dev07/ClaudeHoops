# Claude Hoops (unofficial) — v0.3

A tiny, manually enabled basketball companion for claude.ai. Not affiliated with or endorsed by Anthropic.

## Install locally
1. Extract the ZIP to a folder. Keep the folder in a permanent location.
2. In Chrome, open chrome://extensions.
3. Enable Developer mode and choose Load unpacked.
4. Select the extracted folder containing manifest.json.
5. Open or reload claude.ai, pin the extension, and click its basketball icon.
6. Click outside the prompt composer. Left/Right arrows: walk and dribble. Down: hold to crouch. Up: jump shot. Space: hold to charge shot power, release to shoot. Escape: cancel aiming. Mouse click/drag and release still works.
7. Click the toolbar icon again to remove the companion.

## Design and implementation
- Only the pet, ball, and hoop are visible, apart from the aiming guide during mouse aiming or keyboard shot charging.
- The miniature court aligns to the prompt composer; it is a separate transparent overlay.
- An articulated original Canvas pet with clay-like shading, head tilt, joint motion, and dynamically located ball pickup.
- Real-time gravity, spin, solid rim/backboard, floor bounce, and restitution. Smooth acceleration, dynamic jump arc and dribble bounce, shot charging and net reaction.
- Automatic fetch, pickup, and return to the chosen shooting position after each throw, including misses.
- The icon enables the game only on the current Claude tab, and a full page reload resets it.
- No backend, accounts, external dependencies, analytics, or reading prompts and replies.
- The activeTab and scripting permissions let the user explicitly activate the overlay. The script looks for the prompt element's geometry, not its contents.

## Testing
Open preview.html in a browser for a standalone, non-Claude test playground. Run node test.js for the automated physics tests.
The live composer anchor is heuristic and may require adjustment if Claude changes its website. This first prototype uses procedural 2D/2.5D artwork rather than the full original illustration or a 3D rig.



## License

Claude Hoops is available under the [MIT License](LICENSE).
