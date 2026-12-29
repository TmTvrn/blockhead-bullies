// What he is made of and where he stands, in numbers.
import * as T from 'three';
import { PI } from '../../../../game/src/actors/kit/curves.js';
import { LONG } from './band.js';
import { ROD, SLEEVE } from './model.js';

export const TAU = 2 * PI,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z)),
  QY = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'));

// He stands this much higher than he is drawn, so that one sees his legs. Longest leg. `far`: from the length outside as the poses say it to steel that is out: a fat roll is always left at the end.
export const LIFT = 0.2,
  REACH = SLEEVE + ROD - 0.1,
  far = (x) =>
    x < 3.8
      ? 7.0 + (x - 3.8) * 0.9
      : x < 7.1
        ? 7.0 + (x - 3.8) * 0.68
        : 9.24 + ((x - 7.1) * (LONG - 9.24)) / (LONG - 7.1),
  STEP = 1.05,
  SPEED = 2.7,
  OUT = 3.8, // at rest: so much of the ribbon is out, so much of that lies unrolled
  IN = 0.62;

// Where his boots stand when he sags, and at rest.
export const WIDE = { x: 0.36, w: 0.55 },
  HOME = { x: -0.1, w: -0.1 };

// The cart: where it is stuck, how far its end is from its middle, how far he pushes it.
export const MUD = 5.86,
  TOUCH = 1.34,
  PUSH = 1.0;
// He stands back and turned, so that ribbon and cart lie across the picture.
export const PLACE = { away: -2.4, aside: -0.42 };
