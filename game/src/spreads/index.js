// The whole book. What order it is bound in is written down in play/pages.js
import { PAGES } from '../play/pages.js';
import { title, cover, back, open } from './cover.js';
import { first } from './first.js';
import { act1, act2, act3, act4, act5 } from './acts.js';
import { p1 } from './p1.js';
import { p2 } from './p2.js';
import { p3 } from './p3.js';
import { p4 } from './p4.js';
import { p5 } from './p5.js';
import { p6 } from './p6.js';
import { p7 } from './p7.js';
import { p8 } from './p8.js';
import { p9 } from './p9.js';
import { p10 } from './p10.js';
import { p11 } from './p11.js';
import { p12 } from './p12.js';
import { p13 } from './p13.js';
import { p14 } from './p14.js';
import { again } from './again.js';

const ALL = { first, act1, p1, p2, p3, act2, p4, p5, p6, act3, p7, p8, p9, p10, act4, p11, p12, act5, p13, p14, again };
export const spreads = PAGES.map(id => ALL[id]);
export const scripts = { title, cover, open, back };
// what they are called in the list of pages
export const names = {
  cover: ['The cover', 'One more time'], first: ['The first page', 'Every time'], act1: ['Act I', '!'], p1: ['Page 1', 'Peekaboo'], p2: ['Page 2', 'The top of the world'], p3: ['Page 3', 'The fox on page four'], act2: ['Act II', '?'], p4: ['Page 4', 'The pier'], p5: ['Page 5', 'The bike shed'], p6: ['Page 6', 'All of them'],
  act3: ['Act III', '.'], p7: ['Page 7', 'One more push'], p8: ['Page 8', 'The bottom of the sky'], p9: ['Page 9', 'Nobody rings a bell'], p10: ['Page 10', 'Full stop'], act4: ['Act IV', ','], p11: ['Page 11', 'Read it again'], p12: ['Page 12', 'The best lie there is'], act5: ['Act V', '…'], p13: ['Page 13', 'The last one'], p14: ['Page 14', 'One more breath'],
};
