// Imposter: rules only, nothing about the screen.
const Imposter = {
  MIN: 3,
  MAX: 20,

  random() {
    return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
  },

  // Each player has `gap`: rounds since they were last the imposter.
  // A longer gap means a better chance. The previous imposter keeps a small
  // chance, otherwise everybody would know that player is safe next round.
  pickImposter(players) {
    const weights = players.map(p => p.gap + 0.5);
    let r = this.random() * weights.reduce((a, b) => a + b, 0);
    let pick = weights.findIndex(w => (r -= w) < 0);
    if (pick < 0) pick = players.length - 1;
    players.forEach((p, i) => { p.gap = i === pick ? 0 : p.gap + 1; });
    return pick;
  },

  // No word comes twice until every word in the chosen categories is used.
  pickWord(categories, used) {
    const all = categories.flatMap(c => WORDS[c]);
    let left = all.filter(w => !used.includes(w));
    if (!left.length) {
      const last = used[used.length - 1];
      for (let i = used.length - 1; i >= 0; i--) if (all.includes(used[i])) used.splice(i, 1);
      left = all.filter(w => w !== last);
    }
    const word = left[Math.floor(this.random() * left.length)];
    used.push(word);
    return word;
  }
};
