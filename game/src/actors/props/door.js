import * as T from 'three';
import {blue,gold,pink} from '../../core/palette.js';
import {ink,shape,sharedPaint} from '../kit/builder.js';
import {PI,half,sides} from '../kit/curves.js';

const WIDE=1.9,TALL=1.9,DEEP=.28;

// Somebody's front door, still wearing the hinges it was torn off with.
// The knob sits proud of the middle and is the only pink on any bully.
export function door({box,drum,add}){
  const w=WIDE,h=TALL,d=DEEP,f=d/2;
  box(ink,0,0,0,w,h,d*.82);
  box(blue,0,.02,0,w-.13,h-.13,d);
  // Panels are cut as ink frames, so the lines hold at distance. The back
  // face gets the same two rails because the camera sees that side as well.
  for(const x of sides)for(const [y,tall] of [[.54,.5],[-.5,.58]]){
    box(ink,x*.45,y,0,.66,tall,d+.03);
    box(blue,x*.45,y,0,.5,tall-.16,d+.075);
  }
  box(gold,0,.54,f+.02,.1,.34,.09); // letter slot, turned on its end
  for(const y of [-.62,.02,.66]){
    box(gold,-w/2-.03,y,.05,.2,.25,.34);
    box(gold,-w/2-.19,y+.04,-.02,.2,.2,.09,0,.5,y*.4);
  }
  drum(gold,0,-.04,f+.03,.3,.3,.07,8,half,0,PI/8);
  drum(ink,0,-.04,f+.1,.12,.12,.1,6,half);
  add(new T.SphereGeometry(.215,9,6),pink,0,-.04,f+.24);
}

export function makeDoor(){
  const m=new T.Mesh(shape('blockade/door',door),sharedPaint);
  m.name='door';
  return m;
}
