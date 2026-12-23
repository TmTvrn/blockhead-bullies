// A bomb goes off, it does not go down. It counts if Pip gave it back.
export class Given {
  tick({ carry }) {
    if (carry?.kind === 'bomb') this.foe = carry.foe;
  }

  back(e) {
    if (e.type !== 'boom' || !this.foe?.dead) return false;
    this.foe = null;
    return true;
  }
}
