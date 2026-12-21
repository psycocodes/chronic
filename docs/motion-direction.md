# Chronic motion direction for Sol

Match the private contact sheet at rest. Keep the crop, grain, paper folds, shadows, halftones and photographed edges exactly in register. Preserve Pixelta for display type and the original receipt, LCD and typewriter faces inside the props. Load fonts before measuring live text. Fit the whole portrait composition as one unit. Never stretch it or animate the background texture.

Use the supplied choreography where available. Other timings below are proposed, in milliseconds, with distances at a 360 px card width. Use the mock’s `cubic-bezier(.2,.75,.25,1)` for UI arrivals. Keep controls responsive throughout.

## From home to the deck

| Surface | IN | IDLE | OUT |
| --- | --- | --- | --- |
| Homepage | Show the photographed wall immediately. Raise the wordmark 13 px into place over 320. Fade bubbles in over 220, starting 80 later. | Hold the composition. Press a button down 2 px for 80, release over 120. | Leave the wall in place under the input dialog. For room entry, dissolve the foreground over 160. |
| Onboarding | Fade the backdrop over 140. Lift the dialog 12 px over 220. On step changes, bring content in from 12 px ahead over 160, reversing for Back. | Keep the stepper and fields stationary. Show validation immediately beside the field. Announce real import progress without simulated counting. | Fade the panel over 140. Restore focus on cancel. On success, open the deck from the activating control. |
| Room | Reuse the wall and bubbles. Raise the room window 12 px over 240. Show code and roster together. | Fade only a new member in over 160. Keep copy feedback in a reserved status line. No replay on polling. | Crossfade recap cards in place over 180. Keep arrows, pips and focus stable. On leave, fade the window over 140. |
| Deck | Expand the frame from the trigger bounds over 440. If unavailable, fade in over 180. Start the scene once visible. | Hold the readable result until navigation. Keep controls and progress outside the moving art. | On Next, wipe the old surface toward the left over 340. Reverse for Back. Close toward the trigger over 230 and restore focus. |

## Personal deck

- **IN** plays once per card. For separate headline copy, fade and slide into place over 310, starting 100 after opening from 12 px below, or 35 after navigation from 22 px right on Next and left on Back. Start the prop at 160 on open or 95 on navigation. Keep printed labels attached to their props. Let each numbered renderer own its entire entrance.
- **IDLE** holds the final result. Revisit settled, with replay only on request. Freeze the globe for stills.
- **OUT** is shared by all cards. Cancel playback immediately. Over the incoming card, clip a flat layer of the previous background color toward the left on Next or right on Back, fading from 85% to zero over 340. Skip the layer for matching colors. Never rewind the prop.

| Card | IN | IDLE |
| --- | --- | --- |
| 01 · Days grid | Show the final Pixelta total immediately. Fill pink squares in reading order over 600, ending at the displayed full-day count. | Hold the complete grid, including all unused outlines. |
| 02 · Peak month | Use motion/02. Turn January forward over the photographed rings to the recorded month. January needs no turn. | Hold the seasonal page with a star only for a valid peak day. |
| 03 · Receipt | Reveal the paper from the fixed binder clip down to the barcode over 440. Keep ink registered to the paper. | Hold the ranking, privacy marks and gold stars. |
| 04 · Balloons | Lift the balloon tops 14 px over 520, then ease down 2 px over 200. Move each percentage with its balloon and anchor strings at the knot. | Hold the bouquet at rest. |
| 05 · Keyhole | Keep bronze and road fixed. Reveal the total over 180. Let the distant balloon ascend 6 px over 900 inside the aperture. | Hold above the vanishing point. |
| 06 · Globe | Fade the lime dots onto black paper over 240. | Turn the land through the fixed dot field at the mock’s 9 s per revolution, linear, at most 30 fps. Provide pause or use a still. |
| 07 · Nokia | Keep handset and fabric fixed. Reveal LCD rows top to bottom at 70 intervals. | Hold both percentages and status icons without flicker. |
| 08 · Claw | Use motion/08’s 4.7 s rig. Travel, drop, grip, then lift. Compress the plush only at contact. | Suspend the winning app behind glass. Keep the stat tape in front. |
| 09 · Drawer | Use motion/09’s 4.2 s timeline. Slide the drawer and printed report vertically together behind the fixed lip. | Hold open with both bars visible. |
| 10 · Envelope | Use motion/10. Wait 670, then lift the note over 2100 behind the pocket. | Hold the app and year above the stationary wax seal. |
| 11 · CRT | Light the three screens top to bottom at 90 intervals. Trace the hourly line left to right over 540 inside the bottom glass. | Hold the peak hour and full curve. No flashing or rolling scanlines. |
| 12 · LED sign | Switch on the upper dot matrix over 160, then the lower sign over 120. | Hold both messages. Keep pole, sky and clouds still. |
| 13 · Christmas puzzle | Keep plaid, lights and tree fixed. Seat the two cream stat pieces from 6 px above over 220 each, 100 apart. | Hold the exact photographed spacing and shadows. |
| 14 · Typewriter | Use motion/14. Feed the sheet, strike keys with the ink, return the carriage at line breaks. | Leave the final line above the roller and all keys released. |
| 15 · UFO cats | Reveal the red beam from saucer to floor over 320. Fade in the matching cat and accessory together over 240, then the Pixelta title over 180. | Hold the portrait and type. End here. Keepsake (16) is deferred. |

If an element is baked into a photograph, keep it still. In particular, wait for isolated category balloons and the small hot-air balloon before moving them independently. Never cut holes in a flattened reference or show sample figures as personal data.

## Integration checks

- Use the numbered modules under `web/public/assets/wrapped/motion/` with their relative assets intact. Map by stat, since missing data can change deck order. Pass live values and labels explicitly. Hide standalone controls with `controls:false` on 02/14 and `showReplay:false` on 09.
- **Cancel** on navigation, close, replay, pause, page hide or unmount. Invalidate the visit token, cancel frames, timers and animations, remove the wipe and stop audio. Call `destroy()` on discarded mounts. Check the token after imports and any `ready` promise. Destroy stale mounts and keep live text readable if art fails. Resume from rest after hiding.
- **Settle** on reduced-motion entry or a change to Reduce, including mid-scene. Cancel first, then render without wipes, delays, counters or loops. Mount 02/09/10/14 with `autoplay:false`. **08 needs `reducedMotion:true`** for the lifted pose. Autoplay off alone leaves the claw at the start. Use this path for revisits and exports too. Wait for fonts and artwork before capture. Only 02/09/10 expose `ready`.
- **Accessibility** Keep keyboard navigation available during playback. Announce the final stat once as text, hide duplicate animated lettering from assistive technology and retain visible focus. Never require motion or sound to understand a result.
- **Sound** Default to muted. Honor the saved choice in `web/src/sound.js` and call `sound.wake()` on a gesture. After opt-in, use one tap per button or one directional whoosh per transition. Call `sound.stop()` on mute and cancellation. It cannot stop a renderer’s private audio. Keep 14 silent and omit 02’s `replay({sound:true})` unless the same mute action also stops that audio.
- **Check** rapid Next → Back → Close during a page turn, Reduce mid-lift, mute mid-cue and export mid-typing. Expect no late paint or sound, a suspended plush and a complete, correctly lettered still.
