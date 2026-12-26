# Writes the table of RESULTS.md: python3 table.py <folder with the saved output of play.mjs>/
import re,json,sys
S=sys.argv[1]
names=json.load(open('crew.json'))['bullies']; rows={}
still={l.split()[0]:l[18:].strip() for l in open(S+'still.txt') if ' good ' in l or ' LOOK ' in l}
def read(f):
    d={}
    for l in open(f):
        m=re.match(r'(\S+)\s+(friend|burst)\s+(good|LOOK)\s+([\d.]+|-)\s+s (\w*)',l)
        if not m: continue
        g=lambda k:int(re.search(k+r' (\d+)',l).group(1)); v=re.findall(r'out ([\d.]+) % \(([\d.]+) s, open ([\d.]+)\) tall (\d+)',l)
        d.setdefault(m[1],{}).setdefault(m[2],[]).append((m[3],float(m[4]) if m[4]!='-' else None,m[5],g('attacks'),g('hurt'),v))
    return d
def span(l): t=[x[1] for x in l if x[1]]; return f'{min(t):.0f} to {max(t):.0f}'
def ok(l): return f"{sum(x[0]=='good' for x in l)}/{len(l)}"
one,two=read(S+'all.txt'),read(S+'alltwo.txt')
o=['# How the fights went','','Measured by `node arena/play.mjs` with an automatic player who is a little clumsy (.3). Good: he ends it the way he meant to, in 8 to 40 seconds (60 with two at once), nobody stuck, nobody leaves the floor, no jumps. Seconds are from the shortest to the longest fight.','','- **hurt**: how often the player was hit, per fight.','- **outside**: share of the time in which any part of the hero or the bully was outside the inner 85 % of the picture, wide screen / phone held upright.','- **tall**: his height in the picture, middle value, wide / phone.','- **gets you at**: second of each attack at which it hits somebody who just stands there (`--still`). None may be harmless.','','## One bully','','| Bully | friend | seconds | broken | seconds | hurt | outside | tall | gets you at |','|---|---|---|---|---|---|---|---|---|']
for n,d in one.items():
    a=d['friend']+d['burst']; out=[max(float(x[5][i][0]) for x in a) for i in (0,1)]; tall=[sorted(int(x[5][i][3]) for x in a)[len(a)//2] for i in (0,1)]
    o.append(f"| {names[n]['name']} ({n}) | {ok(d['friend'])} | {span(d['friend'])} | {ok(d['burst'])} | {span(d['burst'])} | {sum(x[4] for x in a)/len(a):.1f} | {out[0]:.1f} % / {out[1]:.1f} % | {tall[0]} % / {tall[1]} % | {still.get(n,'')} |")
o+=['','## Two at once','','| Pair | friend | seconds | broken | seconds | hurt | outside |','|---|---|---|---|---|---|---|']
for n,d in two.items():
    a=d['friend']+d['burst']; out=[max(float(x[5][i][0]) for x in a) for i in (0,1)]
    o.append(f"| {n.replace('+',' + ')} | {ok(d['friend'])} | {span(d['friend'])} | {ok(d['burst'])} | {span(d['burst'])} | {sum(x[4] for x in a)/len(a):.1f} | {out[0]:.1f} % / {out[1]:.1f} % |")
o+=['','## Known','',"- slinger: 2 of 5 fights to break him took 42 and 50 s. One blow less on his face makes other fights end after 7 s, so it stays.","- slinger + charger: 1 of 4 took 61 s.","- cobra, siphon and the like have one attack; their second clip is a trick without a blow.","- boxer: a fist makes his head whip back 1.2 m in one picture. That is his own acting, not the floor's.",f"- Still to do: the other {len(names)-len(one)} of {len(names)}.",'']
open('arena/RESULTS.md','w').write('\n'.join(o))
