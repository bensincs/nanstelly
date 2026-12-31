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
  noepisodes: ['There’s no episodes in this one, love.'],
};
const FACE = { hello: 'happy', nofav: 'happy', waiting: 'asleep', empty: 'asleep', noepisodes: 'asleep' };
export const says = (k) => { const a = SAY[k] || SAY.server; return a[Math.floor(Math.random() * a.length)]; };
export function Nan({ mood = 'hello', again, small }) {
  const [line] = useState(() => says(mood));
  return <div class={'nan' + (small ? ' small' : '')} role={mood === 'waiting' ? 'status' : undefined}>
    <img src={`${FACE[mood] || 'cross'}.webp`} alt="" /><p>{line}</p>{mood === 'waiting' && <i class="bar" />}
    {again && <button class="f btn" onClick={again}>Try again</button>}
  </div>;
}
