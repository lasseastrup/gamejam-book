// The whole book in order.
import { title, cover, back, open } from './cover.js';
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

export const spreads = [act1, p1, p2, p3, act2, p4, p5, p6, act3, p7, p8, p9, p10, act4, p11, p12, act5, p13, p14, again];
export const scripts = { title, cover, open, back };
export const names = [['The cover', 'One more time'], ['Act I', '!'], ['Page 1', 'Peekaboo'], ['Page 2', 'The top of the world'], ['Page 3', 'The fox on page four'], ['Act II', '?'], ['Page 4', 'The pier'], ['Page 5', 'The bike shed'], ['Page 6', 'All of them'], ['Act III', '.'], ['Page 7', 'One more push'], ['Page 8', 'The bottom of the sky'], ['Page 9', 'Nobody rings a bell'], ['Page 10', 'Full stop'], ['Act IV', ','], ['Page 11', 'Read it again'], ['Page 12', 'The best lie there is'], ['Act V', '…'], ['Page 13', 'The last one'], ['Page 14', 'One more breath']];
