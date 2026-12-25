// An example to try things on, with the usual mistakes in it: words that run into the next line, rows that are too long, lines nobody can read in time.
import { cue } from './logic.js';
export const example = () => [
  cue(1200, 4000, 'Good morning,\nand welcome to our bakery.'), cue(4300, 6900, 'We open every day at six o’clock.'), cue(6700, 10200, 'The first bread is ready before most people in this street wake up in the morning.'), cue(10600, 10900, 'Yes, really.'), cue(11500, 14800, '[sound of an oven door]'),
  cue(15000, 18600, 'Flour, water, salt and time.\nThat is all you need.'), cue(19000, 22400, 'ADA: My grandmother started\nthis shop with one oven.'), cue(22600, 25800, '- And today?\n- We are eleven people.'), cue(26000, 27200, 'You have to wait for the dough, and you have to use your hands.'), cue(30000, 33000, '<i>Come and visit us!</i>'),
];
