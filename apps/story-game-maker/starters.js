// Ready-made stories in the format of toText / fromText.
export const STORIES = [
  { k: 'x_goat', look: 'light', color: '#1b7a3d', serif: false, ask: true, text: `Title: The goat that went away
Thing: 🔔 bell
Thing: 🥕 carrot

# Morning
> sign 🐐
It is early. {name} opens the door and looks into the yard. The gate is open, and Bisi the goat is gone!

On the wall hangs an old bell. In the kitchen lies a carrot.
* Take the bell -> The bell
* Take the carrot -> The carrot
* Run after her at once -> The path

# The bell
> sign 🔔
> get bell
You take the bell from the wall. Bisi knows its sound very well.
* Go outside -> The path

# The carrot
> sign 🥕
> get carrot
You put the carrot into your bag. Bisi loves carrots more than anything.
* Go outside -> The path

# The path
> sign 👣
Small footprints lead to a place where the path divides. To the left is the river, to the right the market.
* Go to the river -> The river
* Go to the market -> The market
* Go back home and ask Grandmother [been The river] -> Grandmother

# Grandmother
> sign 👵🏾
Grandmother laughs. “A goat goes where there is something to eat,” she says. “Try the market. And take this.”

> get carrot
She gives you a carrot.
* Go to the market -> The market

# The river
> sign 🏞️
The river is wide and quiet. On the other bank something white moves behind the reeds.
* Ring the bell [bell] -> She hears you
* Swim across -> Wet and cold
* Go back to the path -> The path

# She hears you
> sign 🐐
The bell rings over the water. The white something lifts its head: Bisi! She trots over the little bridge that you had not even seen, and pushes her nose into your hand.

You walk home together.
> end good

# Wet and cold
> sign 🥶
The water is much colder than you thought, and the white thing was only a bag in the wind. You swim back. Your clothes are wet, and you have to go home to change.

[bell] Too late you remember the bell in your bag.
> end bad

# The market
> sign 🧺
The market is full of people. Behind the stall with the vegetables you hear a voice: “Hey! Who does this goat belong to?”

Bisi stands on a box and eats somebody’s spinach.
* Hold out the carrot [carrot] -> She follows you
* Catch her with your hands -> The chase
* Say sorry to the woman and offer to help -> A new friend

# She follows you
> sign 🥕
Bisi sees the carrot and forgets the spinach. Step by step she follows you, all the way home. This time you close the gate properly.
> end good

# The chase
> sign 💨
You jump, Bisi jumps too, and now half the market is running after a goat. Three boxes fall over. In the end you have her, but you also have a lot of tomatoes to pick up.
* Pick everything up -> A new friend

# A new friend
> sign 👩🏾‍🌾
You help the woman to put her stall in order again. She laughs now. “Such a clever goat,” she says. “Bring her every week, but on a rope!”

On the way home Bisi walks next to you as if nothing had happened.
> end good` },
  { k: 'x_market', look: 'night', color: '#b45309', serif: true, ask: false, text: `Title: The night market
Number: 🪙 coins = 5
Thing: 🗝️ key
Thing: 🏮 lantern

# The first lantern
> sign 🏮
Once a year, on a night without a moon, the market opens in the old harbour. Everybody may buy one wish there. You have {coins} coins and until sunrise.

At the entrance sits a man with a hat that is much too large.
* Greet him -> The man with the hat
* Walk past him -> Between the stalls

# The man with the hat
> sign 🎩
“Polite people are rare here,” he says and pushes a coin over the table. “The wish seller sits behind the green door. The door has no handle. That is all I say.”
> coins +1
* Thank him and go on -> Between the stalls

# Between the stalls
> sign 🌃
Smoke, spices, voices in languages that you have never heard. You have {coins} coins.

[lantern] Your lantern throws a warm light on the stones.
* Look at the lanterns -> The lantern stall
* Play the game with the three cups -> The three cups
* Look for the green door -> The green door

# The lantern stall
> sign 🏮
“Three coins,” says the girl at the stall. “It shows what others don’t see.”
* Buy a lantern [coins 3] -> A light of your own
* Go back -> Between the stalls

# A light of your own
> sign ✨
> coins -3
> get lantern
The lantern is light as a leaf. When you hold it up, you see thin silver footprints on the ground. They lead to a wall, and in the wall is a gap that nobody else notices. Something glitters in it.
* Reach into the gap -> The gap
* Go back to the stalls -> Between the stalls

# The gap
> sign 🗝️
> get key
Your fingers find a small cold key.
* Go to the green door -> The green door
* Go back to the stalls -> Between the stalls

# The three cups
> sign 🥤
“Two coins to play, four to win,” whispers the player. His hands are very fast.
* Play [coins 2] -> Won 2/6 Lost
* Better not -> Between the stalls

# Won
> every time
> sign 🎉
> coins +2
The ball is under the cup in the middle. The player smiles, but only with his mouth. Now you have {coins} coins.
* Stop while it is going well -> Between the stalls
* Once more [coins 2] -> Won 2/6 Lost

# Lost
> every time
> sign 😶
> coins -2
The cup is empty. Now you have {coins} coins.
* Once more [coins 2] -> Won 2/6 Lost
* Go away -> Between the stalls

# The green door
> sign 🚪
A green door without a handle, just as they say. Under the lock somebody has scratched words into the wood: What do you pay with?
* Open it with the key [key] -> The wish seller
* Knock and wait for the morning -> Sunrise
* Go back -> Between the stalls

# The wish seller
> sign 🧓🏽
Behind the door sits an old woman with a pair of scales. “A wish costs three coins,” she says. “Or a true story.”
* Pay with coins [coins 3] -> The bought wish
* Tell her a true story -> The true story

# The bought wish
> sign 🌠
> coins -3
She lays your coins on the scales. They don’t move. “Hm,” she says and gives you your wish anyway, in a paper bag. At home you open it. It is exactly what you asked for, and you notice that you would have liked to ask for something else.
> end

# The true story
> sign 📖
You tell her about this night: the cups, the footprints of silver, the cold key. The scales sink deeper and deeper. “That is worth more than one wish,” she says.

When you step outside, the sun is rising over the harbour, and you know what you want.
> end good

# Sunrise
> sign 🌅
You knock. You wait. The voices get fewer, the lanterns go out one after the other. When the sun comes up, there is only an empty harbour and a wall without a door.

Next year, then.
> end bad` },
  { k: 'x_work', look: 'light', color: '#1557b0', serif: false, ask: false, text: `Title: First day in the shop
Number: 😊 trust = 3

# Eight o’clock
> sign 🏪
Your first day. The owner has gone to the bank, and you are alone in the shop. A man comes in and puts a radio on the counter. “I bought this yesterday,” he says loudly. “It doesn’t work.”
* “I’m sorry about that. Shall we look at it together?” -> Looking together
* “We don’t take anything back.” -> Louder
* “Do you have the receipt?” -> The receipt

# Looking together
> sign 📻
> trust +2
He breathes out. You open the back together: the batteries are the wrong way round. Now the radio plays, and both of you laugh.
* Show him how to change the batteries -> The woman with the list
* Say that this happens to many people -> The woman with the list

# Louder
> sign 😠
> trust -2
“What kind of shop is this?” Two other people turn round. One of them puts her basket down.
* Say sorry and begin again -> Looking together
* Say nothing and wait -> He leaves

# He leaves
> sign 🚪
> trust -1
He takes the radio and goes. You hear him telling somebody outside about it.
* Go on with the work -> The woman with the list

# The receipt
> sign 🧾
He looks for it for a long time and gets nervous. “I had it here…”
* “Take your time. Let me look at the radio while you search.” -> Looking together
* “Without a receipt I can’t do anything.” -> Louder

# The woman with the list
> sign 📝
Next comes a woman with a long list. While you collect her things, you see that you gave the last customer 500 too little change. He is still outside.
* Run after him and give it to him -> Honest change
* Wait and see if he notices -> Said nothing

# Honest change
> sign 💵
> trust +2
“I would not even have noticed,” he says. The woman with the list has seen it all. She doesn’t say anything, but she nods.
* Finish her order -> The owner is back

# Said nothing
> sign 😬
> trust -2
He counts his money at the corner, stops, and looks back at the shop.
* Go out to him after all -> Honest change
* Look the other way -> The owner is back

# The owner is back
> sign 🧑🏾‍💼
“And, how was it?” The owner looks at you.

[trust 6] Before you can answer, the woman with the list says: “You should keep this one.”
* Tell what happened, mistakes too [trust 4] -> Trusted
* Say that everything was fine [no trust 4] -> Second chance

# Trusted
> sign 🔑
The owner listens to everything. “People remember how you treat them when something goes wrong,” the owner says, and puts a key on the counter. “Tomorrow you open the shop.”
> end good

# Second chance
> sign 🤔
The owner has met the man with the radio outside. “Let us talk about what you could do next time,” the owner says.

Everybody learns this job. What would you do differently? Try it.
> end bad` },
];
