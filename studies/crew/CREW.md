# The crew in numbers

Made by `node studies/crew/facts.mjs`; run it again instead of editing it. `--check` says who is out of date. The same for machines: `crew.json`; what each number means and how it was measured: top of `facts.mjs`.
Metres and seconds; every clip starts at 0. Measured from the bullies' own files, except where it says "told". The hero: 1.72 m tall, his fist leaves at 0.86 m, a jump lifts it by 2.08 m, it flies 5.2 m.
**Opening** = the mount that is longest open after the main attack: from, to, in seconds of that clip. "jump" = not from the ground. **Hit** = the first one: when, and how far from his middle. **Room** = radius all round / height, from his middle, for walking and attacking on the spot; add what the game moves him.

| bully | tall | room | speed | triangles / draws | main attack | tell | first hit | reaches | mounts | opening | needs (told) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| [beetle](#beetle) | 3.7 | 3.7 / 4.8 | 1.20 | 24810 / 5 | Sumo! | 5.8 | 6.3 s, 1.7 m | 3.5 | 2 | 7.2-11.4 (4.2 s) | - |
| [bomb](#bomb) | 3.2 | 5.6 / 4.8 | 2.60 | 23566 / 43 | Short fuse! | 3.0 | 3.4 s, 0.0 m | 2.0 | 1 | 0.0-3.4 (3.4 s) | - |
| [boxer](#boxer) | 3.3 | 3.2 / 4.2 | 1.25 | 24934 / 12 | One-two! | 2.0 | 2.6 s, 0.4 m | 3.2 | 1 | 3.4-6.8 (3.4 s) | - |
| [bridge](#bridge) | 3.5 | 3.0 / 3.9 | 1.16 | 14150 / 5 | No entry! | 1.3 | 2.1 s, 2.7 m | 2.8 | 2 | 4.6-7.4 (2.8 s) | - |
| [bubbler](#bubbler) | 3.5 | 3.8 / 5.5 | 1.75 | 24592 / 13 | Big one! | 6.8 | 7.4 s, 2.4 m | 4.1 | 2 | 7.7-16.6 (8.9 s) | - |
| [carousel](#carousel) | 2.8 | 3.4 / 3.2 | 1.25 | 17520 / 8 | Grand opening! | 3.6 | 4.0 s, 2.0 m | 3.7 | 1 | 5.3-10.9 (5.6 s) | - |
| [charger](#charger) | 3.2 | 3.0 / 5.1 | 0.95 | 8692 / 21 | Two ahead, one aside | 1.9 | 2.7 s, 0.9 m | 4.4 | 2 | 5.0-11.0 (6.0 s) | - |
| [cindertop](#cindertop) | 3.0 | 3.1 / 3.3 | ? | 24130 / 4 | Pirouette! | 2.1 | 2.8 s, 0.0 m | 3.1 | 3 | 4.7-11.1 (6.4 s) | - |
| [clawpod](#clawpod) | 3.3 | 3.4 / 4.6 | 1.15 | 23234 / 5 | Mine! | 2.6 | 3.3 s, 0.9 m | 3.3 | 2 | 3.5-9.0 (5.5 s) | - |
| [cobra](#cobra) | 3.3 | 3.3 / 3.8 | ? | 20948 / 8 | Venom! | 2.8 | 3.4 s, 3.2 m | 3.3 | 2 | 4.0-7.3 (3.3 s) | - |
| [croc](#croc) | 1.8 | 3.6 / 4.5 | 1.20 | 11672 / 5 | Just a bridge | 3.3 | 3.7 s, 2.3 m | 3.5 | 2 | 4.0-8.6 (4.6 s) | - |
| [die](#die) | 2.2 | 3.3 / 3.7 | 0.75 | 19688 / 19 | Come on, six! | 3.2 | 3.9 s, 1.9 m | 3.1 | 3 | 6.9-10.5 (3.6 s) | - |
| [digger](#digger) | 3.0 | 2.9 / 4.2 | 0.65 | 8712 / 12 | Quake | 4.6 | 5.1 s, 1.4 m | 3.7 | 1 | 5.9-9.1 (3.2 s) | soft floor |
| [domino](#domino) | 2.6 | 3.4 / 3.0 | 0.65 | 11862 / 8 | Domino | 7.3 | 7.9 s, 2.0 m | 4.6 | 1 | 8.0-12.2 (4.2 s) | - |
| [dredger](#dredger) | 3.0 | 3.3 / 3.5 | 0.85 | 21832 / 9 | Round it goes! | 3.5 | 4.1 s, 0.0 m | 3.6 | 2 | 6.3-9.6 (3.3 s) | slime |
| [drum](#drum) | 3.0 | 3.3 / 7.4 | 1.35 | 23232 / 11 | Solo! | 2.0 | 2.5 s, 1.0 m | 3.1 | 2 | 9.2-11.4 (2.2 s) | - |
| [foldfrost](#foldfrost) | 2.6 | 3.1 / 4.6 | 0.95 | 9934 / 8 | Dart | 3.8 | 4.4 s, 1.7 m | 3.4 | 1 | 4.7-9.3 (4.6 s) | - |
| [geyser](#geyser) | 3.3 | 3.0 / 5.2 | 0.82 | 23402 / 11 | Boil over | 3.4 | 4.0 s, 1.7 m | 1.8 | 3 | 5.0-9.0 (4.0 s) | - |
| [gravitydrop](#gravitydrop) | 3.2 | 3.4 / 5.8 | 1.20 | 23474 / 11 | Heavy or not? | 2.6 | 3.2 s, 1.9 m | 3.8 | 2 | 3.5-10.0 (6.5 s) | - |
| [guzzler](#guzzler) | 3.1 | 3.2 / 4.0 | 0.98 | 21112 / 12 | Gulp! | 3.5 | 4.1 s, 0.8 m | 2.7 | 2 | 5.0-8.2 (3.2 s) | - |
| [hopper](#hopper) | 2.4 | 4.8 / 21.4 | 1.90 | 20214 / 7 | Boing! | 2.7 | 3.2 s, 0.0 m | 3.6 | 2 | 8.1-12.1 (4.0 s) | - |
| [jugglers](#jugglers) | 2.6 | 3.3 / 3.9 | 1.30 | 13318 / 7 | Slingshot | 3.4 | 4.0 s, 0.9 m | 4.3 | 1 | 6.0-10.4 (4.4 s) | - |
| [lizard](#lizard) | 3.2 | 4.9 / 7.7 | 1.50 | 17966 / 10 | Got you! | 3.0 | 3.8 s, 3.0 m | 3.8 | 1 | 4.3-12.7 (8.4 s) | - |
| [magma](#magma) | 2.8 | 3.3 / 4.4 | 1.76 | 22292 / 14 | Fire in order! | 2.1 | 2.6 s, 1.0 m | 3.3 | 2 | 4.1-7.9 (3.8 s) | - |
| [magnet](#magnet) | 2.8 | 4.7 / 5.6 | 1.85 | 23820 / 5 | Give me! | 6.8 | 7.6 s, 1.9 m | 4.7 | 1 | 8.5-11.0 (2.5 s) | steel |
| [mantis](#mantis) | 3.1 | 3.3 / 3.9 | 0.86 | 18866 / 28 | After you | 2.9 | 3.7 s, 2.0 m | 4.2 | 2 | 5.8-12.0 (6.2 s) | - |
| [marbler](#marbler) | 3.6 | 4.1 / 4.7 | 1.48 | 24700 / 9 | Stampede! | 2.4 | 3.0 s, 2.2 m | 3.7 | 1 | 3.9-13.3 (9.3 s) | - |
| [orbiter](#orbiter) | 2.6 | 2.9 / 8.5 | 1.20 | 19242 / 4 | Everything comes back! | 2.0 | 2.7 s, 1.7 m | 3.3 | 1 | 4.8-8.0 (3.2 s) | - |
| [piledriver](#piledriver) | 3.2 | 3.3 / 3.5 | 1.25 | 23724 / 10 | Drop! | 3.1 | 3.5 s, 0.1 m | 2.0 | 2 | 3.7-7.3 (3.6 s) | - |
| [pincers](#pincers) | 2.1 | 3.0 / 3.2 | ? | 14894 / 12 | Hug! | 2.8 | 3.4 s, 0.8 m | 4.2 | 2 | 4.6-9.0 (4.4 s) | - |
| [potter](#potter) | 3.1 | 3.4 / 4.0 | 1.30 | 14384 / 5 | Discus! | 3.4 | 3.8 s, 0.0 m | 3.4 | 1 | 4.4-9.5 (5.0 s) | - |
| [pounder](#pounder) | 2.4 | 3.5 / 4.3 | 1.25 | 24610 / 4 | Meteor! | 4.9 | 5.4 s, 1.7 m | 3.8 | 2 | 5.6-11.5 (5.9 s) | - |
| [punchy](#punchy) | 1.7 | 3.4 / 5.2 | 1.15 | 24660 / 6 | Big punch! | 2.3 | 2.9 s, 2.7 m | 3.7 | 1 | 3.5-6.2 (2.7 s) | - |
| [quakehammer](#quakehammer) | 2.6 | 2.9 / 4.2 | 1.45 | 20650 / 9 | Headstrong! | 2.8 | 3.6 s, 2.1 m | 4.8 | 2 | 4.0-11.4 (7.5 s) | - |
| [ribcage](#ribcage) | 2.9 | 2.3 / 3.3 | 0.95 | 11918 / 4 | Lock up! | 2.3 | 3.1 s, 1.7 m | 2.3 | 2 | 5.6-8.4 (2.8 s) | - |
| [roller](#roller) | 2.8 | 4.1 / 5.0 | 1.50 | 24478 / 10 | Fresh coat! | 3.3 | 4.0 s, 0.3 m | 4.1 | 2 | 4.6-13.8 (9.2 s) | - |
| [saw](#saw) | 3.0 | 2.4 / 3.5 | 1.70 | 25000 / 27 | Charge! | 0.9 | 1.4 s, 1.9 m | 1.9 | 2 | 3.6-5.1 (1.5 s) | - |
| [scissor](#scissor) | 2.7 | 3.1 / 3.5 | 0.99 | 8202 / 17 | Made to measure | 4.9 | 5.7 s, 1.8 m | 3.9 | 2 | 6.1-13.1 (7.0 s) | - |
| [shellroll](#shellroll) | 2.8 | 3.2 / 3.7 | ? | 12096 / 9 | Roll up | 3.1 | 3.7 s, 3.1 m | 3.2 | 2 | 6.4-10.8 (4.4 s) | - |
| [siphon](#siphon) | 3.1 | 3.1 / 4.7 | 0.83 | 17996 / 10 | Slurp and spit | 3.1 | 3.8 s, 3.0 m | 3.1 | 1 | 4.4-7.0 (2.6 s) | slime |
| [skate](#skate) | 2.0 | 2.6 / 3.3 | ? | 12636 / 8 | Pirouette! | 2.6 | 3.0 s, 0.0 m | 3.3 | 2 | 4.3-9.9 (5.6 s) | - |
| [slinger](#slinger) | 3.0 | 3.3 / 5.0 | 1.55 | 21030 / 10 | Fire! | 2.6 | 3.3 s, 0.6 m | 3.3 | 3 | 10.8-12.9 (2.1 s) | - |
| [snapper](#snapper) | 1.8 | 3.0 / 3.1 | 1.25 | 10180 / 5 | Boo! | 3.6 | 4.2 s, 1.2 m | 2.8 | 2 | 4.7-9.4 (4.8 s) | - |
| [springsurge](#springsurge) | 2.5 | 3.4 / 2.8 | 1.16 | 24144 / 9 | Overwound! | 3.7 | 4.2 s, 2.9 m | 3.9 | 1 | 4.7-9.5 (4.8 s) | - |
| [squeezer](#squeezer) | 3.5 | 4.1 / 3.9 | 1.50 | 22352 / 13 | Squeeze! | 3.0 | 3.4 s, 3.2 m | 3.3 | 2 | 3.5-6.7 (3.2 s) | - |
| [steamjaw](#steamjaw) | 2.2 | 3.3 / 6.2 | 1.35 | 20122 / 7 | CHOMP! | 2.3 | 3.0 s, 0.8 m | 2.3 | 2 | 3.2-9.7 (6.5 s) | - |
| [striker](#striker) | 2.9 | 3.3 / 4.2 | 0.80 | 15078 / 7 | Ring the bell! | 2.6 | 3.5 s, 1.2 m | 3.3 | 1 | 4.7-9.1 (4.4 s) | - |
| [sweeper](#sweeper) | 2.6 | 3.3 / 6.6 | 0.72 | 23366 / 8 | Clean sweep! | 3.1 | 4.8 s, 2.2 m | 3.3 | 2 | 6.8-12.3 (5.6 s) | - |
| [swingball](#swingball) | 2.2 | 3.1 / 3.7 | 0.82 | 16926 / 4 | Swing shift | 3.3 | 4.1 s, 0.7 m | 2.9 | 1 | 6.4-9.4 (3.0 s) | - |
| [thunderloop](#thunderloop) | 2.6 | 4.2 / 3.1 | 1.02 | 20810 / 7 | Loop the loop! | 2.8 | 3.3 s, 0.3 m | 3.0 | 1 | 6.3-14.4 (8.2 s) | - |
| [tuba](#tuba) | 3.7 | 3.4 / 6.5 | 0.85 | 20744 / 8 | One big note! | 3.7 | 4.4 s, 0.5 m | 3.4 | 1 | 4.9-8.5 (3.6 s) | - |
| [tunnel](#tunnel) *giant* | 4.4 | 5.0 / 4.7 | ? | 36998 / 9 | Drill! | 2.7 | 3.4 s, 1.1 m | 5.0 | 2 | 5.2-10.4 (5.2 s) | - |
| [walker](#walker) *giant* | 4.5 | 3.4 / 5.5 | 2.10 | 39663 / 42 | Stomp and rockets! | 3.0 | 3.6 s, 1.4 m | 2.8 | 2 | 7.4-12.0 (4.6 s) | - |

## beetle
**Bonzo**. A grand champion of the ring who bows first, charges second and thinks last.

- **Weapon:** He spreads his horns, scrapes the floor with them, charges and flips you over his back.
- **Taking it:** Punch the brass hinge pins of the horns while he bows or lies on his back: first one falls, then the other.
- **Helps:** His horns carry beams and little passengers, very carefully.
- **Body:** 3.66 m tall, walks 1.20 m/s, 24810 triangles, 5 draws.
- **Give him:** 3.7 m free all round, 4.8 m of height (highest in "Sumo!"), flat ground 3.5 m round his middle; lost tools roll up to 3.5 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Sumo! | 5.85 s | 6.32 s at (1.7, 0.0, 0.5), r 0.7, slam; 6.43 s at (-1.7, 0.0, 0.5), r 0.7, slam | 3.5 m (chassis), full at 6.0 s | strike 5.80-7.18, all 11.37 s |
| Horn clap! | 1.90 s | 2.37 s at (0.0, 0.0, 1.4), r 2.0, slam | 3.4 m (slam), full at 2.2 s | strike 2.18-2.72, all 5.20 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| hornL | 2 | 1.7 m | 22° his right ± 101° | 7.2-11.4 s of "Sumo!" | 100 % | hornL, 0.13 s into Disarmed | Disarmed for 1.5 s, fights on |
| hornR | 2 | 1.9 m | 38° his left ± 78° | 7.2-10.5 s of "Sumo!" | 99 % | hornR, 4.07 s into Disarmed | Surrender |
| face | 6 | 1.4 m | front | 7.2-11.4 s | 100 % | | bursts |

Clips: Sumo! 11.4 (notice 0.45, wind 5.32, strike 1.40, recover 4.20) · Horn clap! 5.2 (notice 0.45, wind clap 1.70, strike clap 0.55, recover clap 2.50) · Walk 2.4 (idle 2.40) · Fidget 8.4 (idle 8.40) · Laugh 1.7 (laugh 1.70) · Gasp 0.6 (gasp 0.60) · Panic 1.3 (panic 1.30) · Punched 0.3 (ouch 0.34) · Dizzy 1.9 (stun 1.90) · Disarmed 7.2 (act disarmed 7.20) · Surrender 4.8 (act surrender 4.80) · Helps 9.6 (act helps 4.80, act helps 4.80) · Knocked out 2.0 (die 2.00)

## bomb
**Bomb Roller**. He is one short thought away from going off, and he wants you to know it.

- **Weapon:** He lights himself, runs at you, and his boots run on without him. Then he goes off.
- **Taking it:** Hit the foot of his fuse. The star flies; he looks for it, swells up without it, and only the fuse falls off.
- **Helps:** A lantern. He glows a little, stands very still and lets the small ones sleep at his boots.
- **Body:** 3.16 m tall, walks 2.60 m/s, 23566 triangles, 43 draws.
- **Give him:** 5.6 m free all round, 4.8 m of height (highest in "Short fuse!"), flat ground 5.5 m round his middle; lost tools roll up to 2.5 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Short fuse! | 2.99 s | 3.42 s at (0.0, 1.5, 0.0), r 2.0, blast | 2.0 m (blast), full at 3.4 s | strike 3.42-3.42, all 3.42 s |
| Leap | 2.85 s | 2.85 s at (0.0, 1.5, 0.0), r 2.0, blast | 2.0 m (blast), full at 2.9 s | strike 2.85-2.85, all 2.85 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| fuse0 | 2 | 3.3 m | 108° his left ± 135° | 0.0-3.4 s of "Short fuse!", before it | 100 % | fuse0, 5.03 s into Disarmed | Surrender |
| face | 6 | 1.6 m | front | 0.0-3.4 s | 100 % | | bursts |

Clips: Short fuse! 3.4 (notice 0.42, wind 3.00) · Leap 2.9 (wind 2.00, strike leap 0.85) · Walk 2.4 (idle 2.40) · Fidget 8.0 (idle 8.00) · March 2.0 (act march 1.00, act march 1.00) · Tease 4.0 (act tease 2.00, act tease 2.00) · Held 2.0 (held 2.00) · Thrown 0.8 (thrown 0.80) · Laugh 1.7 (laugh 1.70) · Gasp 0.6 (gasp 0.55) · Panic 1.1 (panic 1.15) · Fume 0.9 (fume 0.95) · Punched 0.3 (ouch 0.34) · Dizzy 1.7 (stun 1.70) · Disarmed 7.2 (act disarmed 7.20) · Surrender 4.0 (act surrender 4.00) · Helps 4.0 (act helps 4.00) · Knocked out 0.9 (die 0.90)

## boxer
**Champ**. A washed-up champion on a spring who still boxes for a crowd that went home.

- **Weapon:** Winds himself down with his own handwheel, then lets go into a one-two
- **Taking it:** Dodge: the whip-round makes him punch himself and bow. Hit the big nut and the handwheel spins off; his coil goes slack
- **Helps:** Spars with the little ones: holds up his gloves as pads, and falls over on purpose
- **Body:** 3.26 m tall, walks 1.25 m/s, 24934 triangles, 12 draws.
- **Give him:** 3.2 m free all round, 4.2 m of height (highest in "Fidget"), flat ground 2.3 m round his middle; lost tools roll up to 2.5 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| One-two! | 2.02 s | 2.57 s at (-0.2, 2.4, 0.3), r 1.4, slash; 2.90 s at (0.1, 2.3, 0.7), r 1.4, slash | 3.2 m (fist), full at 3.1 s | strike 2.47-3.40, all 6.80 s |
| Rope-a-dope | 1.92 s | 2.35 s at (0.0, 0.0, 1.9), r 1.1, slam | 3.0 m (slam), full at 2.2 s | strike 2.15-2.88, all 3.97 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| wheel | 2 | 2.9 m | front ± 180° | 3.4-6.8 s of "One-two!" | 96 % | wheel, 0.30 s into Disarmed | Surrender |
| face | 6 | 1.6 m | front | 3.4-6.8 s | 100 % | | bursts |

Clips: One-two! 6.8 (notice 0.55, wind 1.90, strike 0.95, recover miss 3.40) · Rope-a-dope 4.0 (notice 0.42, wind rope 1.70, strike rope 0.75, recover 1.10) · Walk 2.6 (idle 2.60) · Fidget 8.8 (idle 8.80) · Laugh 1.9 (laugh 1.90) · Gasp 0.7 (gasp 0.70) · Panic 1.4 (panic 1.40) · Fume 0.9 (fume 0.95) · Punched 0.4 (ouch 0.40) · Dizzy 1.9 (stun 1.90) · Disarmed 8.6 (act disarmed 4.60, act surrender 4.00) · Surrender 4.0 (act surrender 4.00) · Helps 8.0 (act helps 4.00, act helps 4.00) · Knocked out 2.6 (die 2.60)

## bridge
**Sir Bridge**. A doorman without a door who is very strict about who may pass.

- **Weapon:** Shoulders his two planks, and slams them down where you stand, left, right.
- **Taking it:** A slammed plank stays on the floor for a moment: knock the pin with the brass ring out of its hinge, from the side.
- **Helps:** Lays his planks down as a ramp and nods the little carts through.
- **Body:** 3.50 m tall, walks 1.16 m/s, 14150 triangles, 5 draws.
- **Give him:** 3.0 m free all round, 3.9 m of height (highest in "Fidget"), flat ground 2.6 m round his middle; lost tools roll up to 3.5 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| No entry! | 1.30 s | 2.10 s at (-2.4, 2.9, -1.4), r 0.4, reach: lip | 2.8 m (lip), full at 2.7 s | strike 2.10-4.60, all 7.40 s |
| Mind the gap (trick) | 2.35 s | 2.35 s at (0.0, 1.1, 2.1), r 0.3, sparks; 2.78 s at (0.0, 1.1, 2.1), r 0.3, sparks | 3.0 m (lip), full at 3.6 s | strike 0.00-4.40, all 4.40 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| plankL | 2 | 1.1 m | 90° his left ± 146° | 4.6-7.4 s of "No entry!" | 100 % | plankL, 4.10 s into Disarmed | Gasp, fights on |
| plankR | 2 | 1.1 m | 90° his right ± 146° | 4.6-7.4 s of "No entry!" | 100 % | plankR, 0.03 s into Disarmed | Surrender |
| face | 6 | 1.6 m | front | 4.6-7.4 s | 100 % | | bursts |

Clips: No entry! 7.4 (notice 0.80, wind 1.30, strike 2.50, recover 2.80) · Mind the gap 4.4 (act clap 4.40) · Walk 4.0 (idle 4.00) · Fidget 8.4 (idle 8.40) · Laugh 2.0 (laugh 2.00) · Gasp 0.9 (gasp 0.90) · Panic 1.8 (panic 1.80) · Punched 0.6 (ouch 0.60) · Dizzy 2.4 (stun 2.40) · Disarmed 6.4 (act disarmed 6.40) · Surrender 4.6 (act surrender 4.60) · Helps 8.8 (act helps 4.40, act helps 4.40) · Knocked out 3.2 (die 3.20)

## bubbler
**Bubbler**. He holds his breath for a living, and he is very proud of his record.

- **Weapon:** Pumps his cheeks, blows a slime bubble as big as himself out of the ring on his head and conducts it onto you. Up close he bows and pops a row of small ones at you.
- **Taking it:** Punch the collar under the brass ring: it unscrews and rolls away, and all he can do is pfft. Then a cheek slips off its flange.
- **Helps:** Blows gentle bubbles that lift plants up to a high shelf in the sun.
- **Body:** 3.53 m tall, walks 1.75 m/s, 24592 triangles, 13 draws.
- **Give him:** 3.8 m free all round, 5.5 m of height (highest in "Big one!"), flat ground 3.8 m round his middle; lost tools roll up to 2.5 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Big one! | 6.85 s | 7.37 s at (-1.6, 0.0, 1.8), r 1.7, slam | 4.1 m (slam), full at 7.5 s | strike 4.43-7.73, all 16.60 s |
| Pop pop pop | 2.28 s | 2.28 s at (0.9, 0.3, 2.6), r 0.3, slash; 2.83 s at (-1.0, 0.3, 2.6), r 0.3, slash; 3.40 s at (0.0, 0.3, 2.8), r 0.3, slash | 3.8 m (drops), full at 2.9 s | strike 0.75-3.75, all 5.75 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| crown | 2 | 3.0 m | 113° his left ± 180° | 7.7-16.6 s of "Big one!" | 100 % | nozzle, 0.57 s into Disarmed | Disarmed for 1.5 s, fights on |
| cheekR | 2 | 2.1 m | 90° his right ± 146° | 7.7-16.6 s of "Big one!" | 100 % | cheekR, 3.83 s into Disarmed | Surrender |
| face | 6 | 2.3 m | front | 7.7-16.6 s | 100 % | | bursts |

Clips: Big one! 16.6 (notice 0.50, wind 3.90, strike 3.30, recover 8.90) · Pop pop pop 5.8 (wind spit 0.75, strike spit 3.00, recover spit 2.00) · Walk 2.4 (idle 2.40) · Fidget 9.0 (idle 9.00) · Laugh 2.1 (laugh 2.10) · Gasp 0.7 (gasp 0.70) · Panic 1.6 (panic 1.60) · Punched 0.5 (ouch 0.45) · Dizzy 2.3 (stun 2.30) · Disarmed 6.5 (act disarmed 6.50) · Surrender 4.6 (act surrender 4.60) · Helps 10.6 (act helps 5.30, act helps 5.30) · Knocked out 3.1 (die 3.10)

## carousel
**Carousel**. He gives the best party in town. Nobody was invited, because nobody asked for one.

- **Weapon:** Turns his merry-go-round of a hat until the buckets fly, and then lets them go, one by one
- **Taking it:** With the last bucket gone the roof spins him sick. While he sits there holding his mouth, knock the brass lever on his neck: the whole roof lifts off.
- **Helps:** Turns lunch round very slowly, a bucket for everybody. At last somebody came
- **Body:** 2.83 m tall, walks 1.25 m/s, 17520 triangles, 8 draws.
- **Give him:** 3.4 m free all round, 3.2 m of height (highest in "Fidget"), flat ground 3.2 m round his middle; lost tools roll up to 3.4 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Grand opening! | 3.58 s | 4.00 s at (-0.9, 2.2, -1.9), r 0.6, clink; 4.35 s at (1.4, 2.2, 1.5), r 0.6, clink; 4.62 s at (1.6, 0.3, 2.6), r 0.7, clink; 4.97 s at (-1.7, 0.3, 2.4), r 0.7, clink; 5.32 s at (0.2, 0.3, 3.0), r 0.7, clink | 3.7 m (clink), full at 5.0 s | strike 3.83-5.33, all 10.90 s |
| May I have this dance | 1.03 s | 1.33 s at (0.1, 1.6, 0.1), r 4.0, slash | 4.1 m (slash), full at 2.1 s | strike 1.20-2.28, all 5.50 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| collar | 2 | 1.6 m | 68° his left ± 146° | 5.3-10.9 s of "Grand opening!" | 100 % | collar, 0.17 s into Disarmed | Surrender |
| face | 6 | 0.7 m | front | 5.3-10.9 s | 100 % | | bursts |

Clips: Grand opening! 10.9 (notice 0.40, wind 3.40, strike 1.50, recover 5.60) · May I have this dance 5.5 (notice 0.30, wind waltz 0.90, strike waltz 1.10, recover waltz 3.20) · Walk 2.8 (idle 2.80) · Fidget 8.0 (idle 8.00) · Laugh 1.9 (laugh 1.90) · Gasp 0.8 (gasp 0.80) · Panic 1.6 (panic 1.60) · Punched 0.4 (ouch 0.40) · Dizzy 2.0 (stun 2.00) · Disarmed 5.6 (act disarmed 5.60) · Surrender 4.6 (act surrender 4.60) · Helps 6.4 (act helps 6.40) · Knocked out 2.2 (die 2.20)

## charger
**Charger**. The noblest knight on the board: two hops ahead, one aside, always, and then he has to show his better side.

- **Weapon:** Stamps you flat with one round steel foot: two hops ahead, then a great leap aside, hanging in the air under his crest.
- **Taking it:** While he poses, two brass lugs shine on the collar of his foot. Hit both, and he jumps out of his boot.
- **Helps:** Leads the little ones round the slime: only his squares are safe, and he waits on each one.
- **Body:** 3.16 m tall, walks 0.95 m/s, 8692 triangles, 21 draws.
- **Give him:** 3.0 m free all round, 5.1 m of height (highest in "Two ahead, one aside"), flat ground 2.6 m round his middle; lost tools roll up to 2.1 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Two ahead, one aside | 1.90 s | 2.70 s at (0.0, 0.0, 0.9), r 1.9, slam; 3.48 s at (0.0, 0.0, 1.7), r 1.9, slam; 4.78 s at (0.9, 0.0, 1.7), r 2.5, slam | 4.4 m (slam), full at 4.3 s | strike 2.10-5.00, all 11.00 s |
| Parade (trick) | 0.68 s | 0.68 s at (0.0, 0.0, 0.0), r 1.8, slam; 1.33 s at (0.0, 0.0, 0.0), r 1.8, slam; 1.97 s at (0.0, 0.0, 0.0), r 1.8, slam; 2.60 s at (0.0, 0.0, 0.0), r 1.8, slam | 1.8 m (slam), full at 0.7 s | strike 0.00-3.20, all 3.20 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| lug0 | 2 | 0.5 m | front ± 146° | 5.0-11.0 s of "Two ahead, one aside" | 100 % | lug0, 0.60 s into Disarmed | Disarmed for 1.5 s, fights on |
| lug1 | 2 | 0.5 m | behind ± 146° | 5.0-11.0 s of "Two ahead, one aside" | 100 % | lug1, 3.17 s into Disarmed | Surrender |
| face | 6 | 2.3 m | front | 5.0-11.0 s | 99 % | | bursts |

Clips: Two ahead, one aside 11.0 (notice 0.80, wind 1.30, strike 2.90, recover 6.00) · Parade 3.2 (act parade 3.20) · Walk 3.6 (idle 3.60) · Fidget 8.4 (idle 8.40) · Laugh 2.0 (laugh 2.00) · Gasp 0.9 (gasp 0.90) · Panic 1.6 (panic 1.60) · Fume 1.1 (fume 1.10) · Punched 0.6 (ouch 0.60) · Dizzy 2.2 (stun 2.20) · Disarmed 6.4 (act disarmed 6.40) · Surrender 5.0 (act surrender 5.00) · Helps 9.6 (act helps 4.80, act helps 4.80) · Knocked out 2.1 (die 2.10)

## cindertop
**Cinder Top**. A star dancer, offended by silence: his face never spins, his skirt never stops, and every fall was meant to be part of it.

- **Weapon:** Pirouette: winds up his skirt, throws out three curved blades and whirls round you on one steel point.
- **Taking it:** After each dance he topples and lies there posing. Punch out a blade pin, then the brass buckle on top: the skirt flies off in two halves, and a top without a flywheel falls over.
- **Helps:** He is a rope winder: he turns slowly on his point and lays a tangled rope round his skirt for a little one. He gives it back as a perfect ring; one tug, and it is a heap again.
- **Body:** 2.95 m tall, walks ? m/s, 24130 triangles, 4 draws.
- **Give him:** 3.1 m free all round, 3.3 m of height (highest in "Gasp"), flat ground 2.0 m round his middle; lost tools roll up to 3.2 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Pirouette! | 2.12 s | 2.82 s at (0.0, 0.0, 0.0), r 0.3, sparks | 3.1 m (blade), full at 3.8 s | strike 2.82-4.72, all 11.10 s |
| Waltz! (trick) | 1.17 s | 1.17 s at (0.3, 0.8, 0.1), r 1.7, slash; 2.18 s at (-0.4, 0.8, 0.5), r 1.7, slash; 3.47 s at (0.0, 0.8, 0.8), r 1.7, slash; 3.62 s at (0.0, 1.0, 0.8), r 1.7, slash | 2.6 m (blade), full at 3.5 s | strike 0.00-5.47, all 5.45 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| bladeA | 2 | 1.1 m | 68° his left ± 124° | 4.7-11.1 s of "Pirouette!" | 100 % | bladeA, 0.00 s into Disarmed | Disarmed for 1.5 s, fights on |
| buckle | 2 | 1.4 m | front ± 146° | 4.7-11.1 s of "Pirouette!" | 100 % | buckle, 3.70 s into Disarmed | Disarmed for 1.5 s, fights on |
| bladeB | 2 | 1.5 m | 56° his right ± 158° | 4.7-11.1 s of "Pirouette!" | 100 % | bladeB | Surrender |
| face | 6 | 1.9 m | front | 4.7-11.1 s | 100 % | | bursts |

Clips: Pirouette! 11.1 (notice 0.70, wind 2.10, strike 1.90, recover 6.40) · Waltz! 5.5 (notice 0.45, act waltz 5.00) · Walk 3.2 (idle 3.20) · Fidget 8.8 (act fidget 8.80) · Laugh 2.4 (laugh 2.40) · Gasp 1.1 (gasp 1.10) · Panic 1.4 (panic 1.40) · Punched 0.5 (ouch 0.50) · Dizzy 2.0 (stun 2.00) · Disarmed 7.6 (act disarmed 7.60) · Surrender 4.0 (act surrender 4.00) · Helps 10.5 (act helps 10.50) · Knocked out 3.0 (die 2.95)

**Looks wrong:** walking speed unknown: put `pace` (m/s) in his CARD.

## clawpod
**Clawpod**. A collector with itchy fingers: what he has grabbed is his, even if it is only air.

- **Weapon:** Flies over you, spreads his four fingers, drops and claps them shut.
- **Taking it:** When he squats on his catch the rotor nods down to one side: knock the brass collar off its mast. When he jumps after it, the grip pin under his belly pops out and the hand no longer closes.
- **Helps:** He sets the roof on a hut so softly that nothing clicks, counts the corners, finds it crooked, tugs it straight and does it again.
- **Body:** 3.32 m tall, walks 1.15 m/s, 23234 triangles, 5 draws.
- **Give him:** 3.4 m free all round, 4.6 m of height (highest in "Mine!"), flat ground 3.3 m round his middle; lost tools roll up to 3.1 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Mine! | 2.57 s | 3.27 s at (0.0, 0.0, 0.9), r 1.7, slam | 3.3 m (pad), full at 3.2 s | strike 3.02-3.52, all 10.44 s |
| Flick! (trick) | 1.98 s | 1.98 s at (0.0, 0.2, 1.5), r 0.6, clink | 3.2 m (belt), full at 2.5 s | strike 0.00-5.52, all 5.50 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| nut | 2 | 2.8 m | front ± 180° | 3.5-9.0 s of "Mine!" | 88 % | nut, 0.00 s into Disarmed | Disarmed for 1.5 s, fights on |
| pin | 2 | 0.7 m | front ± 135° | 3.5-6.7 s of "Mine!" | 88 % | pin, 4.77 s into Disarmed | Surrender |
| face | 6 | 0.8 m | front | 3.5-10.4 s | 100 % | | bursts |

Clips: Mine! 10.4 (notice 0.70, wind 2.30, strike 0.50, recover 6.94) · Flick! 5.5 (notice 0.40, act flick 5.10) · Walk 2.6 (idle 2.60) · Fidget 8.6 (act fidget 8.60) · Laugh 2.4 (laugh 2.40) · Gasp 0.8 (gasp 0.80) · Panic 1.8 (panic 1.80) · Punched 0.5 (ouch 0.50) · Dizzy 2.0 (stun 2.00) · Disarmed 7.4 (act disarmed 7.40) · Surrender 4.0 (act surrender 4.00) · Helps 12.6 (act helps 6.30, act helps 6.30) · Knocked out 2.5 (die 2.50)

## cobra
**Count Cobra**. An elegant hypnotist who takes himself very seriously and is his own best customer.

- **Weapon:** His hood frames wring two sponges; the slime shoots out of his fangs in two arcs.
- **Taking it:** Knock off the brass cups of his fangs when they swing forward to spit. Without them he wrings his sponges dry for one drip.
- **Helps:** Lies down as a spiral stair and slide for everybody small.
- **Body:** 3.29 m tall, walks ? m/s, 20948 triangles, 8 draws.
- **Give him:** 3.3 m free all round, 3.8 m of height (highest in "Panic"), flat ground 3.3 m round his middle; lost tools roll up to 3.0 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Venom! | 2.83 s | 3.43 s at (-0.4, 0.0, 3.1), r 0.3, reach: puddle | 3.3 m (puddle), full at 3.8 s | strike 2.52-4.02, all 7.30 s |
| Look into the ball (trick) | 0.00 s | - | 2.4 m (arm), full at 5.0 s | strike 0.00-7.00, all 7.00 s |
| Waves (trick) | 0.00 s | - | 2.7 m (ball), full at 3.2 s | strike 0.00-4.00, all 4.00 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| fangL | 2 | 0.6 m | 26° his left ± 101° | 4.0-7.3 s of "Venom!" | 100 % | fangL, 2.53 s into Disarmed | Gasp, fights on |
| fangR | 2 | 0.6 m | 52° his right ± 124° | 4.0-7.3 s of "Venom!" | 100 % | fangR, 0.00 s into Disarmed | Surrender |
| face | 6 | 1.2 m | front | 4.0-7.3 s | 100 % | | bursts |

Clips: Venom! 7.3 (notice 0.60, wind 1.90, strike 1.50, recover 3.30) · Look into the ball 7.0 (act gaze 7.00) · Walk 4.0 (idle 4.00) · Fidget 8.4 (idle 8.40) · Laugh 1.9 (laugh 1.90) · Gasp 0.8 (gasp 0.80) · Panic 1.8 (panic 1.80) · Punched 0.6 (ouch 0.60) · Dizzy 2.4 (stun 2.40) · Disarmed 5.6 (act disarmed 5.60) · Surrender 4.4 (act surrender 4.40) · Helps 8.4 (act helps 4.20, act helps 4.20) · Waves 4.0 (act waves 4.00) · Knocked out 3.0 (die 3.00)

**Looks wrong:** walking speed unknown: put `pace` (m/s) in his CARD.

## croc
**Croc**. A patient liar. He is not a croc, he is a bridge. Do step on.

- **Weapon:** Lies down as a bridge, whistles, and snaps the ramp shut on whoever believes him
- **Taking it:** The recoil whips his tail round into his own mouth, and he will not let go. Punch the big brass pins out of his jaw while he chews on himself.
- **Helps:** He lies down and really is the bridge he always said he was
- **Body:** 1.81 m tall, walks 1.20 m/s, 11672 triangles, 5 draws.
- **Give him:** 3.6 m free all round, 4.5 m of height (highest in "Gasp"), flat ground 2.5 m round his middle; lost tools roll up to 3.1 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Just a bridge | 3.28 s | 3.70 s at (0.1, 0.5, 2.3), r 1.2, clink | 3.5 m (clink), full at 3.5 s | strike 3.53-4.03, all 8.60 s |
| Tail! | 1.05 s | 1.35 s at (0.0, 0.5, 0.0), r 5.2, slash | 5.2 m (slash), full at 1.3 s | strike 1.20-1.88, all 4.90 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| pinL | 2 | 0.4 m | 58° his left ± 112° | 4.0-8.6 s of "Just a bridge" | 99 % | pinL, 0.17 s into Disarmed | Disarmed for 1.5 s, fights on |
| pinR | 2 | 0.4 m | 78° his right ± 90° | 4.0-8.6 s of "Just a bridge" | 100 % | pinR, 1.80 s into Disarmed | Surrender |
| face | 6 | 1.4 m | front | 4.0-8.6 s | 100 % | | bursts |

Clips: Just a bridge 8.6 (notice 0.40, wind 3.10, strike 0.50, recover 4.60) · Tail! 4.9 (notice 0.30, wind whip 0.90, strike whip 0.70, recover whip 3.00) · Walk 2.8 (idle 2.80) · Fidget 8.0 (idle 8.00) · Laugh 1.9 (laugh 1.90) · Gasp 0.8 (gasp 0.80) · Panic 1.6 (panic 1.60) · Punched 0.4 (ouch 0.40) · Dizzy 2.0 (stun 2.00) · Disarmed 5.4 (act disarmed 5.40) · Surrender 4.6 (act surrender 4.60) · Helps 8.0 (act helps 4.00, act helps 4.00) · Knocked out 2.2 (die 2.20)

## die
**Die**. A gambler who has never won, because he has no six.

- **Weapon:** Throws himself. The number on top is how often he stomps
- **Taking it:** After the last stomp two of his lids stand jammed. Hit the brass latch on the edge of a lid: it flies off, pips and all
- **Helps:** Decides for the little ones who goes first, and cheats so that the smallest wins
- **Body:** 2.21 m tall, walks 0.75 m/s, 19688 triangles, 19 draws.
- **Give him:** 3.3 m free all round, 3.7 m of height (highest in "Come on, six!"), flat ground 2.6 m round his middle; lost tools roll up to 3.1 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Come on, six! | 3.18 s | 3.88 s at (0.7, 0.0, 1.7), r 0.9, slam; 4.65 s at (0.0, 0.0, 1.7), r 1.1, slam; 5.37 s at (0.0, 0.0, 1.7), r 1.3, slam; 5.72 s at (0.0, 0.0, 1.7), r 1.3, slam; 6.07 s at (0.0, 0.0, 1.7), r 1.3, slam; 6.40 s at (0.0, 0.0, 1.7), r 1.3, slam; 6.75 s at (0.0, 0.0, 1.7), r 1.3, slam | 3.1 m (cage), full at 4.4 s | strike 3.12-6.92, all 10.50 s |
| Spin the corner | 2.15 s | 2.67 s at (-0.6, 1.4, 3.3), r 0.4, reach: sole | 3.3 m (sole), full at 2.7 s | strike 1.72-3.92, all 7.10 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| side0 | 2 | 0.7 m | 34° his right ± 135° | 6.9-10.5 s of "Come on, six!" | 100 % | side0 | Gasp, fights on |
| side1 | 2 | 1.4 m | front ± 180° | 6.9-10.5 s of "Come on, six!" | 100 % | side1, 0.00 s into Disarmed | Disarmed for 1.5 s, fights on |
| side3 | 2 | 1.1 m | 45° his right ± 146° | 8.9-10.5 s of "Come on, six!" | 85 % | side3 | Surrender |
| face | 6 | 0.7 m | front | 6.9-10.5 s | 91 % | | bursts |

Clips: Come on, six! 10.5 (notice 0.70, wind 2.40, strike 3.80, recover 3.60) · Spin the corner 7.1 (notice 0.50, wind spin 1.20, strike spin 2.20, recover spin 3.20) · Walk 3.0 (idle 3.00) · Fidget 9.0 (idle 9.00) · Laugh 2.0 (laugh 2.00) · Gasp 0.8 (gasp 0.75) · Panic 1.8 (panic 1.80) · Fume 0.9 (fume 0.95) · Punched 0.5 (ouch 0.50) · Dizzy 1.9 (stun 1.90) · Disarmed 10.8 (act disarmed 5.80, act surrender 5.00) · Surrender 5.0 (act surrender 5.00) · Helps 8.0 (act helps 4.00, act helps 4.00) · Knocked out 3.2 (die 3.20)

## digger
**Digger**. He has been shaking since the day he was switched on, and he would so like to hold still for once.

- **Weapon:** Pogos on his chisel, drills himself into the floor, and comes up again behind you
- **Taking it:** He comes up with a floor plate stuck on his chisel and cannot drill: knock the brass lever at his waist, and chisel and plate stay behind
- **Helps:** He leans on a tree, and his shaking brings down the ripe golden nuts
- **Body:** 2.98 m tall, walks 0.65 m/s, 8712 triangles, 12 draws.
- **Give him:** 2.9 m free all round, 4.2 m of height (highest in "Quake"), flat ground 2.7 m round his middle; lost tools roll up to 2.5 m. Needs (told): soft floor.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Quake | 4.57 s | 5.12 s at (0.3, 0.0, 1.3), r 2.3, slam | 3.7 m (slam), full at 4.0 s | strike 2.57-5.87, all 9.05 s |
| Tack tack tack | 1.57 s | 1.57 s at (-1.1, 2.8, 1.9), r 0.2, reach: cap | 2.2 m (cap), full at 1.6 s | strike 0.70-1.78, all 3.70 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| lever | 2 | 1.3 m | 90° his right ± 146° | 5.9-9.1 s of "Quake" | 85 % | lever | Surrender |
| face | 6 | 2.2 m | front | 5.9-9.1 s | 87 % | | bursts |

Clips: Quake 9.1 (notice 0.55, wind 2.00, strike 3.30, recover 3.20) · Tack tack tack 3.7 (wind tack 0.70, strike tack 1.10, recover tack 1.90) · Walk 3.1 (idle 3.12) · Fidget 8.0 (idle 8.00) · Laugh 2.2 (laugh 2.20) · Gasp 1.0 (gasp 1.00) · Panic 1.7 (panic 1.70) · Punched 0.4 (ouch 0.40) · Dizzy 2.6 (stun 2.60) · Disarmed 6.0 (act disarmed 6.00) · Surrender 4.0 (act surrender 4.00) · Helps 4.0 (act helps 4.00) · Knocked out 1.9 (die 1.90)

## domino
**Domino**. A door that has never bent in its life, and the last plate in every row he builds.

- **Weapon:** Sets his plates in a ring round the floor and tips the first one: the last one tips him
- **Taking it:** While he bends over the row, knock the brass latch on his belly door: all his plates fall out
- **Helps:** He sets the whole row up again and lets the smallest little one give the push
- **Body:** 2.64 m tall, walks 0.65 m/s, 11862 triangles, 8 draws.
- **Give him:** 3.4 m free all round, 3.0 m of height (highest in "Panic"), flat ground 3.4 m round his middle; lost tools roll up to 2.6 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Domino | 7.35 s | 7.90 s at (0.0, 0.0, 2.0), r 2.6, slam | 4.6 m (slam), full at 7.9 s | strike 4.97-7.97, all 12.15 s |
| Deal | 1.27 s | 1.27 s at (-1.6, 0.1, 2.8), r 0.5, reach: plates | 3.4 m (plates), full at 1.4 s | strike 0.80-1.38, all 3.40 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| door | 2 | 1.0 m | 146° his right ± 158° | 8.0-12.2 s of "Domino" | 100 % | door | Surrender |
| face | 6 | 2.0 m | front | 8.0-12.2 s | 100 % | | bursts |

Clips: Domino 12.2 (notice 0.55, wind 4.40, strike 3.00, recover 4.20) · Deal 3.4 (wind deal 0.80, strike deal 0.60, recover deal 2.00) · Walk 3.5 (idle 3.52) · Fidget 8.0 (idle 8.00) · Laugh 2.4 (laugh 2.40) · Gasp 0.8 (gasp 0.80) · Panic 1.6 (panic 1.60) · Punched 0.4 (ouch 0.40) · Dizzy 2.6 (stun 2.60) · Disarmed 6.0 (act disarmed 6.00) · Surrender 4.0 (act surrender 4.00) · Helps 4.0 (act helps 4.00) · Knocked out 1.9 (die 1.90)

## dredger
**Dredger**. A tall, nervous waiter who carries everything with the greatest care and spills it all.

- **Weapon:** Scoops a pail of slime, winds up in growing circles and lets it fly twice all the way round him. Then he bows, and only then he looks into the pail.
- **Taking it:** Punch the eye off the hook while the pail is down: it drops. He fishes for it with the bare hook, catches it, and pulls until the rope tears.
- **Helps:** Whatever he carries he spills, so now he waters the flowers, and they stand up for him.
- **Body:** 3.04 m tall, walks 0.85 m/s, 21832 triangles, 9 draws.
- **Give him:** 3.3 m free all round, 3.5 m of height (highest in "Round it goes!"), flat ground 3.3 m round his middle; lost tools roll up to 3.0 m. Needs (told): slime.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Round it goes! | 3.52 s | 4.12 s at (0.0, 1.0, 0.0), r 3.6, slash; 4.48 s at (0.0, 1.1, 0.0), r 3.6, slash | 3.6 m (slash), full at 4.5 s | strike 4.02-6.32, all 9.60 s |
| Serve | 2.00 s | 2.00 s at (1.3, 2.4, 0.3), r 2.6, slash | 3.9 m (slash), full at 2.7 s | strike 1.72-3.00, all 5.00 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| pail | 2 | 1.4 m | 34° his left ± 158° | 6.3-9.6 s of "Round it goes!" | 100 % | pail, 0.00 s into Disarmed | Disarmed for 1.5 s, fights on |
| hook | 2 | 1.7 m | 34° his left ± 158° | 6.3-9.6 s of "Round it goes!" | 100 % | hook + pail, 0.00 s into Disarmed | Surrender |
| face | 6 | 1.0 m | front | 6.3-9.6 s | 100 % | | bursts |

Clips: Round it goes! 9.6 (notice 0.60, wind 3.40, strike 2.30, recover 3.30) · Serve 5.0 (wind serve 1.70, strike serve 1.30, recover serve 2.00) · Walk 3.0 (idle 3.00) · Fidget 8.6 (idle 8.60) · Laugh 2.0 (laugh 2.00) · Gasp 0.8 (gasp 0.80) · Panic 1.5 (panic 1.50) · Fume 1.0 (fume 1.00) · Punched 0.5 (ouch 0.45) · Dizzy 2.0 (stun 2.00) · Disarmed 8.0 (act disarmed 8.00) · Surrender 4.0 (act surrender 4.00) · Helps 10.0 (act helps 5.00, act helps 5.00) · Knocked out 2.6 (die 2.60)

## drum
**Drum**. He knows one song and thinks it is the best song there is.

- **Weapon:** Beats rings over the floor, faster and faster, until he loses the beat.
- **Taking it:** Hit the brass shoulder sockets while his arms are up: each arm pops off by itself.
- **Helps:** Lies still as a trampoline and rolls after small toys so that they land soft.
- **Body:** 2.97 m tall, walks 1.35 m/s, 23232 triangles, 11 draws.
- **Give him:** 3.3 m free all round, 7.4 m of height (highest in "One big BOOM"), flat ground 3.3 m round his middle; lost tools roll up to 3.6 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Solo! | 1.98 s | 2.53 s at (0.8, 2.1, 0.5), r 0.6, slash; 2.83 s at (0.8, 2.5, 0.3), r 0.6, slash; 3.13 s at (-0.8, 2.1, 0.6), r 0.6, slash; 3.67 s at (0.8, 2.1, 0.6), r 0.6, slash; 3.88 s at (0.8, 2.3, 0.6), r 0.6, slash; 4.10 s at (-0.8, 2.2, 0.5), r 0.6, slash; 4.32 s at (-0.8, 2.1, 0.6), r 0.6, slash; 4.48 s at (0.9, 2.1, 0.4), r 0.6, slash; 4.63 s at (1.0, 2.2, 0.3), r 0.6, slash; 4.80 s at (-0.7, 2.2, 0.7), r 0.6, slash; 4.97 s at (-0.8, 2.1, 0.6), r 0.6, slash; 5.08 s at (0.7, 2.1, 0.7), r 0.6, slash | 3.1 m (rings), full at 4.9 s | strike 2.10-9.23, all 11.43 s |
| One big BOOM | 1.48 s | 1.48 s at (0.0, 0.0, 0.0), r 1.5, slam; 2.28 s at (0.0, 0.0, 0.0), r 1.3, slam | 3.3 m (rings), full at 2.4 s | strike 1.35-2.68, all 4.40 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| upperL | 2 | 1.7 m | 90° his left ± 124° | 9.2-11.4 s of "Solo!" | 100 % | upperL + foreL + handL + stickL, 1.13 s into Disarmed | Gasp, fights on |
| upperR | 2 | 2.2 m | 90° his right ± 124° | 9.2-11.4 s of "Solo!" | 100 % | upperR + foreR + handR + stickR, 0.07 s into Disarmed | Surrender |
| face | 6 | 1.4 m | front | 9.2-11.4 s | 100 % | | bursts |

Clips: Solo! 11.4 (notice 0.55, wind 1.54, strike 7.14, recover 2.20) · One big BOOM 4.4 (wind boom 1.35, strike boom 1.35, recover boom 1.70) · Walk 3.2 (idle 3.20) · Fidget 8.4 (idle 8.40) · Laugh 2.6 (laugh 2.65) · Gasp 0.7 (gasp 0.70) · Panic 1.5 (panic 1.50) · Punched 0.5 (ouch 0.50) · Dizzy 2.4 (stun 2.40) · Disarmed 7.6 (act disarmed 7.60) · Surrender 4.8 (act surrender 4.80) · Helps 8.0 (act helps 4.00, act helps 4.00) · Knocked out 4.0 (die 3.95)

## foldfrost
**Foldfrost**. A house that can fold itself into anything, and has never decided what he is.

- **Weapon:** Leaps up, folds into a dart and dives point first
- **Taking it:** When he sticks in the floor upside down, knock the steel latch on his collar: he falls out and the point stays behind
- **Helps:** His wings make a roof in the rain, and for once he is proud to keep one shape
- **Body:** 2.64 m tall, walks 0.95 m/s, 9934 triangles, 8 draws.
- **Give him:** 3.1 m free all round, 4.6 m of height (highest in "Dart"), flat ground 2.1 m round his middle; lost tools roll up to 3.0 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Dart | 3.82 s | 4.37 s at (0.0, 0.0, 1.7), r 1.7, slam | 3.4 m (slam), full at 4.4 s | strike 3.57-4.65, all 9.25 s |
| Wing clap | 1.02 s | 1.02 s at (0.0, 1.5, 1.6), r 1.4, slash | 3.0 m (slash), full at 1.0 s | strike 0.80-1.30, all 3.00 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| point | 2 | 3.0 m | front ± 101° | 4.7-9.3 s of "Dart" | 100 % | point | Surrender |
| face | 6 | 2.5 m | front | 4.7-9.3 s | 100 % | | bursts |

Clips: Dart 9.3 (notice 0.55, wind 3.00, strike 1.10, recover 4.60) · Wing clap 3.0 (wind clap 0.80, strike clap 0.50, recover clap 1.70) · Walk 3.2 (idle 3.20) · Fidget 8.0 (idle 8.00) · Laugh 2.2 (laugh 2.20) · Gasp 0.8 (gasp 0.80) · Panic 1.6 (panic 1.60) · Punched 0.4 (ouch 0.40) · Dizzy 2.4 (stun 2.40) · Disarmed 5.6 (act disarmed 5.60) · Surrender 4.0 (act surrender 4.00) · Helps 4.0 (act helps 4.00) · Knocked out 1.9 (die 1.90)

## geyser
**Geyser**. A hot-tempered old beam engine who nods at everything until he boils over.

- **Weapon:** Pumps himself up, holds his breath, then blasts steam along the floor and shoots into the air
- **Taking it:** Knock the brass relief valve off his side so he leaks and sinks; then the hub bolts, and his flywheel rolls away
- **Helps:** His rocking beam is a see-saw for the little ones, with a soft toot at the top
- **Body:** 3.32 m tall, walks 0.82 m/s, 23402 triangles, 11 draws.
- **Give him:** 3.0 m free all round, 5.2 m of height (highest in "Boil over"), flat ground 2.7 m round his middle; lost tools roll up to 3.3 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Boil over | 3.43 s | 4.03 s at (-0.0, 0.9, 1.7), r 0.5, reach: glass | 1.8 m (glass), full at 4.1 s | strike 4.02-5.00, all 9.01 s |
| Wheel ram | 1.47 s | 1.47 s at (0.6, 2.3, 2.6), r 0.6, reach: face | 2.8 m (face), full at 1.6 s | strike 1.10-1.63, all 3.25 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| valve | 2 | 0.6 m | 101° his left ± 112° | 5.0-9.0 s of "Boil over" | 100 % | valve, 0.27 s into Disarmed | Disarmed for 1.5 s, fights on |
| wheel | 2 | 0.8 m | 101° his left ± 112° | 5.0-9.0 s of "Boil over" | 100 % | wheel, 2.70 s into Disarmed | it sags; Disarmed for 1.5 s, fights on |
| wheel | 2 | 0.8 m | 101° his right ± 112° | 5.0-9.0 s of "Boil over" | 100 % | wheel, 2.70 s into Disarmed | Surrender |
| face | 6 | 1.9 m | front | 5.0-9.0 s | 98 % | | bursts |

Clips: Boil over 9.0 (notice 0.60, wind 3.40, strike 1.00, recover 4.01) · Wheel ram 3.3 (wind ram 1.10, strike ram 0.55, recover ram 1.60) · Walk 4.0 (idle 4.00) · Fidget 8.0 (idle 8.00) · Laugh 2.2 (laugh 2.20) · Gasp 0.8 (gasp 0.80) · Panic 1.6 (panic 1.60) · Punched 0.4 (ouch 0.40) · Dizzy 2.4 (stun 2.40) · Disarmed 5.6 (act disarmed 5.60) · Surrender 4.0 (act surrender 4.00) · Helps 4.0 (act helps 4.00) · Knocked out 1.9 (die 1.90)

## gravitydrop
**Gravity Drop**. A judge on stilts whose own two hands cannot agree: when one goes down the other goes up, and it is never his fault.

- **Weapon:** Hauls one tray to the very top, leans over you and lets go.
- **Taking it:** While the dropped tray lies there with a slack chain, knock the brass hook off it. Then the other one: the chain runs away over his wheels.
- **Helps:** Shares out the harvest: this one there, that one here, until both trays hang level and his two sides agree for once.
- **Body:** 3.21 m tall, walks 1.20 m/s, 23474 triangles, 11 draws.
- **Give him:** 3.4 m free all round, 5.8 m of height (highest in "Fidget"), flat ground 2.9 m round his middle; lost tools roll up to 3.2 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Heavy or not? | 2.60 s | 3.20 s at (-1.0, 0.0, 1.6), r 1.9, slam | 3.8 m (slam), full at 3.4 s | strike 2.92-3.45, all 10.00 s |
| Round you go! (trick) | 0.00 s | - | 3.4 m (tray), full at 1.4 s | strike 0.00-4.60, all 4.60 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| hookL | 2 | 1.3 m | 56° his left ± 158° | 5.1-10.0 s of "Heavy or not?" | 98 % | hookL + trayL + gemL, 0.00 s into Disarmed | Gasp, fights on |
| hookR | 2 | 0.7 m | 34° his right ± 158° | 3.5-10.0 s of "Heavy or not?" | 100 % | hookR + trayR + gemR, 0.00 s into Disarmed | Surrender |
| face | 6 | 1.1 m | front | 3.5-10.0 s | 100 % | | bursts |

Clips: Heavy or not? 10.0 (notice 0.60, wind 2.30, strike 0.55, recover 6.55) · Round you go! 4.6 (act swing 4.60) · Walk 2.4 (idle 2.40) · Fidget 8.6 (act fidget 8.60) · Laugh 2.4 (laugh 2.40) · Gasp 0.8 (gasp 0.80) · Panic 1.3 (panic 1.30) · Punched 0.5 (ouch 0.50) · Dizzy 2.0 (stun 2.00) · Disarmed 7.5 (act disarmed 7.45) · Surrender 5.0 (act surrender 5.00) · Helps 11.6 (act helps 5.80, act helps 5.80) · Knocked out 3.1 (die 3.10)

## guzzler
**Guzzler**. A bottomless glutton who would swallow the room, and once swallowed his own lamp.

- **Weapon:** Lures you with his lamp, sucks everything into his maw, then burps it all back out
- **Taking it:** Prop his maw open with the big bolt; knock the brass latches at the corners of his mouth and both rims of his hatch fall off
- **Helps:** His lamp lights the dark way and the little ones ride in his clean, empty maw
- **Body:** 3.13 m tall, walks 0.98 m/s, 21112 triangles, 12 draws.
- **Give him:** 3.2 m free all round, 4.0 m of height (highest in "Gulp!"), flat ground 3.2 m round his middle; lost tools roll up to 3.3 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Gulp! | 3.48 s | 4.08 s at (0.0, 1.0, 0.8), r 1.5, slash; 4.93 s at (0.4, 1.0, 0.7), r 0.4, clink | 2.7 m (blobs), full at 4.9 s | strike 4.02-4.95, all 8.15 s |
| Big bite | 1.10 s | 1.10 s at (0.4, 0.4, 1.2), r 0.4, clink | 2.5 m (bezel), full at 1.3 s | strike 0.90-1.35, all 3.25 s |
| Waves (trick) | 0.00 s | - | 2.6 m (sole), full at 1.1 s | strike 0.00-4.00, all 4.00 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| ringU | 2 | 1.4 m | 56° his right ± 135° | 5.0-8.2 s of "Gulp!" | 100 % | ringU, 1.70 s into Disarmed | it sags; Disarmed for 1.5 s, fights on |
| ringU | 2 | 1.4 m | 56° his left ± 135° | 5.0-8.2 s of "Gulp!" | 100 % | ringU, 1.70 s into Disarmed | Surrender |
| face | 6 | 2.4 m | front | 5.0-8.2 s | 100 % | | bursts |

Clips: Gulp! 8.2 (notice 0.60, wind 3.40, strike 0.95, recover 3.20) · Big bite 3.3 (wind bite 0.90, strike bite 0.45, recover bite 1.90) · Walk 3.4 (idle 3.44) · Fidget 8.0 (idle 8.00) · Laugh 2.2 (laugh 2.20) · Gasp 0.8 (gasp 0.80) · Panic 1.6 (panic 1.60) · Punched 0.4 (ouch 0.40) · Dizzy 2.4 (stun 2.40) · Disarmed 5.6 (act disarmed 5.60) · Surrender 4.0 (act surrender 4.00) · Helps 4.0 (act helps 4.00) · Waves 4.0 (act waves 4.00) · Knocked out 1.9 (die 1.90)

## hopper
**Hopper**. Jumps first and thinks on the way down.

- **Weapon:** Rams his piston legs together notch by notch and shoots out of the picture. Watch the shadow: where it stops, he lands. Up close one leg fires like a cannon.
- **Taking it:** Knock the brass pin out of his knee while he crouches: the leg stays standing without him. He hops on the other one until that pin jumps out too.
- **Helps:** A very careful lift, with a dent in one leg and an odd bolt for a knee pin: he raises a little one up to the lamp that nobody can reach.
- **Body:** 2.40 m tall, walks 1.90 m/s, 20214 triangles, 7 draws.
- **Give him:** 4.8 m free all round, 21.4 m of height (highest in "Boing!"), flat ground 2.9 m round his middle; lost tools roll up to 3.5 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Boing! | 2.66 s | 3.18 s at (0.0, 0.0, 0.0), r 1.3, slam; 4.75 s at (0.0, 0.0, 1.2), r 2.4, slam | 3.6 m (slam), full at 4.4 s | strike 3.13-5.08, all 12.05 s |
| Kick! | 0.95 s | 0.95 s at (-0.7, 0.7, 0.7), r 1.2, slash; 1.22 s at (0.4, 1.3, -0.2), r 2.0, slash; 1.38 s at (0.4, 0.9, -0.2), r 2.0, slash | 3.7 m (sole), full at 1.1 s | strike 0.95-1.45, all 3.35 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| shinL | 2 | 1.3 m | 101° his right ± 158° | 8.1-12.1 s of "Boing!" | 86 % | shinL | Disarmed for 1.5 s, fights on |
| shinR | 2 | 1.7 m | 90° his left ± 169° | 8.1-12.1 s of "Boing!" | 85 % | shinR | Surrender |
| face | 6 | 0.7 m | front | 6.1-12.1 s | 90 % | | bursts |

Clips: Boing! 12.1 (notice 0.50, wind 2.60, strike 1.95, recover 7.00) · Kick! 3.4 (wind kick 0.95, strike kick 0.50, recover kick 1.90) · Walk 2.4 (idle 2.40) · Fidget 9.6 (act fidget 9.55) · Laugh 2.2 (laugh 2.20) · Gasp 1.0 (gasp 1.00) · Panic 1.4 (panic 1.40) · Punched 0.6 (ouch 0.60) · Dizzy 2.6 (stun 2.60) · Disarmed 6.8 (act disarmed 6.80) · Surrender 4.4 (act surrender 4.40) · Helps 10.4 (act helps 5.20, act helps 5.20) · Knocked out 3.2 (die 3.20)

## jugglers
**Jugglers**. One blockhead sawn down the middle. Two halves who need each other and cannot stand it.

- **Weapon:** They stretch their cord into a slingshot and shoot the steel ball between them. It comes back faster than they thought and ties them up.
- **Taking it:** Punch the snap hook under their chin while they are tied up: the ball rolls off and the cord slams them together the wrong way round.
- **Helps:** They turn their cord as a skipping rope, and for the first time they keep the same time, because a little one is jumping.
- **Body:** 2.58 m tall, walks 1.30 m/s, 13318 triangles, 7 draws.
- **Give him:** 3.3 m free all round, 3.9 m of height (highest in "Clap"), flat ground 1.8 m round his middle; lost tools roll up to 2.5 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Slingshot | 3.38 s | 3.98 s at (0.0, 0.6, 0.9), r 2.6, slash; 4.17 s at (0.0, 0.3, 3.0), r 1.3, clink; 4.97 s at (0.0, 1.2, 0.0), r 3.0, slash; 5.25 s at (0.0, 1.2, 0.0), r 3.0, slash; 5.53 s at (0.0, 1.2, 0.0), r 3.0, slash; 5.78 s at (0.0, 1.0, 0.7), r 0.5, clink | 4.3 m (clink), full at 4.2 s | strike 3.92-6.02, all 10.40 s |
| Clap | 2.02 s | 2.02 s at (0.0, 1.4, 1.9), r 2.0, slash; 2.72 s at (0.0, 2.0, 1.7), r 0.9, clink | 3.9 m (slash), full at 2.1 s | strike 1.72-3.00, all 5.00 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| hook | 2 | 0.8 m | front ± 135° | 6.0-10.4 s of "Slingshot" | 100 % | hook, 0.07 s into Disarmed | Surrender |
| face | 6 | 1.2 m | front | 6.0-10.4 s | 100 % | | bursts |

Clips: Slingshot 10.4 (notice 0.60, wind 3.30, strike 2.10, recover 4.40) · Clap 5.0 (wind clap 1.70, strike clap 1.30, recover clap 2.00) · Walk 3.0 (idle 3.00) · Fidget 8.6 (idle 8.60) · Laugh 2.0 (laugh 2.00) · Gasp 0.8 (gasp 0.80) · Panic 1.6 (panic 1.60) · Fume 1.0 (fume 1.00) · Punched 0.5 (ouch 0.45) · Dizzy 2.0 (stun 2.00) · Disarmed 6.6 (act disarmed 6.60) · Surrender 4.0 (act surrender 4.00) · Helps 8.0 (act helps 4.00, act helps 4.00) · Knocked out 2.6 (die 2.60)

## lizard
**Reel Sneak**. He cannot keep a secret: whatever he is up to, his tail says it first.

- **Weapon:** Winds up his spring tail, shoots a suction cup out of his chin and wants to reel you in.
- **Taking it:** Knock the brass pin out of his chin and the cable drum rolls away. His tail alone is only good for one swing.
- **Helps:** Lowers his suction cup into the old well, very carefully, for a little one who loves falling in.
- **Body:** 3.17 m tall, walks 1.50 m/s, 17966 triangles, 10 draws.
- **Give him:** 4.9 m free all round, 7.7 m of height (highest in "Got you!"), flat ground 3.3 m round his middle; lost tools roll up to 3.8 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Got you! | 2.98 s | 3.78 s at (0.0, 0.0, 3.0), r 0.8, slam | 3.8 m (slam), full at 3.8 s | strike 3.52-4.30, all 12.70 s |
| Boing! (trick) | 3.52 s | 3.52 s at (0.0, 0.0, -0.2), r 1.5, slam | 2.5 m (mainspring), full at 5.0 s | strike 0.00-5.20, all 5.20 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| pin | 2 | 0.4 m | 56° his left ± 135° | 4.3-12.7 s of "Got you!" | 97 % | pin, 0.00 s into Disarmed | Surrender |
| face | 6 | 0.9 m | front | 4.3-12.7 s | 97 % | | bursts |

Clips: Got you! 12.7 (notice 0.80, wind 2.70, strike 0.80, recover 8.40) · Boing! 5.2 (act boing 5.20) · Walk 2.6 (idle 2.60) · Fidget 9.0 (act fidget 9.00) · Laugh 2.6 (laugh 2.60) · Gasp 1.1 (gasp 1.10) · Panic 1.5 (panic 1.50) · Punched 0.6 (ouch 0.55) · Dizzy 2.4 (stun 2.40) · Disarmed 6.0 (act disarmed 6.00) · Surrender 4.0 (act surrender 4.00) · Helps 6.2 (act helps 6.15) · Knocked out 3.3 (die 3.30)

## magma
**Magma**. A hot rod without the car: he cannot even idle quietly.

- **Weapon:** Revs up, holds his breath, then his two cylinders lob lava by turns, in a gallop.
- **Taking it:** Knock off the brass clamp on the outside of each cylinder: cap and glass fly, and a bare piston is left.
- **Helps:** Sits down and holds two warm pistons over little ones who shiver, a stove with hands.
- **Body:** 2.77 m tall, walks 1.76 m/s, 22292 triangles, 14 draws.
- **Give him:** 3.3 m free all round, 4.4 m of height (highest in "Ground pound"), flat ground 3.3 m round his middle; lost tools roll up to 2.7 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Fire in order! | 2.08 s | 2.60 s at (-0.9, 2.6, 0.5), r 0.3, sparks; 2.95 s at (1.0, 2.5, 0.6), r 0.3, sparks; 3.12 s at (-0.9, 2.6, 0.3), r 0.3, sparks; 3.25 s at (-0.7, 0.1, 2.8), r 0.3, sparks; 3.42 s at (1.0, 2.5, 0.5), r 0.3, sparks; 3.60 s at (0.4, 0.1, 2.3), r 0.3, sparks; 3.75 s at (-0.7, 0.1, 2.8), r 0.3, sparks; 4.07 s at (0.4, 0.1, 2.3), r 0.3, sparks | 3.3 m (lava balls), full at 3.4 s | strike 2.53-4.13, all 7.90 s |
| Ground pound (trick) | 1.17 s | 1.17 s at (0.0, 0.0, 0.0), r 2.2, slam | 2.2 m (slam), full at 1.2 s | strike 0.00-2.20, all 2.20 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| head0 | 2 | 2.0 m | 78° his right ± 158° | 4.1-7.9 s of "Fire in order!" | 97 % | head0, 3.33 s into Disarmed | Disarmed for 0.6 s, fights on |
| head1 | 2 | 2.3 m | 78° his left ± 158° | 4.1-7.9 s of "Fire in order!" | 97 % | head1, 0.60 s into Disarmed | Surrender |
| face | 6 | 1.0 m | front | 4.1-7.9 s | 100 % | | bursts |

Clips: Fire in order! 7.9 (notice 0.50, wind 2.00, strike 1.60, recover 3.80) · Ground pound 2.2 (act pound 2.20) · Walk 2.6 (idle 2.60) · Fidget 8.0 (idle 8.00) · Laugh 1.9 (laugh 1.90) · Gasp 0.7 (gasp 0.70) · Panic 1.4 (panic 1.40) · Fume 0.9 (fume 0.95) · Punched 0.4 (ouch 0.40) · Dizzy 1.9 (stun 1.90) · Disarmed 6.5 (act disarmed 6.50) · Surrender 4.4 (act surrender 4.40) · Helps 8.0 (act helps 4.00, act helps 4.00) · Knocked out 2.0 (die 2.00)

## magnet
**Grabber**. A horseshoe magnet with sticky feet: everything steel is his, and if it is not, it soon will be.

- **Weapon:** Pulls all the steel in the room onto himself, counts it lovingly, then throws his poles over and shoots it all back.
- **Taking it:** Punch the brass pin out of his hub while he squats and hums: one pole drops off, and a magnet with one pole holds nothing.
- **Helps:** Combs lost screws and bolts out of the grass and drops them in a crate, so that nobody steps on them.
- **Body:** 2.82 m tall, walks 1.85 m/s, 23820 triangles, 5 draws.
- **Give him:** 4.7 m free all round, 5.6 m of height (highest in "Give me!"), flat ground 4.7 m round his middle; lost tools roll up to 3.7 m. Needs (told): steel.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Give me! | 6.82 s | 7.62 s at (0.9, 1.8, 1.6), r 0.6, clink | 4.7 m (bolt), full at 8.5 s | strike 6.43-8.53, all 11.00 s |
| Wrong pole! (trick) | 1.18 s | 1.18 s at (0.0, 0.0, 0.1), r 1.5, slam | 2.3 m (sole rim), full at 3.8 s | strike 0.00-6.00, all 6.00 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| pin | 2 | 1.9 m | 55° his left ± 180° | 8.5-11.0 s of "Give me!" | 100 % | pin, 0.00 s into Disarmed | Surrender |
| face | 6 | 0.7 m | front | 8.5-11.0 s | 100 % | | bursts |

Clips: Give me! 11.0 (notice 0.80, wind 3.00, wind count 2.60, strike 2.10, recover 2.50) · Wrong pole! 6.0 (act wrong 6.00) · Walk 3.2 (idle 3.20) · Fidget 9.0 (act fidget 9.00) · Laugh 2.2 (laugh 2.20) · Gasp 0.8 (gasp 0.80) · Panic 2.5 (panic 2.45) · Punched 0.5 (ouch 0.50) · Dizzy 2.4 (stun 2.40) · Disarmed 6.6 (act disarmed 6.60) · Surrender 4.0 (act surrender 4.00) · Helps 9.6 (act helps 4.80, act helps 4.80) · Knocked out 3.3 (die 3.30)

## mantis
**Mantis**. A fencing master with perfect manners and one arm that has none.

- **Weapon:** Salutes, lunges and cuts, and salutes again. Never trust the second salute: the other blade comes from behind his back.
- **Taking it:** He is ashamed of it and bows very low: the brass wrist pin stands still beside him. One pin for each blade.
- **Helps:** Cuts the melon into perfectly equal slices and serves the smallest guest first.
- **Body:** 3.13 m tall, walks 0.86 m/s, 18866 triangles, 28 draws.
- **Give him:** 3.3 m free all round, 3.9 m of height (highest in "Gasp"), flat ground 1.6 m round his middle; lost tools roll up to 3.0 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| After you | 2.87 s | 3.67 s at (0.3, 1.1, 2.0), r 2.2, slash; 4.43 s at (1.4, 3.0, 1.3), r 0.5, clink; 5.10 s at (0.0, 0.7, 1.8), r 2.2, slash | 4.2 m (slash), full at 4.1 s | strike 3.42-5.82, all 12.00 s |
| Riposte (trick) | 0.57 s | 0.57 s at (0.6, 1.8, 2.5), r 0.4, clink; 0.80 s at (0.6, 1.9, 2.5), r 0.4, clink; 1.22 s at (-0.4, 1.4, 2.8), r 0.8, clink; 1.83 s at (0.0, 1.1, 0.9), r 2.2, slash; 2.30 s at (1.0, 3.0, 0.6), r 0.5, clink | 3.7 m (clink), full at 1.2 s | strike 0.00-2.80, all 2.80 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| blade0 | 2 | 1.8 m | 135° his right ± 146° | 5.8-12.0 s of "After you" | 100 % | blade0, 3.90 s into Disarmed | Disarmed for 0.57 s, fights on |
| blade1 | 2 | 0.9 m | 78° his left ± 158° | 5.8-12.0 s of "After you" | 100 % | blade1, 0.57 s into Disarmed | Surrender |
| face | 6 | 1.1 m | front | 5.8-12.0 s | 100 % | | bursts |

Clips: After you 12.0 (notice 0.80, wind 2.60, strike 2.40, recover 6.20) · Riposte 2.8 (act riposte 2.80) · Walk 2.4 (idle 2.40) · Fidget 8.4 (idle 8.40) · Laugh 2.0 (laugh 2.00) · Gasp 0.9 (gasp 0.90) · Panic 1.6 (panic 1.60) · Fume 1.1 (fume 1.10) · Punched 0.6 (ouch 0.55) · Dizzy 2.2 (stun 2.20) · Disarmed 7.4 (act disarmed 7.40) · Surrender 5.2 (act surrender 5.20) · Helps 8.8 (act helps 4.40, act helps 4.40) · Knocked out 2.8 (die 2.80)

## marbler
**Marbler**. He has seven marbles, counts them all day, and always loses the same one: it is lying on his head.

- **Weapon:** Cranks his screw lift full, tips the glass tube over his shoulder and lets the whole herd go.
- **Taking it:** Knock the brass latch pin out of the trunnion while the tube is tipped: it falls off his shoulder and the marbles run away.
- **Helps:** The gutter round his head is the best slide in the valley: he lifts the little ones up, one by one, again and again.
- **Body:** 3.60 m tall, walks 1.48 m/s, 24700 triangles, 9 draws.
- **Give him:** 4.1 m free all round, 4.7 m of height (highest in "Gasp"), flat ground 4.0 m round his middle; lost tools roll up to 3.8 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Stampede! | 2.43 s | 3.03 s at (2.0, 1.4, 0.7), r 0.3, sparks | 3.7 m (balls), full at 3.9 s | strike 2.92-3.90, all 13.25 s |
| Flick! (trick) | 3.53 s | 3.53 s at (-1.1, 0.6, -0.1), r 0.3, clink; 4.43 s at (0.0, 2.6, -0.1), r 0.3, clink | 3.9 m (balls), full at 2.3 s | strike 0.00-5.02, all 5.00 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| body | 2 | 2.3 m | 135° his left ± 78° | 3.9-13.3 s of "Stampede!" | 100 % | latch, 0.00 s into Disarmed | Surrender |
| face | 6 | 2.0 m | front | 3.9-13.3 s | 100 % | | bursts |

Clips: Stampede! 13.3 (notice 0.60, wind 2.30, strike 1.00, recover 9.35) · Flick! 5.0 (notice 0.40, act flick 4.60) · Walk 2.4 (idle 2.40) · Fidget 8.4 (act fidget 8.40) · Laugh 2.4 (laugh 2.40) · Gasp 0.8 (gasp 0.80) · Panic 1.3 (panic 1.30) · Punched 0.5 (ouch 0.50) · Dizzy 2.0 (stun 2.00) · Disarmed 6.7 (act disarmed 6.70) · Surrender 4.0 (act surrender 4.00) · Helps 10.8 (act helps 5.40, act helps 5.40) · Knocked out 2.6 (die 2.60)

## orbiter
**Orbiter**. He is quite sure that everything turns round him.

- **Weapon:** Whirls three heavy balls and lets them go: they fly a wide loop and come back, except for one
- **Taking it:** Stand outside the loop. Hit the brass buckle of his ring when it stops: the ring drops round his ankles
- **Helps:** Plays catch with the little ones, and is glad every time a ball comes back
- **Body:** 2.59 m tall, walks 1.20 m/s, 19242 triangles, 4 draws.
- **Give him:** 2.9 m free all round, 8.5 m of height (highest in "Everything comes back!"), flat ground 2.6 m round his middle; lost tools roll up to 2.5 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Everything comes back! | 1.98 s | 2.68 s at (-1.6, 0.9, 0.7), r 1.6, slash; 2.85 s at (-1.6, 0.9, 0.7), r 1.6, slash; 3.02 s at (-1.6, 0.9, 0.7), r 1.6, slash; 3.93 s at (1.7, 0.8, -0.1), r 0.5, clink; 4.10 s at (1.6, 0.7, -0.2), r 0.5, clink | 3.3 m (slash), full at 3.3 s | strike 2.52-4.82, all 8.00 s |
| World tour | 1.21 s | 1.73 s at (-1.6, 0.0, 0.5), r 1.1, slam; 1.95 s at (-0.4, 0.0, 1.6), r 0.8, slam; 2.08 s at (-0.7, 0.0, 1.5), r 0.6, slam; 2.18 s at (-1.6, 0.0, 0.9), r 1.1, slam; 2.33 s at (-1.4, 0.0, 1.0), r 0.8, slam; 2.62 s at (-1.6, 0.0, 1.0), r 1.1, slam; 2.85 s at (0.0, 0.0, 2.3), r 0.8, slam; 3.08 s at (0.0, 0.0, 2.3), r 1.2, slam; 3.90 s at (0.0, 0.0, 2.3), r 1.1, slam | 3.5 m (slam), full at 3.6 s | strike 1.72-4.02, all 5.90 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| buckle | 2 | 0.9 m | 34° his right ± 135° | 4.8-8.0 s of "Everything comes back!" | 100 % | buckle, 0.00 s into Disarmed | Surrender |
| face | 6 | 1.8 m | front | 4.8-8.0 s | 100 % | | bursts |

Clips: Everything comes back! 8.0 (notice 0.70, wind 1.80, strike 2.30, recover 3.20) · World tour 5.9 (notice 0.50, wind tour 1.20, strike tour 2.30, recover tour 1.90) · Walk 2.6 (idle 2.60) · Fidget 9.0 (idle 9.00) · Laugh 2.0 (laugh 2.00) · Gasp 0.8 (gasp 0.75) · Panic 1.6 (panic 1.60) · Fume 0.9 (fume 0.95) · Punched 0.5 (ouch 0.50) · Dizzy 1.9 (stun 1.90) · Disarmed 9.0 (act disarmed 5.00, act surrender 4.00) · Surrender 4.0 (act surrender 4.00) · Helps 8.0 (act helps 4.00, act helps 4.00) · Knocked out 4.0 (die 4.00)

## piledriver
**Pile Driver**. He is terrified of heights, and works by falling.

- **Weapon:** Winches himself up click by click with his eyes shut, looks down at the top after all, and drops: a ring of shock runs over the floor
- **Taking it:** While the ram is stuck in the floor, punch out the yellow pin: the ram stays behind. Then knock the brass shackle with the chain off the top of his head: without it he only manages tiny hops.
- **Helps:** Straddles a fence line and taps the posts in with his bare chin, gently, one after the other
- **Body:** 3.19 m tall, walks 1.25 m/s, 23724 triangles, 10 draws.
- **Give him:** 3.3 m free all round, 3.5 m of height (highest in "Drop!"), flat ground 3.3 m round his middle; lost tools roll up to 2.0 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Drop! | 3.10 s | 3.53 s at (0.0, 0.0, 0.1), r 1.7, slam | 2.0 m (gate), full at 3.6 s | strike 3.05-3.72, all 7.30 s |
| Rat-tat-tat | 0.52 s | 0.82 s at (0.0, 0.0, 0.1), r 0.8, slam; 1.08 s at (0.0, 0.0, 0.3), r 0.8, slam; 1.32 s at (0.0, 0.0, 0.4), r 0.8, slam; 1.52 s at (0.0, 0.0, 0.5), r 0.8, slam; 1.70 s at (0.0, 0.0, 0.7), r 0.8, slam; 1.87 s at (0.0, 0.0, 0.8), r 0.8, slam; 2.03 s at (0.0, 0.0, 0.9), r 0.8, slam; 2.18 s at (0.0, 0.0, 1.0), r 0.8, slam; 2.32 s at (0.0, 0.0, 1.1), r 0.8, slam; 2.45 s at (0.0, 0.0, 1.1), r 0.8, slam; 2.57 s at (0.0, 0.0, 1.2), r 0.8, slam; 2.82 s at (0.0, 0.0, 1.4), r 0.8, slam | 3.0 m (gate), full at 2.8 s | strike 0.82-2.82, all 4.30 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| ram | 2 | 0.4 m | front ± 112° | 3.7-7.3 s of "Drop!" | 100 % | ram, 0.33 s into Disarmed | Disarmed for 1.5 s, fights on |
| eye | 2 | 2.2 m | front ± 158° | 3.7-7.3 s of "Drop!" | 100 % | eye, 2.97 s into Disarmed | Surrender |
| face | 6 | 1.4 m | front | 3.7-7.3 s | 100 % | | bursts |

Clips: Drop! 7.3 (notice 0.42, wind 2.60, strike 0.68, recover 3.60) · Rat-tat-tat 4.3 (notice 0.30, wind tap 0.50, strike tap 2.00, recover tap 1.50) · Roll 2.8 (idle 2.80) · Fidget 8.0 (idle 8.00) · Laugh 1.9 (laugh 1.90) · Gasp 0.7 (gasp 0.70) · Panic 1.6 (panic 1.60) · Punched 0.4 (ouch 0.40) · Dizzy 2.0 (stun 2.00) · Disarmed 5.2 (act disarmed 5.20) · Surrender 4.6 (act surrender 4.60) · Helps 8.0 (act helps 4.00, act helps 4.00) · Knocked out 2.2 (die 2.20)

## pincers
**Pincers**. He only wants a hug. Everything he hugs is flat afterwards.

- **Weapon:** Comes up on tiptoe with open arms and claps his steel palms together. When he misses, his fingers lock and he shakes hands with himself.
- **Taking it:** Punch the bayonet pin on the outer side of a wrist ring while he shakes hands with himself: the gauntlet falls off, and the hand in it is very small.
- **Helps:** He holds the two halves of a hut wall together while the little ones put in the screws.
- **Body:** 2.11 m tall, walks ? m/s, 14894 triangles, 12 draws.
- **Give him:** 3.0 m free all round, 3.2 m of height (highest in "Fidget"), flat ground 2.1 m round his middle; lost tools roll up to 3.1 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Hug! | 2.83 s | 3.43 s at (0.0, 1.0, 0.8), r 3.4, slash; 3.57 s at (0.0, 0.7, 2.0), r 2.0, slash; 4.07 s at (0.0, 0.7, 2.3), r 0.5, clink | 4.2 m (slash), full at 3.8 s | strike 3.32-4.60, all 9.00 s |
| Caught you | 1.50 s | 1.50 s at (0.0, 0.5, 2.0), r 0.7, clink | 2.7 m (clink), full at 1.2 s | strike 1.20-2.48, all 4.90 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| gloveR | 2 | 0.8 m | 87° his right ± 124° | 4.6-9.0 s of "Hug!" | 100 % | gloveR, 3.70 s into Disarmed | Gasp, fights on |
| gloveL | 2 | 0.8 m | 87° his left ± 124° | 4.6-9.0 s of "Hug!" | 100 % | gloveL, 0.00 s into Disarmed | Surrender |
| face | 6 | 1.6 m | front | 4.6-9.0 s | 100 % | | bursts |

Clips: Hug! 9.0 (notice 0.60, wind 2.70, strike 1.30, recover 4.40) · Caught you 4.9 (wind scoop 1.20, strike scoop 1.30, recover scoop 2.40) · Walk 3.0 (idle 3.00) · Fidget 8.8 (idle 8.80) · Laugh 2.0 (laugh 2.00) · Gasp 0.8 (gasp 0.80) · Panic 1.5 (panic 1.50) · Fume 1.0 (fume 1.00) · Punched 0.5 (ouch 0.45) · Dizzy 2.0 (stun 2.00) · Disarmed 6.4 (act disarmed 6.40) · Surrender 4.0 (act surrender 4.00) · Helps 10.0 (act helps 5.00, act helps 5.00) · Knocked out 2.8 (die 2.80)

**Looks wrong:** walking speed unknown: put `pace` (m/s) in his CARD.

## potter
**Potter**. A sculptor who thinks everybody could do with a little improving, starting with you.

- **Weapon:** Pulls his steel rings up into a tower, dislikes it, slaps it flat and throws it round the room like a discus
- **Taking it:** After the throw he stands bent over sideways, admiring it: hit the steel cross pin under his wheel. The wheel drops off his head.
- **Helps:** Bends the crooked wheels of the town carts round again, and is terribly fussy about it
- **Body:** 3.13 m tall, walks 1.30 m/s, 14384 triangles, 5 draws.
- **Give him:** 3.4 m free all round, 4.0 m of height (highest in "Discus!"), flat ground 1.1 m round his middle; lost tools roll up to 2.8 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Discus! | 3.39 s | 3.82 s at (0.0, 1.6, 0.0), r 2.0, slash | 3.4 m (ring), full at 4.0 s | strike 3.35-4.43, all 9.47 s |
| Improve you! | 1.52 s | 1.82 s at (0.0, 1.0, 2.2), r 1.1, clink | 3.3 m (clink), full at 1.7 s | strike 1.60-2.10, all 4.30 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| latch | 2 | 2.1 m | 146° his left ± 158° | 4.4-9.5 s of "Discus!" | 100 % | latch, 0.30 s into Disarmed | Surrender |
| face | 6 | 1.3 m | front | 4.4-9.5 s | 100 % | | bursts |

Clips: Discus! 9.5 (notice 0.42, wind 2.90, strike 1.10, recover 5.05) · Improve you! 4.3 (notice 0.30, wind clap 1.30, strike clap 0.50, recover clap 2.20) · Walk 2.8 (idle 2.80) · Fidget 8.0 (idle 8.00) · Laugh 1.9 (laugh 1.90) · Gasp 0.8 (gasp 0.80) · Panic 1.6 (panic 1.60) · Punched 0.4 (ouch 0.40) · Dizzy 2.0 (stun 2.00) · Disarmed 5.4 (act disarmed 5.40) · Surrender 4.6 (act surrender 4.60) · Helps 8.0 (act helps 4.00, act helps 4.00) · Knocked out 2.2 (die 2.20)

## pounder
**Pounder**. So proud of his big arm that the little one has to do all the work.

- **Weapon:** Cranks up his piston fist, hauls it overhead and lets it fall: rings run out over the floor
- **Taking it:** After the slam the fist sticks in the floor. Punch the brass latch at the elbow and the arm comes off; then the padded glove of the little one
- **Helps:** Builds steps for small neighbours: the little hand holds the step still, the big dented fist taps it in very, very gently
- **Body:** 2.43 m tall, walks 1.25 m/s, 24610 triangles, 4 draws.
- **Give him:** 3.5 m free all round, 4.3 m of height (highest in "Meteor!"), flat ground 2.9 m round his middle; lost tools roll up to 3.2 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Meteor! | 4.86 s | 5.38 s at (-0.8, 0.0, 1.5), r 2.1, slam | 3.8 m (slam), full at 5.1 s | strike 5.13-5.63, all 11.50 s |
| Long shot! | 2.33 s | 2.75 s at (-0.9, 0.0, 2.1), r 1.3, slam | 3.6 m (slam), full at 2.6 s | strike 2.33-2.75, all 5.32 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| fore | 2 | 1.2 m | 93° his right ± 124° | 5.6-11.5 s of "Meteor!" | 100 % | fore, 0.17 s into Disarmed | Gasp, fights on |
| glove | 2 | 2.0 m | 101° his left ± 158° | 5.6-11.5 s of "Meteor!" | 100 % | glove, 4.00 s into Disarmed | Surrender |
| face | 6 | 2.3 m | front | 5.6-11.5 s | 100 % | | bursts |

Clips: Meteor! 11.5 (notice 0.50, wind 4.60, strike 0.50, recover 5.90) · Long shot! 5.3 (notice shot 0.40, wind shot 1.90, strike shot 0.42, recover shot 2.60) · Walk 2.4 (idle 2.40) · Fidget 10.0 (idle 10.00) · Laugh 3.0 (laugh 3.00) · Gasp 0.8 (gasp 0.80) · Panic 1.8 (panic 1.80) · Punched 0.6 (ouch 0.55) · Dizzy 2.6 (stun 2.60) · Disarmed 6.4 (act disarmed 6.40) · Surrender 4.0 (act surrender 4.00) · Helps 8.0 (act helps 4.00, act helps 4.00) · Knocked out 2.8 (die 2.80)

## punchy
**Punchy**. A very small bully with one very big idea.

- **Weapon:** Shoots his giant fist out on a scissor lattice; it is heavier than he is and takes him along
- **Taking it:** Sidestep and he flies past. Hit the steel latch at his shoulder: the lattice jams, he reels it in with his feet and the arm comes off
- **Helps:** His arm becomes a lift that carries the little ones up to high ledges
- **Body:** 1.70 m tall, walks 1.15 m/s, 24660 triangles, 6 draws.
- **Give him:** 3.4 m free all round, 5.2 m of height (highest in "Jack-drop"), flat ground 3.2 m round his middle; lost tools roll up to 3.4 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Big punch! | 2.30 s | 2.90 s at (0.9, 0.0, 2.6), r 1.0, slam | 3.7 m (slam), full at 3.5 s | strike 2.32-3.53, all 6.22 s |
| Jack-drop | 2.16 s | 2.63 s at (0.7, 0.0, 2.5), r 1.4, slam | 3.9 m (slam), full at 3.1 s | strike 2.18-3.12, all 4.60 s |
| Waves (trick) | 0.00 s | - | 3.4 m (glove), full at 1.8 s | strike 0.00-4.00, all 4.00 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| arm | 2 | 1.0 m | 112° his left ± 146° | 3.5-6.2 s of "Big punch!" | 98 % | arm, 3.50 s into Disarmed | Surrender |
| face | 6 | 1.1 m | front | 3.5-6.2 s | 99 % | | bursts |

Clips: Big punch! 6.2 (notice 0.60, wind 1.70, strike 1.22, recover 2.70) · Jack-drop 4.6 (notice 0.45, wind jack 1.70, strike jack 0.95, recover jack 1.50) · Walk 2.9 (idle 2.85) · Fidget 9.0 (idle 9.00) · Laugh 2.0 (laugh 2.00) · Gasp 0.8 (gasp 0.75) · Panic 1.6 (panic 1.60) · Fume 0.9 (fume 0.95) · Punched 0.4 (ouch 0.40) · Dizzy 1.9 (stun 1.90) · Disarmed 9.4 (act disarmed 5.40, act surrender 4.00) · Surrender 4.0 (act surrender 4.00) · Helps 8.0 (act helps 4.00, act helps 4.00) · Waves 4.0 (act waves 4.00) · Knocked out 3.1 (die 3.10)

## quakehammer
**Quakehammer**. Headstrong: every problem is a nail, and his whole head is the hammer.

- **Weapon:** Winds himself over backwards, loses you, finds you again upside down, grins, and whips the steel under his chin into the floor.
- **Taking it:** While the slab rings on the floor, knock out the brass wedge on each side of his head: after the first it hangs askew, after the second his head goes up without it.
- **Helps:** Tamps a new path with his steel slab, soft as a pat, and a small one jumps on every finished piece.
- **Body:** 2.65 m tall, walks 1.45 m/s, 20650 triangles, 9 draws.
- **Give him:** 2.9 m free all round, 4.2 m of height (highest in "Headstrong!"), flat ground 2.8 m round his middle; lost tools roll up to 2.9 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Headstrong! | 2.78 s | 3.63 s at (-0.0, 0.0, 2.1), r 2.7, slam | 4.8 m (slam), full at 3.6 s | strike 3.37-3.95, all 11.45 s |
| Hammer throw (trick) | 1.60 s | 1.60 s at (0.0, 1.3, 0.0), r 4.6, slash; 1.93 s at (0.0, 1.3, 0.0), r 4.6, slash; 2.20 s at (0.0, 1.3, 0.0), r 4.6, slash; 2.47 s at (0.0, 1.3, 0.0), r 4.6, slash; 2.75 s at (0.0, 1.3, 0.0), r 4.6, slash | 4.6 m (slash), full at 4.3 s | strike 0.00-5.40, all 5.40 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| wedgeL | 2 | 1.3 m | 135° his left ± 124° | 4.0-11.4 s of "Headstrong!" | 99 % | wedgeL, 0.00 s into Disarmed | Disarmed for 1.5 s, fights on |
| wedgeR | 2 | 1.8 m | 34° his right ± 112° | 4.0-11.4 s of "Headstrong!" | 99 % | wedgeR, 3.07 s into Disarmed | Surrender |
| face | 6 | 1.9 m | front | 4.0-11.4 s | 93 % | | bursts |

Clips: Headstrong! 11.4 (notice 0.85, wind 2.50, strike 0.60, recover 7.50) · Hammer throw 5.4 (act throw 5.40) · Walk 3.0 (idle 3.00) · Fidget 9.0 (act fidget 9.00) · Laugh 2.6 (laugh 2.60) · Gasp 0.8 (gasp 0.80) · Panic 1.3 (panic 1.30) · Punched 0.6 (ouch 0.55) · Dizzy 2.0 (stun 2.00) · Disarmed 7.8 (act disarmed 7.80) · Surrender 4.0 (act surrender 4.00) · Helps 10.4 (act helps 5.20, act helps 5.20) · Knocked out 2.6 (die 2.60)

## ribcage
**Lonely Warden**. A cage that hates being alone, and has never caught anybody.

- **Weapon:** Opens his six bars, jumps, and shuts them round you one after the other. Then he looks: empty.
- **Taking it:** The brass knob on top of each gate post: pull the pin and three bars fall. Reach it from the side when the gates stand open, or while he has locked himself in.
- **Helps:** Keeps one gate open as a ladder, and the little ones climb over him all day.
- **Body:** 2.93 m tall, walks 0.95 m/s, 11918 triangles, 4 draws.
- **Give him:** 2.3 m free all round, 3.3 m of height (highest in "Lock up!"), flat ground 1.6 m round his middle; lost tools roll up to 2.7 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Lock up! | 2.30 s | 3.10 s at (0.0, 1.2, 1.7), r 0.3, sparks | 2.3 m (lid), full at 4.4 s | strike 2.20-5.60, all 8.40 s |
| Bar by bar (trick) | 2.88 s | 2.88 s at (0.0, 1.6, 1.3), r 0.5, clink; 3.90 s at (0.0, 1.6, 1.3), r 0.5, clink | 2.1 m (bolt), full at 4.1 s | strike 0.00-4.60, all 4.60 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| gateL | 2 | 1.9 m | 101° his left ± 158° | 5.6-8.4 s of "Lock up!" | 100 % | gateL, 4.00 s into Disarmed | Gasp, fights on |
| gateR | 2 | 1.9 m | 101° his right ± 158° | 5.6-8.4 s of "Lock up!" | 100 % | gateR, 0.03 s into Disarmed | Surrender |
| face | 6 | 2.3 m | front | 5.6-8.4 s | 100 % | | bursts |

Clips: Lock up! 8.4 (notice 0.80, wind 1.40, strike 3.40, recover 2.80) · Bar by bar 4.6 (act keys 4.60) · Walk 4.8 (idle 4.80) · Fidget 9.0 (idle 9.00) · Laugh 2.0 (laugh 2.00) · Gasp 0.9 (gasp 0.90) · Panic 2.0 (panic 2.00) · Punched 0.6 (ouch 0.60) · Dizzy 2.4 (stun 2.40) · Disarmed 6.6 (act disarmed 6.60) · Surrender 4.8 (act surrender 4.80) · Helps 9.6 (act helps 4.80, act helps 4.80) · Knocked out 3.4 (die 3.40)

## roller
**Roller**. A painter with one opinion: the world should be flat, green, and exactly straight.

- **Weapon:** Soaks his sponge drum in acid, swings it over his head, slams it down and rolls a perfect strip over you.
- **Taking it:** Knock the two steel pins out of his fork while he admires his strip: the drum rolls away without him.
- **Helps:** With one fork arm left he rolls a bumpy path flat for the little ones. Then he sees his own wheel prints on it, sighs, and mops his way back.
- **Body:** 2.81 m tall, walks 1.50 m/s, 24478 triangles, 10 draws.
- **Give him:** 4.1 m free all round, 5.0 m of height (highest in "Spin dry!"), flat ground 4.1 m round his middle; lost tools roll up to 3.2 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Fresh coat! | 3.25 s | 3.95 s at (0.0, 0.0, 0.3), r 1.7, slam | 4.1 m (road), full at 4.0 s | strike 3.82-4.60, all 13.75 s |
| Spin dry! (trick) | 0.00 s | - | 4.1 m (road), full at 1.8 s | strike 0.00-5.12, all 5.10 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| pinL | 2 | 0.8 m | 78° his left ± 112° | 4.6-13.8 s of "Fresh coat!" | 100 % | pinL, 0.00 s into Disarmed | Gasp, fights on |
| pinR | 2 | 0.8 m | 56° his right ± 112° | 4.6-13.8 s of "Fresh coat!" | 100 % | pinR, 0.00 s into Disarmed | Surrender |
| face | 6 | 1.5 m | front | 4.6-13.8 s | 100 % | | bursts |

Clips: Fresh coat! 13.8 (notice 0.70, wind 3.10, strike 0.80, recover 9.15) · Spin dry! 5.1 (notice 0.40, act dry 4.70) · Walk 2.6 (idle 2.60) · Fidget 9.0 (act fidget 9.00) · Laugh 2.6 (laugh 2.60) · Gasp 0.8 (gasp 0.80) · Panic 1.4 (panic 1.40) · Punched 0.5 (ouch 0.50) · Dizzy 2.2 (stun 2.20) · Disarmed 6.7 (act disarmed 6.70) · Surrender 4.4 (act surrender 4.40) · Helps 11.9 (act helps 11.90) · Knocked out 2.5 (die 2.50)

## saw
**Saw Dasher**. Two wheels with teeth and a race that nobody else is running.

- **Weapon:** He drops onto his two blades and rolls you down like a cart without a driver.
- **Taking it:** Hit the hubs. One blade rolls away; he shows off with the other until it unscrews itself and flies off.
- **Helps:** His blades hang safely off the floor as two little Ferris wheels. He turns them very slowly, and looks after every guest.
- **Body:** 2.96 m tall, walks 1.70 m/s, 25000 triangles, 27 draws.
- **Give him:** 2.4 m free all round, 3.5 m of height (highest in "Gasp"), flat ground 1.8 m round his middle; lost tools roll up to 3.1 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Charge! | 0.94 s | 1.37 s at (1.6, 0.7, 1.0), r 0.6, reach: edges | 1.9 m (reach: edges), full at 1.4 s | strike 1.37-3.62, all 5.08 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| wristL | 2 | 1.1 m | 90° his left ± 169° | 3.6-5.1 s of "Charge!" | 100 % | bladeL, 0.00 s into Disarmed | Disarmed for 1.5 s, fights on |
| wristR | 2 | 1.1 m | 90° his right ± 169° | 3.6-5.1 s of "Charge!" | 100 % | bladeR, 3.97 s into Disarmed | Surrender |
| face | 6 | 2.0 m | front | 3.6-5.1 s | 100 % | | bursts |

Clips: Charge! 5.1 (notice 0.42, wind 0.92, strike 0.77, wind back 0.70, strike 0.77, recover 1.50) · Over the edge 1.3 (strike 0.40, edge 0.85) · Walk 2.4 (idle 2.40) · Fidget 7.6 (idle 7.60) · March 2.0 (act march 1.00, act march 1.00) · Shove 2.8 (act shove 1.40, act shove 1.40) · Poke 2.0 (act poke 1.00, act poke 1.00) · Held 1.6 (held 1.60) · Thrown 0.8 (thrown 0.80) · Knocked out 0.3 (die 0.34) · Laugh 1.7 (laugh 1.70) · Gasp 0.6 (gasp 0.55) · Panic 1.1 (panic 1.15) · Fume 0.9 (fume 0.95) · Punched 0.3 (ouch 0.34) · Dizzy 1.7 (stun 1.70) · Disarmed 7.6 (act disarmed 7.60) · Surrender 4.0 (act surrender 4.00) · Helps 4.0 (act helps 4.00)

## scissor
**Scissor**. A perfectionist tailor who has never yet found anybody whose size is right.

- **Weapon:** Measures you with one eye, then comes snipping: one cut, two cuts, and a great leap with both legs.
- **Taking it:** After the big cut he is stuck shut, and the two brass latches of his cutting bars look out to the sides.
- **Helps:** Cuts blankets for the little ones, and the smallest one twice, because the edge was not straight.
- **Body:** 2.73 m tall, walks 0.99 m/s, 8202 triangles, 17 draws.
- **Give him:** 3.1 m free all round, 3.5 m of height (highest in "Made to measure"), flat ground 2.5 m round his middle; lost tools roll up to 1.8 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Made to measure | 4.87 s | 5.67 s at (0.0, 0.0, 1.8), r 2.1, slam | 3.9 m (slam), full at 5.7 s | strike 3.82-6.12, all 13.10 s |
| Pirouette (trick) | 2.38 s | 2.38 s at (0.0, 0.7, 0.3), r 0.9, clink | 1.9 m (sole), full at 0.9 s | strike 0.00-3.00, all 3.00 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| bar0 | 2 | 1.3 m | 68° his right ± 169° | 6.1-13.1 s of "Made to measure" | 100 % | bar0, 0.63 s into Disarmed | Disarmed for 1.5 s, fights on |
| bar1 | 2 | 0.9 m | 101° his left ± 158° | 6.1-13.1 s of "Made to measure" | 100 % | bar1, 3.27 s into Disarmed | Surrender |
| face | 6 | 1.9 m | front | 6.1-13.1 s | 100 % | | bursts |

Clips: Made to measure 13.1 (notice 0.80, wind 3.00, strike 2.30, recover 7.00) · Pirouette 3.0 (act pirouette 3.00) · Walk 2.9 (idle 2.85) · Fidget 8.4 (idle 8.40) · Laugh 2.0 (laugh 2.00) · Gasp 0.9 (gasp 0.90) · Panic 1.6 (panic 1.60) · Fume 1.1 (fume 1.10) · Punched 0.6 (ouch 0.60) · Dizzy 2.2 (stun 2.20) · Disarmed 7.0 (act disarmed 7.00) · Surrender 5.0 (act surrender 5.00) · Helps 10.0 (act helps 5.00, act helps 5.00) · Knocked out 2.1 (die 2.10)

## shellroll
**Shellroll**. So shy that hiding is his attack: he rolls himself up, shuts his eyes and hopes for the best.

- **Weapon:** Rolls himself into a wheel and thunders once round the floor. His face comes by at every turn, and likes it less every time
- **Taking it:** When he unrolls and peeks out, hit the square head of the brass pin at his nape from the side: the shell rolls off without him
- **Helps:** His shell on its back is a cradle, and he rocks it with one boot
- **Body:** 2.78 m tall, walks ? m/s, 12096 triangles, 9 draws.
- **Give him:** 3.2 m free all round, 3.7 m of height (highest in "Roll up"), flat ground 2.1 m round his middle; lost tools roll up to 2.9 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Roll up | 3.13 s | 3.73 s at (1.5, 1.1, 2.7), r 0.6, reach: running ribs | 3.2 m (running ribs), full at 3.8 s | strike 2.82-6.42, all 10.80 s |
| Cold shoulder | 1.08 s | 1.08 s at (0.0, 1.1, 0.0), r 4.1, slash | 4.1 m (slash), full at 1.2 s | strike 1.00-1.50, all 3.30 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| pin | 2 | 1.9 m | 73° his left ± 180° | 6.4-10.8 s of "Roll up" | 100 % | pin, 0.63 s into Disarmed | it sags; Disarmed for 0.63 s, fights on |
| pin | 2 | 1.9 m | 65° his right ± 180° | 6.4-10.8 s of "Roll up" | 100 % | pin, 0.63 s into Disarmed | Surrender |
| face | 6 | 1.3 m | front | 6.4-10.8 s | 100 % | | bursts |

Clips: Roll up 10.8 (notice 0.60, wind 2.20, strike 3.60, recover 4.40) · Cold shoulder 3.3 (wind turn 1.00, strike turn 0.50, recover turn 1.80) · Walk 3.6 (idle 3.60) · Fidget 8.0 (idle 8.00) · Laugh 2.4 (laugh 2.40) · Gasp 0.9 (gasp 0.90) · Panic 1.8 (panic 1.80) · Punched 0.4 (ouch 0.40) · Dizzy 2.4 (stun 2.40) · Disarmed 6.0 (act disarmed 6.00) · Surrender 4.0 (act surrender 4.00) · Helps 4.0 (act helps 4.00) · Knocked out 1.9 (die 1.90)

**Looks wrong:** walking speed unknown: put `pace` (m/s) in his CARD.

## siphon
**Siphon**. Greedy. Has always just had one sip too many, and takes another.

- **Weapon:** His strainer foot sucks up a puddle, the gulp climbs through the glass S, his cheeks fill, and the spout spits it at you.
- **Taking it:** Knock the brass nut of his spout arm off its blue ball while his cheeks are full. Without it nothing can get out: his foot sticks and the gulp runs up and down in him.
- **Helps:** Drinks acid puddles off the path, and enjoys every drop.
- **Body:** 3.13 m tall, walks 0.83 m/s, 17996 triangles, 10 draws.
- **Give him:** 3.1 m free all round, 4.7 m of height (highest in "The big bubble"), flat ground 3.1 m round his middle; lost tools roll up to 3.1 m. Needs (told): slime.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Slurp and spit | 3.10 s | 3.80 s at (0.2, 0.0, 3.0), r 0.5, reach: pool | 3.1 m (pool), full at 4.2 s | strike 2.92-4.42, all 7.00 s |
| The big bubble (trick) | 0.00 s | - | 2.4 m (drops), full at 5.7 s | strike 0.00-7.00, all 7.00 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| arm | 2 | 2.5 m | 90° his left ± 146° | 4.4-7.0 s of "Slurp and spit" | 100 % | arm, 0.00 s into Disarmed | Surrender |
| face | 6 | 2.4 m | front | 4.4-7.0 s | 100 % | | bursts |

Clips: Slurp and spit 7.0 (notice 0.70, wind 2.20, strike 1.50, recover 2.60) · The big bubble 7.0 (act bubble 7.00) · Walk 4.0 (idle 4.00) · Fidget 8.4 (idle 8.40) · Laugh 2.0 (laugh 2.00) · Gasp 0.9 (gasp 0.90) · Panic 1.8 (panic 1.80) · Punched 0.6 (ouch 0.60) · Dizzy 2.4 (stun 2.40) · Disarmed 6.0 (act disarmed 6.00) · Surrender 4.6 (act surrender 4.60) · Helps 8.4 (act helps 4.20, act helps 4.20) · Knocked out 3.6 (die 3.60)

## skate
**Skate**. The star of every show, and the only one who knows there is a show.

- **Weapon:** Two coils on his arms with a bolt between them, whirled round in a pirouette
- **Taking it:** When the pirouette lets go of him he hangs there dizzy with both arms down: twist off the brass collars. One coil gone, and the bolt has nowhere to go but him.
- **Helps:** Glides through the village at dusk and lights the dark street lamps with the tip of a coil
- **Body:** 2.02 m tall, walks ? m/s, 12636 triangles, 8 draws.
- **Give him:** 2.6 m free all round, 3.3 m of height (highest in "Live wire"), flat ground 2.3 m round his middle; lost tools roll up to 2.2 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Pirouette! | 2.61 s | 3.03 s at (0.0, 0.7, 0.0), r 3.3, slash; 3.47 s at (0.0, 0.7, 0.0), r 3.3, slash; 3.88 s at (0.0, 0.7, 0.0), r 3.3, slash; 4.30 s at (0.0, 0.7, 0.0), r 3.3, slash | 3.3 m (slash), full at 4.3 s | strike 3.03-4.32, all 9.90 s |
| Live wire | 0.90 s | 1.20 s at (1.6, 0.9, -1.1), r 0.2, reach: ball | 2.1 m (runner), full at 1.8 s | strike 1.20-1.78, all 5.40 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| coilL | 2 | 1.3 m | 112° his left ± 124° | 4.3-9.9 s of "Pirouette!" | 100 % | coilL, 0.20 s into Disarmed | Disarmed for 1.5 s, fights on |
| coilR | 2 | 1.2 m | 112° his right ± 124° | 4.3-9.9 s of "Pirouette!" | 100 % | coilR, 2.47 s into Disarmed | Surrender |
| face | 6 | 1.1 m | front | 4.3-9.9 s | 100 % | | bursts |

Clips: Pirouette! 9.9 (notice 0.40, wind 2.60, strike 1.30, recover 5.60) · Live wire 5.4 (notice 0.30, wind glide 0.90, strike glide 0.60, recover glide 3.60) · Walk 2.8 (idle 2.80) · Fidget 8.0 (idle 8.00) · Laugh 1.9 (laugh 1.90) · Gasp 0.8 (gasp 0.80) · Panic 1.6 (panic 1.60) · Punched 0.4 (ouch 0.40) · Dizzy 2.0 (stun 2.00) · Disarmed 5.4 (act disarmed 5.40) · Surrender 4.6 (act surrender 4.60) · Helps 5.6 (act helps 5.60) · Knocked out 2.2 (die 2.20)

**Looks wrong:** walking speed unknown: put `pace` (m/s) in his CARD.

## slinger
**Slinger**. A proud artilleryman with terrible aim: every shot goes just where he meant it, he says.

- **Weapon:** Scoops a slimy sponge off his back, cranks the arm down click by click and hurls it. Sometimes it sticks.
- **Taking it:** Punch the wind-up key off its hub while he cranks: the arm snaps up empty. Knock the pin of the tray out and he has nothing left to throw.
- **Helps:** Lobs parcels across the gap, softly, one after the other.
- **Body:** 2.95 m tall, walks 1.55 m/s, 21030 triangles, 10 draws.
- **Give him:** 3.3 m free all round, 5.0 m of height (highest in "Fidget"), flat ground 3.3 m round his middle; lost tools roll up to 3.2 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Fire! | 2.65 s | 3.25 s at (0.0, 2.9, 0.6), r 1.4, slash; 8.08 s at (0.0, 2.9, 0.6), r 1.4, slash; 10.08 s at (0.0, 2.1, 0.8), r 0.5, clink | 3.3 m (splat), full at 4.1 s | strike 3.12-10.75, all 12.90 s |
| It sticks | 2.65 s | 2.65 s at (0.0, 2.9, 0.6), r 1.4, slash; 4.65 s at (0.0, 2.1, 0.8), r 0.5, clink | 2.0 m (bowl), full at 2.5 s | strike 2.52-5.32, all 7.50 s |
| Waves (trick) | 1.95 s | 1.95 s at (0.0, 1.9, 0.6), r 0.5, clink | 2.0 m (bowl), full at 3.0 s | strike 0.00-4.00, all 4.00 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| key | 2 | 1.2 m | 90° his left ± 124° | 10.8-12.9 s of "Fire!" | 100 % | key, 0.00 s into Disarmed | Disarmed for 1.5 s, fights on |
| tray | 2 | 0.8 m | 101° his left ± 90° | 10.8-12.9 s of "Fire!" | 100 % | tray, 4.07 s into Disarmed | it sags; Disarmed for 1.5 s, fights on |
| tray | 2 | 0.9 m | 104° his right ± 101° | 10.8-12.9 s of "Fire!" | 100 % | tray, 4.07 s into Disarmed | Surrender |
| face | 6 | 1.2 m | front | 10.8-12.9 s | 100 % | | bursts |

Clips: Fire! 12.9 (notice 0.60, wind 2.50, strike 1.30, recover 1.50, wind 2.00, strike stuck 2.80, recover stuck 2.20) · It sticks 7.5 (wind 2.50, strike stuck 2.80, recover stuck 2.20) · Walk 2.4 (idle 2.40) · Fidget 8.4 (idle 8.40) · Laugh 2.0 (laugh 2.00) · Gasp 0.6 (gasp 0.60) · Panic 1.4 (panic 1.40) · Fume 1.0 (fume 1.00) · Punched 0.4 (ouch 0.40) · Dizzy 1.9 (stun 1.90) · Disarmed 6.6 (act disarmed 6.60) · Surrender 4.0 (act surrender 4.00) · Helps 8.0 (act helps 4.00, act helps 4.00) · Waves 4.0 (act waves 4.00) · Knocked out 2.1 (die 2.10)

## snapper
**Snapper**. The worst hider in the world: he shuts his eyes, so nobody can see him, and then he giggles.

- **Weapon:** Lies flat in wait, leaps out and claps his two toothed jaws together. He forgets to duck, every time.
- **Taking it:** While he is stuck between his own jaws, two brass pin heads point at you at knee height: one jaw falls for each.
- **Helps:** Lies open under a ledge as a safety net: his jaws close like cupped hands and set you on your feet.
- **Body:** 1.84 m tall, walks 1.25 m/s, 10180 triangles, 5 draws.
- **Give him:** 3.0 m free all round, 3.1 m of height (highest in "Boo!"), flat ground 2.2 m round his middle; lost tools roll up to 2.6 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Boo! | 3.60 s | 4.20 s at (0.0, 0.0, 1.2), r 1.6, slam | 2.8 m (slam), full at 4.2 s | strike 3.82-4.70, all 9.45 s |
| Castanets (trick) | 0.53 s | 0.53 s at (0.0, 1.1, 0.5), r 0.8, clink; 0.95 s at (0.0, 1.1, 0.5), r 0.8, clink; 1.37 s at (0.0, 1.1, 0.5), r 0.8, clink; 2.08 s at (-0.0, 1.1, 0.5), r 0.8, clink | 1.7 m (teeth), full at 2.4 s | strike 0.00-2.60, all 2.60 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| jaw0 | 2 | 1.3 m | 135° his right ± 146° | 4.7-9.4 s of "Boo!" | 100 % | jaw0, 0.67 s into Disarmed | Disarmed for 1.5 s, fights on |
| jaw1 | 2 | 1.3 m | 135° his left ± 146° | 4.7-9.4 s of "Boo!" | 100 % | jaw1, 3.67 s into Disarmed | Surrender |
| face | 6 | 0.7 m | front | 4.7-9.4 s | 100 % | | bursts |

Clips: Boo! 9.4 (notice 0.60, wind 3.20, strike 0.90, recover 4.75) · Castanets 2.6 (act claps 2.60) · Walk 2.4 (idle 2.40) · Fidget 8.4 (idle 8.40) · Laugh 2.0 (laugh 2.00) · Gasp 0.8 (gasp 0.80) · Panic 1.5 (panic 1.50) · Fume 1.0 (fume 1.00) · Punched 0.5 (ouch 0.45) · Dizzy 2.0 (stun 2.00) · Disarmed 7.0 (act disarmed 7.00) · Surrender 5.0 (act surrender 5.00) · Helps 8.0 (act helps 4.00, act helps 4.00) · Knocked out 2.0 (die 2.00)

## springsurge
**Springsurge**. Wound far too tight, and he does the winding himself.

- **Weapon:** A roll of spring steel under his chin that shoots out along the floor like a carpet
- **Taking it:** Jump the ribbon. While it lies there limp, knock the brass clamp off the left end of the slot: the whole spring runs out of him with a sigh.
- **Helps:** Lets his ribbon out one click at a time and pushes a little cart out of the mud, holding his breath so that nothing jerks
- **Body:** 2.45 m tall, walks 1.16 m/s, 24144 triangles, 9 draws.
- **Give him:** 3.4 m free all round, 2.8 m of height (highest in "Overwound!"), flat ground 3.2 m round his middle; lost tools roll up to 3.4 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Overwound! | 3.71 s | 4.23 s at (-0.0, 0.0, 2.9), r 1.0, slam | 3.9 m (slam), full at 4.4 s | strike 3.93-4.72, all 9.50 s |
| Blow-out | 1.28 s | 1.70 s at (0.5, 1.4, 3.3), r 0.6, reach: ribbon | 3.4 m (ribbon), full at 1.7 s | strike 1.22-2.20, all 4.80 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| clamp | 2 | 1.0 m | 34° his left ± 135° | 4.7-9.5 s of "Overwound!" | 100 % | clamp, 0.00 s into Disarmed | Surrender |
| face | 6 | 1.9 m | front | 4.7-9.5 s | 100 % | | bursts |

Clips: Overwound! 9.5 (notice 0.50, wind 3.40, strike 0.80, recover 4.80) · Blow-out 4.8 (notice 0.40, wind toot 0.80, strike toot 1.00, recover toot 2.60) · Walk 2.6 (idle 2.60) · Fidget 8.0 (act fidget 8.00) · Laugh 1.9 (laugh 1.90) · Gasp 0.8 (gasp 0.80) · Panic 1.7 (panic 1.70) · Punched 0.5 (ouch 0.45) · Dizzy 2.0 (stun 2.00) · Disarmed 5.6 (act disarmed 5.60) · Surrender 4.8 (act surrender 4.80) · Helps 6.0 (act helps 6.00) · Knocked out 2.6 (die 2.60)

## squeezer
**Squeezer**. A show-off with a press for a mouth, guardian of the acid site: he squeezes, he fires, he poses.

- **Weapon:** Three pumps on the lever, then a flat wave of acid slime across the floor
- **Taking it:** Bounce his own spray into the press lock on his front: it jams, bursts off, and the sponge shoots out of his jaws. Then the platen falls off its pistons.
- **Helps:** Presses golden berries, gently, with his bare chin, and pours cups for everybody
- **Body:** 3.47 m tall, walks 1.50 m/s, 22352 triangles, 13 draws.
- **Give him:** 4.1 m free all round, 3.9 m of height (highest in "Squeeze!"), flat ground 4.1 m round his middle; lost tools roll up to 2.2 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Squeeze! | 3.00 s | 3.43 s at (-1.1, 0.5, 3.0), r 0.4, reach: drops | 3.3 m (drops), full at 3.5 s | strike 2.75-3.53, all 6.72 s |
| Triple shot | 2.13 s | 2.43 s at (0.5, 0.0, 3.9), r 0.4, reach: drops | 4.1 m (drops), full at 2.5 s | strike 0.85-2.95, all 3.85 s |
| Waves (trick) | 0.00 s | - | 2.2 m (valve), full at 2.4 s | strike 0.00-4.00, all 4.00 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| lock | 2 | 1.3 m | front ± 124° | 3.5-6.7 s of "Squeeze!" | 100 % | lock, 0.43 s into Disarmed | Disarmed for 1.13 s, fights on |
| platen | 2 | 2.9 m | front ± 124° | 3.5-6.7 s of "Squeeze!" | 100 % | platen, 1.13 s into Disarmed | Surrender |
| face | 6 | 2.7 m | front | 3.5-4.5 s | 92 % | | bursts |

Clips: Squeeze! 6.7 (notice 0.42, wind 2.30, strike 0.80, recover 3.20) · Triple shot 3.9 (notice 0.30, wind lob 0.55, strike lob 2.10, recover lob 0.90) · Roll 2.8 (idle 2.80) · Fidget 8.0 (idle 8.00) · Laugh 1.9 (laugh 1.90) · Panic 1.6 (panic 1.60) · Gasp 0.6 (gasp 0.60) · Punched 0.4 (ouch 0.40) · Dizzy 2.0 (stun 2.00) · Disarmed 4.4 (act disarmed 4.40) · Surrender 4.4 (act surrender 4.40) · Helps 8.0 (act helps 4.00, act helps 4.00) · Waves 4.0 (act waves 4.00) · Knocked out 2.2 (die 2.20)

## steamjaw
**Steamjaw**. A guard dog who has forgotten what he guards: always chewing on one old bolt, and proud of a bite he cannot open again.

- **Weapon:** Rears up, ratchets his jaw open down to the floor, leaps and snaps it shut.
- **Taking it:** When he is stuck shut, knock the two brass caps out of his hinge: the jaw stays on the floor. Then his upper teeth fall out too.
- **Helps:** Without teeth, his mouth is the safest bed there is: he rocks a little one to sleep between his tusks.
- **Body:** 2.21 m tall, walks 1.35 m/s, 20122 triangles, 7 draws.
- **Give him:** 3.3 m free all round, 6.2 m of height (highest in "Spit!"), flat ground 3.1 m round his middle; lost tools roll up to 2.7 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| CHOMP! | 2.25 s | 2.95 s at (0.0, 0.0, 0.8), r 1.5, slam | 2.3 m (slam), full at 2.7 s | strike 2.62-3.20, all 9.70 s |
| Spit! (trick) | 3.53 s | 3.53 s at (0.0, 2.2, 0.3), r 0.6, clink | 2.0 m (knee fork), full at 1.8 s | strike 0.00-4.87, all 4.85 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| capL | 2 | 1.2 m | 77° his left ± 112° | 3.2-9.7 s of "CHOMP!" | 100 % | capL, 0.00 s into Disarmed | Disarmed for 1.5 s, fights on |
| capR | 2 | 1.3 m | 77° his right ± 112° | 3.2-9.7 s of "CHOMP!" | 100 % | capR, 1.60 s into Disarmed | Surrender |
| face | 6 | 2.2 m | front | 3.2-9.7 s | 100 % | | bursts |

Clips: CHOMP! 9.7 (notice 0.70, wind 1.90, strike 0.60, recover 6.50) · Spit! 4.8 (notice 0.45, act spit 4.40) · Walk 2.4 (idle 2.40) · Fidget 8.6 (act fidget 8.60) · Laugh 2.4 (laugh 2.40) · Gasp 0.8 (gasp 0.80) · Panic 1.3 (panic 1.30) · Punched 0.5 (ouch 0.50) · Dizzy 2.0 (stun 2.00) · Disarmed 7.0 (act disarmed 7.00) · Surrender 4.0 (act surrender 4.00) · Helps 9.6 (act helps 4.80, act helps 4.80) · Knocked out 2.4 (die 2.40)

## striker
**Striker**. Judges how strong everybody is, and cheats when it is his turn.

- **Weapon:** Hits his own toe with the mallet: the puck runs up through him, the bell rings, and the ring knocks you over
- **Taking it:** While he admires himself, the mallet lies on his foot: hit the brass wedge at the wrist and the mallet falls off
- **Helps:** Rings softly in the evening fog, so that everybody finds the way home
- **Body:** 2.90 m tall, walks 0.80 m/s, 15078 triangles, 7 draws.
- **Give him:** 3.3 m free all round, 4.2 m of height (highest in "Ring the bell!"), flat ground 3.2 m round his middle; lost tools roll up to 2.7 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Ring the bell! | 2.62 s | 3.52 s at (1.1, 0.0, 0.6), r 1.5, slam | 3.3 m (wave), full at 4.1 s | strike 3.42-4.70, all 9.10 s |
| Three tries | 0.97 s | 1.57 s at (1.1, 0.0, 1.3), r 1.3, slam; 2.23 s at (1.1, 0.0, 1.7), r 1.3, slam; 3.02 s at (1.1, 0.0, 1.5), r 1.2, slam | 3.4 m (slam), full at 2.5 s | strike 1.40-3.70, all 7.10 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| pin | 2 | 0.9 m | 90° his left ± 158° | 4.7-9.1 s of "Ring the bell!" | 100 % | pin, 0.00 s into Disarmed | Surrender |
| face | 6 | 1.3 m | front | 4.7-9.1 s | 100 % | | bursts |

Clips: Ring the bell! 9.1 (notice 0.90, wind 2.50, strike 1.30, recover 4.40) · Three tries 7.1 (notice 0.60, wind try 0.80, strike try 2.30, recover try 3.40) · Walk 3.3 (idle 3.30) · Fidget 9.0 (idle 9.00) · Laugh 2.0 (laugh 2.00) · Gasp 0.8 (gasp 0.75) · Panic 1.8 (panic 1.80) · Fume 0.9 (fume 0.95) · Punched 0.5 (ouch 0.50) · Dizzy 1.9 (stun 1.90) · Disarmed 10.8 (act disarmed 6.00, act surrender 4.80) · Surrender 4.8 (act surrender 4.80) · Helps 8.0 (act helps 4.00, act helps 4.00) · Knocked out 4.2 (die 4.20)

## sweeper
**Sweeper**. He cannot bear a single speck on his floor.

- **Weapon:** Two studded logs sweep round him close to the floor, slowly like a clock hand and then much too fast: jump over them
- **Taking it:** After the sweep the logs stand straight out: hit the brass pin on each elbow and the log drops off
- **Helps:** Presses planting holes into a garden bed, in perfect rows
- **Body:** 2.58 m tall, walks 0.72 m/s, 23366 triangles, 8 draws.
- **Give him:** 3.3 m free all round, 6.6 m of height (highest in "Clean sweep!"), flat ground 3.3 m round his middle; lost tools roll up to 3.4 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Clean sweep! | 3.08 s | 4.80 s at (0.5, 0.2, 2.1), r 0.4, clink; 5.87 s at (1.7, 0.5, 0.7), r 0.8, clink | 3.3 m (nut), full at 5.5 s | strike 4.23-6.77, all 12.34 s |
| Tick, tock | 1.98 s | 3.70 s at (0.5, 0.2, 2.1), r 0.4, clink | 3.0 m (screw), full at 3.0 s | strike 2.92-6.02, all 8.70 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| latchL | 2 | 0.8 m | 109° his left ± 135° | 6.8-12.3 s of "Clean sweep!" | 100 % | latchL, 3.20 s into Disarmed | Gasp, fights on |
| latchR | 2 | 0.7 m | 101° his right ± 135° | 6.8-12.3 s of "Clean sweep!" | 100 % | latchR, 0.00 s into Disarmed | Surrender |
| face | 6 | 1.3 m | front | 6.8-12.3 s | 100 % | | bursts |

Clips: Clean sweep! 12.3 (notice 1.70, wind 2.50, strike 2.54, recover 5.60) · Tick, tock 8.7 (notice 1.70, wind tick 1.20, strike tick 3.10, recover tick 2.70) · Walk 3.2 (idle 3.20) · Fidget 9.0 (act fidget 9.00) · Laugh 2.0 (laugh 2.00) · Gasp 0.9 (gasp 0.95) · Panic 1.8 (panic 1.80) · Punched 0.6 (ouch 0.55) · Dizzy 2.0 (stun 2.00) · Disarmed 12.4 (act disarmed 7.78, act surrender 4.60) · Surrender 4.6 (act surrender 4.60) · Helps 7.4 (act helps 7.40) · Knocked out 3.4 (die 3.40)

## swingball
**Swing Shift**. A small pilot whose job is much too big, and he would never say so.

- **Weapon:** Lifts a ball he can hardly carry and swings it at you, until the ball swings him.
- **Taking it:** The swing always ends with him on his back over his own ball: knock the cross pin out of the shackle under his belly.
- **Helps:** Flies little ones across a gap in a basket and looks down every second.
- **Body:** 2.24 m tall, walks 0.82 m/s, 16926 triangles, 4 draws.
- **Give him:** 3.1 m free all round, 3.7 m of height (highest in "Swing shift"), flat ground 2.2 m round his middle; lost tools roll up to 3.5 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Swing shift | 3.28 s | 4.08 s at (0.0, 0.1, 0.7), r 0.3, chips | 2.9 m (sole), full at 5.4 s | strike 2.72-6.42, all 9.40 s |
| Hammer throw (trick) | 2.47 s | 2.47 s at (0.0, 0.5, 0.0), r 0.3, sparks; 2.87 s at (-0.6, 0.1, -0.0), r 0.3, chips | 2.9 m (fork pin), full at 3.3 s | strike 0.00-5.20, all 5.20 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| body | 2 | 0.6 m | 146° his left ± 135° | 6.4-9.4 s of "Swing shift" | 100 % | weight | Surrender |
| face | 6 | 1.4 m | front | 6.4-9.4 s | 100 % | | bursts |

Clips: Swing shift 9.4 (notice 0.80, wind 1.90, strike 3.70, recover 3.00) · Hammer throw 5.2 (act whirl 5.20) · Walk 4.5 (idle 4.50) · Fidget 8.8 (idle 8.80) · Laugh 2.0 (laugh 2.00) · Gasp 1.0 (gasp 1.00) · Panic 2.4 (panic 2.40) · Punched 0.6 (ouch 0.60) · Dizzy 2.4 (stun 2.40) · Disarmed 6.4 (act disarmed 6.40) · Surrender 4.8 (act surrender 4.80) · Helps 8.8 (act helps 4.40, act helps 4.40) · Knocked out 3.4 (die 3.40)

## thunderloop
**Thunderloop**. He has never met anything as interesting as his own spin.

- **Weapon:** Burns his steel pads on the floor until they thunder, then loops round you leaning in like a racer. He always adds a pirouette, and always runs out like a dropped coin.
- **Taking it:** Punch the one brass cap under his chin: the hoop rolls off without him. Easiest while he lies flat and dizzy.
- **Helps:** Rolls over a row of springy boards, and the little ones on them hop up one after the other. The one who flew too far rides home on his hoop.
- **Body:** 2.58 m tall, walks 1.02 m/s, 20810 triangles, 7 draws.
- **Give him:** 4.2 m free all round, 3.1 m of height (highest in "Loop the loop!"), flat ground 3.2 m round his middle; lost tools roll up to 3.6 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Loop the loop! | 2.76 s | 3.28 s at (-0.3, 0.0, 0.0), r 0.8, slam | 3.0 m (sole), full at 4.4 s | strike 3.28-6.28, all 14.45 s |
| Fetch! | 1.62 s | 1.62 s at (0.0, 0.1, 0.0), r 1.4, slash | 4.2 m (pads), full at 2.5 s | strike 1.62-3.92, all 5.50 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| hub | 2 | 0.9 m | front ± 112° | 6.3-14.4 s of "Loop the loop!" | 100 % | cap, 0.00 s into Disarmed | Surrender |
| face | 6 | 1.3 m | front | 6.3-14.4 s | 100 % | | bursts |

Clips: Loop the loop! 14.4 (notice 0.50, wind 2.75, strike 3.00, recover 8.20) · Fetch! 5.5 (wind fetch 1.60, strike fetch 2.30, recover fetch 1.60) · Walk 3.7 (idle 3.68) · Fidget 9.0 (act fidget 9.00) · Laugh 2.1 (laugh 2.10) · Gasp 0.8 (gasp 0.75) · Panic 1.7 (panic 1.70) · Punched 0.5 (ouch 0.50) · Dizzy 2.6 (stun 2.60) · Disarmed 7.5 (act disarmed 7.50) · Surrender 4.8 (act surrender 4.80) · Helps 13.2 (act helps 6.60, act helps 6.60) · Knocked out 4.3 (die 4.30)

## tuba
**Tuba**. A soloist who warms up for ever, for one gigantic note.

- **Weapon:** Fills both cheeks and lets go one note that blows everything over, himself first
- **Taking it:** The note throws him on his seat. While he sits there, hit the brass nut behind his head: the bell comes off
- **Helps:** Blows softly on days without wind and keeps the kites of the little ones up
- **Body:** 3.72 m tall, walks 0.85 m/s, 20744 triangles, 8 draws.
- **Give him:** 3.4 m free all round, 6.5 m of height (highest in "One big note!"), flat ground 3.2 m round his middle; lost tools roll up to 2.7 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| One big note! | 3.72 s | 4.42 s at (0.0, 0.0, -0.5), r 1.1, slam | 3.4 m (lip), full at 4.4 s | strike 3.72-4.90, all 8.50 s |
| Hiccups | 2.45 s | 2.97 s at (0.0, 0.0, 0.7), r 1.2, slam | 3.0 m (lip), full at 3.2 s | strike 1.42-3.32, all 5.10 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| bell | 2 | 2.0 m | behind ± 180° | 4.9-8.5 s of "One big note!" | 100 % | bell, 0.00 s into Disarmed | Surrender |
| face | 6 | 1.1 m | front | 4.9-8.5 s | 100 % | | bursts |

Clips: One big note! 8.5 (notice 0.70, wind 3.00, strike 1.20, recover 3.60) · Hiccups 5.1 (notice 0.50, wind hic 0.90, strike hic 1.90, recover hic 1.80) · Walk 3.0 (idle 3.00) · Fidget 9.0 (idle 9.00) · Laugh 2.0 (laugh 2.00) · Gasp 0.8 (gasp 0.75) · Panic 1.8 (panic 1.80) · Fume 0.9 (fume 0.95) · Punched 0.5 (ouch 0.50) · Dizzy 1.9 (stun 1.90) · Disarmed 9.4 (act disarmed 5.40, act surrender 4.00) · Surrender 4.0 (act surrender 4.00) · Helps 8.0 (act helps 4.00, act helps 4.00) · Knocked out 3.2 (die 3.20)

## tunnel
**Tunnel** (giant). The slowest, strongest bully of all, and the most ticklish.

- **Weapon:** Spins up his cutter, closes its petals into a drill and pushes through everything.
- **Taking it:** When the wheel bites and sticks, he turns round it and it stands still: knock open the two brass clamps on its rim.
- **Helps:** His bare wheel is the water wheel of the mill by the river, and he never lets it stop.
- **Body:** 4.36 m tall, walks ? m/s, 36998 triangles, 9 draws.
- **Give him:** 5.0 m free all round, 4.7 m of height (highest in "Drill!"), flat ground 3.5 m round his middle; lost tools roll up to 4.4 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Drill! | 2.68 s | 3.38 s at (0.0, 0.0, -1.1), r 1.6, slam | 5.0 m (edge), full at 4.5 s | strike 3.32-5.22, all 10.40 s |
| Rim drop (trick) | 1.07 s | 1.07 s at (0.0, 0.0, 1.6), r 3.0, slam | 4.6 m (slam), full at 1.2 s | strike 0.00-2.40, all 2.40 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| cut0 | 2 | 1.2 m | 68° his left ± 146° | 5.2-10.4 s of "Drill!" | 96 % | cut0 + cut1 + cut2 + cut3 + cut4 + cut5, 0.53 s into Disarmed | Disarmed for 1.5 s, fights on |
| blade1 | 2 | 1.2 m | 45° his right ± 146° | 5.2-10.4 s of "Drill!" | 74 % | blade1 + blade3 + blade5, 3.83 s into Disarmed | Surrender |
| face | 6 | 2.1 m | front | 5.2-10.4 s | 100 % | | bursts |

Clips: Drill! 10.4 (notice 0.70, wind 2.60, strike 1.90, recover 5.20) · Rim drop 2.4 (act drop 2.40) · Roll 3.0 (idle 3.00) · Fidget 8.0 (idle 8.00) · Laugh 2.2 (laugh 2.20) · Gasp 0.8 (gasp 0.80) · Panic 1.5 (panic 1.50) · Fume 1.1 (fume 1.10) · Punched 0.6 (ouch 0.60) · Dizzy 2.2 (stun 2.20) · Disarmed 7.0 (act disarmed 7.00) · Surrender 4.8 (act surrender 4.80) · Helps 8.4 (act helps 8.40) · Knocked out 2.2 (die 2.20)

**Looks wrong:** walking speed unknown: put `pace` (m/s) in his CARD.

## walker
**Salvo Walker** (giant). Four boots, four rockets, and never once a look at what he steps on.

- **Weapon:** He stamps his four boots down one after the other, and every stamp loads a rocket.
- **Taking it:** Hit the axles of his racks. With one rack he is lopsided; the first shot from it turns him round and throws the other one off.
- **Helps:** He stands very still for once. Where the racks hung there are two swings.
- **Body:** 4.51 m tall, walks 2.10 m/s, 39663 triangles, 42 draws.
- **Give him:** 3.4 m free all round, 5.5 m of height (highest in "Bounce"), flat ground 3.2 m round his middle; lost tools roll up to 3.4 m.

| attack | tell | hits | reaches | ends |
|---|---|---|---|---|
| Stomp and rockets! | 2.97 s | 3.57 s at (-1.2, 3.6, 0.8), r 0.3, sparks; 4.45 s at (1.2, 3.7, 0.7), r 0.3, sparks; 5.45 s at (-1.2, 2.9, 0.8), r 0.3, sparks; 6.45 s at (1.2, 2.9, 0.9), r 0.3, sparks | 2.8 m (sole), full at 3.7 s | strike 3.43-7.40, all 12.04 s |

| part | blows | height | from | best opening | in all | falls | then |
|---|---|---|---|---|---|---|---|
| rackL | 2 | 2.1 m | 90° his left ± 124° | 7.4-12.0 s of "Stomp and rockets!" | 100 % | rackL, 0.00 s into Disarmed | Disarmed for 1.5 s, fights on |
| rackR | 2 | 2.0 m | 90° his right ± 124° | 7.4-12.0 s of "Stomp and rockets!" | 100 % | rackR, 3.57 s into Disarmed | Surrender |
| face | 6 | 2.0 m | front | 7.4-12.0 s | 100 % | | bursts |

Clips: Stomp and rockets! 12.0 (notice 0.60, wind 2.82, strike 3.97, recover 4.65) · Buckle 10.0 (buckle 2.50, buckle 2.50, buckle 2.50, buckle 2.50) · Walk 3.0 (idle 3.00) · Fidget 8.4 (idle 8.40) · March 2.0 (act march 1.00, act march 1.00) · Poke 2.0 (act poke 1.00, act poke 1.00) · Bounce 2.0 (act bounce 1.00, act bounce 1.00) · Knocked out 1.0 (die 1.00) · Laugh 1.7 (laugh 1.70) · Gasp 0.6 (gasp 0.55) · Panic 1.1 (panic 1.15) · Fume 0.9 (fume 0.95) · Punched 0.3 (ouch 0.34) · Dizzy 1.7 (stun 1.70) · Disarmed 7.8 (act disarmed 7.80) · Surrender 4.0 (act surrender 4.00) · Helps 4.0 (act helps 4.00)
