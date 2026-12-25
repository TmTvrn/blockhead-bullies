// Fractured pressure bell. Positive angles turn from the front toward the spill.
export const info = { id: 'broken-dome', size: [1.7, 2.8, 1.7], triangles: 16000 };
const { sin, cos, PI } = Math;
export function make({ Board, own, soft, melt, T, screw, at }) {
  const parts = [], b = new Board();
  const hub = at(-.12, 0, -.12);
  function turned(kind, name, profile, center = hub) {
    b.turned(profile, 48, { at: center });
    parts.push(b.take(kind, name));
  }
  turned('violet', 'column seat', [[0,0],[.68,0],[.72,.04,1],[.72,.21],[.69,.26,1],[.65,.275],[0,.275]],at(0,0,0));
  turned('black','seal',[[0,.275],[.419,.275],[.419,.303],[.411,.31],[0,.31]]);
  turned('violet', 'drum', [[0,.3],[.39,.3],[.39,1.14],[.67,1.14],[.71,1.17,1],[.71,1.29],[.68,1.32,1],[0,1.32]]);
  // Map a broken edge around the bell. Angles are in forty-eighths of a turn.
  const peaks = [[-5,1.28],[-4,1.64],[-3,1.56],[-1,1.8],[0,1.71],[2,1.89],[3,2.12],[5,1.94],[6,1.99],[7,1.73],[9,1.84],[11,1.57],[12,1.65],[14,1.39],[15,1.28],[43,1.28]];
  function height(i) {
    const j = peaks.findIndex(([k]) => k >= i);
    if (!j) return peaks[0][1];
    const [k,h] = peaks[j], [l,p] = peaks[j-1];
    return p + (h-p)*(i-l)/(k-l);
  }
  const polar = (i, y, r) => [-.12+r*sin(i*PI/24), y, -.12+r*cos(i*PI/24)];
  const shell = (i, y, r) => polar(i, y - (.65-r)*Math.max(0,(y-1.66)/.81)**3, r*Math.sqrt(1-Math.min(1,Math.max(0,(y-1.66)/.81))**2));
  const start = Math.asin(.5/.81);
  for (const r of [.65,.6]) {
    const pos = [], ix = [];
    for (let i=-5; i<43; i++) {
      for (let j=0; j<=15; j++) {
        const y = j<=5 ? height(i)+(2.16-height(i))*j/5 : 1.66+.81*sin(start+(PI/2-start)*(j-5)/10);
        pos.push(...shell(i,y,r));
        const a = (i+5)*16+j, c = (a+16)%(48*16);
        if (j<15) ix.push(a,c,c+1,a,c+1,a+1);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos,3));
    geo.setIndex(r===.65?ix:ix.reverse());
    geo.computeVertexNormals();
    parts.push(own('clear','bell',geo));
  }
  // Separate cut faces keep the sharp lighting break on every tooth.
  for (let i=-5; i<15; i++) {
    const a = shell(i,height(i),.65), d = shell(i+1,height(i+1),.65);
    const c = shell(i+1,height(i+1),.6), e = shell(i,height(i),.6);
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...d,...c,...e],3));
    g.setIndex([0,1,2,0,2,3]);
    g.computeVertexNormals();
    parts.push(own('lilac','fracture',g));
    b.hose([a,d],.009,8);
  }
  parts.push(b.take('cream','glints on the torn edge'));
  for (const path of [
    [[3,2.12],[3.4,2.17],[3.23,2.22],[4.05,2.28],[4.1,2.34]],
    [[-1,1.8],[-1.5,1.86],[-1.4,1.91],[-2.6,1.97]],
    [[9,1.84],[9.1,1.93],[10,1.98],[10.23,2.09],[11.55,2.17]],
  ]) b.hose(path.map(([i,y]) => shell(i,y,.652)),.007,8);
  parts.push(b.take('cream','stress splits'));
  for (const i of [-7,17,29]) {
    const a = i*PI/24;
    screw(parts,...polar(i,1.235,.703),.052,PI/2,0,-a);
  }
  // Each compressed cell has three radii and its own lateral shear.
  const cells = [
    [-.13,1.974,-.11,.347,.274,.306,-.185],
    [.06,1.63,.09,.341,.311,.284,.18],
    [.27,1.52,.453,.242,.27,.256,-.12],
    [.46,.95,.45,.394,.347,.405,-.123],
    [.115,.56,.57,.229,.207,.211,.26],
    [.42,.39,.57,.247,.236,.282,-.18],
    [.625,.286,.29,.202,.211,.196,.04],
    [.525,1.44,.23,.174,.19,.168,-.24],
    [.12,1.35,.61,.173,.144,.161,.16],
    [.634,.605,.327,.165,.13,.143,-.26],
    [-.36,1.5,.085,.219,.193,.204,.11],
    [.105,1.51,-.32,.189,.2,.229,-.14],
    [.327,.633,.756,.117,.098,.105,.08],
    [.66,1.259,.425,.11,.112,.099,.32],
    [.462,1.408,.601,.115,.121,.109,-.19],
    [.717,.507,.472,.091,.108,.092,-.17],
  ];
  parts.push(soft('foam','compressed spill',(x,y,z)=>{
    let d = 10;
    for (const [cx,cy,cz,rx,ry,rz,skew] of cells) {
      const t = y-cy;
      const cell = (Math.hypot((x-cx-skew*t)/rx,t/ry,(z-cz)/rz)-1)*ry;
      d = melt(d,cell,.048);
    }
    return d;
  },[[-.65,0,-.64],[.94,2.4,.91]],.0535));
  // Torn flakes lying along the upper surfaces of the foam.
  for (const [x,y,z,tilt,spin,w] of [[.5,1.21,.73,-.84,.105,.12],[.722,.39,.422,-.68,.495,.10]]) {
    b.plate([[-w,0],[w,-.022],[w*.4,w*.64],[-.17*w,w*.93]],-.023,.023,{bevel:.005,at:at(x,y,z,tilt,spin,.06)});
  }
  parts.push(b.take('clear','dislodged splinters'));
  return { parts };
}
