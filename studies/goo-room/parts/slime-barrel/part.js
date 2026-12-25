// A pressure crack propagates from the wet front seam toward the crown.
export const info = { id: 'slime-barrel', size: [1.8,1.3,1.8], triangles: 10000, stages: [0,1,2] };
const { PI, sin, cos } = Math;
const polar = (a,y,r) => [r*sin(a),y,r*cos(a)];
export function make({ Board, skin, T, own, screw, at }, { stage = 0 } = {}) {
  const parts = [], b = new Board();
  function turn(kind,name,profile) {
    b.turned(profile,48);
    parts.push(b.take(kind,name));
  }
  function blob(x,y,z,r,h,d=r) {
    const g = new T.SphereGeometry(1,r>.12?22:16,r>.12?10:r<.09?7:8);
    g.scale(r,h,d).translate(x,y,z);
    parts.push(own('slime','blister',g));
  }
  const wall = y => .457+.039*sin(PI*(y-.13)/1.02);
  const point = (a,y,t=0) => polar(a,y,wall(y)+t);
  turn('violet','foot',[[0,0],[.485,0],[.516,.022,1],[.52,.118],[.508,.14,1],[.482,.147],[.418,.147],[.403,.117],[0,.117]]);
  turn('black','lower seal',[[.449,.146],[.471,.146],[.472,.16],[.46,.166],[.449,.166],[.449,.146]]);
  if (stage<2) {
    turn('black','top seal',[[.45,1.12],[.465,1.114],[.472,1.122],[.472,1.134],[.45,1.134],[.45,1.12]]);
    b.turned([[0,0],[.099,0],[.099,.012],[.091,.018,1],[0,.018]],32,{at:at(.19,1.257,.13)});
    parts.push(b.take('steel','filler seat'));
    screw(parts,.19,1.275,.13,.056);
    for (const a of [.22,1.82,3.36,4.96]) screw(parts,...polar(a,1.191,.515),.037,PI/2,0,-a);
    turn('violet','top hoop',[[0,1.17],[.414,1.17],[.427,1.134],[.49,1.134],[.515,1.146,1],[.52,1.242],[.504,1.266,1],[.471,1.272],[.454,1.257],[0,1.257]]);
    for (const inner of [false,true]) {
      parts.push(skin('clear','wall',(u,v)=>point((inner?-1:1)*PI*2*u,.13+1.02*v,inner?-.034:0),48,8,true));
    }
    const level = stage===0?.64:.59;
    turn('slime','half charge',[[0,.118],[.421,.118],[.446,.35],[.457,level],[.444,level+.018],[.402,level],[0,level]]);
    blob(-.111,level-.025,.063,.155,.144);
    blob(.081,level,.087,.088,.077);
    blob(.158,level,-.11,.046,.034);
  } else {
    // Each trough runs into a split. Close the broken wall across its full thickness.
    const tips = [.17,.21,.16,.14,.24,.29,.64,.36,.42,.19,.42,.92,.68,.79,.37,.21,.25,.34,.72,.49,.31,.42,.51,.37,.17];
    function shard(u,v,t) {
      const i = Math.min(23,Math.floor(u*24));
      const top = tips[i]+(tips[i+1]-tips[i])*(u*24-i);
      return point(2*PI*u,.13+(top-.13)*v,-.034*t);
    }
    parts.push(skin('clear','outside',(u,v)=>shard(u,v,0),72,8,true));
    parts.push(skin('clear','inside',(u,v)=>shard(1-u,v,1),72,8,true));
    for(let i=0;i<24;i++) {
      const a=i/24, c=(i+1)/24;
      if(tips[i]>.29 || tips[i+1]>.29) b.hose([shard(a,1,0),shard((a+c)/2,1,0),shard(c,1,0)],.006,6);
    }
    parts.push(b.take('cream','glint along breaks'));
    for(const [x,z,yaw] of [[-.208,.609,.52],[.598,.05,-.42],[-.54,-.126,2.24]]) {
      b.plate([[-.105,-.05],[.11,-.024],[-.058,.047]],-.016,.016,{bevel:.004,at:at(x,.068,z,1.46,0,yaw)});
    }
    parts.push(b.take('clear','fallen chips'));
    parts.push(skin('lilac','broken rim',(u,v)=>shard(u,1,v),72,1,true));
  }
  if (stage===1) {
    for(const line of [
      [[.62,1.14],[.42,.884],[.5,.795],[.31,.686],[.48,.51],[.41,.395],[.54,.204]],
      [[.31,.686],[.115,.672],[-.02,.55],[-.31,.502]],
      [[.48,.51],[.82,.612],[.97,.58],[1.18,.77]],
    ]) b.hose(line.map(([a,y])=>point(a,y,.008)),.011,8);
    parts.push(b.take('cream','splits'));
    parts.push(skin('slime','leak',(u,v)=>{
      const a = PI*2*u, r = .032+.045*(1-v)**5+.049*v**7;
      return [.23+sin(a)*r,.51-.49*v,.442+.103*v+cos(a)*r];
    },16,14,true));
    blob(.255,.016,.606,.156,.016,.182);
    blob(.176,.012,.712,.085,.012,.076);
    blob(.283,.033,.679,.049,.032);
    blob(.212,.479,.467,.064,.076,.051);
    blob(.322,.553,.382,.039,.047);
  }
  if (stage===2) {
    parts.push(skin('slime','puddle',(u,v)=>{
      const a = PI*2*u, r = (.76+.082*sin(a*5)+.047*cos(a*9)+.034*sin(a*3))*sin(v*PI);
      return polar(a,.036-.035*cos(v*PI),r);
    },96,12,true));
    blob(.271,.064,.58,.105,.083);
    blob(.414,.062,.563,.063,.052);
    blob(-.404,.054,.44,.047,.037);
    blob(-.535,.065,-.344,.091,.072);
    blob(-.251,.155,.061,.105,.066);
    parts.push(skin('slime','runnel',(u,v)=>{
      const a = PI*2*u;
      return [.23+.088*cos(a),.115+.081*sin(v*PI)+.023*sin(a)-.062*v,.267+.352*v];
    },16,10,true));
    turn('slime','dregs',[[0,.117],[.41,.117],[.416,.155],[.396,.162],[0,.15]]);
  }
  return { parts };
}
