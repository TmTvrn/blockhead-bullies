// Stills for prints and portraits. Each one bends the pose keys of the rig after
// the usual acting has run. `wind` blows the blade straight back.
const both=(fn,...r)=>{fn(0,...r);fn(1,...r);};

export const MOODS={
  // Fists up, chin down, brow in a V.
  ready:{act(P,{boot1,mitt1,fingers}){
    P.hx=.12;P.hy=.16;P.hz=-.05;P.lean=.1;P.twist=-.22;P.slope=-.7;P.lid=.14;P.brow=.85;P.bel=1.05;P.baz=.95;P.bhook=.5;
    mitt1(0,1,.8,.86,.36,-1.15,.1,.25);mitt1(1,1,.64,.5,.34,.1,.4,.4);both(fingers,1,'fist');
    boot1(0,1,.22,0,.16,0,.2);boot1(1,1,.2,0,-.16,0,.5);
  }},
  // The bandana is down, and there he is.
  grin:{act(P,{mitt1,fingers,mood}){
    P.mask=1;P.brow=-.8;mood('happy');P.hx=-.1;P.hz=.12;P.hy=.1;P.bel=1.25;P.baz=.75;P.bhook=.5;P.lean=-.06;
    mitt1(1,1,.52,.66,.52,-.05,.45,1.47);fingers(1,1,'up');mitt1(0,1,.6,.5,.16,.4,.6,.5);fingers(0,1,'fist');
  }},
  hurt:{act(P,{boot1,mitt1,fingers,mood}){
    mood('strain');P.roll=.38;P.px=.06;P.hz=.3;P.hx=-.12;P.hy=-.25;P.sq=-.07;P.brow=-.4;P.bel=.9;P.baz=1.5;P.bhook=.9;P.lean=-.1;
    mitt1(0,1,.9,1.05,.05,-.8,-.5,.6);mitt1(1,1,.72,.46,.28,.2,-.2,.2);both(fingers,1,'flat');
    boot1(0,1,.24,.12,.05,-.35,.5);boot1(1,1,.1,0,0,0,.2);
  }},
  kind:{act(P,{mitt1,fingers}){
    P.slope=1.15;P.lid=-.08;P.pupil=.35;P.brow=-1;P.hz=.14;P.hx=.06;P.bel=1;P.baz=.8;P.bhook=1.2;
    mitt1(0,1,.66,.6,.4,.1,.4,.9);fingers(0,1,'open');mitt1(1,1,.7,.5,.14,.7,.2,.3);
  }},
  // At full tilt, everything behind him.
  flow:{wind:60,act(P,{boot1,mitt1,fingers}){
    P.lean=.42;P.hx=-.24;P.hy=.2;P.slope=-.75;P.lid=.16;P.brow=1;P.bel=.35;P.baz=.55;P.bhook=.1;P.twist=.25;
    mitt1(0,1,.72,.72,-.35,.5,-.1,.4);mitt1(1,1,.8,.6,.5,-.5,.15,.3);both(fingers,1,'fist');
    boot1(0,1,.14,.02,.34,-.4,.1);boot1(1,1,.14,.24,-.42,.9,.1);
  }},
  // One bead left. He has not noticed that he is beaten.
  low:{act(P,{boot1,mitt1,fingers}){
    P.lean=.2;P.sq=-.06;P.roll=-.1;P.hx=.06;P.hz=-.14;P.slope=-.5;P.lid=.14;P.smirk=1;P.brow=.45;P.bel=-.75;P.baz=1.2;P.bhook=-.3;P.blimp=.5;
    mitt1(0,1,.78,.74,.36,-.85,.2,.4);fingers(0,1,'fist');mitt1(1,1,.64,.3,.1,1.1,.1,.2);fingers(1,.5,'fist');
    boot1(0,1,.24,0,.12,0,.4);boot1(1,1,.22,0,-.1,0,.4);
  }},
  win:{act(P,{boot1,mitt1,fingers,mood}){
    P.mask=1;P.brow=-.6;mood('happy');P.lean=-.12;P.hx=-.2;P.hz=-.1;P.roll=-.06;P.bel=1.35;P.baz=1;P.bhook=.6;P.sq=.05;
    mitt1(0,1,.62,1.78,.16,-1.45,.1,.15);fingers(0,1,'fist');mitt1(1,1,.56,.52,.12,.4,.7,.5);fingers(1,1,'fist');
    boot1(0,1,.24,0,.06,0,.35);boot1(1,1,.24,0,-.05,0,.45);
  }},
  // Straight at the lens, right fist first.
  lunge:{wind:14,act(P,{boot1,mitt1,fingers}){
    P.lean=.52;P.py=-.12;P.twist=.5;P.roll=-.12;P.hx=-.3;P.hy=-.42;P.hz=.12;P.slope=-1;P.lid=.18;P.brow=1.15;P.bel=1;P.baz=-.75;P.bhook=.35;
    mitt1(0,1,.6,.6,1.5,-.1,.06,.12);fingers(0,1,'fist');P.ms0=1.2;mitt1(1,1,.95,.85,-.2,-.35,.25,.3);fingers(1,1,'fist');
    boot1(0,1,.2,0,.36,-.2,.15);boot1(1,1,.2,.05,-.5,.7,.4);
  }}
};
