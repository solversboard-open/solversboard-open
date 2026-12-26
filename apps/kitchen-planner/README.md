# Kitchen Planner

Recipes for any number of people, meals for the week, a shopping list that writes itself, and dates that show what to use first.

## How to use
1. **Recipes:** start with the 12 ready-made ones, write your own, or paste a recipe copied from anywhere; the app finds the name, ingredients and steps for you to check.
2. **Meals:** press + on a day and choose a recipe or type your own words. “Fill empty days” picks recipes for you, first those that use what goes off soon.
3. **Shopping:** the list adds up what the coming meals need, takes off what you have at home and sorts it by aisle. Add other things by typing “2 kg rice”. Tick what you buy, then “Put ticked things away at home”.
4. **At home:** what is in the fridge, freezer and cupboard, with dates. “What can I cook?” compares it with your recipes.
5. When you have cooked a meal, press ✓: what it used is taken from “At home”. Press again to undo.
6. **Print:** week plan, shopping list, one recipe or all of them as a cookbook, and what is at home.

## How it works
- **Ingredients** are plain lines, amount first: “1 1/2 cups rice, washed”, “2 x 400 g tins tomatoes”, “Salt to taste”. It knows grams, litres, spoons, cups, ounces, tins, packs, cloves, derica, mudu, congo, paint and more. A line it can’t read stays as you wrote it, without an amount.
- **Adding up:** “2 onions” and “1 large onion, chopped” become 3 onions. Cups and grams are added together when the app knows how heavy the food is. Different kinds of amount (3 onions and 1 kg onions) are shown side by side.
- **Prices:** open a thing in the list and type what that amount costs. The app remembers it and works out the cost of lists and recipes. “At least” means some prices are missing.
- **No amount at home** means you always have it: it is then never on the shopping list.

## Good to know
- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- Turning cups into grams uses common kitchen values. It is a good guess, not exact: for baking, keep to the measures of the recipe.
- Changing the number of people changes amounts, not cooking times, pan sizes or oven heat.
- The app does not know whether food is safe. “Use by” is about safety: do not eat it after that date. “Best before” is about quality. Follow the pack and your country’s food advice.
- It does not check for allergies. Read the ingredients yourself.
- Derica, mudu, congo and paint differ from market to market, so they are only added to themselves.
- A tablespoon is 15 ml (20 ml in Australia). A cup is 250 or 240 ml: choose it under Settings.

## Limits
- One kitchen in each browser, up to 1,000 recipes and 5,000 meals. No live sharing: send a list as a message, recipes as a file, or everything as a backup.
- No photos, no calories, no reading of web addresses (the app never goes online). Dates give no alarm; you see them when you open the app.
- Food names and aisles are known in English only; the aisle can be changed for each thing.

## Privacy
Everything stays on your device. The app makes no network requests with your data. “Send by WhatsApp” opens WhatsApp with the list; nothing is sent until you send it.

## Files
`logic.js` reading, adding up and planning; `food.js` units, weights and aisles; `starters.js` ready-made recipes; `sheet.js` printed pages; `words.js` every word shown. Printing, money and saving are shared with other apps. Vendored: a cut-down Noto Sans (OFL-1.1), see `vendor.json`.
