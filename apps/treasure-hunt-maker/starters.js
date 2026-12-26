// Ready-made hunts. Steps: [kind, clue, more].
export const HUNTS = [
  { k: 'x_home', cost: 2, intro: 'A treasure is hidden in this house. Every clue leads to a place. There you find a card with a code. Good luck!', ending: 'You found the treasure. Share it fairly!', steps: [
    ['card', 'It is always winter inside me, and a light goes on when you open my door.', { place: 'Fridge', hints: ['Milk and vegetables live here.', 'Look in the kitchen, at the fridge.'] }],
    ['card', 'We always go out as two and come home as two. Look where we rest.', { place: 'Shoes', hints: ['You put us on your feet.', 'Look where the shoes stand.'] }],
    ['card', 'Your head knows me well, but mostly when your eyes are closed.', { place: 'Under a pillow', hints: ['Look in a bedroom.', 'Look under the pillow.'] }],
    ['card', 'I show everybody who stands in front of me, but I never remember a face.', { place: 'Mirror', hints: ['You see me when you brush your teeth.', 'Look at the mirror.'] }],
    ['card', 'Many stories stand here side by side, and none of them makes a sound.', { place: 'Books', hints: ['You read them.', 'Look between the books.'] }],
    ['card', 'I eat dirty clothes, turn them round and round, and give them back clean and wet.', { place: 'Washing machine or wash tub', hints: ['Where is the washing done?', 'Look where the clothes are washed.'] }],
    ['card', 'Every visitor meets me first. Some knock on me, some ring beside me.', { place: 'Front door', hints: ['You open and close me.', 'Look at the front door.'] }],
    ['card', 'I get hot so that you can eat. Today I am cold: lift my lid!', { place: 'Large cooking pot (the treasure)', hints: ['Look in the kitchen.', 'Look into the cooking pot.'], after: 'There is something in the pot…' }]] },
  { k: 'x_cabinet', limit: 45, cost: 2, intro: 'Old Professor Amadi has left the town, and nobody has seen the last page of the famous notebook since. It must be in this study. The door closes behind you. You have 45 minutes.', ending: 'Inside the piano lies the last page: “Knowledge is the only treasure that grows when you share it.” The door opens. You are free!', steps: [
    ['digits', 'The desk drawer has a lock with three numbers. On the desk lies a note: “When my cat was born, I was 27. Now I am 35. First write down how old my cat is, then how many legs four cats have.”', { answer: '816', hints: ['35 − 27 is the first number.', 'Four cats have 4 × 4 legs.', 'The lock opens with 8 and 16: 816.'], after: 'Click! In the drawer lies a letter that nobody can read.' }],
    ['word', 'The letter says at the top: “As Caesar did: every letter has walked three steps forward.” What must you look behind?', { hide: 'LOOK BEHIND THE MIRROR', how: 'shift', answer: 'mirror | behind the mirror', hints: ['D stands for A, E for B, F for C.', 'The first word is LOOK.', 'It is the mirror.'], after: 'Behind the mirror is a small shelf with four bottles.' }],
    ['colors', 'Four bottles must stand in the right order, from left to right: “The yellow one stands at the far right. Green stands beside yellow. Blue stands somewhere to the left of red.”', { answer: 'blue red green yellow', hints: ['Yellow is the last one, green is the third.', 'Blue is the first one.'], after: 'The shelf turns. On the wall hangs a map with a small wheel.' }],
    ['arrows', 'On the map somebody wrote: “From its hole the mouse ran two squares up, turned to the right and ran one square, then turned to the right once more and ran one square.” Turn the wheel the way the mouse ran.', { answer: 'up up right down', hints: ['Draw the way on paper.', 'If you run to the right and turn right again, you run down.', 'Up, up, right, down.'], after: 'Three boxes fall out of the wall.' }],
    ['pick', 'Three boxes with a sentence on each. Red: “The key is in here.” Blue: “The key is not in here.” Green: “The key is not in the red box.” Only one of the three sentences is true. Where is the key?', { answer: 'In the blue box\nIn the red box\nIn the green box', hints: ['Think: if the key were in the red box, how many sentences would be true?', 'If the key is in the blue box, only the green sentence is true.'], after: 'The key opens a tall clock that has stopped.' }],
    ['digits', 'The clock has stopped at a quarter to nine in the evening. The professor always wrote the time with 24 hours. Set the lock with four numbers.', { answer: '2045', hints: ['Nine in the evening is 21 hours.', 'A quarter to 21 hours is 20:45.'], after: 'The clock strikes, and a last note drops out.' }],
    ['word', '“I have many keys but open no door. I have hammers but build no house. Look inside me.”', { answer: 'piano | grand piano', hints: ['It makes music.', 'Its keys are black and white.', 'It is the piano.'] }]] },
  { k: 'x_class', cost: 1, turn: true, intro: 'Five locks stand between you and the prize. Work together, and check before you open.', ending: 'All locks are open. Well done, team!', steps: [
    ['digits', '7 × 8, and then 4 more.', { answer: '60', hints: ['7 × 8 = 56'] }],
    ['digits', 'How many days has a leap year?', { answer: '366', hints: ['One day more than other years.'] }],
    ['word', 'Read the secret word. Every number stands for a letter of the alphabet. No plant grows without it.', { hide: 'WATER', how: 'numbers', answer: 'water', hints: ['1 is A, 2 is B, 3 is C.'] }],
    ['arrows', 'On a map, north is up. Go east, then south, then west, then north.', { answer: 'right down left up', hints: ['East is on the right.'] }],
    ['word', 'The last lock wants the two words in secret signs.', { hide: 'WELL DONE', how: 'signs', key: true, answer: 'well done', hints: ['Look for each sign in the key.'] }]] },
  { k: 'x_outside', cost: 0, intro: 'Look closely at the place around you. Stay together and take care near roads.', ending: 'You know this place better than anybody now!', steps: [
    ['digits', 'How many [steps lead up to the front door]?', { answer: '', hints: ['Count once more from the other side.'] }],
    ['word', 'Which word stands on [the large sign beside the gate]?', { answer: '', hints: ['Read the first line.'] }],
    ['go', 'Take a photo of your whole team in front of [the oldest tree].', {}],
    ['card', 'Go to the place where [people wait for the bus].', { place: '[Bus stop]', hints: ['Look near the road.'] }],
    ['go', 'Bring three leaves with different shapes back to the start.', { after: 'Show them to the organiser.' }]] },
];
/** Makes a hunt of one of these. */
export const huntOf = (x, name, newId) => ({ id: newId(), type: 'hunt', name, limit: 0, ...x, steps: x.steps.map(([kind, clue, more]) => ({ id: newId(), kind, clue, ...more })) });
