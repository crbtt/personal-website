// John's family recipes (the fume hood in the opening view → RecipesPage.jsx).
//
// To add a recipe, add an object to the array below; the menu's list picks it up.
//   short        optional: a shorter name, used beside a running timer
//   servings     how many people the base weights feed
//   ingredients  g: base weight in grams, liquids included. Optional: `short` (the name used in steps),
//                `count` + `unit: [one, many]` for things you count, `from` (the original measure, for
//                reference; not shown)
//   shelf        optional: ingredient ids whose scaled weights show on the spice bottles by the burner
//                (SpiceShelf.jsx); without it the bottles show names only
//   steps        { title, time?, timer?, timerLabel?, text }; `timer` is the recommended time in seconds
//                (the low end of a range: when to start checking) and `timerLabel` what to add to it, such
//                as the whole range. A step with `time` but no `timer` takes days: it shows the time and
//                no timer. With neither, its timer starts empty.
//                {id} in the text becomes that ingredient's scaled weight and
//                short name, so never type an amount there
//   notes        strings; {id} works here too, and {g:N} is a plain base weight, scaled the same way
// Scaling and rounding: recipeMath.js.

export const recipes = [
  {
    id: 'goulash',
    short: 'Goulash',
    title: 'Spicy Czech-Hungarian Beef Goulash (Krumlov pub style)',
    description: 'Dark, thick, fiery beef goulash, best with bread dumplings or rye bread and a cold Budvar.',
    servings: 6,
    shelf: ['sweet', 'hot', 'caraway', 'marjoram', 'pepper', 'cayenne', 'salt', 'flour'],
    ingredients: [
      { id: 'beef', g: 1000, name: 'beef shank or chuck, 1.5-inch cubes', short: 'beef' },
      { id: 'onions', g: 800, name: 'yellow onions, finely diced', short: 'yellow onions' },
      { id: 'lard', g: 39, name: 'lard (or neutral oil)', short: 'lard', from: '3 tbsp' }, // TODO confirm
      { id: 'sweet', g: 20, name: 'sweet Hungarian paprika', short: 'sweet paprika', from: '3 tbsp' }, // TODO confirm
      { id: 'hot', g: 10, name: 'hot Hungarian paprika', short: 'hot paprika', from: '1½ tbsp' }, // TODO confirm
      { id: 'cayenne', g: 2, name: 'cayenne or chili flakes (to taste)', short: 'cayenne or chili flakes', from: '1 tsp' }, // TODO confirm
      { id: 'tomato', g: 32, name: 'tomato paste', from: '2 tbsp' }, // TODO confirm
      { id: 'garlic', g: 18, name: 'garlic, crushed', short: 'crushed garlic', count: 6, unit: ['clove', 'cloves'] }, // TODO confirm
      { id: 'caraway', g: 3, name: 'ground caraway seed', short: 'ground caraway', from: '1½ tsp' }, // TODO confirm
      { id: 'marjoram', g: 1.2, name: 'dried marjoram', from: '2 tsp' }, // TODO confirm
      { id: 'bay', g: 0.4, name: 'bay leaves', count: 2, unit: ['leaf', 'leaves'] }, // TODO confirm
      { id: 'peppers', g: 40, name: 'fresh hot peppers (Hungarian wax or jalapeño), sliced', short: 'sliced hot peppers', count: 2, unit: ['pepper', 'peppers'] }, // TODO confirm
      { id: 'lager', g: 250, name: 'dark Czech lager (optional)', short: 'dark lager', from: '250 ml' }, // TODO confirm
      { id: 'stock', g: 1000, name: 'beef stock', from: '1 litre' }, // TODO confirm
      { id: 'salt', g: 12, name: 'salt', from: '2 tsp' }, // TODO confirm (fine salt)
      { id: 'pepper', g: 2.3, name: 'black pepper', from: '1 tsp' }, // TODO confirm
      { id: 'flour', g: 16, name: 'all-purpose flour (for thickening)', short: 'flour', from: '2 tbsp' }, // TODO confirm
    ],
    steps: [
      { title: 'Brown the onions', time: '25 minutes', timer: 1500, text: 'Melt {lard} in a heavy pot and cook {onions} over medium heat until deep golden brown. Don’t rush this; the onions give the sauce its body.' }, // TODO confirm timer
      { title: 'Bloom the spices', timer: 30, text: 'Take the pot off the heat and stir in {sweet}, {hot}, {cayenne} and {caraway}. Paprika scorches fast, so give it about 30 seconds in the hot fat.' }, // TODO confirm timer
      { title: 'Add beef', time: '5 minutes', timer: 300, text: 'Return to heat, add {beef}, {tomato}, {salt} and {pepper}, and stir until the meat is coated and lightly seared.' }, // TODO confirm timer
      { title: 'Braise', time: '2 hours', timer: 7200, text: 'Pour in {lager} and {stock} and add {bay}. Cover and simmer gently, stirring occasionally.' }, // TODO confirm timer
      { title: 'Finish', time: '15 minutes', timer: 900, text: 'Add {garlic}, {marjoram} and {peppers}. Whisk {flour} with a little cold water, stir it in and simmer uncovered until thick and glossy. Taste and adjust heat and salt.' }, // TODO confirm timer
    ],
    notes: [
      'Serve with houskové knedlíky (bread dumplings) or rye bread. Pile raw onion rings and extra sliced chili on top.',
      'It’s even better the next day.',
      'For pub-level heat, push the hot paprika toward {g:13}–{g:20}.', // TODO confirm (was 2–3 tbsp)
    ],
  },
  // https://sallysbakingaddiction.com/homemade-bagels/
  {
    id: 'bagels',
    title: 'Homemade Bagels',
    description: 'Chewy, shiny bagels, boiled in honey water and baked until deep golden.',
    servings: 8, // one bagel each
    ingredients: [
      { id: 'water', g: 360, name: 'warm water, 100–110°F', short: 'warm water', from: '1½ cups' },
      { id: 'yeast', g: 8, name: 'instant or active dry yeast', short: 'yeast', from: '2¾ tsp' },
      { id: 'flour', g: 520, name: 'bread flour', from: '4 cups' },
      { id: 'sugar', g: 13, name: 'brown sugar (or barley malt syrup)', short: 'brown sugar', from: '1 tbsp' }, // TODO confirm
      { id: 'salt', g: 12, name: 'salt', from: '2 tsp' }, // TODO confirm (fine salt)
      { id: 'bath', g: 1900, name: 'water, for boiling', short: 'water', from: '2 quarts' },
      { id: 'honey', g: 85, name: 'honey (or barley malt syrup), for boiling', short: 'honey', from: '¼ cup' },
      { id: 'white', g: 33, name: 'egg white, for the wash', short: 'egg white', count: 1, unit: ['white', 'whites'] }, // TODO confirm
      { id: 'wash', g: 15, name: 'water, for the wash', short: 'water', from: '1 tbsp' },
    ],
    steps: [
      { title: 'Wake the yeast', time: '5 minutes', timer: 300, text: 'Whisk {yeast} and {sugar} into {water}, cover and let it stand.' }, // TODO confirm timer
      { title: 'Mix and knead', time: '8–9 minutes', timer: 480, timerLabel: '8–9 min', text: 'Add {flour} and {salt} and mix for 2 minutes into a stiff, fairly dry dough. Knead for 6–7 minutes, by hand or with a dough hook on low, until smooth and elastic.' }, // TODO confirm timer
      { title: 'Rise', time: '1½–2 hours', timer: 5400, timerLabel: '1½–2 hr', text: 'Cover in a lightly oiled bowl and leave at room temperature until doubled.' }, // TODO confirm timer
      { title: 'Shape', timer: 300, timerLabel: '5–10 min rest', text: 'Punch the dough down, divide into equal pieces, about 113 g per bagel, and roll into balls. Push a finger through each and widen the hole to 1½–2 inches. Cover loosely and rest 5–10 minutes while you heat the oven to 425°F.' }, // TODO confirm timer
      { title: 'Boil', time: '2 minutes per batch', timer: 120, timerLabel: 'per batch', text: 'Bring {bath} and {honey} to a boil, then lower to medium-high. Boil 2 or 3 bagels at a time, 1 minute per side, and lift them out with a slotted spatula to drain.' }, // TODO confirm timer
      { title: 'Bake', time: '20–25 minutes', timer: 1200, timerLabel: '20–25 min', text: 'Set the bagels on lined sheets. Beat {white} with {wash} and brush it over the tops and sides. Bake until dark golden, turning the sheets halfway, then cool for 20 minutes.' }, // TODO confirm timer
    ],
    notes: [
      'Each person gets one bagel.',
      'For fewer than 8, scale only the dough: still boil in 2 quarts of water with ¼ cup of honey. For more than 8, mix separate batches of dough.',
      'For more flavor, let the dough rise overnight in the fridge, then 45 minutes at room temperature before shaping.',
      'For toppings, press the bagels into seeds or everything seasoning right after the egg wash.',
      'Based on the recipe from Sally’s Baking Addiction.',
    ],
  },
  // https://www.bettycrocker.com/recipes/danish-puff/eb777096-ceca-4e87-9d23-227659d088cd
  {
    id: 'danish-puff',
    title: 'Danish Puff',
    description: 'A crisp butter pastry base under an airy almond puff, finished with vanilla glaze and nuts.',
    servings: 10,
    ingredients: [
      { id: 'flour', g: 125, name: 'all-purpose flour, for the base', short: 'flour', from: '1 cup' }, // TODO confirm
      { id: 'butter', g: 113, name: 'butter, softened, for the base', short: 'softened butter', from: '½ cup' },
      { id: 'water', g: 30, name: 'water, for the base', short: 'water', from: '2 tbsp' },
      { id: 'puffButter', g: 113, name: 'butter, for the puff', short: 'butter', from: '½ cup' },
      { id: 'puffWater', g: 240, name: 'water, for the puff', short: 'water', from: '1 cup' },
      { id: 'almond', g: 4, name: 'almond extract', from: '1 tsp' }, // TODO confirm
      { id: 'puffFlour', g: 125, name: 'all-purpose flour, for the puff', short: 'flour', from: '1 cup' }, // TODO confirm
      { id: 'eggs', g: 150, name: 'eggs', count: 3, unit: ['egg', 'eggs'] }, // TODO confirm
      { id: 'icing', g: 180, name: 'powdered sugar', from: '1½ cups' }, // TODO confirm
      { id: 'glazeButter', g: 28, name: 'butter, softened, for the glaze', short: 'softened butter', from: '2 tbsp' },
      { id: 'vanilla', g: 2, name: 'vanilla extract', short: 'vanilla', from: '½ tsp' }, // TODO confirm
      { id: 'milk', g: 22, name: 'warm milk or water, for the glaze', short: 'warm milk or water', from: '1–2 tbsp' },
      { id: 'nuts', g: 40, name: 'chopped nuts (to taste)', short: 'chopped nuts' }, // TODO confirm (the original gives no amount)
    ],
    steps: [
      { title: 'Make the base', text: 'Heat the oven to 350°F. Cut {butter} into {flour} until it looks like coarse crumbs, then sprinkle over {water} and toss. Gather into a ball, halve it, and pat each half into a 12 × 3 inch strip on an ungreased baking sheet, 3 inches apart.' },
      { title: 'Cook the puff', time: '5 minutes', timer: 300, text: 'Bring {puffButter} and {puffWater} to a rolling boil and take off the heat. Stir in {almond} and {puffFlour}, then stir over low heat for about 1 minute, until it forms a ball.' }, // TODO confirm timer
      { title: 'Beat in the eggs', text: 'Off the heat, beat in {eggs}, one at a time, until smooth and glossy. Spread half over each strip.' },
      { title: 'Bake', time: '1 hour', timer: 3600, text: 'Bake until crisp and brown, then cool completely on a rack, about 2 hours.' }, // TODO confirm timer
      { title: 'Glaze', text: 'Mix {icing}, {glazeButter}, {vanilla} and {milk} until smooth and spreadable, adding the liquid gradually. Spread over the pastry and scatter with {nuts}.' },
    ],
    notes: [
      'Two 12 × 3 inch strips feed 10. For other numbers, keep the strips 3 inches wide and change their length.',
      'Add the eggs slowly; a smooth batter traps the steam that makes it rise.',
      'Based on the recipe from Betty Crocker.',
    ],
  },
  // A general recipe, not a family original: every amount is a starting point. TODO confirm
  {
    id: 'pozole-verde',
    short: 'Pozole Verde',
    title: 'Pozole Verde (Green Chicken Pozole)',
    description: 'Chicken and hominy in a bright tomatillo, poblano and pepita broth, with plenty of crunchy toppings.',
    servings: 8,
    ingredients: [
      { id: 'chicken', g: 900, name: 'boneless, skinless chicken thighs', short: 'chicken thighs' },
      { id: 'stock', g: 1600, name: 'chicken stock' },
      { id: 'oregano', g: 3, name: 'dried Mexican oregano' },
      { id: 'salt', g: 12, name: 'salt (less if the stock is salted)', short: 'salt' },
      { id: 'tomatillos', g: 700, name: 'tomatillos, husked and rinsed', short: 'tomatillos' },
      { id: 'poblanos', g: 200, name: 'poblano peppers', short: 'poblanos', count: 2, unit: ['pepper', 'peppers'] },
      { id: 'jalapenos', g: 40, name: 'jalapeños', count: 2, unit: ['pepper', 'peppers'] },
      { id: 'onion', g: 250, name: 'white onion, quartered', short: 'onion' },
      { id: 'garlic', g: 18, name: 'garlic, unpeeled', short: 'garlic', count: 6, unit: ['clove', 'cloves'] },
      { id: 'pepitas', g: 70, name: 'raw pepitas (hulled pumpkin seeds)', short: 'pepitas' },
      { id: 'cilantro', g: 60, name: 'cilantro, leaves and tender stems', short: 'cilantro' },
      { id: 'oil', g: 14, name: 'neutral oil (or lard)', short: 'oil' },
      { id: 'hominy', g: 900, name: 'canned white hominy, drained and rinsed', short: 'hominy' },
      { id: 'cabbage', g: 250, name: 'green cabbage, finely shredded', short: 'cabbage' },
      { id: 'radishes', g: 120, name: 'radishes, thinly sliced', short: 'radishes' },
      { id: 'avocado', g: 300, name: 'avocado, diced', short: 'avocado', count: 2, unit: ['avocado', 'avocados'] },
      { id: 'limes', g: 130, name: 'limes, in wedges', short: 'limes', count: 2, unit: ['lime', 'limes'] },
    ],
    steps: [
      { title: 'Poach the chicken', time: '25–30 minutes', timer: 1500, timerLabel: '25–30 min', text: 'Simmer {chicken} gently in {stock} with {oregano} and {salt} until it reaches 165°F and pulls apart easily. Lift it out and shred it; keep the broth.' }, // TODO confirm timer
      { title: 'Char the vegetables', time: '10–12 minutes', timer: 600, timerLabel: '10–12 min', text: 'Meanwhile, broil {tomatillos}, {poblanos}, {jalapenos}, {onion} and {garlic} on a sheet pan, turning once, until blistered and soft. Peel the garlic, and peel, stem and seed the poblanos. Stem the jalapeños.' }, // TODO confirm timer
      { title: 'Blend the sauce', timer: 120, timerLabel: '2–3 min, toasting', text: 'Toast {pepitas} in a dry pan for 2–3 minutes, until they pop. Blend with the charred vegetables, {cilantro} and a ladle or two of broth until very smooth. Leave the lid vented, since the liquid is hot.' }, // TODO confirm timer
      { title: 'Fry the sauce', time: '8–10 minutes', timer: 480, timerLabel: '8–10 min', text: 'Heat {oil} in a large pot, pour in the sauce and stir until it thickens and darkens slightly.' }, // TODO confirm timer
      { title: 'Simmer', time: '20 minutes', timer: 1200, text: 'Add the broth and {hominy} and simmer. Return the chicken to the pot, warm it through, and adjust the salt.' }, // TODO confirm timer
      { title: 'Serve', text: 'Ladle into bowls and top with {cabbage}, {radishes}, {avocado} and a squeeze from {limes}.' },
    ],
    notes: [
      'Serve with tostadas or tortilla chips, and extra oregano to crumble on top.',
      'For a milder pot, seed the jalapeños or leave them out; for more heat, use serranos.',
      'The broth thickens overnight. Loosen it with a little stock when you reheat it.',
    ],
  },
  // https://www.cooklikeczechs.com/vanilkove-rohlicky-czech-vanilla-crescents/
  {
    id: 'vanilkove-rohlicky',
    title: 'Vanilkové rohlíčky',
    description: 'Czech vanilla crescents: small, crumbly walnut Christmas cookies rolled in vanilla sugar.',
    servings: 12, // TODO confirm (the recipe makes 60 cookies; this is 5 each)
    ingredients: [
      { id: 'walnuts', g: 50, name: 'walnuts, finely ground', short: 'ground walnuts', from: '½ cup shelled' }, // TODO confirm
      { id: 'flour', g: 190, name: 'all-purpose flour', short: 'flour', from: '1½ cups' }, // TODO confirm
      { id: 'butter', g: 150, name: 'cold unsalted butter, in pieces', short: 'cold butter', from: '1⅓ sticks' },
      { id: 'sugar', g: 60, name: 'powdered sugar, for the dough', short: 'powdered sugar', from: '½ cup' }, // TODO confirm
      { id: 'yolk', g: 18, name: 'egg yolk', count: 1, unit: ['yolk', 'yolks'] }, // TODO confirm
      { id: 'coating', g: 90, name: 'powdered sugar, for coating', short: 'powdered sugar', from: '¾ cup' }, // TODO confirm
      { id: 'vanilla', g: 8, name: 'vanilla sugar', from: '1 packet' }, // TODO confirm
    ],
    steps: [
      { title: 'Make the dough', time: '5 minutes', timer: 300, text: 'Work {walnuts}, {flour}, {butter}, {sugar} and {yolk} together by hand, just until it forms a compact dough.' }, // TODO confirm timer
      { title: 'Chill', time: '2 hours', timer: 7200, text: 'Shape into a cylinder, wrap and refrigerate.' }, // TODO confirm timer
      { title: 'Shape', text: 'Heat the oven to 350°F. Working with half the dough at a time, roll it into a 1-inch log and slice it ½ inch thick. Roll each slice into a 2-inch strand, bend it into a crescent and set it on a lined baking sheet.' },
      { title: 'Bake', time: '8 minutes', timer: 480, text: 'Bake one sheet at a time, until the crescents are only just turning golden.' }, // TODO confirm timer
      { title: 'Coat', timer: 300, timerLabel: 'cooling', text: 'Mix {coating} with {vanilla}. Let the cookies cool on the sheet for 5 minutes, then roll them in the sugar while still warm. They’re fragile, so go gently.' }, // TODO confirm timer
    ],
    notes: [
      'Makes about 5 small cookies per person.',
      'They soften and taste best after a week or two in a lined box somewhere cool.',
      'In a fan oven, bake at 320°F.',
      'Based on the recipe from Cook Like Czechs.',
    ],
  },
  // A general recipe, not a family original. Times, temperatures and pH limits follow the National Center
  // for Home Food Preservation and New York State guidance; amounts are for a 1-gallon jar. TODO confirm
  {
    id: 'kombucha',
    title: 'Kombucha',
    description: 'Sweet tea fermented with a live starter until tart and lightly fizzy. Fills a 1-gallon jar at 12 servings.',
    servings: 12, // about 1 cup each, after saving starter for the next batch
    ingredients: [
      { id: 'hot', g: 1000, name: 'water, for steeping', short: 'water' },
      { id: 'tea', g: 15, name: 'plain black or green tea (no oils or flavorings)', short: 'tea' },
      { id: 'sugar', g: 200, name: 'white sugar', short: 'sugar' },
      { id: 'cold', g: 2000, name: 'cold water', short: 'cold water' },
      { id: 'starter', g: 480, name: 'unflavored starter kombucha, plus its SCOBY if you have one', short: 'starter' },
      { id: 'juice', g: 300, name: 'fruit juice, for flavoring (optional)', short: 'fruit juice' },
    ],
    steps: [
      { title: 'Brew sweet tea', time: '10 minutes', timer: 600, text: 'Wash and sanitize everything that will touch the tea. Bring {hot} just to a boil, take it off the heat and steep {tea}. Strain, then stir in {sugar} until dissolved.' }, // TODO confirm timer
      { title: 'Cool', text: 'Pour in {cold}. Wait until the tea is at room temperature, and never above 95°F, or the heat can kill the culture.' },
      { title: 'Add the starter', text: 'Pour the tea into a clean glass jar with some headspace and stir in {starter}. Slide in the SCOBY if you have one. Cover with a tightly woven cloth or coffee filter and a rubber band.' },
      { title: 'Ferment', time: '7–10 days', text: 'Keep at 68–77°F, out of direct sun. Start tasting on day 7; it gets less sweet and more tart each day. The finished pH should be between 2.5 and 4.2.' },
      { title: 'Save the next starter', text: 'Before flavoring, set aside the SCOBY and the same weight of kombucha as the starter you used. Refrigerate the rest to drink it plain.' },
      { title: 'Flavor and carbonate (optional)', time: '1–3 days', text: 'Stir in {juice} and fill pressure-rated bottles, leaving 1–2 inches of headspace. Keep at room temperature, checking the pressure daily, then refrigerate. Chill fully before opening.' },
    ],
    notes: [
      'Check the starter with a pH strip first: it should be 4.0 or lower. If it’s higher, get fresh starter.',
      'Throw out the whole batch, SCOBY included, if you see fuzzy or colored mold.',
      'Sealed bottles build pressure and can burst. Never use thin or decorative glass, and don’t leave them out longer than planned.',
      'Keep plain kombucha refrigerated and drink it within 30 days; drink flavored kombucha within a couple of days.',
      'It contains some alcohol and live cultures, so it isn’t recommended for children, or anyone pregnant or immunocompromised.',
    ],
  },
  // https://www.onceuponachef.com/recipes/crepes.html (some tips from the other recipes named in the notes)
  {
    id: 'crepes',
    title: 'French Crêpes',
    description: 'Thin, tender crêpes with lacy golden edges, for sweet or savory fillings.',
    servings: 8, // TODO confirm (the recipe makes 16 crêpes; this is 2 each)
    ingredients: [
      { id: 'milk', g: 545, name: 'whole or 2% milk', short: 'milk', from: '2¼ cups' }, // TODO confirm
      { id: 'eggs', g: 200, name: 'eggs', count: 4, unit: ['egg', 'eggs'] }, // TODO confirm
      { id: 'sugar', g: 25, name: 'sugar', from: '2 tbsp' }, // TODO confirm
      { id: 'vanilla', g: 4, name: 'vanilla extract', short: 'vanilla', from: '1 tsp' }, // TODO confirm
      { id: 'salt', g: 3, name: 'salt', from: '½ tsp' }, // TODO confirm (fine salt)
      { id: 'flour', g: 190, name: 'all-purpose flour', short: 'flour', from: '1½ cups' }, // TODO confirm
      { id: 'butter', g: 57, name: 'butter, melted and slightly cooled', short: 'melted butter', from: '4 tbsp' },
      { id: 'panButter', g: 10, name: 'butter, for the pan', short: 'butter' }, // TODO confirm (the original gives no amount)
    ],
    steps: [
      { title: 'Blend the batter', text: 'Blend {milk}, {eggs}, {sugar}, {vanilla} and {salt}. Add {flour} and blend until smooth, then blend in {butter}. No blender? Whisk it in a bowl and strain out any lumps.' },
      { title: 'Rest', time: '30 minutes–24 hours', timer: 1800, timerLabel: '30 min or longer', text: 'Cover and refrigerate, so the flour soaks up the milk and the crêpes stay tender. Stir before using. It should pour like cream; if it’s thicker, add water a tablespoon at a time.' }, // TODO confirm timer
      { title: 'Heat the pan', text: 'Set an 8–10 inch nonstick pan over medium heat. Use {panButter} for the whole batch: melt a little before each crêpe and wipe it to a thin film, since pooled butter burns.' },
      { title: 'Cook the first side', time: '1 minute per crêpe', timer: 60, timerLabel: 'per crêpe', text: 'Pour in about ¼ cup of batter and tilt the pan right away so it spreads thin. Cook until the top is set, the edges are dry and the underside is golden.' }, // TODO confirm timer
      { title: 'Flip', time: '20 seconds per crêpe', timer: 20, timerLabel: 'per crêpe', text: 'Loosen the edge with a thin spatula, flip, and cook the other side briefly. Stack the crêpes on a plate as you go to keep them warm and soft.' }, // TODO confirm timer
    ],
    notes: [
      'Makes about 2 crêpes per person.',
      'The first one rarely comes out right. Use it to check the heat and the batter.',
      'If the batter sets before it spreads, the pan is too hot.',
      'For savory crêpes, halve the sugar and leave out the vanilla. Ham and cheese is a good filling.',
      'Cooked crêpes keep 3 days in the fridge or 1 month in the freezer, stacked with parchment between them. Rewarm in a buttered pan for about 30 seconds.',
      'Based on the recipe from Once Upon a Chef, with tips from RecipeTin Eats, Jessica Gavin, Love and Lemons and King Arthur Baking.',
    ],
  },
];
