# To do

Set aside on purpose. Nothing here is started, and nothing here is in the way of the game as it is.

## The approved Wave 5 characters

Six portraits the owner approved. Pictures are in `assets/wave5/`, with prompts and motion ideas in [prompts/wave5_approved.md](prompts/wave5_approved.md). The game was rebuilt without them at hand.

**Compare with the bully in the game, and match what is better in the portrait:**

- [ ] **Pogo Bonk** · [portrait](assets/wave5/bonk_pogo.jpg) · `game/src/actors/bullies/bonk.js`. Look at the drum on one side, the split claw on the other, and the wide foot.
- [ ] **Salvo Walker** · [portrait](assets/wave5/quad_salvo.jpg) · `game/src/actors/bullies/walker.js`. Look at the four clear legs and the two barrels on each cheek.

**Bring back, one at a time.** The older modes had them and the rebuild dropped them. Each needs one obvious feature, one job in a place, and an answer that Pip's hands can give.

- [ ] **High Stepper** · [portrait](assets/wave5/high_stepper.jpg). Winks, lifts one huge boot, stomps. Suggested first.
- [ ] **Pole Pals** · [portrait](assets/wave5/pole_pals.jpg). A magnet with two faces: one pulls, one pushes. Suggested second.
- [ ] **Zipper Mimic** · [portrait](assets/wave5/zipper_mimic.jpg). A biting chest on legs. Miss, and its teeth zip shut on the floor.
- [ ] **Death Roll** · [portrait](assets/wave5/death_roll.jpg). A die whose top face shows the next spell. Has to read without a rulebook.

How to add one: [A new bully](game/docs/ARCHITECTURE.md#a-new-bully). How they played in the older game: `git show 0c2f6d9:game/README.md`. Their old models are in `game/cast.js` at the same commit (`buildStepper`, `buildPoles`, `buildMimic`, `buildDie`). Use them as reference; the engine has changed since.

Open faults and wishes of the new look (`studies/`) stand in [studies/OPEN.md](studies/OPEN.md).

## Waiting for the owner

- [ ] **Spring Valley in clay.** A playable first stretch, if the owner says yes. See the [look test](studies/archive/clay-valley/README.md).
- [ ] **Wave 6 portraits**, #85 to #90 (Dropkick, Reel Menace, Jackpot, Corkscrew, Road Rage, The Clacker). Not voted on yet. They are not in this repository, only in the owner's local voting gallery.

- [ ] **One common loader** for level, arena and showroom, **the goo room and the winding road**, and **custom shaders for Roblox**: see [OPEN.md](studies/OPEN.md#waiting-for-the-owner).

## Not checked yet

- [ ] A real phone, a real gamepad, frame rates on real machines, the sound by ear.
