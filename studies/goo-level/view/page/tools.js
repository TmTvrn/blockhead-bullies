// window.go: the level from the console and for pictures (shot.cjs, test/pictures.cjs).
//   go.put(x, y, z) sets him down   go.view(eye, target, fov) holds the camera, go.view(null) lets go   go.bot('p3') plays from there, go.bot(null) stops
//   go.run(1) with the picture, go.skip(5) without   go.shot() a picture as a data link   go.cost([x, y, z]) what one picture costs there
import * as T from 'three';
import { makeBot } from '../../test/bot.js';

const { min, round } = Math;
const TICK = 1 / 60;
const thousands = (n) => `${round(n / 1e3)}k`;

const trianglesOf = (o) => {
  if (o.triangles !== undefined) return o.triangles; // a herd counts its own
  if (o.isBatchedMesh) return o._multiDrawCounts.slice(0, o._multiDrawCount).reduce((a, b) => a + b, 0) / 3;
  const g = o.geometry,
    corners = min(g.index ? g.index.count : g.attributes.position.count, g.drawRange.count);
  return (corners / 3) * (o.isInstancedMesh ? o.count : 1);
};
// The part of the level something hangs in.
const partOf = (o, scene) => {
  while (o.parent && o.parent !== scene) o = o.parent;
  return o.name || '?';
};

export function makeTools({ L, scene, renderer, camera, play, step, draw, film, quality, ...rest }) {
  // Triangles and draws of everything in the picture, by part and material.
  function eaters() {
    const seen = new T.Frustum().setFromProjectionMatrix(
        new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      ),
      by = {};
    scene.traverseVisible((o) => {
      if (!o.isMesh || !(o.layers.mask & 1) || (o.frustumCulled && !seen.intersectsObject(o))) return;
      const name = `${partOf(o, scene)} ${o.name || o.material.name || o.type}${o.isInstancedMesh ? ' many' : ''}`,
        sum = (by[name] ??= [0, 0]);
      sum[0] += trianglesOf(o);
      sum[1]++;
    });
    return Object.entries(by).sort((a, b) => b[1][0] - a[1][0]);
  }
  return {
    T,
    L,
    scene,
    renderer,
    camera,
    film,
    step,
    draw,
    quality: quality.set,
    ...rest,
    get info() {
      return { ...renderer.info.render, level: quality.level, pixel: quality.pixel };
    },
    bot(from) {
      play.bot = from === null ? null : makeBot(L, { from });
    },
    run(sec, f) {
      for (let i = 0; i < sec * 60; i++) {
        f?.(i / 60);
        step(TICK);
      }
    },
    // Quick: the simulation alone, without the picture. until: a condition
    skip(sec, until) {
      for (let i = 0; i < sec * 60 && !until?.(); i++) L.tick(TICK, play.bot ? play.bot.tick(TICK) : { x: 0, z: 0 });
      step(TICK);
      L.camera.find(L.s.hero);
      step(TICK);
    },
    put(x, y, z, yaw = 0) {
      Object.assign(L.s.hero, { x, y, z, yaw, vx: 0, vy: 0, vz: 0, state: 'ground', inv: 9 });
      L.camera.find(L.s.hero);
      L.tick(TICK);
      step(TICK);
    },
    view(px, py, pz, tx, ty, tz, fov = 42) {
      const hold = (c) => {
        c.position.set(px, py, pz);
        c.fov = fov;
        c.updateProjectionMatrix();
        c.lookAt(tx, ty, tz);
      };
      film.on = px === null ? null : hold;
      step(0);
    },
    // What one picture costs here, with the biggest eaters by part.
    cost(at) {
      if (at) this.put(...at);
      step(0);
      draw(); // the first picture after a jump also draws the shadow that is kept from then on
      const info = renderer.info.render,
        shadows = renderer.shadowMap;
      shadows.autoUpdate = false;
      draw();
      const { calls, triangles } = info;
      shadows.autoUpdate = true;
      draw();
      const list = eaters()
        .slice(0, 14)
        .map(([name, [n, draws]]) => `${name} ${thousands(n)}/${draws}`);
      return `${at ?? ''}: picture ${calls} draws ${thousands(triangles)}, shadow ${info.calls - calls} draws ${thousands(info.triangles - triangles)} | ${list.join(', ')}`;
    },
    shot() {
      step(0);
      draw();
      return renderer.domElement.toDataURL('image/png');
    },
  };
}
