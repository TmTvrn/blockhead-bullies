import * as THREE from 'three';

// Each wall palette covers the structure, metal trim and recessed panels.
// Keep the floor emblem close to the tiles in value so the tells stay clear.
const districts=[
  {name:'Alarm Alley',
    wall:[0x493460,0x76558a,0x342444,0x261b36,0xc46952,0xffb470,0x77435a,0x252337,0x503f6a,0x876398],
    floor:[0x659691,0x84b5af,0x87b8b0,0x99c8c3,0x9dcbc7,0x537f83,0xc1dfca,0x85b8b4]},
  {name:'Copper Line',
    wall:[0x1b5053,0x337b71,0x183c44,0x172836,0xd67e50,0xfeb777,0x924d45,0x2b2039,0xa95846,0xefa267],
    floor:[0xad7967,0xd29d80,0xd8a183,0xe1b190,0xe5b695,0xa26e5c,0xf7d4af,0xcf9e83]},
  {name:'Glass Gardens',
    wall:[0x235349,0x4c8864,0x163d40,0x182f3c,0xd88b6b,0xffc08b,0x806153,0x153b43,0x337b76,0x81bc8b],
    floor:[0x729e75,0x96bf88,0x9bc48c,0xb2d39b,0xb6d79f,0x709867,0xdaecc3,0x9bc48f]},
  {name:'Spindle Mill',
    wall:[0x623752,0x99556a,0x40243f,0x241a31,0xcd7142,0xfca360,0x8c4543,0x291b36,0x59395e,0xa67892],
    floor:[0x89749d,0xa092b4,0xa596b9,0xb6a8c8,0xbaacca,0x796790,0xe1cfe7,0xa799ba]},
  {name:'Hush Harbor',
    wall:[0x1c545e,0x328683,0x193d52,0x16283e,0xb7705b,0xfaa572,0x874d4d,0x143848,0x1f676e,0x65b9a3],
    floor:[0x508780,0x75b6a3,0x78baa7,0x8dc8b0,0x91cdb5,0x4c8d81,0xc1e3c7,0x79b99f]},
  {name:'Crown Court',
    wall:[0x533968,0x855884,0x38264f,0x251d3b,0xe87552,0xffac69,0x9c494a,0x174352,0x287171,0x409989],
    floor:[0x65a692,0x8ac5a7,0x8fc9aa,0x9ed3b1,0xa3d6b5,0x599f8e,0xc0e4bc,0x8bc4a7]}
];

// All dimensions use the same court coordinates as gameplay. The only
// dynamic lighting comes from the caller. Two static batches share the room.
export function makeRoom(district=5) {
  const room = new THREE.Group();
  if(!districts[district])district=5;
  const theme=districts[district];
  room.name=theme.name;
  const [plum,lilac,grape,shadow,coral,peach,bronze,ink,teal,jade]=theme.wall;
  const [grout,rimA,rimB,tileA,tileB,edgeLine,highlight,mark]=theme.floor;
  const lamp = 0xffefbc, ice = 0xbdfff0;
  const solid = { p: [], c: [] }, luminous = { p: [], c: [] };
  const mat = new THREE.Matrix4(), v = new THREE.Vector3();
  const cache = new Map();

  // Extrude reusable flat patterns. Local +Z points out of a wall,
  // or up from the court when the part is laid horizontally.
  function part(points, depth, color, x, y, z, flat = false, bevel = 0, angle = 0) {
    const key = JSON.stringify([points, depth, bevel]);
    let pos = cache.get(key);
    if (!pos) {
      const shape = new THREE.Shape(points.map(([a,b]) => new THREE.Vector2(a,b)));
      const geometry = depth ? new THREE.ExtrudeGeometry(shape, {
        depth, bevelEnabled: !!bevel, bevelSegments: 1,
        bevelThickness: bevel, bevelSize: bevel, curveSegments: 1
      }) : new THREE.ShapeGeometry(shape).toNonIndexed();
      pos = geometry.attributes.position;
      cache.set(key, pos);
      geometry.dispose();
    }
    mat.makeRotationX(flat ? -Math.PI / 2 : 0);
    if (angle) mat.multiply(new THREE.Matrix4().makeRotationZ(angle));
    mat.setPosition(x,y,z);
    const batch = color === lamp || color === ice ? luminous : solid;
    const rgb = new THREE.Color(color);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos,i).applyMatrix4(mat);
      batch.p.push(v.x,v.y,v.z);
      batch.c.push(rgb.r,rgb.g,rgb.b);
    }
  }

  function rect(width, height, cut = 0) {
    const a = width/2, b = height/2;
    return cut ? [[-a+cut,-b],[a-cut,-b],[a,-b+cut],[a,b-cut],
      [a-cut,b],[-a+cut,b],[-a,b-cut],[-a,-b+cut]] :
      [[-a,-b],[a,-b],[a,b],[-a,b]];
  }
  const block = (x,y,z,w,h,d,c,cut=0,b=0) =>
    part(rect(w,d,cut),h,c,x,y-h/2,z,true,b);
  const face = (x,y,z,w,h,d,c,cut=0,b=0,angle=0) =>
    part(rect(w,h,cut),d,c,x,y,z,false,b,angle);
  const inlay = (points,y,c,x=0,z=0,angle=0) =>
    part(points,0,c,x,y,z,true,0,angle);
  const crown = [[-1,.46],[-.43,.08],[0,.62],[.43,.08],[1,.46],
    [.76,-.36],[-.76,-.36]];
  const sized = (path,k) => path.map(([x,y]) => [x*k,y*k]);

  const {sin,cos,PI}=Math;
  const disc=(r,n=16)=>Array.from({length:n},(_,i)=>{
    const a=2*PI*(i+.5)/n;
    return [r*cos(a),r*sin(a)];
  });
  const petal=[[0,.29],[.39,.79],[.33,1.35],[0,1.64],[-.33,1.35],[-.39,.79]];
  const leaf=[[0,0],[.03,.44],[.3,.82],[.95,1.08],[.91,.51],[.58,.17]];
  const medal=(x,y,z,r,c,n=16)=>part(disc(r,n),.04,c,x,y,z);

  // Large pressed tiles with narrow seams and darker perimeter courses.
  block(0,-.51,0,20.4,.95,12.4,grout,.18);
  for(let i=0;i<10;i++) for(let j=0;j<6;j++){
    const edge = i===0 || i===9 || j===0 || j===5;
    const tile = (i+j)%2 ? (edge ? rimA : tileA) : (edge ? rimB : tileB);
    block(i*2-9,-.045,j*2-5,1.957,.056,1.957,tile,.025,.017);
  }
  function stripe(w,h,r,thickness,color,y) {
    const outer = rect(w,h,r), inner = rect(w-2*thickness,h-2*thickness,r-.59*thickness);
    for(let i=0;i<8;i++){
      const n=(i+1)%8;
      inlay([outer[i],outer[n],inner[n],inner[i]],y,color);
    }
  }
  stripe(19.54,11.54,.88,.104,edgeLine,.004);
  stripe(19.16,11.16,.78,.034,highlight,.005);
  stripe(5.35,5.35,1.567,.105,district===5?0x81bda2:mark,.004);
  stripe(4.91,4.91,1.438,.04,district===5?0xb4dcc0:highlight,.004);
  // Low-contrast stamps echo the machinery on the far wall.
  if(district===0){
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      inlay(rect(.14,i%3?.28:.47),.006,mark,-1.98*sin(a),-1.98*cos(a),a);
    }
    for(const [a,len,w] of [[PI/30,1.64,.1],[PI/360,1.04,.17]])
      inlay(rect(w,len),.006,mark,-.5*len*sin(a),-.5*len*cos(a),a);
    inlay(disc(.26,8),.007,mark);
  }else if(district===1){
    for(const s of [-1,1])inlay(rect(.19,3.5),.006,mark,s*.88,0,.22*s);
    for(let i=0;i<4;i++)inlay(rect(1.73+i*.4,.21),.007,mark,0,-1.3+i*.83);
  }else if(district===2){
    for(let i=0;i<6;i++)inlay(sized(petal,1.29),.006,mark,0,0,i*PI/3);
    inlay(disc(.38,8),.007,mark);
  }else if(district===3){
    for(const [i,r] of [1.97,1.83,1.65,1.55,.79,.21].entries())
      inlay(disc(r,24),.005+.001*i,i%2?tileA:mark);
  }else if(district===4){
    inlay(disc(.55,12),.006,mark,0,-1.44);
    inlay(disc(.29,12),.007,tileA,0,-1.44);
    inlay(rect(.31,2.88),.006,mark,0,.45);
    inlay(rect(2.02,.25),.006,mark,0,-.57);
    for(const s of [-1,1])
      inlay([[0,-1.47],[1.31,-.85],[1.1,-.58],[1.93,-.31],[1.83,-1.1],[1.61,-1],[0,-1.99]]
        .map(([x,y])=>[x*s,y]),.007,mark);
  }else{
    inlay(sized(crown,1.58),.006,mark);
    inlay(rect(2.27,.16,.055),.006,mark,0,.78);
  }
  for(const s of [-1,1]){
    for(let i=0;i<3;i++) inlay(rect(.19,.19),.006,district===5?0x75b29b:mark,s*(3.09+i*.44),0,PI/4);
    for(const end of [-1,1])
      inlay(rect(.65,.65),.006,district===5?0xbbe1b3:highlight,9.32*s,5.32*end,PI/4);
  }

  // Sunken service gallery beyond the playing surface.
  block(0,-3,0,42,1,28,shadow);
  block(0,-.85,-10,42,1.4,7,grape);
  block(0,2.1,-10.5,42,6.5,4,shadow);
  block(0,1.63,-7.99,22.5,4.15,1.48,plum);
  block(0,3.6,-7.92,22.7,.21,1.65,bronze);
  block(0,3.77,-7.92,22.9,.17,1.74,peach);
  block(0,3.99,-8.17,22.6,.25,1.48,teal);
  block(0,4.23,-8.17,22.8,.21,1.59,jade);
  block(0,.23,-6.94,21,.58,.89,grape);
  block(0,.57,-6.94,21,.105,.96,coral);
  block(0,.1,-6.64,21,.18,.77,bronze);

  // Recessed two-leaf gate, nested stepped arch and winged crest.
  function arch(w,h,k,z,c,b) {
    part([[-w,-.13],[w,-.13],[w,h-k],[w-k,h],[-w+k,h],[-w,h-k]],
      .13,c,0,0,z,false,b);
  }
  function bloom(x,y,z,k){
    for(let i=0;i<6;i++)
      part(sized(petal,k),.055,i%2?0xd295d4:0xf0b5c9,x,y,z,false,0,i*PI/3);
    medal(x,y,z+.06,k*.46,peach,8);
    medal(x,y,z+.11,k*.25,lamp,8);
  }

  function landmark(){
    if(district===0){
      // Twelve tick marks and the two hands a minute short of midnight.
      for(const s of [-1,1]){
        face(1.63*s,3.49,-6.96,1.56,.86,.47,bronze,.29,.025,-s*.68);
        face(1.7*s,3.61,-6.47,1.59,.65,.06,peach,.25,0,-s*.68);
        face(1.19*s,.62,-6.85,.44,1.17,.58,bronze,.1,.02,s*.58);
      }
      medal(0,2.05,-6.97,1.96,grape,24);
      medal(0,2.05,-6.88,1.85,coral,24);
      medal(0,2.05,-6.77,1.68,peach,24);
      medal(0,2.05,-6.69,1.57,ink,24);
      for(let i=0;i<12;i++){
        const a=i*PI/6;
        face(-1.36*sin(a),2.05+1.36*cos(a),-6.6,.12,i%3?.2:.32,.04,i%3?peach:lamp,0,0,a);
      }
      for(const [a,len,w,c,z] of [[PI/30,1.24,.072,lamp,-6.52],[PI/360,.81,.13,coral,-6.46]])
        face(-.5*len*sin(a),2.05+.5*len*cos(a),z,w,len,.04,c,0,0,a);
      medal(0,2.05,-6.34,.2,peach,8);
    }else if(district===1){
      // A blunt, riveted cab embedded in the station. Split windscreen,
      // twin running lights and a slatted grille below the copper nose.
      face(0,1.83,-7.12,5.58,4.21,.27,grape,.75,.03);
      face(0,2,-6.8,4.89,3.83,.21,coral,.68,.04);
      face(0,2.62,-6.56,4.62,1.55,.08,bronze,.33);
      face(0,1.69,-6.5,4.83,.17,.23,peach,.035);
      face(0,3.69,-6.55,1.76,.36,.13,ink,.09);
      face(0,3.69,-6.4,1.25,.12,.04,lamp);
      face(0,.58,-6.54,4.54,.83,.12,grape,.23);
      for(const s of [-1,1]){
        face(s*1.095,2.62,-6.47,2.02,1.26,.045,ink,.23);
        face(s*1.08,2.65,-6.415,1.85,1.05,.05,plum,.19);
        face(s*1.08,2.65,-6.36,.27,.98,.03,lilac,.07,0,-.49);
        medal(1.59*s,1.25,-6.43,.42,ink,8);
        medal(1.59*s,1.25,-6.36,.3,lamp,8);
      }
      for(let i=-3;i<=3;i++)face(i*.29,.64,-6.34,.14,.59,.04,peach,.05);
    }else if(district===2){
      arch(2.87,4.38,1.58,-7.2,grape,.04);
      arch(2.65,4.18,1.49,-7.01,jade,.045);
      arch(2.51,4.04,1.42,-6.8,ink,.03);
      face(0,1.05,-6.62,.15,1.84,.1,jade);
      for(const s of [-1,1]){
        const leaves=leaf.map(([x,y])=>[s*x,y]);
        part(sized(leaves,1.55),.09,lilac,.79*s,.44,-6.59);
        part(sized(leaves,1.2),.07,jade,.33*s,.25,-6.46);
      }
      bloom(0,2.28,-6.4,.99);
    }else if(district===3){
      face(0,1.95,-7.2,5.56,4.14,.28,grape,.42,.04);
      face(0,1.95,-6.87,5.25,3.81,.09,teal,.3);
      face(0,1.95,-6.76,4.89,3.51,.08,shadow,.26);
      for(const [i,c] of [coral,ink,teal,ink,teal,ink,peach,bronze].entries())
        medal(-.49,2.02,-6.665+i*.05,[1.8,1.68,1.51,1.43,1.26,1.18,.67,.16][i],c,24);
      medal(1.79,3.12,-6.54,.52,bronze,8);
      medal(1.79,3.12,-6.48,.3,peach,8);
      face(1.33,2.21,-6.23,.17,2.17,.08,peach,0,0,-.47);
      face(.72,1.09,-6.21,.56,.61,.08,lamp,.07,0,-.69);
    }else if(district===4){
      // A cargo sloop inside the largest porthole.
      medal(0,2.03,-7.13,2.05,grape,16);
      medal(0,2.03,-7.02,1.91,coral,16);
      medal(0,2.03,-6.91,1.76,peach,16);
      medal(0,2.03,-6.8,1.62,ink,16);
      face(0,2.21,-6.69,.1,2.17,.11,peach);
      part([[-1.29,1.82],[-.11,3.38],[-.11,1.82]],.065,lamp,0,0,-6.59);
      part([[.11,1.82],[.11,2.95],[1.16,1.82]],.065,jade,0,0,-6.59);
      part([[-1.37,1.63],[1.37,1.63],[.85,1.12],[-.78,1.12]],.06,peach,0,0,-6.43);
      for(const s of [-1,1])face(.49*s,.92,-6.41,.85,.13,.04,jade,.05);
    }
  }

  function wing(x){
    if(district===0){
      // Sleeping apartment blocks behind the station clock.
      for(let i=-2;i<=2;i++){
        const h=[1,1.58,1.28,2.01,1.37][i+2],u=x+i*.92;
        face(u,1+h*.5,-6.97,.87,h,.08,ink);
        for(let j=0;j<Math.floor(h/.42);j++)
          face(u,1.24+j*.42,-6.85,.41,.17,.05,(j+i)%3?jade:peach);
      }
    }else if(district===1){
      for(let i=-1;i<=1;i++){
        const u=x+i*1.65;
        face(u,2.22,-6.96,1.47,1.58,.06,peach,.15);
        face(u,2.22,-6.85,1.29,1.39,.05,ink,.1);
        face(u,2.33,-6.78,1.11,.99,.04,plum,.09);
        face(u,2.33,-6.71,.21,.93,.03,lilac,.035,0,-.5);
      }
      face(x,1.19,-6.97,5.21,.16,.12,jade);
    }else if(district===2){
      for(let i=-2;i<=2;i++){
        const u=x+i*.9;
        face(u,2.02,-6.94,.77,1.86,.07,plum,.24);
        const leaves=leaf.map(([dx,y])=>[dx*(i>0?-1:1),y]);
        part(sized(leaves,1.02),.06,jade,u,1.05,-6.83);
      }
      bloom(x,2.12,-6.54,.62);
    }else if(district===3){
      for(let i=-1;i<=1;i++){
        const k=i?.72:.99,u=x+i*1.57;
        const teeth=Array.from({length:32},(_,j)=>{
          const a=j*PI/16,r=(j%4<2?1:.75)*k;
          return [r*cos(a),r*sin(a)];
        });
        part(teeth,.1,i?coral:peach,u,2.03,-6.95);
        medal(u,2.03,-6.81,.52*k,ink,8);
        medal(u,2.03,-6.73,.2*k,jade,8);
      }
    }else if(district===4){
      for(let i=-1;i<=1;i++){
        const u=x+1.65*i;
        medal(u,2.03,-6.97,.77,peach,12);
        medal(u,2.03,-6.89,.65,ink,12);
        medal(u,2.03,-6.81,.54,jade,12);
        face(u,1.91,-6.75,1.02,.17,.04,plum,.06);
        face(u-.19,2.27,-6.75,.31,.09,.04,ice,.045,0,.59);
      }
    }
  }

  if(district===5){
    arch(2.94,4.24,.94,-7.21,grape,.055);
    arch(2.73,4.07,.89,-7.04,coral,.046);
    arch(2.53,3.9,.85,-6.88,peach,.028);
    arch(2.39,3.76,.82,-6.73,shadow,.02);
    arch(2.24,3.61,.81,-6.59,ink,.025);
    for(const s of [-1,1]){
      const mirror = path => path.map(([x,y]) => [x*s,y]);
      part(mirror([[.06,.14],[2.1,.14],[2.1,2.68],[1.36,3.41],[.06,3.41]]),
        .085,teal,0,0,-6.44,false,.025);
      for(let i=0;i<3;i++){
        const x=.44+i*.45;
        part(mirror([[x,.33],[x+.18,.33],[x+.18,1.33+i*.39],[x,1.17+i*.39]]),
          .038,jade,0,0,-6.33);
        face(s*(1.27-.11*i),3.76-i*.21,-6.55,1.37-.22*i,.132,.21,
          i===0 ? peach : coral,.04,.014);
      }
    }
    face(0,3.61,-6.56,2.19,1.63,.16,bronze,.48,.04);
    face(0,3.61,-6.39,2.04,1.49,.08,grape,.44,.022);
    part(sized(crown,.81),.046,peach,0,3.62,-6.30,false,.014);
    face(0,3.19,-6.30,1.15,.11,.05,lamp,.035);
    face(0,3.60,-6.23,.23,.23,.018,lamp,0,0,Math.PI/4);
  }else landmark();

  for(const s of [-1,1]){
    // Fluted bays flanking the entrance.
    face(6.77*s,2.03,-7.28,5.73,2.53,.14,grape,.32,.035);
    face(6.77*s,2.03,-7.13,5.47,2.3,.12,teal,.29,.025);
    if(district===5){
      for(const side of [-1,1]){
        for(let i=0;i<3;i++){
          const x=6.77*s+side*(.71+i*.65);
          face(x,2.03,-7, .27,2.06-i*.32,.12,jade,.115,.015,-side*.36);
        }
      }
      face(6.77*s,2.03,-6.99,.99,.99,.16,ink,.14,.022,Math.PI/4);
      face(6.77*s,2.03,-6.8,.61,.61,.12,peach,.1,.017,Math.PI/4);
      face(6.77*s,2.03,-6.65,.34,.34,.07,lamp,.05,0,Math.PI/4);
    }else wing(6.77*s);
    for(const x of [3.57*s,10.25*s]){
      block(x,2.08,-7.1,1.2,4.32,1.37,plum,.29,.04);
      for(const [y,h,w,c] of [[.31,.58,1.53,grape],[.68,.15,1.55,coral],
        [3.47,.12,1.39,peach],[3.74,.4,1.52,lilac],[4.05,.19,1.59,coral],
        [4.29,.24,1.45,plum]]){
        block(x,y,-7.1,w,h,w,c,.29,.02);
      }
      face(x,2.12,-6.43,.56,2.19,.08,grape,.19,.022);
      face(x,2.12,-6.33,.29,1.85,.07,ice,.13,.015);
    }

    // Terraces drop toward the camera so both front corners stay open.
    for(let i=0;i<3;i++){
      const x=s*(10.72+i*1.61);
      for(let j=0;j<6;j++){
        const z=j*2-5, top=.21+(5-j)*(.36+.072*i)+i*.37;
        block(x,top/2-1.1,z,1.43+i*.11,top+2.2,1.98,i===0?plum:grape,.12);
        block(x,top+.045,z,1.44+i*.11,.11,1.96,i===0?coral:teal,.115);
        block(x,top+.17,z,1.27+i*.11,.15,1.78,i===0?lilac:plum,.13,.014);
        block(x,top+.263,z,.18,.045,1.09,i===0?lamp:jade,.075);
      }
    }
    block(s*17.3,.42,0,6,4,18,grape);
    block(s*15.9,2.4,-7.6,10,5.2,2.9,plum);
  }

  // The near lip sits below the court. Repeat the gate's chamfers on the apron.
  block(0,-1.39,8.8,42,2.3,5.5,grape);
  block(0,-.105,6.27,22,.21,.52,coral);
  block(0,-.105,6.65,22,.21,.24,peach);
  block(0,-.61,7.18,42,.96,.8,plum);
  for(let i=-6;i<=6;i++){
    block(i*2.1,-.21,8.28,2,.46,1.42,plum,.15,.024);
    block(i*2.1,.035,8.28,1.76,.05,1.16,lilac,.12);
    block(i*2.1,.073,8.28,1.04,.04,.15,grape,.055);
    block(i*2.1,.097,8.28,.79,.023,.077,peach,.033);
  }
  block(0,-.11,9.26,42,.19,.25,coral);
  block(0,-.47,10.94,42,.35,3,ink);
  for(let i=-8;i<=8;i++){
    block(i*2.6,-.26,10.94,2.49,.18,2.6,teal,.31);
    for(const s of [-1,1])
      part(rect(.27,2.52,.08),.1,jade,i*2.6+.55*s,-.17,10.94,true,0,-s*.40);
  }
  for(const s of [-1,1]){
    for(const [y,w,c] of [[-.14,1.85,grape],[.04,1.72,coral],[.21,1.5,plum]])
      block(s*10.94,y,6.78,w,.18,w,c,.27);
    block(s*10.94,.35,6.78,1.1,.1,1.1,lilac,.19);
    inlay(rect(.55,.55,.045),.405,lamp,s*10.94,6.78,Math.PI/4);
  }
  for (const batch of [solid,luminous]) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(batch.p,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(batch.c,3));
    const lit = batch === solid;
    if(lit) geometry.computeVertexNormals();
    const material = lit ? new THREE.MeshLambertMaterial({ vertexColors:true }) :
      new THREE.MeshBasicMaterial({ vertexColors:true, toneMapped:false });
    const mesh = new THREE.Mesh(geometry,material);
    mesh.name = lit ? 'Court and stands' : 'Marquee lamps';
    mesh.receiveShadow = lit;
    room.add(mesh);
  }
  return room;
}
