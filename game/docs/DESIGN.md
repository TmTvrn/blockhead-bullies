# Design

How the screens are laid out and why. The look stays what it is: torn paper, wood type, stickers, everything a little crooked and always in motion. This page is about what makes that readable, pressable and calm enough to play.

How the hero and the bullies look, move and joke is in [Characters: the special sauce](CHARACTERS.md). Read it before touching any of them.

This page is distilled from six public guides, listed at the end. We took what helps a game that a child plays on a phone. We left out what is for office apps: side bars, dialogs, twelve-column grids, long lists.

## The short version

1. **One thing first.** Every screen has one thing that is largest, brightest and has the most air. Everything else is clearly smaller.
2. **Near means related.** Distance does the grouping, not lines and boxes.
3. **Words and buttons never collide.** Not with each other, not with a picture, not with the edge.
4. **A thumb fits.** On every screen, on every row.
5. **Another shape is another layout,** not the same one squeezed.
6. **Crooked on purpose.** Straight underneath, tilted on top.

## Space

One scale, in `src/core/space.js`. Nobody makes up a number of their own.

| Name | Units | Between |
| --- | --- | --- |
| `hair`, `tight` | 4, 8 | the parts of one thing: a number and its label, a key and its picture |
| `snug` | 16 | things that belong together: the faces on the wall, three figures |
| `group`, `block` | 24, 40 | groups: the figures and the friends, the friends and the menu |
| `part`, `page` | 64, 96 | the parts of a page: the words and the hero |

- **The same kind of thing gets the same gap.** Even gaps say "one of these". An uneven one says "this one is different", so it had better be.
- **The gap around a group is larger than any gap inside it.** That is the whole trick of grouping.
- **More air means more important.** If everything is close, nothing is first.
- **One part of a page may be dense if the rest is calm.** The wall of faces is dense, so the bully beside it stands alone.
- **The scale is where you start. The eye decides at the end.** A torn edge, a tilt or a heavy letter may need a nudge. Say so in the code.

## Fingers and eyes

These are pixels on the glass. They do not shrink with the page.

| What | At least | Name |
| --- | --- | --- |
| Anything you press | 44 × 44 | `PRESS` |
| Between two things you press | 8 | `APART` |
| Lettering, the height of a capital | 11 | `READ`, `slipHeight` |
| Words and buttons to the edge | 16, up to 48 on large screens | `roomOf` |
| Words and buttons to a notch or home bar | 8 clear of it | `roomOf` |

- **The drawing may be smaller than what you press.** The box around it is what counts.
- **What costs you something stands apart.** Restart is not a slip of the thumb away from Sound.
- **The one in focus grows, so it gets room to grow.** Its slab never lies over its neighbour's word.
- **Pressing shows around the finger,** because the thumb covers the button.
- **Never by colour alone.** Full and empty also differ in shape or brightness: 3 to 1 at least for signs, 4.5 to 1 for small lettering.

## Every shape of window

Ask how much room there is, never which device it is. `shapeOf` answers `tall`, `short` and `small`.

For every shape, five questions: what can be shown, what is divided, what changes size, what moves, what is swapped for something else? "Make it all smaller" is none of them.

- **Lay out from the edges in, and give the picture what is left.** The menu comes up from the bottom, the title down from the top, Pip fills the middle. Fixed spots break on the first odd window.
- **Paper and pictures run past the edge. Words and buttons stay in the room.**
- **Same choices, same order, same corner** on every shape. Turning the phone may move things. It never takes one away.
- **Very wide screens get more air, not more distance.** A number and the hero it belongs to stay together.
- Look at the smallest and the largest window first. What works there works between them.

| Window | Stands for |
| --- | --- |
| 667 × 375, 844 × 390 with a notch | a phone on its side |
| 375 × 667, 390 × 844 with a notch | a phone upright |
| 820 × 1180 | a tablet |
| 1280 × 720, 2560 × 1080 | a laptop, a very wide screen |

## Screen by screen

- **Title.** The logo, Pip, and the places to play. Whatever is not a place (watching, sound) is a round sticker in the bottom right corner, the same on every page.
- **Menus.** `print/columnPlan.js` knows how high a column is, so a page can leave room for it. Pictures stand beside words wherever a child has to choose.
- **Pause.** Go on is first and largest. The five moves are one group on one base line. Where friends are missing, how many and where sit at the foot of his half.
- **Results.** One word, one letter, three figures with equal gaps on one base line, everybody who came home, then what next. Falls are told beside hits.
- **Practice.** The wall of faces in straight rows, one of them huge, one button that says go.
- **While you play.** The fight has the screen. Corners only, and only what helps now. Pip's things top left, what he has gathered top right, the thumbs at the bottom, the bully's bar where no thumb and no fight is.
- **Cards.** One name, one face, gone in two seconds. Never over a button.

## Paper stays on this side of the glass

Paper, dots, tape and comic lettering belong to menus, the HUD and the entrances of the villains. They do not go into the world. What the world is made of instead is a question of its own, and three rules about light and order hold whatever the answer is:

- The place you are going to is the brightest thing in view.
- Hero first, then danger, then the path, then the scenery. Squint: if that order is gone, the scenery is too loud.
- After every big moment, a quiet one.

## Where it comes from

| Guide | What we took |
| --- | --- |
| [Apple, layout](https://developer.apple.com/design/human-interface-guidelines/layout) and [games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games) | Order by importance, safe edges, room for what grows in focus, sizes of buttons and lettering |
| [Google, Material 3](https://m3.material.io/foundations/layout/canonical-examples/overview) | Lay out by room and not by device, the five questions, spacing as expression |
| [Microsoft, Fluent 2](https://fluent2.microsoft.design/layout) | Steps of four, the largest area for the most important thing, contrast |
| [IBM, Carbon](https://carbondesignsystem.com/building-blocks/foundations/spacing/overview) | One short scale, a lower step on a small screen, empty space as a tool |
| [Atlassian, spacing](https://atlassian.design/foundations/spacing/) | Three sizes of gap, rhythm, the last nudge by eye |
| [Ant Design, layout](https://ant.design/docs/spec/layout/) | Proximity, alignment, real contrast instead of nearly the same, repetition |
