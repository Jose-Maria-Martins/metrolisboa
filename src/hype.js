// How many times people said they like the project: one number for everyone, and one each a day.
// The page remembers who already did. Here an address can only add so many a day (people share one at school or on mobile data), and
// that is kept in memory and never written: only the number is stored.
export const PER_IP = 60;

export class Hype {
  day = ''; from = new Map(); reading = null;
  constructor(storage) { this.storage = storage; }

  // read once, and shared by whoever asks meanwhile: two at the same time would lose one
  load() { return this.reading ??= this.storage.get('hype').then(n => { this.n = n ?? 0; }, e => { this.reading = null; throw e; }); }

  async count() { await this.load(); return this.n; }

  // the new number, or null when this address gave too many today
  async add(ip, date) {
    await this.load();
    if (date !== this.day) { this.day = date; this.from.clear(); }
    const had = this.from.get(ip) ?? 0;
    if (had >= PER_IP) return null;
    this.from.set(ip, had + 1);
    const n = ++this.n;
    await this.storage.put('hype', n);
    return n;
  }
}
