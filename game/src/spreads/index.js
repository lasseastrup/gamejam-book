// The whole book in order.
import { title, cover, back } from './cover.js';
import { act1, act2, act3, act4, act5 } from './acts.js';
import { p1 } from './p1.js';

const todo = hour => ({ hour, build: () => ({}), play: st => st.wait(0.5) });
export const spreads = [act1, p1, todo(10.5), todo(20.6), act2, todo(14), todo(16), todo(26), act3, todo(27.5), todo(10), todo(11), todo(17), act4, todo(16.5), todo(17.5), act5, todo(21), todo(22)];
export const scripts = { title, cover, back };
export const names = [['The cover', 'One more time'], ['Act I', '!'], ['Page 1', 'Peekaboo'], ['Page 2', 'The top of the world'], ['Page 3', 'The fox on page four'], ['Act II', '?'], ['Page 4', 'The pier'], ['Page 5', 'The bike shed'], ['Page 6', 'All of them'], ['Act III', '.'], ['Page 7', 'One more push'], ['Page 8', 'The bottom of the sky'], ['Page 9', 'Nobody rings a bell'], ['Page 10', 'Full stop'], ['Act IV', ','], ['Page 11', 'Read it again'], ['Page 12', 'The best lie there is'], ['Act V', '…'], ['Page 13', 'The last one'], ['Page 14', 'One more breath']];
