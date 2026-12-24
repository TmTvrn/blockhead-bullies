// Where the black paint, the seams and the worn places of his race car lie. They were read off the picture,
// so they are drawn as seen from its eye and thrown onto the body from there: black in red, seams in green, wear in blue.
import * as T from 'three';
import { SHOT } from './place.js';

export const STAND = { at: [-0.113, 0.181, -7.0], rot: [-0.127, 0.481, -0.237] }; // of the car, in the picture
const K = 2.3, // the marks are in an enlarged crop: its corner, its scale
  X0 = 480, Y0 = 640, W = 670, H = 350;
const line = (c, l, close) => {
  // A smooth line through the points.
  const n = l.length;
  c.beginPath();
  c.moveTo(...l[0]);
  for (let i = 0; i < n - 1; i++) {
    const a = l[max0(i - 1)], b = l[i], d = l[i + 1], e = l[Math.min(n - 1, i + 2)];
    c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
  }
  if (close) c.closePath();
};
const max0 = (v) => Math.max(0, v);
const BLACK = [
    // before the windshield
    [[500, 165], [525, 205], [585, 224], [630, 246], [652, 258], [690, 246], [740, 230], [800, 218], [860, 212], [905, 212], [950, 222], [1000, 224], [1060, 250], [1040, 190], [860, 150], [600, 150]],
    // the stripe over the hood
    [[912, 221], [950, 243], [985, 270], [1022, 305], [1053, 345], [1082, 392], [1112, 452], [1160, 459], [1210, 463], [1196, 424], [1172, 380], [1138, 332], [1100, 290], [1062, 257], [1020, 230], [1000, 214]],
    // set into the right fender
    [[1146, 265], [1172, 263], [1210, 264], [1255, 273], [1300, 292], [1332, 313], [1300, 315], [1262, 320], [1240, 322], [1218, 306], [1190, 288]],
    // between the seat and the rear fender
    [[290, 62], [330, 50], [392, 48], [362, 72], [345, 98], [340, 131], [318, 128], [303, 100]],
    // the sill
    [[203, 342], [260, 380], [322, 420], [330, 500], [262, 458], [203, 392]],
  ],
  SEAMS = [
    [3.6, [[312, 130], [275, 165], [250, 195], [231, 225], [216, 275], [205, 341]]],
    [2.4, [[290, 172], [268, 215], [250, 265], [236, 325]]],
    [3.2, [[203, 341], [262, 380], [320, 418]]],
    [2.6, [[372, 238], [350, 290], [330, 350], [318, 418]]],
    [2.2, [[318, 131], [400, 152], [470, 178], [528, 206]]],
  ],
  // soft folds between the hood and the fenders
  FOLDS = [[[655, 262], [742, 292], [810, 335], [862, 392], [893, 452]], [[1085, 262], [1180, 290], [1262, 345], [1318, 420], [1338, 500]]],
  WEAR = [
    [16, 0.95, [[528, 272], [552, 318], [570, 360], [578, 400], [580, 440], [585, 478]]],
    [15, 0.9, [[586, 520], [600, 562], [612, 588]]],
    [20, 0.95, [[660, 652], [700, 658], [735, 672], [770, 690]]],
    [7, 0.7, [[70, 150], [110, 92], [150, 90], [176, 130], [186, 190], [190, 240], [216, 248]]],
    [6, 0.62, [[330, 400], [350, 318], [390, 265], [440, 250], [490, 262], [530, 290]]],
    [6, 0.75, [[1112, 452], [1210, 463]]], [16, 0.9, [[1128, 436], [1140, 428]]],
    [5, 0.6, [[912, 221], [985, 270], [1053, 345], [1112, 452]]],
    [6, 0.8, [[650, 258], [740, 230], [860, 212]]],
    [5, 0.7, [[1262, 320], [1332, 313]]], [8, 0.8, [[700, 398], [745, 382], [790, 372]]],
    [7, 0.8, [[236, 332], [240, 322]]], [7, 0.8, [[302, 398], [308, 378]]], [5, 0.7, [[208, 342], [320, 419]]],
    [6, 0.7, [[640, 150], [560, 190]]], [6, 0.65, [[1330, 700], [1400, 680], [1440, 620]]],
  ];
export function marks() {
  if (typeof document === 'undefined') return new T.Texture();
  const s = 2.6, el = document.createElement('canvas');
  el.width = W * s;
  el.height = H * s;
  const c = el.getContext('2d');
  c.fillStyle = '#000';
  c.fillRect(0, 0, el.width, el.height);
  c.setTransform(s / K, 0, 0, s / K, 10 * s, 0);
  c.globalCompositeOperation = 'lighter';
  c.lineCap = c.lineJoin = 'round';
  c.fillStyle = '#f00';
  for (const l of BLACK) {
    c.beginPath();
    line(c, [...l, l[0]], true);
    c.fill();
  }
  for (const [w, l] of SEAMS) {
    line(c, l);
    c.strokeStyle = '#0f0';
    c.lineWidth = w;
    c.stroke();
  }
  for (const l of FOLDS) for (const w of [34, 26, 18, 10, 5]) {
    line(c, l);
    c.strokeStyle = 'rgba(0,255,0,.055)';
    c.lineWidth = w;
    c.stroke();
  }
  for (const [w, a, l] of WEAR) for (const k of [2, 1.5, 1.1, 0.7]) {
    line(c, l);
    c.strokeStyle = `rgba(0,0,255,${a / 4})`;
    c.lineWidth = w * k;
    c.stroke();
  }
  const t = new T.CanvasTexture(el);
  t.anisotropy = 4;
  return t;
}
// From a point of the body to its place on that drawing.
export function marksHead() {
  const m = new T.Matrix4().compose(new T.Vector3(...STAND.at), new T.Quaternion().setFromEuler(new T.Euler(...STAND.rot, 'YXZ')), new T.Vector3(1, 1, 1)),
    view = new T.Matrix4().makeRotationX(-SHOT.pitch).setPosition(0, SHOT.eye, 0).invert().multiply(m),
    eye = new T.Vector3(0, SHOT.eye, 0).applyMatrix4(m.clone().invert()),
    f = (v) => v.toFixed(5);
  return `uniform sampler2D uMarks;
  vec3 marksAt(vec3 p,vec3 n){
    // The other flank has the same.
    if(p.x>1.0&&p.z<.9){p.x=-p.x;n.x=-n.x;}
    float to=smoothstep(.02,.12,dot(n,normalize(vec3(${eye.toArray().map(f)})-p)));
    vec4 q=mat4(${view.elements.map(f)})*vec4(p,1.);
    vec2 s=vec2(${f(SHOT.w / 2)},${f(SHOT.h / 2)})+vec2(q.x,-q.y)/-q.z*${f(SHOT.f)};
    vec2 u=(s-vec2(${f(X0)},${f(Y0)}))/vec2(${f(W)},${f(H)});
    if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(0.);
    return texture2D(uMarks,vec2(u.x,1.-u.y)).rgb*to;}
`;
}
