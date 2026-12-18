// The last minute before midnight. Each score is a hand-arranged sequence,
// with spaces delimiting packs. Let a wounded rival overlap the next pack.
import { districtOf } from '../core/math.js';
import { Fight, STEP, roster } from '../combat/fight.js';
import { equip } from '../combat/hands.js';
import { createRelay, tickRelay } from './relay.js';

export const districts = [
  ['Alarm Alley', 'The Crown stole our voices. It’s 11:59 forever. Pip, catch my last note!'],
  ['Copper Line', 'Without a whistle, the last train has been circling for days.'],
  ['Glass Gardens', 'The glass flowers only open to the sound of children laughing.'],
  ['Spindle Mill', 'Someone is pressing all the stolen voices into a single record.'],
  ['Hush Harbor', 'The ships are singing again. One of them knows the way up.'],
  ['Crown Court', 'The Crown wants the last word. Give the whole city a turn.'],
];
const key = {
  B: 'bonk', K: 'kick', M: 'mimic', W: 'wizard', S: 'saw', D: 'drill', R: 'wheel',
  A: 'bunker', V: 'vault', T: 'stepper', F: 'die', I: 'rotor', P: 'poles', C: 'pincer', L: 'walker', O: 'bomb', X: 'bruiser',
};
const songs = [
  // Introduce a single threat, then a duo before the first platform lesson.
  ['Kit', 'B K BM', 'Pip! You found my laugh. Can you find my brother’s?'],
  ['Otto', 'T M TK BM KT', 'I heard the train whistle in my sleep.'],
  ['Nell', 'W S WS KB MS WT', 'We sang so loud the mayor had to shout.'],
  ['Jo', 'R MK RT BS KM RB WTK', 'I can hear the rails humming again!'],

  ['Dot', 'D C DT BM DS KW TD MC', 'Tickets, please! I always wanted to say that.'],
  ['Cleo', 'A M AR BT AS MK DW AT', 'The train stopped at a station that wasn’t on the map.'],
  ['Nico', 'I RK MB DTR AK IM TS KR AB', 'The conductor gave his voice to the emergency brake.'],
  ['Rye', 'O TK AS DW BRM SI AD RO TWI', 'Next stop, the gardens! Mind the singing shrubs.'],

  ['Lark', 'F W FM TK FW DS KM FI WR', 'The ice sings in straight lines. Fire sings in circles.'],
  ['Ivy', 'V L VW RK SL DO AT KV WS', 'That little sprout just sang a high C.'],
  ['Rue', 'P MB ST FKW TM DP FR SO KVM', 'I taught the bees to hum in harmony.'],
  ['Poe', 'WD VR AKM PF SI OD WV MTF', 'Hear that scratch? It’s coming from under the flowers.'],

  ['Zip', 'SA DR MTK AP FO TW KR AV ID', 'The mill cut a groove for each of us.'],
  ['Patch', 'VM FT DRK WA DI FS PK OVA', 'My echo came back with somebody else’s voice.'],
  ['Gus', 'AM DC VWS FT IK PB DTM LR FS', 'That record is big enough to cover the sun.'],
  ['Wren', 'TR KF ABD MO VW RP TF ADM IK', 'A paper boat! Quick, before the ink washes off.'],

  ['Finn', 'IR AT FW DMO RW KV TP AF WDR', 'Out here you can hear the stars blinking.'],
  ['Pearl', 'AW SK DBV TF RO WI AD PSV FR', 'Pip, what does your own voice sound like?'],
  ['Echo', 'FB MV AWI TS RD FT OSK VR PD', 'I heard you ring when you caught that wave.'],
  ['Skiff', 'RV CL DFW TM RS PK AVM DI WK', 'I put the tide back in. Ride it to the tower!'],

  ['Min', 'TA MV RDK FW OS TKM DA VP IR', 'The big guy upstairs used to sing us to sleep.'],
  ['Sec', 'WF DR AKM SV FT BWR DO PAT IV', 'He wished the last song would never end.'],
  ['Tick', 'KM AT VWS BF DR TAK FP MDI VR', 'He’s scared nobody will clap when the music stops.'],
  ['Tock', 'RV FK WSA DT PI VFR BO AWK DT', 'All together now. One last round of applause!'],
  ['Midnight', 'X', ''],
];
export const route = songs.map(([name, score, line], index) => ({
  name,
  line,
  district: districtOf(index),
  packs: score.split(' ').map((pack) => [...pack].map((c) => key[c])),
}));
export const finale = route.length - 1;
export const code = (i) => (i === finale ? 'Finale' : `${1 + route[i].district}–${1 + (i % 4)}`);
export const place = (i) => districts[route[i].district][0];
export function validStop(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= finale ? n : 0;
}

// One continuous combat loop per stop, with the same entry rules and
// collision model as Arcade. Clear a stop by returning the bell's call.
export class Song extends Fight {
  constructor(emit, stop = 0, pack = 0) {
    super(emit, '', validStop(stop), pack);
  }

  chapter(index, pack) {
    this.index = index;
    this.stop = route[index];
    this.voices = index;
    this.district = this.stop.district;
    this.title = `${code(index)}  /  ${index === finale ? 'Last laugh' : place(index)}`;
    this.beginPack(pack);
  }

  beginPack(number) {
    this.pack = number;
    this.pending = this.stop.packs[number].slice();
    this.chapterStart = this.time;
    this.arrivalAt = this.time;
    const shown = this.pending[0];
    this.tip = roster[shown][6];
    if (shown === 'vault') this.tip = 'Release Shoot. Catch two blasts in a row to bank a Duet.';
    if (this.index === 0) {
      this.tip = [
        'Hold V to fire. Your hands come back on their own.',
        'Tap X at impact. Hold V to send both hands back.',
        'Aim follows the closest bully. Move + X to dash and parry.',
      ][number];
    }
    this.notice = this.time + (this.index === 0 ? 3.8 : 2.45);
  }

  schedule() {
    this.foes = this.foes.filter((a) => a.hp || a.p < 1);
    const live = this.foes.filter((a) => a.hp);
    const more = this.pack < this.stop.packs.length - 1;
    if (!this.pending.length && more) {
      const carry = live.length === 1 && live[0].phase !== 'enter'
        && (live[0].hp <= live[0].max * 0.36 || this.time - this.chapterStart >= 16);
      if (!live.length || (carry && this.time >= this.arrivalAt)) this.beginPack(this.pack + 1);
    }
    if (this.pending.length) {
      const free = !this.foes.some((a) => a.kind === this.pending[0]);
      if (free && live.length < 3 && (this.time >= this.arrivalAt || !live.length)) this.sendNext();
      return;
    }
    if (more || this.foes.length) return;
    if (this.index === finale) {
      this.healthBonus = this.hero.hp * 250;
      this.score += this.healthBonus;
      this.status = 'win';
      this.event('win', this.hero);
      return;
    }
    this.relay = createRelay(this.index);
    this.tip = this.relay.tip;
    this.rings.length = 0;
    this.gate = null;
    this.targetFoe = null;
    this.chain = 0;
    const h = this.hero;
    Object.assign(h, this.relay.spawn, {
      y: 0, jump: 0, vx: 0, vz: 0, dash: 0, parry: 0, phase: 'idle', mode: '',
      p: 0, duration: 1, move: 0, glide: false, queuedGuard: null, launch: null,
      guardAt: -Infinity, catchAt: -Infinity, counter: 0, riposte: 0, chord: 0,
      flash: 0, inv: 0, fist: 0, yaw: 0,
    });
    this.hands = equip(h);
    h.hands = this.hands;
    this.event('clear', h);
  }

  step(input, dt = STEP) {
    if (!this.relay) return super.step(input, dt);
    if (this.status !== 'live') return;
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    this.time += dt;
    this.player({ ...input, hit: false }, dt);
    tickRelay(this, dt);
    this.tip = this.relay.tip;
    if (this.relay.done) {
      this.status = 'win';
      this.score += this.hero.hp * 250 + 1000;
    }
  }
}
