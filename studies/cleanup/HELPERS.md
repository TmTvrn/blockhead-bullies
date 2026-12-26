# Shared helpers for the crew (package K1, prepares A1)

The new files are in `studies/crew/kit/`. **No bully uses them yet.** They are copied from the cast folders; no sum was rewritten.

## Who may use what

| File | Bullies of lanes A and C | Lane B |
| --- | --- | --- |
| `springs.js`: `springOf`, `run` | boxer carousel charger croc die digger domino foldfrost geyser guzzler magma mantis orbiter piledriver potter punchy scissor shellroll skate snapper squeezer striker tuba tunnel | beetle bubbler cindertop drum hopper lizard marbler pounder quakehammer roller springsurge steamjaw |
| `springs.js`: `springOf`, `settle` | dredger jugglers pincers slinger | none |
| `springs.js`: `free`, `swing` | bridge cobra ribcage siphon swingball | none |
| `rub.js` | boxer charger dredger jugglers magma mantis potter punchy scissor skate slinger snapper squeezer | cindertop clawpod gravitydrop hopper magnet quakehammer roller springsurge steamjaw |
| `acting/floor.js` | carousel croc piledriver potter skate squeezer | springsurge |
| `acting/loose.js` | charger magma mantis scissor snapper tunnel | none |
| `acting/frame.js` | charger mantis scissor snapper | none |
| `acting/limbs.js` | dredger jugglers pincers slinger | none |
| `acting/drips.js` | dredger slinger | none |
| `acting/pieces.js` | digger domino foldfrost geyser guzzler shellroll | none |
| `acting/plates.js` | guzzler | none |
| `acting/boots.js` | die orbiter striker tuba | none |

- **Keep their own springs:** clawpod, gravitydrop, magnet, sweeper, thunderloop. They really differ.
- **Keep their own `rub`:** beetle, bubbler, lizard, marbler, thunderloop.
- **Squeezer** must write `new Drops(me.drops, 6, 0.25)`. The script does that.
- **mantis and scissor** are lane B in `crew/LANES.md`, but lanes A and C in the plan. The script includes them, so B1 must not do them too.

## The script for A1

From the repository root: `node studies/cleanup/helpers.mjs` only lists, `--write` does it. `--only a,b` takes some bullies, `--root <folder>` another checkout. It compares the code and not the lines, so it also works after formatting. A file that is not as expected is named and left alone. Run the formatter afterwards, then delete `studies/cleanup/`.

It covers 29 bullies: 52 files change, 28 are deleted. In `marks.js` the call stays `rub(parts)`, so no `model.js` changes for it.

## Proven

- Every declaration in `acting/` has the same syntax tree as the old one, in every folder named above. Known exceptions: `Drops` takes the height as an argument, `pieces()` is foldfrost's longer one, `RAD` is written `Math.PI / 180`, unused `Math` names are gone.
- Springs: 216,000 random steps for all 45 bullies in the table, with NaN, `undefined` and `dt = 0`, equal by `Object.is`. `rub`: equal for the 13 bullies of lanes A and C.
- On a copy with the script applied, `crew/same.mjs` finds all 29 bullies the same: models, materials, clips, random poses.
- On a formatted copy of the cast the script finds nothing unexpected.

## Not proven or not done

- `boots.js` is in no bully yet. die, orbiter, striker and tuba need handwork: their `stand` and `burst` stay in `feet.js` and use `soft`, `lowest`, `hulls` and `V`. Their springs come with it.
- `rub.js` was not run against the nine of lane B. Four use exactly the same code; five (cindertop, clawpod, roller, springsurge, steamjaw) do not pass the fourth value, `p.node`. Nothing of lane B is in the script.
- Not tried after the applied script: arena, showroom, fights, browser pictures.
- The number `motion` in `facts.mjs`, also in K1 of the plan, is not done.

## Different from the plan

- `boots.js` also has `Board`: all four `model.js` import it and it is the same in all four.
- `plates.js` is only needed by guzzler; geyser imports nothing of it. It could live in `cast/guzzler/`.
- Nobody imports `fin` (plates) or `lie` (pieces). They were kept because the plan says "unchanged"; both can go. So can `stand` in `die/feet.js`.
- `burst` in `limbs.js` is the same for all four and is shared. "Every burst stays" is true only for the boots.
