// All cuts are authored on the same 100-unit square. An eye runs from
// the bridge of the nose to the outside corner. Mirror it for the left lid.
const cuts={
  // Preserve the Vertex Bruiser's original eyes.
  wedge:[5.5,6.6,39.7,28.6,33.8,2.6],
  blade:[4,7,43,29,36,10,17,3],
  glare:[5,9,42,22,34,0,15,2],
  peak:[6,6,24,35,39,5],
  hook:[5,6,37,34,33,16,42,20,33,2],
  low:[6,13,40,15,34,1],
  high:[7,9,30,39,40,3],
  drop:[6,25,40,20,24,1],
  arch:[5,9,23,27,42,12,39,6,23,14,8,2],
  pinch:[38,28,6,11,38,3,36,10,23,13,40,21],
  flash:[4,9,36,36,42,28,33,5],
  dart:[6,15,38,34,30,1],
  split:[6,6,21,34,25,22,36,31,37,6],
  // Closed poses keep some height at distance. Crosses only appear on a KO.
  shut:[6,14,38,11,34,5,16,6],
  wince:[36,33,6,13,35,-1,41,7,25,15,41,25],
  laugh:[4,9,21,32,43,12,36,3,22,16,11,1],
  cross:[6,25,14,34,23,24,31,33,40,25,31,15,40,6,31,-2,23,7,14,-2,6,6,15,15],
  fire:[1.2,2.4,6.5,20.1,45.7,40.9,39.8,2.4,14.7,-1.9]
};

// The bite, corner heights and spacing of the teeth belong to the actor.
// Side picks the lid that leads an expression. It also tilts the mouth.
// Rigs in their own files add an entry with registerMask().
const masks={
  bruiser:{
    eyes:['wedge','wedge'],tense:['blade','wedge'],
    teeth:[-36.4,-6.2,-21.3,-15,-10.6,-9.2,.6,-16.9,12.1,-10.1,21.2,-15.6,36.8,-5.2,
      26.7,-30.7,13.6,-24,3.2,-34.4,-8.8,-24,-20.3,-30.8,-25,-19]
  },
  bonk:{ // A spring pulled a little too tight
    eyes:['high','blade'],tense:['glare','hook'],side:1,gasp:1,
    teeth:[-38,-29,-26,-8,-14,-16,0,-6,13,-16,26,-9,39,-30,25,-24,13,-34,0,-23,-14,-33,-25,-22]
  },
  kick:{
    eyes:['flash','pinch'],tense:['flash','blade'],side:1,
    teeth:[-41,-7,-20,-17,-12,-11,7,-20,19,-12,26,-15,42,-4,28,-27,10,-36,2,-29,-11,-34,-29,-26]
  },
  saw:{ // Laughing until his feet fold into the wheels
    eyes:['laugh','arch'],tense:['blade','hook'],side:1,gasp:3,
    teeth:[-41,-6,-20,-16,-13,-9,1,-18,13,-9,20,-16,42,-5,26,-32,12,-24,0,-38,-11,-25,-24,-30]
  },
  mimic:{eyes:['hook','hook'],tense:['dart','dart']}, // A working jaw supplies the teeth
  bomb:{
    eyes:['drop','high'],tense:['low','peak'],side:1,gasp:2,
    teeth:[-28,-24,-17,-9,-6,-14,7,-7,23,-17,28,-32,14,-24,3,-31,-7,-23,-17,-31]
  },
  wizard:{
    eyes:['low','hook'],tense:['glare','blade'],gasp:2,
    teeth:[-38,-11,-19,-17,-9,-11,3,-20,16,-12,21,-15,41,-3,25,-29,12,-22,2,-32,-13,-25,-24,-27]
  },
  conductor:{
    eyes:['arch','dart'],tense:['hook','wedge'],side:1,gasp:2,
    teeth:[-40,-8,-23,-16,-17,-9,-4,-19,6,-12,18,-16,39,-4,27,-26,17,-22,6,-37,-6,-26,-18,-31,-31,-22]
  },
  rotor:{
    eyes:['peak','drop'],tense:['dart','drop'],side:1,gasp:3,
    teeth:[-40,-6,-20,-14,-10,-7,6,-15,17,-9,34,-15,43,-10,31,-30,13,-27,3,-39,-15,-32,-20,-24]
  },
  drill:{ // Trembling inverse sawtooth
    eyes:['glare','glare'],tense:['wedge','wedge'],side:1,gasp:2,
    teeth:[-36,-26,-24,-12,-12,-18,0,-10,12,-18,24,-12,36,-26,31,-31,24,-24,12,-31,0,-23,-12,-31,-24,-24,-31,-31]
  },
  wheel:{
    eyes:['dart','dart'],tense:['blade','blade'],
    teeth:[-42,-6,-27,-12,-24,-21,-14,-19,-14,-9,-4,-11,0,-22,10,-18,10,-10,24,-12,42,-5,27,-29,9,-36,-3,-30,-14,-37,-31,-29]
  },
  bunker:{
    eyes:['low','glare'],tense:['pinch','glare'],gasp:1,
    teeth:[-38,-22,-13,-9,12,-9,38,-23,25,-21,14,-35,6,-21,-7,-21,-15,-35,-25,-21]
  },
  vault:{
    eyes:['peak','peak'],tense:['arch','arch'],gasp:2,
    teeth:[-42,-6,-28,-11,-18,-21,-9,-11,0,-22,10,-11,20,-20,28,-11,42,-6,29,-32,13,-41,1,-34,-11,-41,-29,-33]
  },
  pincer:{ // One raised lid and a crooked, two-fanged grin.
    eyes:['peak','low'],tense:['hook','glare'],side:1,gasp:3,
    teeth:[-41,-9,-23,-16,-16,-10,-8,-19,11,-17,20,-6,23,-13,40,-5,25,-30,12,-25,-3,-36,-23,-30]
  },
  walker:{ // A second row of deep cuts opens into a big laugh
    eyes:['dart','wedge'],tense:['low','blade'],gasp:2,
    teeth:[-43,-5,-25,-18,-17,-10,-9,-18,0,-9,9,-18,17,-10,25,-18,43,-5,25,-38,17,-29,8,-38,0,-30,-9,-38,-17,-29,-25,-38]
  },
  north:{
    eyes:['pinch','peak'],gasp:3,
    teeth:[-37,-16,-19,-19,-9,-11,6,-20,17,-10,25,-14,40,-5,27,-29,12,-25,0,-35,-17,-28]
  },
  south:{
    eyes:['flash','flash'],tense:['glare','glare'],side:1,gasp:1,
    teeth:[-32,-37,-23,-13,-10,-16,0,-7,10,-16,23,-13,32,-37,13,-29,0,-36,-13,-29]
  },
  stepper:{
    eyes:['split','dart'],tense:['split','blade'],
    teeth:[-41,-5,-23,-11,-16,-22,-6,-19,-4,-11,14,-17,40,-8,27,-29,12,-26,4,-35,-12,-33,-28,-24]
  },
  kiln:{
    eyes:['low','high'],tense:['glare','flash'],side:1,gasp:2,
    teeth:[-39,-33,-22,-9,23,-9,39,-33,19,-24,10,-31,2,-22,-16,-22]
  },
  die:{eyes:['glare','hook'],tense:['wedge','hook']}
};

export function registerMask(id,mask){masks[id]=mask;}

const gasps=[
  [-16,-15,-7,-7,7,-8,17,-17,11,-34,0,-38,-13,-31],
  [-23,-23,-12,-9,3,-12,13,-7,23,-20,14,-34,-1,-31,-13,-36],
  [-10,-19,0,-8,11,-17,9,-34,-2,-38,-12,-32],
  [-19,-13,-9,-8,-2,-16,8,-10,19,-16,8,-34,-7,-32]
];
const howl=[-41,-6,-26,-10,-17,-23,-9,-13,9,-13,18,-22,26,-10,41,-6,30,-33,12,-44,0,-37,-12,-44,-30,-33];
const guffaw=[-39,-5,-22,-9,0,-6,22,-9,39,-5,31,-30,14,-46,-12,-46,-29,-32];
const yawn=[-13,-10,1,-5,14,-11,19,-28,9,-45,-8,-45,-18,-29];
const roar=[-37.4,-9,-23.7,-4.8,0,-13.4,23.7,-4.8,37.4,-9,26.9,-37.5,0,-44.7,-26.9,-37.5];

// Death Roll's two skulls keep their separate hinged jaws. The eye cuts
// sit inside the gold skull on both sides of the physical die.
function skull(poly,ink,gold){
  poly(ink,[0,.824,.376,.646,.593,.298,.795,-.377,.663,-.616,.406,-.749,
    0,-.835,-.406,-.749,-.663,-.616,-.795,-.377,-.593,.298,-.376,.646]);
  poly(gold,[0,.522,.311,.42,.486,.202,.46,.012,.514,-.081,.419,-.193,.275,-.193,
    .192,-.265,.192,-.34,.081,-.34,.081,-.253,.049,-.253,.049,-.34,-.049,-.34,
    -.049,-.253,-.081,-.253,-.081,-.34,-.192,-.34,-.192,-.265,-.275,-.193,
    -.419,-.193,-.514,-.081,-.46,.012,-.486,.202,-.311,.42],.007);
  poly(ink,[0,.004,.089,-.151,0,-.117,-.089,-.151],.012);
}

// Emit one flat mesh per face. The actor caches these on first use, so
// eye closures change the lids without squashing the rest of the head.
export function drawFace(poly,id,mood,ink,gold){
  const {eyes,tense=eyes,teeth,side=-1,gasp=0}=masks[id];
  const fired=mood==='rage'||mood==='bellow';
  const knock=mood==='ko',wide=mood==='shock'||mood==='manic';
  const roll=id==='die';
  if(roll)skull(poly,ink,gold);
  for(const s of [-1,1]){
    const index=s<0?0:1,resting=eyes[index];
    let cut=resting;
    if(fired)cut='fire';
    else if(knock)cut='cross';
    else if(mood==='blink'||mood==='yawn'||mood==='sniff')cut='shut';
    else if(mood==='wink'&&s===side)cut='pinch';
    else if(mood==='grit'||mood==='angry')cut=tense[index];
    else if(mood==='chuckle'||mood==='haha')cut='laugh';
    else if(mood==='sleepy')cut=s===side?'shut':'low';
    else if(mood==='smug')cut=s===side?'arch':'low';
    else if(mood==='dazed')cut=s===side?(gasp===1?'shut':'pinch'):gasp===2?'low':gasp===3?'peak':'drop';
    else if(mood==='stun')cut='wince';
    else if(wide)cut=s===side?(gasp===1?'drop':'peak'):(gasp===3?'split':'high');
    const lift=wide?(s===side?5:0):mood==='angry'?2:0;
    const h=mood==='grit'?.73:mood==='angry'?1.1:wide&&cut==='drop'?1.34:wide&&id==='wizard'?.82:1;
    poly(ink,cuts[cut].map((n,i)=>i%2?(n*h+lift)*(roll?.008:.01):n*s*.01),roll?.012:0);
    if(fired)poly(0xff3311,[s*.094,.08,s*.353,.238,s*.296,.072,s*.165,.04],.004);
  }
  if(!teeth)return;
  let mouth=teeth,x=1,y=1,tilt=0;
  if(id==='kiln'&&mood==='inhale')mouth=[-17,-16,-8,-6,8,-6,17,-16,17,-30,8,-40,-8,-40,-17,-30];
  else if(mood==='bellow')mouth=roar;
  else if(mood==='shock'||knock){
    mouth=gasps[gasp];
    if(knock){x=1.24;y=.85;tilt=.24*side;}
  }else if(mood==='chuckle'||mood==='manic'){
    if(id==='bruiser'||id==='vault')mouth=howl;
    else y=1.32;
    tilt=.061*side;
  }else if(mood==='haha'){
    // Wide open, tongue of gold: two teeth left hanging from the top.
    mouth=id==='achoo'?teeth:guffaw;y=id==='achoo'?1.3:1;tilt=.05*side;
  }else if(mood==='yawn'){
    mouth=id==='achoo'?teeth:yawn;
  }else if(mood==='chatter'){
    y=1.29;tilt=.056;
  }else if(mood==='grit'||mood==='stun'){
    x=.92;y=.64;tilt=.095*side;
  }else if(mood==='dazed'){
    x=.75;y=.84;tilt=-.214*side;
  }else if(mood==='smug'||mood==='wink'){
    tilt=-.102*side;
  }
  poly(ink,mouth.map((n,i)=>i%2?((n+20)*y-20+mouth[i-1]*tilt)*.01:n*x*.01));
  if(mood==='haha'&&id!=='achoo')for(const d of [-1,1])poly(gold,[d*.02,-.075+d*tilt*.02,d*.13,-.085,d*.12,-.18,d*.03,-.17],.003);
  if(mood==='bellow')for(const d of [-1,1])poly(gold,[d*.263,-.064,d*.18,-.103,d*.21,-.237],.003);
}
