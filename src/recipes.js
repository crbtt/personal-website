// John's family recipes (the fume hood in the opening view → RecipesPage.jsx).
//
// To add a recipe, add an object to the array below; the menu's list picks it up.
//   servings     how many people the base weights feed
//   ingredients  g: base weight in grams, liquids included. Optional: `short` (the name used in steps),
//                `count` + `unit: [one, many]` for things you count, `from` (the original measure, for
//                reference; not shown)
//   steps        { title, time?, text }; {id} in the text becomes that ingredient's scaled weight and
//                short name, so never type an amount there
//   notes        strings; {id} works here too, and {g:N} is a plain base weight, scaled the same way
// Scaling and rounding: recipeMath.js.

export const recipes = [
  {
    id: 'goulash',
    title: 'Spicy Czech-Hungarian Beef Goulash (Krumlov pub style)',
    description: 'Dark, thick, fiery beef goulash, best with bread dumplings or rye bread and a cold Budvar.',
    servings: 6,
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
      { title: 'Brown the onions', time: '25 minutes', text: 'Melt {lard} in a heavy pot and cook {onions} over medium heat until deep golden brown. Don’t rush this; the onions give the sauce its body.' },
      { title: 'Bloom the spices', text: 'Take the pot off the heat and stir in {sweet}, {hot}, {cayenne} and {caraway}. Paprika scorches fast, so give it about 30 seconds in the hot fat.' },
      { title: 'Add beef', time: '5 minutes', text: 'Return to heat, add {beef}, {tomato}, {salt} and {pepper}, and stir until the meat is coated and lightly seared.' },
      { title: 'Braise', time: '2 hours', text: 'Pour in {lager} and {stock} and add {bay}. Cover and simmer gently, stirring occasionally.' },
      { title: 'Finish', time: '15 minutes', text: 'Add {garlic}, {marjoram} and {peppers}. Whisk {flour} with a little cold water, stir it in and simmer uncovered until thick and glossy. Taste and adjust heat and salt.' },
    ],
    notes: [
      'Serve with houskové knedlíky (bread dumplings) or rye bread. Pile raw onion rings and extra sliced chili on top.',
      'It’s even better the next day.',
      'For pub-level heat, push the hot paprika toward {g:13}–{g:20}.', // TODO confirm (was 2–3 tbsp)
    ],
  },
];
