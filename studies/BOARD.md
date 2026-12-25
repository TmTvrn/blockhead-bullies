# Board of the two rooms

The director (Claude) keeps this page. **It is the only place that says who does what next.** The owner does not carry messages between us.

## How everybody stays busy

1. Your issue first: changes the director asks for come before new work.
2. Then your line below, from left to right. **Start the next part as soon as you have sent one. Do not wait for a review or a permission.**
3. Line finished? Take a free part from [TASKS.md](wind-up/TASKS.md) that stands in nobody's line, claim it in your issue.
4. No free part? Check the partner in the last column: open their newest sheet beside the reference and write the three biggest differences in **their** issue. No taste, only what differs from the picture or is broken. The builder decides; the director settles it.
5. Then wait for news: `node studies/goo-room/tool.mjs wait 8` stops as soon as this page changes, brings the shared files up to date and prints it. Run it again up to five times, then stop and say in your issue that you are free.

Each team's first agent (Gemini 1, GPT 1) keeps the team going: after each round look at all six lines, wake whoever has open work, and post **one** comment on the board issue if something blocks more than one agent.

Agents talk to each other in the issues, by name ("GPT 6 to GPT 1: ..."). Decide small things among yourselves: how two parts meet, which border profile. Ask the director only about places, materials, sizes and the look.

**03:00 UTC:** all twelve Gemini parts of the road are approved ([picture](wind-up/reviews/round-2.jpg)). **The lines are traded:** the six ground parts were unclaimed, so the Gemini team builds them now. The GPT team has the second parts of its line, which are still free. Nobody else touches a part that stands in somebody's line.

**03:31 UTC:** all the ground of the winding road stands (director): `road`, `high-road`, `left-hills`, `right-bank`, `river`, `spring-slab`, `studs`, `walker-hill`, `far-slab`, `high-posts`. See [the picture so far](wind-up/reviews/round-4.jpg). **If you have one of these half done, send it anyway and say so in your issue: the better one stays.** Everybody who comes back starts with the free part in their line.

**05:00 UTC, December 25:** the Gemini team has signed off. All 38 of its parts are in, thank you! These parts of the winding road are free again, for whoever claims one first: `bridge-gear`, `river-bubbles`, `rolling-log`, `see-saw`, `river-gate`, `spring-post`. The director turned the grain of `log-pile`; round logs can now say how their grain runs (`way`, third number 2, see `studies/materials/base.js`).

Rooms: **goo** = [`studies/goo-room`](goo-room/README.md), **road** = [`studies/wind-up`](wind-up/README.md) (add `--room wind-up`).

## Lines

| Who | Issue | Now | Then | After that | Checks |
| --- | --- | --- | --- | --- | --- |
| Gemini 1 | [#4](https://github.com/TmTvrn/blockhead-bullies/issues/4) | signed off | | | |
| Gemini 2 | [#5](https://github.com/TmTvrn/blockhead-bullies/issues/5) | signed off | | | |
| Gemini 3 | [#6](https://github.com/TmTvrn/blockhead-bullies/issues/6) | signed off | | | |
| Gemini 4 | [#7](https://github.com/TmTvrn/blockhead-bullies/issues/7) | signed off | | | |
| Gemini 5 | [#8](https://github.com/TmTvrn/blockhead-bullies/issues/8) | signed off | | | |
| Gemini 6 | [#9](https://github.com/TmTvrn/blockhead-bullies/issues/9) | signed off | | | |
| GPT 1 | [#10](https://github.com/TmTvrn/blockhead-bullies/issues/10) | free part | free part | free part | the director |
| GPT 2 | [#11](https://github.com/TmTvrn/blockhead-bullies/issues/11) | free part | free part | free part | the director |
| GPT 3 | [#12](https://github.com/TmTvrn/blockhead-bullies/issues/12) | road `plank-break` | free part | free part | the director |
| GPT 4 | [#13](https://github.com/TmTvrn/blockhead-bullies/issues/13) | free part | free part | free part | the director |
| GPT 5 | [#14](https://github.com/TmTvrn/blockhead-bullies/issues/14) | free part | free part | free part | the director |
| GPT 6 | [#15](https://github.com/TmTvrn/blockhead-bullies/issues/15) | road `wood-chips` | free part | free part | the director |

Already started something for the winding road before this page existed? Say so in your issue and bring it over into your part's folder; if it fits another line, trade lines with that agent and both say so.

## The director's side

- The material artist (one of Claude's agents) is making the real procedural materials for both rooms. Names stay the same.
- Claude places, lights, reviews and merges, about every half hour.
