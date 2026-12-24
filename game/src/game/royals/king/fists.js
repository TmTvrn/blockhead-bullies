// Round three. He tears his fists off, they hunt on their own and he conducts.
import { mix, wrapAngle } from '../../../core/math.js';
import { pickUp } from '../../hero/carry.js';

const { sin, cos, atan2, hypot, min, max } = Math;
const AIM = { time: 0.8, lock: 0.55 };
const DASH = { speed: 17, far: 13 };
const VOLLEY = 4;
// Left first. The right one he has to bite off.
const TORN = [0.7, 0.89];

export const loose = {
  begin(king) {
    king.mode = 'loose';
    king.go('loose', 5.2);
    king.volley = 0;
  },
};

export const looseStates = {
  rip(king, s, dt, h) {
    king.turn(king.toward(h), 3, dt);
    king.fists.forEach((f, i) => {
      if (!f.on && king.p >= TORN[i]) f.tear(s);
    });
    if (king.p >= 1) king.go('walk', 0.5);
  },
  loose(king, s, dt, h) {
    king.turn(king.toward(h), 3, dt);
    if (king.volley < VOLLEY && king.age > 0.35 + king.volley * 1.12) king.fists[king.volley++ % 2].send(s);
    if (king.p >= 1 && !king.hunting) king.go('recover', 1.3);
  },
};

// One of the two: at home beside him, aiming, dashing, on his way back, or
// held by Pip, who may throw it.
export class Fist {
  constructor(king, side) {
    this.king = king;
    this.side = side;
    this.on = false;
    this.r = 0.8;
    this.x = this.y = this.z = this.yaw = 0;
    this.go('home');
  }

  go(phase) {
    this.phase = phase;
    this.age = 0;
  }

  get hunting() {
    return this.on && this.phase !== 'home' && this.phase !== 'held';
  }

  tear(s) {
    this.on = true;
    this.king.extra.fists[this.king.fists.indexOf(this)] = false;
    this.hover(1);
    s.emit({ type: 'fistOff', x: this.x, y: this.y, z: this.z });
  }

  send(s) {
    if (this.phase !== 'home' || !this.on) return;
    this.go('aim');
    s.emit({ type: 'fistOut', x: this.x, y: this.y, z: this.z });
  }

  recall() {
    this.go('back');
  }

  tick(s, dt) {
    this.age += dt;
    this[this.phase]?.(s, dt);
  }

  // Towards its place beside him, `k` of the way.
  hover(k) {
    const { king, side } = this;
    const s = sin(king.yaw);
    const c = cos(king.yaw);
    this.x = mix(this.x, king.x + c * side * 2.2 + s * 0.6, k);
    this.y = mix(this.y, king.y + 1.9 + 0.2 * sin(king.age * 2.2 + side), k);
    this.z = mix(this.z, king.z - s * side * 2.2 + c * 0.6, k);
    this.yaw = king.yaw;
  }

  home(s, dt) {
    this.hover(min(1, dt * 9));
  }

  aim(s, dt) {
    const h = s.hero;
    if (this.age < AIM.lock) this.yaw += wrapAngle(atan2(h.x - this.x, h.z - this.z) - this.yaw) * min(1, dt * 12);
    this.y = mix(this.y, this.king.home.y + 1.05, min(1, dt * 7));
    this.x -= sin(this.yaw) * dt * 0.9;
    this.z -= cos(this.yaw) * dt * 0.9;
    if (this.age <= AIM.time) return;
    this.go('dash');
    this.went = 0;
    s.emit({ type: 'strike', kind: 'fist', x: this.x, y: this.y, z: this.z, yaw: this.yaw });
  }

  dash(s, dt) {
    const h = s.hero;
    const v = DASH.speed * dt;
    this.x += sin(this.yaw) * v;
    this.z += cos(this.yaw) * v;
    this.went += v;
    if (hypot(this.x - h.x, this.z - h.z) < 1.1 && h.y < this.y + 0.7 && h.y > this.y - 1.9) {
      const r = s.blow(this.king, { push: 10, at: this, silent: true });
      if (r === 'caught') {
        this.phase = 'held';
        pickUp(s, { kind: 'fist', foe: this, wide: 0.62 }, this);
        return;
      }
      if (r === 'hurt') this.recall();
    }
    if (this.went > DASH.far) this.recall();
  }

  back(s, dt) {
    this.hover(min(1, dt * (1.5 + this.age * 6)));
    if (this.age <= 0.9) return;
    this.phase = 'home';
    s.emit({ type: 'fistBack', x: this.x, y: this.y, z: this.z });
  }

  mark(m, h) {
    const aim = this.phase === 'aim';
    if (!this.on || !(aim || (h && this.phase === 'dash'))) return;
    const along = h && (h.x - this.x) * sin(this.yaw) + (h.z - this.z) * cos(this.yaw);
    if (!aim && along < 0) return;
    const left = h && (aim ? AIM.time - this.age : 0) + min(DASH.far, max(0, along - 1.1)) / DASH.speed;
    const far = aim ? DASH.far : DASH.far - this.went;
    m.lane(this.x, this.king.home.y, this.z, this.yaw, far, 1.6, { p: aim ? min(1, this.age / AIM.time) : 1, locked: !aim || this.age > AIM.lock, left });
  }
}
