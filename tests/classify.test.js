// The word-list battery: ~1,100 everyday grocery items in Swedish and English, classified in their
// own language and in the other one (a Swedish list with an English UI must still sort).
const G = require('./helpers/load.js')();

const SV = [
  // produce
  ['Bananer', 'produce'], ['Äpplen', 'produce'], ['Päron', 'produce'], ['2 apelsiner', 'produce'], ['Citron', 'produce'],
  ['Tomater', 'produce'], ['Körsbärstomater', 'produce'], ['Gurka', 'produce'], ['Paprika', 'produce'], ['Röd paprika', 'produce'],
  ['Gul lök', 'produce'], ['Rödlök', 'produce'], ['Vitlök', 'produce'], ['Potatis 1 kg', 'produce'], ['Morötter', 'produce'],
  ['Broccoli', 'produce'], ['Blomkål', 'produce'], ['Sallad', 'produce'], ['Isbergssallad', 'produce'], ['Spenat', 'produce'],
  ['Avokado', 'produce'], ['Champinjoner', 'produce'], ['Jordgubbar', 'produce'], ['Blåbär', 'produce'], ['Ingefära', 'produce'],
  ['Persilja', 'produce'], ['Färsk potatis', 'produce'], ['Zucchini', 'produce'], ['Sötpotatis', 'produce'], ['Vindruvor', 'produce'],
  ['Fruktsallad', 'produce'], ['Purjolök', 'produce'], ['Rödbetor', 'produce'], ['Svamp', 'produce'],
  // bakery
  ['Bröd', 'bakery'], ['Knäckebröd', 'bakery'], ['Hamburgerbröd', 'bakery'], ['Kanelbullar', 'bakery'], ['Korvbröd', 'bakery'],
  ['Tunnbröd', 'bakery'], ['Croissanter', 'bakery'], ['Frallor', 'bakery'], ['Pitabröd', 'bakery'], ['Toast', 'bakery'],
  // meat
  ['Köttfärs 500 g', 'meat'], ['Nötfärs', 'meat'], ['Blandfärs', 'meat'], ['Kycklingfilé', 'meat'], ['Kyckling', 'meat'],
  ['Fläskfilé', 'meat'], ['Köttbullar', 'meat'], ['Entrecôte', 'meat'], ['Kalkon', 'meat'], ['Lammkotletter', 'meat'],
  ['Hamburgare', 'meat'], ['Grytbitar', 'meat'], ['Oxfilé', 'meat'], ['Revbensspjäll', 'meat'],
  // fish
  ['Laxfilé', 'fish'], ['Lax', 'fish'], ['Torsk', 'fish'], ['Räkor', 'fish'], ['Sill', 'fish'], ['Gravad lax', 'fish'],
  ['Strömming', 'fish'], ['Fiskfilé', 'fish'], ['Rökt lax', 'fish'], ['Musslor', 'fish'],
  // deli
  ['Skinka', 'deli'], ['Kokt skinka', 'deli'], ['Falukorv', 'deli'], ['Bacon', 'deli'], ['Salami', 'deli'], ['Leverpastej', 'deli'],
  ['Prinskorv', 'deli'], ['Pålägg', 'deli'], ['Kalkonbröst', 'deli'], ['Hummus', 'deli'], ['Potatissallad', 'deli'], ['Kaviar', 'deli'],
  // dairy
  ['Mjölk', 'dairy'], ['Mjölk 2 l', 'dairy'], ['Lättmjölk', 'dairy'], ['Havremjölk', 'dairy'], ['Havredryck', 'dairy'], ['Filmjölk', 'dairy'],
  ['Yoghurt', 'dairy'], ['Naturell yoghurt', 'dairy'], ['Smör', 'dairy'], ['Bregott', 'dairy'], ['Ost', 'dairy'], ['Hushållsost', 'dairy'],
  ['Riven ost', 'dairy'], ['Ägg', 'dairy'], ['12 ägg', 'dairy'], ['Grädde', 'dairy'], ['Vispgrädde', 'dairy'], ['Gräddfil', 'dairy'],
  ['Kvarg', 'dairy'], ['Färskost', 'dairy'], ['Mozzarella', 'dairy'], ['Fetaost', 'dairy'], ['Margarin', 'dairy'], ['Crème fraiche', 'dairy'],
  ['Chokladmjölk', 'dairy'], ['Kärnmjölk', 'dairy'], ['Cottage cheese', 'dairy'], ['Fil', 'dairy'], ['Mandelmjölk', 'dairy'],
  // frozen
  ['Glass', 'frozen'], ['Fryst spenat', 'frozen'], ['Frysta bär', 'frozen'], ['Pommes frites', 'frozen'], ['Fiskpinnar', 'frozen'],
  ['Pizza', 'frozen'], ['Ärtor', 'frozen'], ['Smördeg', 'frozen'], ['Frysta grönsaker', 'frozen'], ['Våfflor', 'frozen'],
  // pantry
  ['Pasta', 'pantry'], ['Spaghetti', 'pantry'], ['Ris', 'pantry'], ['Basmatiris', 'pantry'], ['Tomatsås', 'pantry'], ['Krossade tomater', 'pantry'],
  ['Tomatpuré', 'pantry'], ['Pastasås', 'pantry'], ['Kidneybönor', 'pantry'], ['Kikärtor', 'pantry'], ['Linser', 'pantry'], ['Tonfisk på burk', 'pantry'],
  ['Majs', 'pantry'], ['Oliver', 'pantry'], ['Olivolja', 'pantry'], ['Rapsolja', 'pantry'], ['Ketchup', 'pantry'], ['Majonnäs', 'pantry'],
  ['Senap', 'pantry'], ['Sojasås', 'pantry'], ['Buljong', 'pantry'], ['Kokosmjölk', 'pantry'], ['Jordnötssmör', 'pantry'], ['Tomatsoppa', 'pantry'],
  ['Nudlar', 'pantry'], ['Couscous', 'pantry'], ['Ströbröd', 'pantry'], ['Tacoskal', 'pantry'], ['Salsa', 'pantry'], ['Pesto', 'pantry'],
  ['Äggnudlar', 'pantry'], ['Kokosolja', 'pantry'], ['Saltgurka', 'pantry'], ['Vinäger', 'pantry'], ['Köttfärssås', 'pantry'],
  // spices
  ['Salt', 'spices'], ['Peppar', 'spices'], ['Svartpeppar', 'spices'], ['Kanel', 'spices'], ['Socker', 'spices'], ['Florsocker', 'spices'],
  ['Vetemjöl', 'spices'], ['Mjöl', 'spices'], ['Bakpulver', 'spices'], ['Vaniljsocker', 'spices'], ['Jäst', 'spices'], ['Kakao', 'spices'],
  ['Kryddor', 'spices'], ['Paprikapulver', 'spices'], ['Gurkmeja', 'spices'], ['Tacokrydda', 'spices'], ['Sirap', 'spices'], ['Lagerblad', 'spices'],
  ['Kardemumma', 'spices'], ['Currypasta', 'spices'], ['Pizzakrydda', 'spices'],
  // breakfast
  ['Kaffe', 'breakfast'], ['Bryggkaffe', 'breakfast'], ['Kaffebönor', 'breakfast'], ['Te', 'breakfast'], ['Grönt te', 'breakfast'], ['Flingor', 'breakfast'],
  ['Müsli', 'breakfast'], ['Havregryn', 'breakfast'], ['Sylt', 'breakfast'], ['Jordgubbssylt', 'breakfast'], ['Honung', 'breakfast'],
  ['Kaffefilter', 'breakfast'], ['Marmelad', 'breakfast'], ['Cornflakes', 'breakfast'], ['Havregrynsgröt', 'breakfast'],
  // snacks
  ['Chips', 'snacks'], ['Ostbågar', 'snacks'], ['Godis', 'snacks'], ['Lösgodis', 'snacks'], ['Choklad', 'snacks'], ['Chokladkaka', 'snacks'],
  ['Nötter', 'snacks'], ['Jordnötter', 'snacks'], ['Kex', 'snacks'], ['Pepparkakor', 'snacks'], ['Lakrits', 'snacks'], ['Popcorn', 'snacks'],
  ['Saltade nötter', 'snacks'], ['Paprikachips', 'snacks'], ['Russin', 'snacks'], ['Mandlar', 'snacks'],
  // drinks
  ['Vatten', 'drinks'], ['Mineralvatten', 'drinks'], ['Läsk', 'drinks'], ['Cola', 'drinks'], ['Apelsinjuice', 'drinks'], ['Juice', 'drinks'],
  ['Saft', 'drinks'], ['Öl', 'drinks'], ['Folköl', 'drinks'], ['Vin', 'drinks'], ['Rödvin', 'drinks'], ['Tonic', 'drinks'], ['Sodavatten', 'drinks'],
  ['Citronsaft', 'drinks'], ['Kolsyrat vatten', 'drinks'], ['Energidryck', 'drinks'],
  // household
  ['Toalettpapper', 'household'], ['Hushållspapper', 'household'], ['Diskmedel', 'household'], ['Tvättmedel', 'household'], ['Sköljmedel', 'household'],
  ['Soppåsar', 'household'], ['Bakplåtspapper', 'household'], ['Aluminiumfolie', 'household'], ['Batterier', 'household'], ['Ljus', 'household'],
  ['Servetter', 'household'], ['Disksvamp', 'household'], ['Allrengöring', 'household'], ['Tändstickor', 'household'], ['Diskmaskinstabletter', 'household'],
  // care
  ['Tandkräm', 'care'], ['Tandborste', 'care'], ['Schampo', 'care'], ['Balsam', 'care'], ['Duschtvål', 'care'], ['Tvål', 'care'], ['Deodorant', 'care'],
  ['Blöjor', 'care'], ['Handkräm', 'care'], ['Plåster', 'care'], ['Tamponger', 'care'], ['Rakhyvel', 'care'], ['Solkräm', 'care'], ['Vitaminer', 'care'],
  ['Våtservetter', 'care'], ['Bomullstussar', 'care'], ['Alvedon', 'care'],
  // pets
  ['Kattmat', 'pets'], ['Hundmat', 'pets'], ['Kattsand', 'pets'], ['Hundgodis', 'pets'],
  // formatting / markers
  ['- [ ] Mjölk', 'dairy'], ['- [x] Bananer', 'produce'], ['[ ] Kaffe', 'breakfast'], ['* Ost', 'dairy'], ['• Ägg', 'dairy'], ['1. Pasta', 'pantry'],
  ['2 st Mjölk (laktosfri)', 'dairy'], ['500g köttfärs', 'meat'], ['Ägg x12', 'dairy'], ['MJÖLK', 'dairy'], ['mjolk', 'dairy'], ['agg', 'dairy'],
  ['Prästost', 'dairy'], ['Lök', 'produce'],
  // regressions fixed during development
  ['Wasabi', 'pantry'], ['Tonfisk i vatten', 'pantry'], ['Svamp till pasta', 'produce'], ['Brödrost', 'household'], ['Skinkstek', 'meat'],
  ['Pizzadeg', 'bakery'], ['Smetana', 'dairy'], ['Kesella', 'dairy'], ['Knäckebröd Wasa', 'bakery'], ['Muffinsformar', 'household'],
  ['Tårtljus', 'household'], ['Handdesinfektion', 'care'], ['Marabou mjölkchoklad', 'snacks'], ['Oatly Barista', 'dairy'], ['Gevalia kaffe', 'breakfast'],
  ['Majs på kolv', 'produce'], ['Burkmajs', 'pantry'], ['Present till Anna', 'other'], ['Blommor', 'other'],
];

const EN = [
  ['Bananas', 'produce'], ['Apples', 'produce'], ['Pears', 'produce'], ['3 oranges', 'produce'], ['Lemons', 'produce'], ['Tomatoes', 'produce'],
  ['Cherry tomatoes', 'produce'], ['Cucumber', 'produce'], ['Bell peppers', 'produce'], ['Red onion', 'produce'], ['Onions', 'produce'], ['Garlic', 'produce'],
  ['Potatoes', 'produce'], ['Sweet potatoes', 'produce'], ['Carrots', 'produce'], ['Broccoli', 'produce'], ['Cauliflower', 'produce'], ['Lettuce', 'produce'],
  ['Spinach', 'produce'], ['Avocados', 'produce'], ['Mushrooms', 'produce'], ['Strawberries', 'produce'], ['Blueberries', 'produce'], ['Ginger', 'produce'],
  ['Fresh parsley', 'produce'], ['Zucchini', 'produce'], ['Grapes', 'produce'], ['Spring onions', 'produce'], ['Garlic cloves', 'produce'], ['Pineapple', 'produce'],
  ['Bread', 'bakery'], ['Sourdough loaf', 'bakery'], ['Burger buns', 'bakery'], ['Bagels', 'bakery'], ['Croissants', 'bakery'], ['Garlic bread', 'bakery'],
  ['Naan bread', 'bakery'], ['Cheesecake', 'bakery'], ['Hot dog buns', 'bakery'],
  ['Ground beef', 'meat'], ['Minced beef', 'meat'], ['Chicken breast', 'meat'], ['Chicken thighs', 'meat'], ['Pork chops', 'meat'], ['Steak', 'meat'],
  ['Lamb', 'meat'], ['Turkey', 'meat'], ['Meatballs', 'meat'], ['Beef', 'meat'], ['Ribs', 'meat'], ['Burgers', 'meat'],
  ['Salmon', 'fish'], ['Cod', 'fish'], ['Shrimp', 'fish'], ['Prawns', 'fish'], ['Smoked salmon', 'fish'], ['Fish fillets', 'fish'], ['Mussels', 'fish'],
  ['Ham', 'deli'], ['Sliced ham', 'deli'], ['Bacon', 'deli'], ['Salami', 'deli'], ['Sausages', 'deli'], ['Hot dogs', 'deli'], ['Pepperoni', 'deli'],
  ['Hummus', 'deli'], ['Coleslaw', 'deli'], ['Potato salad', 'deli'], ['Roast beef', 'deli'], ['Chorizo', 'deli'],
  ['Milk', 'dairy'], ['Oat milk', 'dairy'], ['Almond milk', 'dairy'], ['Whole milk', 'dairy'], ['Yogurt', 'dairy'], ['Greek yogurt', 'dairy'], ['Butter', 'dairy'],
  ['Cheese', 'dairy'], ['Cheddar', 'dairy'], ['Eggs', 'dairy'], ['Dozen eggs', 'dairy'], ['Sour cream', 'dairy'], ['Cream', 'dairy'], ['Cream cheese', 'dairy'],
  ['Parmesan', 'dairy'], ['Feta', 'dairy'], ['Buttermilk', 'dairy'], ['Margarine', 'dairy'], ['Whipping cream', 'dairy'], ['Cottage cheese', 'dairy'],
  ['Ice cream', 'frozen'], ['Frozen peas', 'frozen'], ['Frozen spinach', 'frozen'], ['Frozen pizza', 'frozen'], ['French fries', 'frozen'], ['Fish fingers', 'frozen'],
  ['Peas', 'frozen'], ['Waffles', 'frozen'], ['Frozen berries', 'frozen'], ['Chicken nuggets', 'frozen'], ['Popsicles', 'frozen'], ['Vanilla ice cream', 'frozen'],
  ['Pasta', 'pantry'], ['Spaghetti', 'pantry'], ['Rice', 'pantry'], ['Basmati rice', 'pantry'], ['Canned tomatoes', 'pantry'], ['Chopped tomatoes', 'pantry'],
  ['Tomato paste', 'pantry'], ['Tomato sauce', 'pantry'], ['Pasta sauce', 'pantry'], ['Kidney beans', 'pantry'], ['Chickpeas', 'pantry'], ['Lentils', 'pantry'],
  ['Canned tuna', 'pantry'], ['Tuna', 'pantry'], ['Olive oil', 'pantry'], ['Vegetable oil', 'pantry'], ['Ketchup', 'pantry'], ['Mayonnaise', 'pantry'],
  ['Mustard', 'pantry'], ['Soy sauce', 'pantry'], ['Chicken stock', 'pantry'], ['Coconut milk', 'pantry'], ['Peanut butter', 'pantry'], ['Tomato soup', 'pantry'],
  ['Noodles', 'pantry'], ['Egg noodles', 'pantry'], ['Couscous', 'pantry'], ['Breadcrumbs', 'pantry'], ['Tortillas', 'pantry'], ['Salsa', 'pantry'], ['Pesto', 'pantry'],
  ['Balsamic vinegar', 'pantry'], ['Salad dressing', 'pantry'], ['Baked beans', 'pantry'], ['Canned peaches', 'pantry'], ['Apple sauce', 'pantry'], ['Chicken soup', 'pantry'],
  ['Salt', 'spices'], ['Black pepper', 'spices'], ['Pepper', 'spices'], ['Cinnamon', 'spices'], ['Sugar', 'spices'], ['Icing sugar', 'spices'], ['Flour', 'spices'],
  ['Baking powder', 'spices'], ['Vanilla extract', 'spices'], ['Yeast', 'spices'], ['Cocoa', 'spices'], ['Paprika', 'spices'], ['Cumin', 'spices'], ['Garlic powder', 'spices'],
  ['Brown sugar', 'spices'], ['Curry powder', 'spices'], ['Maple syrup', 'breakfast'], ['Cake mix', 'spices'], ['Pancake mix', 'spices'],
  ['Coffee', 'breakfast'], ['Ground coffee', 'breakfast'], ['Coffee beans', 'breakfast'], ['Tea', 'breakfast'], ['Green tea', 'breakfast'], ['Tea bags', 'breakfast'],
  ['Cereal', 'breakfast'], ['Cornflakes', 'breakfast'], ['Muesli', 'breakfast'], ['Granola', 'breakfast'], ['Oats', 'breakfast'], ['Porridge oats', 'breakfast'],
  ['Jam', 'breakfast'], ['Honey', 'breakfast'], ['Marmalade', 'breakfast'], ['Hot chocolate', 'breakfast'], ['Nutella', 'breakfast'],
  ['Chips', 'snacks'], ['Crisps', 'snacks'], ['Potato chips', 'snacks'], ['Tortilla chips', 'snacks'], ['Popcorn', 'snacks'], ['Peanuts', 'snacks'],
  ['Mixed nuts', 'snacks'], ['Almonds', 'snacks'], ['Cashews', 'snacks'], ['Chocolate', 'snacks'], ['Chocolate bar', 'snacks'], ['Candy', 'snacks'], ['Cookies', 'snacks'],
  ['Biscuits', 'snacks'], ['Crackers', 'snacks'], ['Raisins', 'snacks'], ['Gummy bears', 'snacks'], ['Rice cakes', 'snacks'], ['Licorice', 'snacks'], ['Pretzels', 'snacks'],
  ['Water', 'drinks'], ['Sparkling water', 'drinks'], ['Mineral water', 'drinks'], ['Soda', 'drinks'], ['Cola', 'drinks'], ['Orange juice', 'drinks'], ['Apple juice', 'drinks'],
  ['Juice', 'drinks'], ['Lemonade', 'drinks'], ['Beer', 'drinks'], ['Red wine', 'drinks'], ['Wine', 'drinks'], ['Tonic water', 'drinks'], ['Iced tea', 'drinks'],
  ['Ginger beer', 'drinks'], ['Energy drink', 'drinks'], ['Gin', 'drinks'], ['Vodka', 'drinks'], ['Prosecco', 'drinks'],
  ['Toilet paper', 'household'], ['Paper towels', 'household'], ['Dish soap', 'household'], ['Laundry detergent', 'household'], ['Fabric softener', 'household'],
  ['Trash bags', 'household'], ['Baking paper', 'household'], ['Aluminum foil', 'household'], ['Batteries', 'household'], ['Candles', 'household'], ['Napkins', 'household'],
  ['Sponges', 'household'], ['Bleach', 'household'], ['Dishwasher tablets', 'household'], ['Kitchen roll', 'household'], ['Light bulbs', 'household'], ['Cling film', 'household'],
  ['Toothpaste', 'care'], ['Toothbrush', 'care'], ['Shampoo', 'care'], ['Conditioner', 'care'], ['Body wash', 'care'], ['Soap', 'care'], ['Deodorant', 'care'],
  ['Diapers', 'care'], ['Hand cream', 'care'], ['Plasters', 'care'], ['Tampons', 'care'], ['Razors', 'care'], ['Sunscreen', 'care'], ['Vitamins', 'care'], ['Baby wipes', 'care'],
  ['Cotton pads', 'care'], ['Tissues', 'care'], ['Painkillers', 'care'], ['Mouthwash', 'care'],
  ['Cat food', 'pets'], ['Dog food', 'pets'], ['Cat litter', 'pets'], ['Dog treats', 'pets'],
  // regressions fixed during development
  ['Bicarbonate of soda', 'spices'], ['Mince pies', 'bakery'], ['Oven chips', 'frozen'], ['Formula milk', 'care'], ['Houmous', 'deli'], ['Weetabix', 'breakfast'],
  ['Fairy liquid', 'household'], ['Dried mango', 'snacks'], ['Chicken salad', 'deli'], ['Toilet duck', 'household'], ['Breath mints', 'snacks'], ['Hot dogs', 'deli'],
  ['Trash bags', 'household'], ['Bin bag', 'household'], ['Kitchen towel', 'household'], ['Tuna in oil', 'pantry'], ['Sauce for pasta', 'pantry'], ['Ready to eat chicken', 'meat'],
  ['Present for Anna', 'other'], ['Flowers', 'other'], ['Stamps', 'other'],
  // formatting / markers
  ['- [ ] Milk', 'dairy'], ['- [x] Bananas', 'produce'], ['2 lbs ground beef', 'meat'], ['1 gallon milk', 'dairy'], ['3x yogurt', 'dairy'], ['Eggs (free range)', 'dairy'],
];

let bad = 0, total = 0;
function run(name, list, lang) {
  const miss = [];
  for (const [input, want] of list) {
    total++;
    const got = G.classify(input, { lang }).id;
    if (got !== want) { bad++; miss.push(`  ${JSON.stringify(input)} -> ${got} (wanted ${want})`); }
  }
  console.log(`${name}: ${list.length - miss.length}/${list.length} ok`);
  miss.forEach(m => console.log(m));
}
run('Swedish (lang=sv)', SV, 'sv');
run('English (lang=en)', EN, 'en');
// Language independence: a Swedish list under lang=en and vice versa should still work
// ("paprika" is the one word that means a vegetable in Swedish and a spice in English).
run('Swedish list, lang=en', SV.filter(([i]) => !/^paprika$/i.test(i)), 'en');
run('English list, lang=sv', EN.filter(([i]) => !/^paprika$/i.test(i)), 'sv');
console.log(`\nTOTAL misses: ${bad} of ${total}`);
if (bad) console.log('FAIL classification misses');
process.exit(bad ? 1 : 0);
