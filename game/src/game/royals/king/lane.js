// The spring glove. Straight down a painted lane, and then slowly home again,
// which is when to hit him.
import { ease } from '../../../core/math.js';

const { sin, cos, asin, hypot, min, max } = Math;
const REACH = 9.4;
const JAB = 0.19;
const WARN = 1.05;
// The pair's second warning. The first has already said what is coming.
const SECOND = 0.75;
// The lane locks this long before the glove goes, in every round: enough to see
// it turn red, then run. He turns fast enough to be on Pip by then.
const LOCK = 0.53;
const TURN = 9;
// The glove flies this far to one side of his nose, where the model holds it.
const SIDE = 1.365;
// He never turns further off Pip than asin of this, however close Pip is.
const MOST = 0.7;

export const lane = {
  // Left and right take turns.
  begin(king, s, quick) {
    king.extra.side *= -1;
    king.swings = 1;
    king.tell(s, WARN / quick, 'lane');
  },
  wind(king, s, dt, h) {
    if (!settled(king)) king.turn(aim(king, h), TURN, dt);
    else if (!king.locked) {
      king.locked = true;
      s.emit({ type: 'lock', kind: 'king', x: king.x, y: king.y, z: king.z });
    }
    if (king.p < 1) return;
    king.locked = false;
    king.go('punch', 0.72);
    king.extra.reach = 0;
    king.struck = false;
    s.emit({ type: 'strike', kind: 'king', x: king.x, y: king.y, z: king.z, yaw: king.yaw });
  },
  mark(king, m, h) {
    const wind = king.phase === 'wind';
    const g = glove(king, 0.2);
    let left;
    if (h) {
      const along = (h.x - king.x) * sin(king.yaw) + (h.z - king.z) * cos(king.yaw);
      left = (wind ? king.time - king.age : -king.age) + out(along - 1.1);
    }
    if (wind || left > -0.06) m.lane(g.x, king.y, g.z, king.yaw, REACH + 0.7, 1.9, { p: wind ? king.p : 1, locked: !wind || settled(king), left });
  },
};

// Both of them, one after the other.
export const pair = {
  begin(king, s, quick) {
    king.extra.side = -1;
    king.swings = 2;
    king.tell(s, WARN / quick, 'lane');
  },
};

export const laneStates = {
  punch(king, s, dt, h) {
    const before = king.extra.reach;
    // Out like a jack-in-the-box, a long wobble, then slowly home.
    king.extra.reach = REACH * ease(king.age / JAB);
    if (!king.struck && king.age < 0.24 && reaches(king, h, before)) {
      king.struck = true;
      if (s.blow(king, { push: 11, at: { ...spot } }) === 'caught') return;
    }
    if (king.p < 1) return;
    king.swings--;
    if (king.swings > 0) {
      king.extra.side *= -1;
      king.extra.reach = 0;
      king.tell(s, SECOND, 'lane');
    } else king.go('reel', king.round === 1 ? 1.7 : 1.4);
  },
  // Reeling the spring back in. This is the opening.
  reel(king) {
    king.extra.reach = REACH * (1 - ease((king.p - 0.35) / 0.65));
    if (king.p < 1) return;
    king.extra.reach = 0;
    king.go('walk', 0.45);
  },
};

// How long the glove takes to get `far` metres out: the ease, run backwards.
const out = (far) => JAB * (0.5 - sin(asin(1 - 2 * min(1, max(0, far / REACH))) / 3));

const settled = (king) => king.time - king.age <= LOCK;

// Which way to face so that the glove, not his nose, goes through Pip.
function aim(king, h) {
  return king.toward(h) - asin(king.extra.side * min(MOST, SIDE / (king.gap(h) || 1)));
}

// Where the glove is right now: down the lane, a little to one side.
const spot = { x: 0, y: 0, z: 0 };
function glove(king, reach) {
  const s = sin(king.yaw);
  const c = cos(king.yaw);
  const side = king.extra.side * SIDE;
  spot.x = king.x + c * side + s * reach;
  spot.y = king.y + 1.235;
  spot.z = king.z - s * side + c * reach;
  return spot;
}

// Everything it went past since the last tick. Leaves `spot` where it hit.
function reaches(king, h, from) {
  if (h.y >= king.y + 1.95) return false;
  for (let r = from; r <= king.extra.reach + 0.01; r += 0.5) {
    glove(king, r);
    if (hypot(spot.x - h.x, spot.z - h.z) < 1.18) return true;
  }
  return false;
}
