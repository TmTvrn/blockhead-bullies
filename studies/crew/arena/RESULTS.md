# How the fights went

Measured by `node arena/play.mjs` with an automatic player who is a little clumsy (.3). Good: he ends it the way he meant to, in 8 to 40 seconds (60 with two at once), nobody stuck, nobody leaves the floor, no jumps. Seconds are from the shortest to the longest fight.

- **hurt**: how often the player was hit, per fight.
- **outside**: share of the time in which any part of the hero or the bully was outside the inner 85 % of the picture, wide screen / phone held upright.
- **tall**: his height in the picture, middle value, wide / phone.
- **gets you at**: second of each attack at which it hits somebody who just stands there (`--still`). None may be harmless.

## One bully

| Bully | friend | seconds | broken | seconds | hurt | outside | tall | gets you at |
|---|---|---|---|---|---|---|---|---|
| Saw Dasher (saw) | 5/5 | 17 to 26 | 5/5 | 18 to 30 | 0.4 | 0.0 % / 0.0 % | 29 % / 15 % | Charge! 1.8 s |
| Punchy (punchy) | 5/5 | 15 to 16 | 5/5 | 14 to 37 | 0.5 | 0.0 % / 0.0 % | 58 % / 31 % | Big punch! 2.4 s · Jack-drop 2.6 s |
| Slinger (slinger) | 5/5 | 31 to 33 | 3/5 | 26 to 50 | 0.1 | 0.0 % / 0.0 % | 38 % / 29 % | Fire! 3.9 s · It sticks 4.9 s |
| Charger (charger) | 5/5 | 15 to 17 | 5/5 | 8 to 29 | 0.4 | 0.0 % / 0.0 % | 37 % / 24 % | Two ahead, one aside 4.8 s |
| Salvo Walker (walker) | 5/5 | 20 to 26 | 5/5 | 21 to 24 | 1.5 | 0.0 % / 0.0 % | 36 % / 31 % | Stomp and rockets! 11.9 s |
| Bomb Roller (bomb) | 5/5 | 13 to 29 | 5/5 | 13 to 26 | 1.3 | 0.0 % / 0.0 % | 40 % / 27 % | Short fuse! at the bang · Leap 2.3 s |
| Champ (boxer) | 5/5 | 14 to 25 | 5/5 | 19 to 30 | 0.0 | 0.0 % / 0.0 % | 34 % / 29 % | One-two! 2.8 s · Rope-a-dope 2.3 s |
| Count Cobra (cobra) | 5/5 | 14 to 16 | 5/5 | 21 to 32 | 0.7 | 0.0 % / 0.0 % | 33 % / 22 % | Venom! 3.4 s |
| Siphon (siphon) | 5/5 | 15 to 24 | 5/5 | 16 to 25 | 0.6 | 0.0 % / 0.0 % | 31 % / 25 % | Slurp and spit 3.8 s |
| Squeezer (squeezer) | 5/5 | 12 to 20 | 5/5 | 12 to 19 | 0.6 | 0.0 % / 0.0 % | 32 % / 29 % | Squeeze! 3.4 s · Triple shot 2.4 s |
| Dredger (dredger) | 5/5 | 21 to 22 | 5/5 | 16 to 40 | 0.0 | 0.0 % / 0.0 % | 31 % / 24 % | Round it goes! 4.1 s · Serve 2.0 s |
| Guzzler (guzzler) | 5/5 | 17 to 34 | 5/5 | 19 to 30 | 0.0 | 0.0 % / 0.0 % | 32 % / 27 % | Gulp! 4.1 s · Big bite 1.1 s |
| Geyser (geyser) | 5/5 | 29 to 30 | 5/5 | 17 to 18 | 0.0 | 0.0 % / 0.0 % | 32 % / 29 % | Boil over 4.1 s · Wheel ram 1.3 s |

## Two at once

| Pair | friend | seconds | broken | seconds | hurt | outside |
|---|---|---|---|---|---|---|
| saw + punchy | 2/2 | 17 to 18 | 2/2 | 12 to 43 | 0.8 | 0.0 % / 0.0 % |
| punchy + slinger | 2/2 | 32 to 36 | 2/2 | 19 to 21 | 1.5 | 0.0 % / 0.0 % |
| slinger + charger | 1/2 | 54 to 61 | 2/2 | 27 to 54 | 0.8 | 0.0 % / 0.0 % |
| charger + walker | 2/2 | 27 to 43 | 2/2 | 8 to 18 | 1.2 | 0.0 % / 0.0 % |
| walker + bomb | 2/2 | 19 to 54 | 2/2 | 22 to 38 | 4.0 | 0.0 % / 0.0 % |
| bomb + boxer | 2/2 | 18 to 32 | 2/2 | 29 to 31 | 1.8 | 0.0 % / 0.0 % |
| boxer + cobra | 2/2 | 26 to 27 | 2/2 | 9 to 17 | 0.8 | 0.0 % / 0.0 % |
| cobra + saw | 2/2 | 27 to 34 | 2/2 | 23 to 33 | 0.8 | 0.0 % / 0.0 % |

## Known

- slinger: 2 of 5 fights to break him took 42 and 50 s. One blow less on his face makes other fights end after 7 s, so it stays.
- slinger + charger: 1 of 4 took 61 s.
- cobra, siphon and the like have one attack; their second clip is a trick without a blow.
- boxer: a fist makes his head whip back 1.2 m in one picture. That is his own acting, not the floor's.
- Still to do: the other 40 of 53.
