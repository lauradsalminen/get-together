// How Many of Us: New Year's Eve cards. Each line continues "How many of us ... in 2026?"
// Add a card: add a line.
const HOW_MANY_CARDS = `
cried at work
texted an ex
ghosted someone
got ghosted
went on a truly terrible date
kissed someone new
fell in love
had a crush on someone we shouldn't have
downloaded a dating app and deleted it the same week
stalked someone online and accidentally liked an old photo
sent a message to the wrong person
sent a screenshot to the person in the screenshot
lied to get out of plans
left a party without saying goodbye
pretended to know someone's name
laughed at a joke we didn't understand
walked into a glass door
fell over in public
waved at someone who wasn't waving at us
got locked out of our own home
missed a flight, train or bus that mattered
slept through an important alarm
fell asleep on public transport and missed our stop
lost a phone
cracked a phone screen
forgot a birthday we really should have remembered
broke something and never told the owner
broke a New Year's resolution before February
paid for a gym membership and barely went
bought something at 2 am and regretted it
bought clothes that still have the tags on
spent an embarrassing amount on takeaway
ate cereal or toast for dinner more than ten times
ate a whole pizza alone
burned food so badly it went straight in the bin
set off a smoke alarm
killed a houseplant
cut our own hair
regretted a haircut
wore the same outfit three days in a row
went a whole day without leaving bed
called in sick when we weren't sick
joined a video call from bed
thought about quitting our job
moved to a new home
visited a country for the first time
swam in the sea
got a tattoo or piercing
sang karaoke
danced on a table
got kicked out of somewhere
stayed up until sunrise
said "I'm never drinking again"
drank wine on a Monday
had a hangover that lasted two days
cried because of a film or series
watched a whole series in one weekend
finished a whole book
started a hobby and quit it within a month
learned to cook something new
asked an AI for love advice
argued with a stranger online
googled our own name
googled a symptom and thought we were dying
talked to a pet or a plant like a person
sang loudly in the car and got caught
saw a celebrity in real life
got a parking ticket or a fine
met someone in this room for the first time
made up with someone after a fight
did something that scared us
kept a secret that we still haven't told anyone
said "I love you" first
got a new job
got fired or laid off
quit a job
got a promotion or a raise
asked for a raise and didn't get it
had a job interview that went horribly
started studying something new
graduated
started a business or a side hustle
travelled abroad
travelled to the United States
travelled to Asia
travelled to Spain, Italy or Greece
visited more than five countries
travelled somewhere completely alone
went on a trip with someone we were dating
never left the country
flew more than ten times
lost a suitcase
spent a night at a summer cottage
went skiing or snowboarding
swam in ice-cold water
went to a festival
went to more than three concerts
went to a wedding
celebrated Midsummer until the morning
started a new relationship
broke up with someone
got back together with an ex
moved in with a partner
moved back in with our parents
met a partner's parents for the first time
got engaged or married
went on more than five first dates
stayed single the whole year
made a new close friend
lost touch with a good friend
got a pet
bought a car or a home
bought a new phone
changed our hair completely
ran a race
broke a bone or needed stitches
spent a night in hospital
quit smoking, vaping or snus
did a whole month without alcohol
went to the gym every single week
learned a new language, or at least tried
got a driving licence
saved more money than last year
ended the year with less money than we started
watched the Winter Olympics
watched the World Cup final
watched Eurovision live
kept a New Year's resolution all year
completely forgot what our resolution was
turned a round number, like 20, 30 or 40
had a better year than last year
`.trim().split('\n');

const HowMany = {
  KEY: 'gettogether-howmany',
  // shown: cards in the order they came up; pos: the one on screen now
  s: { phase: 'intro', shown: [], pos: -1 },
  at: 0,

  load() {
    try { Object.assign(this.s, JSON.parse(localStorage.getItem(this.KEY)) || {}); } catch {}
    if (this.s.phase === 'play' && !this.s.shown[this.s.pos]) this.s.phase = 'intro';
  },
  save() { try { localStorage.setItem(this.KEY, JSON.stringify(this.s)); } catch {} },

  // The game still asks about the old year after midnight.
  year(now = new Date()) { return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear(); },

  next() {
    const s = this.s;
    if (s.pos < s.shown.length - 1) { s.pos++; return; }
    let left = HOW_MANY_CARDS.filter(c => !s.shown.includes(c));
    if (!left.length) {
      const last = s.shown[s.pos];
      s.shown = []; s.pos = -1;
      left = HOW_MANY_CARDS.filter(c => c !== last);
    }
    s.shown.push(left[Math.floor(Math.random() * left.length)]);
    s.pos++;
  },

  do(what) {
    if (Date.now() - this.at < 400) return false; // ignore double taps
    if (what === 'start') { if (!this.s.shown[this.s.pos]) this.next(); this.s.phase = 'play'; }
    if (what === 'next') this.next();
    if (what === 'back' && this.s.pos > 0) this.s.pos--;
    if (what === 'rules') this.s.phase = 'intro';
    this.at = Date.now();
    this.save();
    return true;
  },

  html(top, esc) {
    const s = this.s;
    if (s.phase === 'intro') return `${top()}<main class="setup band"><h1 tabindex="-1">How Many of Us</h1>
      <p>A New Year’s Eve game about what we all really did in ${this.year()}. Leave the phone in the middle of the table.</p>
      <ol class="rules"><li><b>Read the card out loud.</b> Anyone can do it.</li>
      <li><b>Count to three and guess.</b> Everyone shows a number on their fingers: how many people here did it?</li>
      <li><b>Tell the truth.</b> If you did it, raise your glass.</li>
      <li><b>Wrong guess? Take a sip.</b> If you got it exactly right, pick someone else to sip.</li></ol>
      <p>The stories are the best part, so take your time before the next card.</p>
      <div class="go"><button class="btn" data-hm="start">${s.shown.length ? 'Continue' : 'Start'}</button></div></main>`;
    const color = ['coral', 'lilac', 'teal', 'pink'][s.pos % 4];
    return `${top('<button class="link" data-hm="rules">Rules</button>')}<main class="ask band">
      <button class="prompt" data-hm="next" style="--tile:var(--${color})"><span>How many of us</span>
      <h1 tabindex="-1">${esc(s.shown[s.pos])}</h1><span>in ${this.year()}?</span></button>
      <p>Guess on three, then raise your glass if you did it.</p>
      <div class="pair"><button class="btn alt" data-hm="back" ${s.pos ? '' : 'disabled'}>Back</button>
      <button class="btn" data-hm="next">Next card</button></div></main>`;
  }
};
