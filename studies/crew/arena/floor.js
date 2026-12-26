// Where they fight: a round floor of thick boards, a low wall of building blocks, a few crates, toys far behind. The light of the gray studio, warmer.
//   const F = makeFloor({ scene, room, low, calm });  F.tick(dt, A)   F.break(x, z, yaw)   F.reset()
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials } from '../../materials/index.js';
const { sin, cos, max, min, abs, sqrt, PI, exp } = Math,
  random = (
    (a) => () =>
      (a = (a * 16807) % 2147483647) / 2147483647
  )(77);
// The materials want to know how near a bevel is.
const edged = (g) => {
  const n = g.attributes.normal,
    e = new Float32Array(n.count);
  for (let i = 0; i < n.count; i++) e[i] = min(1, (1 - max(abs(n.getX(i)), abs(n.getY(i)), abs(n.getZ(i)))) * 3.4);
  g.setAttribute('edge', new T.BufferAttribute(e, 1));
  g.deleteAttribute('uv');
  return g;
};
const box = (w, h, d, r = 0.05, s = 2) => edged(new RoundedBoxGeometry(w, h, d, s, min(r, w / 2.1, h / 2.1, d / 2.1))),
  round = (o) => {
    const g = o.index ? o.toNonIndexed() : o;
    g.setAttribute('edge', new T.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    g.deleteAttribute('uv');
    return g;
  };
const put = (g, x, y, z, yaw = 0) => g.rotateY(yaw).translate(x, y, z);
const FAR = 1.42,
  BANNER = PI + 0.42 + 0.16; // where one looks when it begins
export function makeFloor({ scene, room, low, calm, ROOM }) {
  const root = new T.Group(),
    mats = materials(['plank', 'rose', 'gold', 'leaf', 'cream', 'trunk'], { low });
  scene.add(root);
  mats.floor = materials(['plank'], { low }).plank;
  // Less sky on the wood than on the toys, so that shadows show. The floor is darker than everybody who stands on it.
  const wood = (m, deep, light, sky) => {
    const l = m.userData.look;
    if (deep) {
      l.uDeep.value.set(deep);
      l.uLight.value.set(light);
    }
    m.envMap = scene.environment;
    m.envMapIntensity = sky;
  };
  wood(mats.floor, '#6f4526', '#a06c3e', 0.3);
  wood(mats.plank, '#a5713f', '#cf9c63', 0.45);
  wood(mats.trunk, '#6b4024', '#96633a', 0.4);
  wood(mats.rose, '#c59a92', '#ecccc2', 0.45);
  wood(mats.gold, '#cdb488', '#ead9b4', 0.45);
  wood(mats.leaf, '#6f8f7c', '#9dbba2', 0.45);
  wood(mats.cream, null, null, 0.4);
  const add = (list, mat, cast = true) => {
    const m = new T.Mesh(mergeGeometries(list), mats[mat]);
    m.castShadow = cast;
    m.receiveShadow = true;
    root.add(m);
    return m;
  };
  // Boards from wall to wall, sawn at different places.
  const boards = [],
    wide = 1.18,
    R = ROOM + 0.55;
  for (let i = -10; i <= 10; i++) {
    const x = i * wide,
      l = sqrt(max(0, R * R - x * x));
    if (l < 0.6) continue;
    let z = -l;
    while (z < l - 0.01) {
      let d = 3.4 + random() * 4.6;
      if (l - z - d < 1.8) d = l - z;
      boards.push(put(box(wide - 0.025, 0.3, d - 0.025, 0.035, 1), x, -0.15 - random() * 0.004, z + d / 2));
      z += d;
    }
  }
  add(boards, 'floor', false);
  // The wall: long blocks, now and then one with a knob, so that nobody takes it for a fence.
  const wall = { rose: [], gold: [], leaf: [], cream: [] },
    kinds = ['rose', 'cream', 'gold', 'cream', 'leaf', 'cream'],
    N = 36,
    r = ROOM + 0.42;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * 2 * PI,
      k = kinds[i % 6],
      h = k === 'cream' ? 0.62 : 0.78;
    wall[k].push(put(box((2 * PI * r) / N - 0.05, h, 0.72, 0.09), sin(a) * r, h / 2, cos(a) * r, a));
    if (k !== 'cream')
      for (const s of [-0.42, 0.42])
        wall[k].push(
          put(
            round(new T.CylinderGeometry(0.2, 0.22, 0.13, 20)),
            sin(a) * r + cos(a) * s,
            h + 0.05,
            cos(a) * r - sin(a) * s,
          ),
        );
  }
  // Far behind it our own toy world, all round, for the picture turns: towers of blocks, arches, wooden trees, gears, hills. All of it is drawn FAR times as large and as far: nothing stands nearer than 40 m, for up to 36 m the camera walks (a phone held upright).
  const back = { rose: [], gold: [], leaf: [], cream: [], trunk: [] },
    tones = ['rose', 'cream', 'leaf', 'gold'],
    pick = (i) => tones[((i % 4) + 4) % 4];
  const towers = 13;
  for (let i = 0; i < towers; i++) {
    const a = ((i + 0.3 * random()) / towers) * 2 * PI + 0.2,
      d = 29 + random() * 9,
      x = sin(a) * d,
      z = cos(a) * d;
    if (abs(((a - BANNER + 3 * PI) % (2 * PI)) - PI) < 0.24) continue;
    const kind = i % 4;
    if (kind === 0) {
      let y = -0.3,
        s = 3.4;
      for (let k = 0; k < 3; k++) {
        back[pick(i + k)].push(put(box(s, s, s, 0.2), x + (random() - 0.5) * 0.7, y + s / 2, z, random() * 1.5));
        y += s;
        s *= 0.74;
      }
    } else if (kind === 1) {
      const g = round(new T.TorusGeometry(2.3, 0.75, 14, 28, PI));
      back.rose.push(put(g, x, 2.3, z, a));
      for (const s of [-2.3, 2.3])
        back.cream.push(put(box(1.5, 2.7, 1.5, 0.14), x + cos(a) * s, 0.95, z - sin(a) * s, a));
    } else if (kind === 2)
      for (let k = 0; k < 3; k++) {
        const tx = x + (k - 1) * 3.2 * cos(a),
          tz = z - (k - 1) * 3.2 * sin(a) + random() * 2,
          h = 4.2 + random() * 2;
        back.trunk.push(put(round(new T.CylinderGeometry(0.32, 0.4, 2, 14)), tx, 0.6, tz));
        for (let q = 0; q < 3; q++)
          back.leaf.push(
            put(round(new T.CylinderGeometry(0.12, 1.5 - q * 0.36, h * 0.38, 22)), tx, 1.8 + q * h * 0.24, tz),
          );
      }
    else {
      const n = 12,
        gear = [];
      gear.push(round(new T.CylinderGeometry(2.1, 2.1, 0.8, 32)));
      for (let k = 0; k < n; k++) {
        const b = (k / n) * 2 * PI;
        gear.push(
          box(0.62, 0.8, 0.7, 0.08)
            .rotateY(b)
            .translate(sin(b) * 2.3, 0, cos(b) * 2.3),
        );
      }
      for (const g of gear)
        back.gold.push(
          g
            .rotateX(PI / 2)
            .rotateY(a)
            .translate(x, 2.3, z),
        );
      back.cream.push(put(round(new T.CylinderGeometry(0.6, 0.6, 1, 24)).rotateX(PI / 2), x, 2.3, z, a));
    }
  }
  // The banner of the queen: between two towers, where one looks first, and once more on the other side.
  const cloth = () => {
      const c = document.createElement('canvas');
      c.width = 2048;
      c.height = 320;
      const g = c.getContext('2d');
      g.fillStyle = '#f7ead2';
      g.fillRect(0, 0, 2048, 320);
      g.strokeStyle = '#8a4a78';
      g.lineWidth = 12;
      g.strokeRect(22, 22, 2004, 276);
      g.fillStyle = '#6a2f5e';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '900 168px "Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';
      g.fillText('Nothing Goes to Waste!', 1024, 168, 1880);
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    },
    linen = new T.MeshStandardMaterial({
      map: cloth(),
      roughness: 0.9,
      side: T.DoubleSide,
      emissive: '#ffffff',
      emissiveIntensity: 0.12,
    });
  linen.emissiveMap = linen.map;
  for (const a of [BANNER, BANNER + PI]) {
    const g = new T.PlaneGeometry(17, 2.66, 40, 6),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / 8.5;
      p.setY(i, p.getY(i) + 0.9 * x * x);
      p.setZ(i, 0.28 * sin(x * 9) * (1 - x * x));
    }
    g.computeVertexNormals();
    const m = new T.Mesh(g, linen);
    m.position.set(sin(a) * 33, 4.3, cos(a) * 33);
    m.rotation.y = a + PI;
    m.position.multiplyScalar(FAR);
    m.scale.setScalar(FAR);
    root.add(m);
    for (const s of [-9.6, 9.6]) {
      let y = -0.3;
      [2.5, 2.2, 1.9].forEach((h, k) => {
        back[pick(k + (s > 0) * 2)].push(
          put(box(h, h, h, 0.16), sin(a) * 33 + cos(a) * s, y + h / 2, cos(a) * 33 - sin(a) * s, a + k * 0.2),
        );
        y += h;
      });
    }
  }
  for (const k in back)
    if (back[k].length) {
      const m = add(back[k], k, false);
      m.scale.setScalar(FAR);
      m.receiveShadow = false;
    }
  for (const k in wall) add(wall[k], k);
  // Hills, then a sky with colour: warm at its foot, clear green-blue above, a few painted clouds.
  const hills = [];
  for (let i = 0; i < 18; i++) {
    const a = ((i + random() * 0.6) / 18) * 2 * PI,
      d = 56 + random() * 16,
      w = 11 + random() * 9,
      g = new T.SphereGeometry(1, 24, 10, 0, 2 * PI, 0, PI / 2)
        .scale(w, 4.5 + random() * 6, w * 0.7)
        .rotateY(a)
        .translate(sin(a) * d, -0.5, cos(a) * d),
      c = new T.Color(['#8fb59a', '#a9c3a0', '#b7b2c9', '#7fae9f'][i % 4]),
      n = g.attributes.position.count,
      col = new Float32Array(n * 3);
    for (let q = 0; q < n; q++) c.toArray(col, q * 3);
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    hills.push(g);
  }
  root.add(
    new T.Mesh(
      mergeGeometries(hills).scale(FAR, FAR, FAR),
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
    ),
  );
  const FOOT = '#f3d9b6';
  const sky = new T.Mesh(
    new T.SphereGeometry(180, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        foot: { value: new T.Color(FOOT) },
        mid: { value: new T.Color('#a6d8cf') },
        top: { value: new T.Color('#4f9fae') },
      },
      vertexShader:
        'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 foot,mid,top;
float puff(vec2 p,vec2 c,float r){vec2 q=(p-c)/r;return max(max(1.-length(q),.8-length(q-vec2(.75,-.12))),max(.72-length(q+vec2(.72,.14)),.5-length(q-vec2(1.35,-.26))));}
void main(){float h=max(0.,d.y);vec3 c=mix(foot,mid,smoothstep(.0,.16,h));c=mix(c,top,smoothstep(.12,.75,h));float a=atan(d.x,d.z)/6.2831853*9.;float i=floor(a),r=fract(sin(i*41.3+3.1)*917.7);vec2 p=vec2(fract(a)-.5,(d.y-.13-.10*r)*6.);float k=smoothstep(0.,.10,puff(p,vec2(-.05,0.),.24+.08*r))*step(p.y,.9);k*=smoothstep(-.13,-.09,p.y);c=mix(c,vec3(1.,.96,.89),k*.85);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    }),
  );
  sky.renderOrder = -9;
  root.add(sky);
  // The green table all of this stands on. It ends in the haze.
  room.floor.visible = false;
  const under = new T.Mesh(
    new T.CircleGeometry(165, 64).rotateX(-PI / 2),
    new T.MeshStandardMaterial({ color: '#86a88c', roughness: 0.95 }),
  );
  under.position.y = -0.3;
  under.receiveShadow = true;
  root.add(under);
  scene.background = new T.Color(FOOT);
  scene.fog = new T.Fog(FOOT, 46, 165);
  under.material.envMap = scene.environment;
  under.material.envMapIntensity = 0.45;
  room.key.color.set('#ffe2b8');
  room.key.intensity = 3.3;
  room.rim.color.set('#c9e6ff');
  room.rim.intensity = 0.8;
  scene.environmentIntensity = 0.6;
  // Crates: boards in a frame. One set for all of them, one for the splinters.
  const S = 0.92,
    b = 0.13,
    slats = [],
    frame = [];
  for (let i = 0; i < 4; i++) {
    const o = (i - 1.5) * 0.2;
    for (const s of [-1, 1]) {
      slats.push(
        box(0.185, S - 0.1, 0.05, 0.015, 1).translate(o, 0, s * (S / 2 - 0.05)),
        box(0.05, S - 0.1, 0.185, 0.015, 1).translate(s * (S / 2 - 0.05), 0, o),
        box(0.185, 0.05, S - 0.1, 0.015, 1).translate(o, s * (S / 2 - 0.05), 0),
      );
    }
  }
  for (const u of [-1, 1])
    for (const v of [-1, 1]) {
      const p = (u * (S - b)) / 2,
        q = (v * (S - b)) / 2;
      frame.push(
        box(b, S, b, 0.03).translate(p, 0, q),
        box(S, b, b, 0.03).translate(0, p, q),
        box(b, b, S, 0.03).translate(p, q, 0),
      );
    }
  const COUNT = 8,
    crate = [
      [slats, 'plank'],
      [frame, 'trunk'],
    ].map(([l, k]) => {
      const m = new T.InstancedMesh(mergeGeometries(l), mats[k], COUNT);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      root.add(m);
      return m;
    });
  const BITS = 72,
    chips = new T.InstancedMesh(box(0.17, 0.05, 0.52, 0.015, 1), mats.plank, BITS),
    bits = [];
  chips.castShadow = true;
  chips.frustumCulled = false;
  root.add(chips);
  let next = 0;
  for (let i = 0; i < BITS; i++)
    bits.push({ on: false, p: new T.Vector3(), v: new T.Vector3(), q: new T.Quaternion(), w: new T.Vector3(), t: 0 });
  const M = new T.Matrix4(),
    Q = new T.Quaternion(),
    P = new T.Vector3(),
    one = new T.Vector3(1, 1, 1),
    size = new T.Vector3(),
    none = new T.Matrix4().makeScale(0, 0, 0),
    up = new T.Vector3(0, 1, 0),
    dq = new T.Quaternion();
  // No light gets under a big body.
  const dark = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      vertexShader:
        'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 u;void main(){float k=max(0.,1.-dot(u,u));gl_FragColor=vec4(.10,.045,.02,.62*k*k);}',
    }),
    pads = [0, 1].map(() => {
      const m = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), dark);
      m.renderOrder = 1;
      root.add(m);
      return m;
    });
  return {
    root,
    mats,
    break(x, y, z, yaw = 0) {
      for (let i = 0; i < 12; i++) {
        const o = bits[next++ % BITS],
          a = random() * 2 * PI,
          k = 1.2 + random() * 2.6;
        o.on = true;
        o.t = 2.2 + random() * 0.8;
        o.p.set(x + sin(a) * 0.25, y + random() * 0.6, z + cos(a) * 0.25);
        o.v.set(sin(a) * k + sin(yaw) * 2.6, 2.5 + random() * 3.4, cos(a) * k + cos(yaw) * 2.6);
        o.q.setFromEuler(new T.Euler(random() * 6, random() * 6, 0));
        o.w.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(calm ? 6 : 22);
      }
    },
    reset() {
      for (const o of bits) o.on = false;
    },
    tick(dt, A) {
      pads.forEach((m, i) => {
        const f = A.foes[i];
        m.visible = !!f && !f.dead;
        if (m.visible) {
          m.position.set(f.x, 0.008, f.z);
          m.scale.setScalar(f.r * 1.55);
        }
      });
      let n = 0;
      const show = (x, y, z, yaw, tilt = 0) => {
        if (n >= COUNT) return;
        M.compose(P.set(x, y, z), Q.setFromEuler(new T.Euler(tilt, yaw, 0)), one);
        for (const m of crate) m.setMatrixAt(n, M);
        n++;
      };
      for (const c of A.crates) if (!c.gone) show(c.x, 0.46, c.z, c.yaw);
      const h = A.stage.hero,
        c = h.carry;
      if (c?.kind === 'cube') show(c.x ?? h.x, c.y ?? h.y + 2.1, c.z ?? h.z, A.me.turn);
      for (const s of A.shots) if (s.kind === 'cube') show(s.x, s.y, s.z, s.age * 3, s.age * 9);
      for (let i = n; i < COUNT; i++) for (const m of crate) m.setMatrixAt(i, none);
      for (const m of crate) m.instanceMatrix.needsUpdate = true;
      bits.forEach((o, i) => {
        if (!o.on) {
          chips.setMatrixAt(i, none);
          return;
        }
        o.t -= dt;
        if (o.t <= 0) o.on = false;
        o.v.y -= 20 * dt;
        o.p.addScaledVector(o.v, dt);
        if (o.p.y < 0.04) {
          o.p.y = 0.04;
          o.v.y *= -0.35;
          if (o.v.y < 0.6) {
            o.v.y = 0;
            o.q.setFromAxisAngle(up, i);
            o.w.set(0, 0, 0);
          }
          const k = exp(-9 * dt);
          o.v.x *= k;
          o.v.z *= k;
          o.w.multiplyScalar(0.7);
        }
        const w = o.w.length();
        if (w > 0.1) o.q.premultiply(dq.setFromAxisAngle(P.copy(o.w).divideScalar(w), w * dt));
        chips.setMatrixAt(i, M.compose(o.p, o.q, size.setScalar(min(1, o.t * 3))));
      });
      chips.instanceMatrix.needsUpdate = true;
    },
  };
}
