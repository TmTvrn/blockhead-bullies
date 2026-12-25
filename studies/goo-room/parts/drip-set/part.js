// The lip in the room picture runs out into broad shoulders, a narrow waist
// and a weighted, round end. The pad above each shoulder is flat at y = 0.
export const info = { id: 'drip-set', size: [2.8, .9, .4], triangles: 9000 };

const { PI, sin, cos, min, max } = Math;
const tau = 2 * PI;
// Pad radius, length to the waist, waist radius, bulb radius.
const shapes = [
  [.177, .023, .105, .102],
  [.128, .084, .046, .063],
  [.151, .169, .021, .053],
  [.169, .245, .034, .063],
  [.137, .35, .016, .045],
  [.155, .482, .012, .042],
];

function pendant(i, u, v) {
  const [pad, length, waist, radius] = shapes[i];
  const bulb = release[i] ? waist : radius;
  const a = u*tau, row = 26*v;
  const edge = pad * (1 + .081*sin(3*a+i) + .028*cos(5*a-2*i));
  let r, y;
  if (row < 2) {
    r = edge*row/2;
    y = 0;
  } else if (row < 6) {
    const t = (row-2)*PI/4;
    r = edge + .008*sin(t);
    y = -.008*(1-cos(t));
  } else if (row < 16) {
    const t = (row-6)/10;
    r = waist + (edge-waist)*(1-t)**(1.7 + .42*i);
    y = -.016 - length*t*t;
  } else {
    const shoulder = min(3,i+.24);
    const t = (row-16)/10, angle = PI*max(0,t-.5);
    r = t < .5 ? waist + (bulb-waist)*(.5-.5*cos(t*tau)) : bulb*cos(angle);
    y = -.016-length - bulb*(min(t,.5)*shoulder+sin(angle));
  }
  const k = min(1,-y/length), shift = .027*sin(i*2)*sin(k*PI/2);
  return [r*cos(a)+shift,y,r*sin(a)*(1-.24*(1-k)**2)];
}

// Period and phase. Keep each drop in its own node so it can leave the strand.
const release = { 2: [2.8,.59], 4: [3.7,.758] };
const smooth = v => { v = max(0,min(1,v)); return v*v*(3-2*v); };
export function make({skin}) {
  const parts = [], moving = [];
  shapes.forEach(([, length, waist, bulb], i) => {
    const x = (i-2.5)*.45;
    const strand = skin('slime','Pendant '+i,(u,v)=>pendant(i,u,v),24,26,true);
    if (!release[i]) {
      strand.geometry.translate(x,0,0);
      parts.push(strand);
      return;
    }
    moving.push({name:'stem'+i, at:[x,0,0], parts:[strand]});
    const drop = skin('slime','Falling bead '+i,(u,v)=>{
      const b = PI*v, r = bulb*sin(b)*(1-.54*cos(b));
      return [r*cos(tau*u),bulb*1.38*cos(b),r*sin(tau*u)];
    },20,18,true);
    moving.push({name:'drop'+i, at:[x,-length-waist,0], parts:[drop]});
  });

  function tick(t,nodes) {
    for (const [i,[period,phase]] of Object.entries(release)) {
      const [,length,waist,bulb] = shapes[i];
      const p = (t/period + phase)%1, flight = max(0,(p-.72)*period);
      const stretch = .66+.46*smooth(p/.72);
      const stem = nodes['stem'+i], drop = nodes['drop'+i];
      stem.scale.y = stretch-.46*smooth(flight/.15);
      const size = smooth(p/.55)*(1-smooth((flight-.205)/.075));
      const y = (.016+length+waist)*stretch + bulb*.43*size;
      drop.position.set(stem.position.x+.027*sin(i*2), -y-4.905*min(.28,flight)**2,0);
      drop.scale.set(size,size*(1+.12*sin(PI*p)),size);
    }
  }
  return {parts,moving,tick};
}
