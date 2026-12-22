// The pages in the order they are bound. Whatever belongs to a page (its music, its air, its fox, the things on the table)
// goes by its name, never by a number, so that a page can be bound in between without anything else noticing.
export const PAGES = ['first', 'act1', 'p1', 'p2', 'p3', 'act2', 'p4', 'p5', 'p6', 'act3', 'p7', 'p8', 'p9', 'p10', 'act4', 'p11', 'p12', 'act5', 'p13', 'p14', 'again'];
export const nr = id => PAGES.indexOf(id);
// what was written down before the pages had names, when the book began with act one
export const named = k => typeof k === 'number' ? PAGES[k + 1] : k;
