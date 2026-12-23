// The laugh, one row for every pose. The third HO is the one that gets away.
import {clamp01,mix} from '../../../core/math.js';
import {LAUGH} from '../../../game/beats.js';
import {max} from '../../kit/curves.js';
import {track} from '../../kit/track.js';
import {lerp3} from './rest.js';

const {fan:flick,breath,ho:[one,two,three],hold,snap,land}=LAUGH;
const KEY=[
  // time      lean  tilt  sq   lift  tower open h1   h2   h3   crown tip  cheek fan  sway  roll  mood
  [0,          0,    0,    0,   0,    0,    0,   0,   0,   0,   0,    0,   0,   0,   0,    0,    'idle'],
  [flick,      .04,  .1,   0,   0,    0,    1,   0,   0,   0,   0,    0,   0,   1,   .1,   .05,  'sly'],
  [.12,        .04,  .08,  0,   0,    0,    1,   0,   0,   0,   0,    0,   0,   1,   .1,   .05,  'sly'],
  [breath,     .3,   .3,   .55, 0,    .1,   1,   0,   0,   0,   0,    0,   .3,  .1,  .12,  .04,  'gasp'],
  [one-.035,   0,    -.05, -.1, 0,    .08,  1,   .02, .02, .02, 0,    0,   1,   0,   -.1,  -.06, 'gasp'],
  [one,        -.18, -.42, .2,  0,    -.05, 1,   .22, .04, .02, .02,  0,   1,   0,   -.16, -.08, 'ho'],
  [mix(one,two,.55),-.1,-.3,-.1,0,    .06,  1,   0,   .1,  .04, .04,  0,   1,   0,   -.08, -.06, 'hoo'],
  [two,        -.25, -.56, .24, 0,    -.07, 1,   .1,  .32, .1,  .08,  0,   1,   -.1, -.18, -.1,  'ho'],
  [mix(two,three,.55),-.14,-.36,-.12,0,.06, 1,   0,   .02, .14, .1,   0,   1,   -.1, -.08, -.06, 'hoo'],
  [three,      -.34, -.66, -.2, .04,  -.1,  1,   .3,  .42, .56, .5,   -.16,1,   -.4, -.12, -.08, 'HO'],
  [three+.06,  -.38, -.74, -.2, .06,  -.12, 1,   .24, .34, .46, 1.15, -.24,1,   -.5, -.12, -.08, 'HO'],
  [hold-.035,  -.4,  -.76, -.2, .07,  -.13, 1,   .22, .32, .44, 1.35, -.28,1,   -.5, -.1,  -.08, 'HO'],
  [hold,       -.36, -.6,  -.2, .07,  -.16, 1,   .1,  .1,  .12, 1.3,  -.36,0,   -1,  .06,  .06,  'shock'],
  [snap,       .26,  .2,   .45, 0,    .16,  .1,  0,   0,   0,   1.25, 0,   .1,  .2,  .1,   .06,  'pout'],
  [land,       .1,   .06,  .3,  0,    .04,  0,   0,   0,   0,   0,    0,   0,   0,   .08,  .04,  'blink'],
  [land+.05,   0,    0,    -.06,0,    0,    0,   0,   0,   0,   .06,  0,   0,   0,   .04,  .02,  'idle'],
  [1,          0,    0,    0,   0,    0,    0,   0,   0,   0,   0,    0,   0,   0,   0,    0,    'idle']
];
const CHANNELS=['lean','tilt','squash','lift','tower','open','ho1','ho2','ho3','crownUp','tip','cheek','fanUp','sway','roll'];
const MOOD=CHANNELS.length+1;
const now=new Float64Array(CHANNELS.length),v={};

export function laugh(t,p,c,nod){
  const mood=track(KEY,p,now)[MOOD];
  CHANNELS.forEach((name,i)=>v[name]=now[i]);
  const f=max(0,v.fanUp),low=max(0,-v.fanUp),cheek=max(0,v.cheek),fling=v.tip<-.2?clamp01((-v.tip-.2)*7):0;
  const hand=lerp3([.66,-.15,.3],[.8,.98-.3*(v.tilt+.3),.34+.6*(v.tilt+.3)],cheek);
  return {...v,mood,nod:nod*(1-clamp01(p*6)+clamp01(p*8-7)),pop:[v.ho1,v.ho2,v.ho3],
    hand:lerp3(hand,[1.25,.95,.1],fling),handRot:lerp3(lerp3([0,0,2.6],[.05,-.15,.5],cheek),[0,0,-.9],fling),pole:[1,-.75,-.1],
    fanAt:lerp3(lerp3([-1.0,.12,.3],[-.28,.52,.8],f),[-1.3,.75,.0],low),
    fanRot:lerp3(lerp3([.1,.35,.5],[.05,.25,-.05],f),[-.3,.2,1.1],low),
    crownRoll:-.16+v.crownUp*.5,ears:max(0,v.ho1+v.ho2+v.ho3)*.6};
}
