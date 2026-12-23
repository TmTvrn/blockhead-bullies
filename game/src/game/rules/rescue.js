const { max } = Math;

// Off the rails: enough friends open the way to whoever has the key, and after
// him the place is theirs. Whoever wants everybody home may keep looking.
export class Rescue {
  constructor(stage, { need, places = [], last }) {
    Object.assign(this, { stage, need, places, last, open: false, told: false, beaten: false, all: false, cheer: 0 });
    stage.won ||= {};
    stage.won.rescue = false;
  }

  tick(dt) {
    const { stage } = this;
    if (this.cheer > 0) {
      // Nobody cheers under a crane that is still coming down.
      if (stage.foes.some((f) => f.boss && !f.dead)) this.cheer = max(this.cheer, 0.6);
      else if ((this.cheer -= dt) <= 0) this.party();
      return;
    }
    if (stage.status !== 'live') return;
    if (this.beaten && !this.all && stage.freed === stage.hums.total) this.finish(2.2);
    if (this.open || this.told || stage.freed < this.need) return;
    this.told = true;
    // The last one gets his moment first, then everybody looks north.
    stage.later(1.6, () => {
      const h = stage.hero;
      stage.emit({ type: 'gateOpen', x: h.x, y: h.y, z: h.z, power: this.need, moment: stage.course.reveal });
      stage.later(0.5, () => this.unlock());
    });
  }

  unlock() {
    this.open = this.stage.won.rescue = true;
  }

  event(e) {
    if (e.type !== 'ko' && e.type !== 'bossKO' || e.kind !== this.last || this.stage.status !== 'live') return;
    this.beaten = true;
    // A machine goes down in pieces and never says who it was.
    const boss = this.stage.foes.find((f) => f.kind === e.kind && f.place !== undefined);
    if (boss) this.stage.beaten?.add(boss.place);
    this.finish(1.4);
  }

  finish(wait) {
    this.stage.status = 'won';
    this.cheer = wait;
  }

  party() {
    const { stage } = this;
    const { ring } = stage.course;
    this.all = stage.freed === stage.hums.total;
    if (ring && stage.near(ring, ring.r + 5)) stage.hums.gatherRound(ring);
    stage.bow();
    stage.emit({ type: 'win', x: stage.hero.x, y: stage.hero.y, z: stage.hero.z, moment: stage.course.cheer });
    stage.later(5.2, () => {
      stage.status = 'win';
    });
  }

  save() {
    return { open: this.open || this.told, beaten: this.beaten, all: this.all };
  }

  load(k) {
    this.told = !!k?.open;
    this.beaten = !!k?.beaten;
    this.all = !!k?.all;
    if (this.told) this.unlock();
  }

  view() {
    const { stage, need, open, places } = this;
    const i = stage.camera.zone;
    const here = places[i];
    const mine = here ? stage.hums.list.filter((h) => h.data.place === i) : [];
    return {
      kind: 'rescue', need, freed: stage.freed, total: stage.hums.total, open, beaten: this.beaten,
      place: here || '', here: mine.length, home: mine.filter((h) => h.free).length,
    };
  }
}
