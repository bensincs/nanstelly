// Nan, and what she has to say for herself.
import { useState } from 'preact/hooks';
const SAY = {
  hello: ['Sit down, love. I’ve put the kettle on.', 'Ooh, it’s you. Budge up.', 'There’s four thousand channels and nothing on.', 'I’ve warmed the telly up for you.', 'Have you eaten?', 'Mind the remote, it’s down the side again.'],
  waiting: ['Bear with me, love…', 'Finding my glasses…', 'They’re on my head, aren’t they?', 'Just giving it a tap…', 'Kettle’s nearly boiled…'],
  empty: ['Nothing here, love. Have a biscuit.', 'Not a sausage.', 'I’ve looked everywhere. Even the airing cupboard.'],
  nofav: ['Hold OK on something you like and I’ll remember it. Probably.'],
  login: ['That’s not the right name or password, love. Have another go.'],
  expired: ['Your subscription’s run out, love. Like my library card.'],
  network: ['I can’t get through. Is the internet plugged in?'],
  server: ['The provider’s having one of its turns. Try again in a minute.'],
  play: ['This one won’t play, love. Try another.', 'It’s gone all funny. I’ve tried hitting it.'],
  address: ['That address doesn’t look right, love.'],
  search: ['Go on then, what are we looking for?', 'If it’s on, I’ll find it. Eventually.'],
  noepisodes: ['There’s no episodes in this one, love.'],
};
const THINKS = {
  film: ['Ooh, he’s in this. You know. Him.', 'I’ve seen it. She did it.', 'I fell asleep in this one. Lovely.', 'Your grandad hated it, so it must be good.', 'Bit of language in it, I expect.', 'They don’t make them like this any more.', 'Put the big light off for this one.', 'I cried. Mind you, I’d had a sherry.'],
  series: ['Just one episode, then bed.', 'I’m on the last one. Don’t ask me what happens.', 'Her from number 9 swears by it.', 'You’ll want biscuits for this.', 'I only have it on for the dog.', 'He’s no good for her. You’ll see.'],
  live: ['Leave it on, I’m watching this.', 'It’s all repeats, love.', 'Turn it up a bit.', 'I’ve got this on in the kitchen as well.', 'Is this the one with the fella?', 'Ooh, I like her cardigan.'],
};
/** Always the same opinion of the same thing. She’s not for turning. */
export const thinks = (i) => { const a = THINKS[i.kind] || THINKS.series; let n = 0; for (const c of i.kind + i.id) n = (n * 31 + c.charCodeAt(0)) % 9973; return a[n % a.length]; };
export const Face = ({ mood = 'happy' }) => <span class="face"><img src={mood + '.webp'} alt="" /></span>;
export const Says = ({ children, mood }) => <p class="says"><Face mood={mood} /><q>{children}</q></p>;
const FACE = { hello: 'happy', search: 'happy', nofav: 'happy', waiting: 'asleep', empty: 'asleep', noepisodes: 'asleep' };
export const says = (k) => { const a = SAY[k] || SAY.server; return a[Math.floor(Math.random() * a.length)]; };
export function Nan({ mood = 'hello', again, small }) {
  const [line] = useState(() => says(mood));
  return <div class={'nan' + (small ? ' small' : '')} role={mood === 'waiting' ? 'status' : undefined}>
    <img src={`${FACE[mood] || 'cross'}.webp`} alt="" /><p>{line}</p>{mood === 'waiting' && <i class="bar" />}
    {again && <button class="f btn" onClick={again}>Try again</button>}
  </div>;
}
