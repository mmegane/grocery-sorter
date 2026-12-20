/* Grocery Sorter: the word list.
   This file is data only. Edit it to teach the sorter new words, then reload Standard Notes.

   Each category has one comma-separated string per language (en, sv). Syntax:
     word        matches the word itself, its plurals/definite forms, Swedish compound endings
                 (havremjölk -> mjölk) and word beginnings (bananer -> banan)
     =word       exact word or plain plural only (no compound / prefix matching)
     ^word       short stem that may also start a compound (laxfilé -> lax)
     !word       strong hint that outranks ordinary matches (e.g. "!frozen", "!fryst")
     two words   a phrase, matched as whole words
   Accents are ignored when matching (mjolk matches mjölk). Multi-word phrases are also matched
   in the singular. Categories are listed here in the default store order. */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};

  var CATS = [
    { id: 'produce',   en: 'Fruit & vegetables',      sv: 'Frukt & grönt' },
    { id: 'bakery',    en: 'Bread & bakery',          sv: 'Bröd & bageri' },
    { id: 'meat',      en: 'Meat & poultry',          sv: 'Kött & fågel' },
    { id: 'fish',      en: 'Fish & seafood',          sv: 'Fisk & skaldjur' },
    { id: 'deli',      en: 'Deli & cold cuts',        sv: 'Chark & pålägg' },
    { id: 'dairy',     en: 'Dairy & eggs',            sv: 'Mejeri & ägg' },
    { id: 'frozen',    en: 'Frozen',                  sv: 'Fryst' },
    { id: 'pantry',    en: 'Pantry & canned goods',   sv: 'Skafferi & konserver' },
    { id: 'spices',    en: 'Spices & baking',         sv: 'Kryddor & bakning' },
    { id: 'breakfast', en: 'Breakfast, coffee & tea', sv: 'Frukost, kaffe & te' },
    { id: 'snacks',    en: 'Snacks, nuts & sweets',   sv: 'Snacks, nötter & godis' },
    { id: 'drinks',    en: 'Drinks',                  sv: 'Drycker' },
    { id: 'household', en: 'Household & cleaning',    sv: 'Hushåll & städ' },
    { id: 'care',      en: 'Personal care & baby',    sv: 'Hygien & barn' },
    { id: 'pets',      en: 'Pets',                    sv: 'Husdjur' },
    { id: 'other',     en: 'Other',                   sv: 'Övrigt' }
  ];

  var WORDS = {
    produce: {
      en: 'spring greens, mixed salad, banana, apple, =pear, orange, tangerine, mandarin, clementine, satsuma, lemon, =lime, grapefruit, grape, ' +
          'melon, watermelon, pineapple, mango, avocado, kiwi, peach, nectarine, =plum, apricot, cherry, cherries, ' +
          'strawberr, blueberr, raspberr, blackberr, cranberr, berries, =fig, pomegranate, papaya, rhubarb, tomato, ' +
          'cucumber, bell pepper, red pepper, green pepper, yellow pepper, peppers, lettuce, iceberg, romaine, rocket, ' +
          'arugula, spinach, kale, chard, cabbage, cauliflower, broccoli, brussels sprouts, asparagus, celery, parsnip, ' +
          'beetroot, =beet, carrot, potato, sweet potato, onion, shallot, garlic, garlic cloves, garlic clove, leek, ' +
          'spring onion, scallion, ginger, chilli, chili, courgette, zucchini, aubergine, eggplant, corn on the cob, ' +
          'green beans, mushroom, champignon, chanterelle, fennel, artichoke, bok choy, pak choi, parsley, =dill, ' +
          'coriander, cilantro, basil, chives, =mint, herbs, sprouts, pumpkin, butternut, fruit, vegetable, veggies, ' +
          'salad, lemongrass, radish, turnip, swede, kohlrabi, okra, endive, fruit salad',
      sv: 'majs på kolv, banan, äpple, päron, apelsin, mandarin, clementin, citron, =lime, grapefrukt, vindruv, druv, melon, ' +
          'vattenmelon, ananas, mango, avokado, kiwi, persik, nektarin, plommon, aprikos, körsbär, jordgubb, blåbär, ' +
          'hallon, björnbär, lingon, krusbär, vinbär, fikon, granatäpple, passionsfrukt, papaya, rabarber, tomat, ' +
          'körsbärstomat, gurk, paprik, paprika, röd paprika, gul paprika, grön paprika, orange paprika, sallad, salladsmix, isbergssallad, romansallad, rucola, ruccola, ' +
          'spenat, mangold, grönkål, kål, vitkål, rödkål, spetskål, blomkål, broccoli, brysselkål, sparris, selleri, ' +
          'stjälkselleri, rotselleri, palsternacka, rödbet, morot, morött, potatis, sötpotatis, lök, lökar, gul lök, ' +
          'rödlök, vitlök, purjolök, salladslök, schalottenlök, vårlök, ingefära, chili, squash, zucchini, aubergine, ' +
          'majskolv, äggplanta, haricots verts, gröna bönor, sockerärtor, champinjon, =svamp, kantarell, shiitake, fänkål, ' +
          'kronärtskocka, pak choi, persilja, =dill, koriander, basilika, gräslök, mynta, groddar, pumpa, butternut, ' +
          'frukt, grönsak, rotfrukt, rotsak, citrongräs, rädis, rättika, kålrot, kålrabbi, okra, endiv, bladsallad, ' +
          'babyspenat, örter, fruktsallad, pepparrot'
    },
    bakery: {
      en: 'mince pies, =loaf, loaves, seeded loaf, bread, baguette, ciabatta, sourdough, =bun, burger buns, hamburger buns, hot dog buns, bagel, croissant, ' +
          'pastry, pastries, muffin, scone, pita, pitta, naan, flatbread, toast, english muffin, cake, donut, ' +
          'doughnut, cinnamon roll, cinnamon bun, pizza base, pizza dough, brioche, crumpet, danish pastry, brownie, ' +
          'crispbread, =roll, rye bread',
      sv: 'pizzadeg, =wasa, =pågen, bröd, limpa, limpor, fralla, frallor, baguette, ciabatta, focaccia, surdeg, tunnbröd, knäckebröd, ' +
          'hamburgerbröd, korvbröd, pitabröd, naan, =bulle, =bullar, kanelbulle, kanelbullar, kardemummabulle, ' +
          'kardemummabullar, vetebulle, vetebullar, croissant, wienerbröd, tårta, bakelse, muffin, semla, semlor, ' +
          'kringla, toast, toastbröd, rostat bröd, formfranska, scones, bagel, pizzabotten, tårtbotten, brioche, ' +
          'sockerkaka, lussekatt'
    },
    meat: {
      en: 'meat, beef, ground beef, minced beef, minced meat, mince, steak, sirloin, ribeye, pork, pork chop, ' +
          '=chops, =ribs, spare ribs, lamb, veal, chicken, chicken breast, chicken thigh, chicken thighs, drumsticks, ' +
          '=wings, turkey, duck, venison, burger, hamburger, meatballs, =roast, brisket, liver, ground turkey, ' +
          'ground pork, ground lamb, stew meat, pulled pork',
      sv: 'skinkstek, kött, nötkött, nötfärs, köttfärs, blandfärs, fläskfärs, kycklingfärs, lammfärs, kalkonfärs, =färs, ' +
          'högrev, entrecôte, oxfilé, ryggbiff, biff, fläsk, fläskfilé, fläskkarré, karré, kotlett, revben, ' +
          'revbensspjäll, kassler, kyckling, kycklingfilé, kycklingbröst, kycklinglår, kycklingvingar, ' +
          'kycklingklubbor, kalkon, =anka, ankbröst, lamm, lammkött, viltkött, älgkött, hjort, renkött, köttbullar, ' +
          'köttbulle, gulaschkött, grytbitar, =stek, oxstek, fläskstek, lammstek, kalvstek, julstek, hamburgare, burgare, =lever, ytterfilé, ' +
          'innerfilé, flankstek, =bog, pulled pork, kebabkött, grillspett, oxkind'
    },
    fish: {
      en: 'crab meat, crab sticks, fish, salmon, =cod, haddock, trout, herring, mackerel, seafood, shrimp, prawn, =crab, lobster, mussels, ' +
          'oysters, squid, scallops, smoked salmon, fish fillet, sea bass, halibut, plaice, pollock, calamari, ' +
          'crayfish, swordfish',
      sv: 'löjrom, stenbitsrom, forellrom, krabbklor, krabbkött, fisk, ^lax, torsk, =sej, kolja, rödspätta, sill, strömming, makrill, röding, öring, gös, abborre, gädda, ' +
          'havskatt, skaldjur, räkor, räka, krabba, krabbor, kräftor, kräftstjärtar, hummer, musslor, ostron, ' +
          'bläckfisk, gravad lax, gravlax, rökt lax, surströmming, fiskfilé, kammusslor, pangasius, tilapia, ' +
          'hälleflundra, piggvar, lutfisk, sushi'
    },
    deli: {
      en: 'houmous, tofu, tempeh, quorn, veggie burger, chicken salad, egg salad, prawn salad, caesar salad, falafel, =ham, cold cuts, deli meat, sliced turkey, sliced ham, salami, prosciutto, serrano, chorizo, sausage, ' +
          'hot dog, frankfurter, bacon, =pate, mortadella, roast beef, pepperoni, ready meal, hummus, guacamole, ' +
          'potato salad, coleslaw, pasta salad, tuna salad, liver pate, pastrami, bratwurst, caviar, cooked ham, smoked ham, ' +
          'parma ham, =deli, lunch meat',
      sv: 'falafel, tofu, tempeh, quorn, vegobullar, vegoburgare, äggsallad, skinka, kokt skinka, rökt skinka, serranoskinka, parmaskinka, salami, korv, bratwurst, chorizo, bacon, ' +
          'pålägg, leverpastej, pastej, mortadella, rostbiff, kalkonbröst, kalkonpålägg, kycklingpålägg, sylta, ' +
          'hummus, färdigrätt, färdigmat, potatissallad, pastasallad, räksallad, kycklingsallad, tonfisksallad, ' +
          'coleslaw, kaviar, smörgåskaviar, pepperoni, guacamole, =dipp, pastrami, leverkorv, salsiccia'
    },
    dairy: {
      en: 'oatly, alpro, arla, milk, oat milk, almond milk, soy milk, oat drink, whole milk, skimmed milk, semi skimmed, yogurt, yoghurt, ' +
          'greek yogurt, quark, sour cream, creme fraiche, =cream, double cream, single cream, whipping cream, ' +
          'heavy cream, butter, margarine, cheese, cheddar, mozzarella, parmesan, brie, camembert, feta, halloumi, ' +
          'cream cheese, ricotta, mascarpone, cottage cheese, =egg, eggs, kefir, gouda, emmental, gruyere, ' +
          'blue cheese, goat cheese, tzatziki, ghee, dairy, grated cheese, sliced cheese',
      sv: 'kesella, smetana, skummis, jogurt, oatly, alpro, valio, arla, mjölk, mellanmjölk, lättmjölk, standardmjölk, minimjölk, havredryck, mandeldryck, sojadryck, ' +
          'kokosdryck, risdryck, havremjölk, filmjölk, =fil, naturell fil, yoghurt, yogurt, kvarg, gräddfil, ' +
          'crème fraiche, grädde, vispgrädde, matlagningsgrädde, kaffegrädde, havregrädde, =smör, bordssmör, ' +
          'bregott, margarin, ^ost, hushållsost, cheddar, mozzarella, parmesan, brie, camembert, fetaost, feta, ' +
          'halloumi, färskost, ricotta, mascarpone, philadelphia, keso, cottage cheese, ^ägg, hönsägg, mjukost, ' +
          'ostskivor, riven ost, tzatziki, kefir, a fil, gouda, emmentaler, gruyère, prästost, herrgårdsost, ' +
          'västerbottensost, grevé, mejeri, kärnmjölk'
    },
    frozen: {
      en: 'oven chips, oven fries, bag of ice, ice lollies, ice pops, ice pop, pierogi, lasagna, findus, !frozen, ice cream, popsicle, ice lolly, fish fingers, fish sticks, french fries, =fries, frozen pizza, ' +
          'nuggets, waffles, puff pastry, pie crust, =peas, sorbet, gelato, ice cubes, hash browns, spring rolls, ' +
          'dumplings, =pizza',
      sv: 'pyttipanna, findus, !fryst, !frysta, glass, glasspinne, fiskpinnar, fiskgratäng, pommes, pommes frites, ugnspommes, ' +
          'frysta grönsaker, wokgrönsaker, grönsaksblandning, ärtor, smördeg, pajdeg, våfflor, nuggets, ' +
          'panerad fisk, pytt i panna, lasagne, =pizza, glasstårta, dumplings, gyoza, frysbär'
    },
    pantry: {
      en: 'sun dried tomatoes, roasted peppers, artichoke hearts, instant mash, stuffing, christmas pudding, dolmio, chopped toms, knorr, wasabi, orzo, gnocchi, ravioli, tortellini, linguine, farfalle, rigatoni, cannelloni, lasagna sheets, wraps, barilla, heinz, santa maria, old el paso, pasta, spaghetti, macaroni, penne, fusilli, tagliatelle, lasagne sheets, noodles, =rice, basmati, ' +
          'jasmine rice, risotto, couscous, bulgur, quinoa, lentils, chickpeas, beans, kidney beans, black beans, ' +
          'baked beans, butter beans, canned tomatoes, chopped tomatoes, tomato paste, tomato puree, passata, ' +
          'tomato sauce, pasta sauce, pesto, !canned, !tinned, tuna, sardines, anchovies, sweetcorn, olives, capers, ' +
          'soup, stock, stock cube, broth, bouillon, coconut milk, coconut cream, =oil, olive oil, vegetable oil, ' +
          'sunflower oil, rapeseed oil, vinegar, balsamic, mustard, ketchup, mayonnaise, mayo, soy sauce, ' +
          'fish sauce, oyster sauce, sriracha, hot sauce, tabasco, sauce, dressing, salad dressing, tortilla, ' +
          'taco shells, taco kit, salsa, peanut butter, tahini, breadcrumbs, panko, polenta, split peas, ' +
          'apple sauce, applesauce, pickles, gherkins, chutney, nut butter, almond butter, gravy, instant noodles, ' +
          'ramen, egg noodles, rice noodles, wild rice, sushi rice, canned corn, canned fish',
      sv: 'sambal oelek, bovete, knorr, wasabi, burkmajs, sockermajs, tortillabröd, wraps, hirs, barilla, heinz, santa maria, old el paso, pasta, spagetti, makaroner, penne, fusilli, tagliatelle, lasagneplattor, nudlar, nudel, risnudlar, ' +
          'äggnudlar, ris, basmatiris, jasminris, risotto, arborio, couscous, bulgur, quinoa, linser, kikärtor, ' +
          'bönor, kidneybönor, vita bönor, svarta bönor, brända bönor, sojabönor, hela tomater, krossade tomater, ' +
          'passerade tomater, tomatpuré, tomatsås, pastasås, pesto, !konserv, tonfisk, sardiner, sardin, ansjovis, ' +
          'fiskbullar, =majs, majskorn, oliver, kapris, soppa, soppor, buljong, fond, kokosmjölk, kokosgrädde, ' +
          'olja, olivolja, vinäger, balsamico, ättika, senap, ketchup, majonnäs, sojasås, ostronsås, fisksås, ' +
          'srirachasås, chilisås, tabasco, sås, dressing, tortilla, tacoskal, salsa, jordnötssmör, nötsmör, ' +
          'mandelsmör, tahini, ströbröd, panko, polenta, gula ärtor, äppelmos, saltgurka, smörgåsgurka, ' +
          'inlagd gurka, inlagda gurkor, pickles, chutney, gryn, mannagryn, ramen, falafelmix, tacokit, kokosolja'
    },
    spices: {
      en: 'bicarbonate of soda, coconut flakes, mixed herbs, dried herbs, salt, sea salt, pepper, black pepper, white pepper, spices, spice, seasoning, paprika, cinnamon, ' +
          'cardamom, =cloves, nutmeg, turmeric, cumin, thyme, rosemary, oregano, bay leaves, bay leaf, curry, ' +
          'curry paste, garam masala, chili flakes, chilli flakes, chili powder, chilli powder, cayenne, ' +
          'garlic powder, onion powder, sugar, caster sugar, icing sugar, brown sugar, vanilla sugar, ' +
          'baking powder, baking soda, bicarbonate, yeast, vanilla extract, vanilla, cocoa, cocoa powder, ' +
          'baking chocolate, marzipan, gelatin, gelatine, cornstarch, cornflour, sprinkles, cake mix, ' +
          'pancake mix, flour, plain flour, self raising flour, syrup, golden syrup, food colouring, almond flour, ' +
          'ground almonds, desiccated coconut, mixed spice, allspice, cream of tartar, bread flour',
      sv: 'salt, havssalt, flingsalt, jodsalt, peppar, svartpeppar, vitpeppar, kryddor, krydda, kryddblandning, ' +
          'paprikapulver, kanel, kardemumma, kryddnejlika, nejlikor, muskot, gurkmeja, spiskummin, kummin, ' +
          'timjan, rosmarin, oregano, lagerblad, curry, currypasta, garam masala, chiliflingor, chilipulver, ' +
          'cayennepeppar, vitlökspulver, lökpulver, grillkrydda, tacokrydda, pizzakrydda, vaniljsocker, socker, ' +
          'strösocker, florsocker, farinsocker, pärlsocker, bakpulver, bikarbonat, natron, jäst, torrjäst, ' +
          'vaniljextrakt, vaniljstång, vanilj, kakao, bakchoklad, mandelmassa, marsipan, gelatin, gelatinblad, ' +
          'maizena, majsstärkelse, potatismjöl, strössel, kakmix, pannkaksmix, muffinsmix, mjöl, vetemjöl, ' +
          'rågmjöl, sirap, kokosflingor, korianderfrö, dillfrö, kryddpeppar, saffran'
    },
    breakfast: {
      en: 'weetabix, shreddies, cheerios, marmite, vegemite, twinings, lipton, pukka, yogi tea, gevalia, lavazza, nescafe, kelloggs, cereal, cornflakes, corn flakes, muesli, granola, =oats, porridge, porridge oats, oatmeal, =jam, ' +
          'marmalade, honey, nutella, chocolate spread, maple syrup, coffee, ground coffee, coffee beans, ' +
          'instant coffee, coffee filters, coffee pods, coffee capsules, =tea, green tea, black tea, herbal tea, ' +
          'tea bags, teabags, hot chocolate, chia seeds, flax seeds, sunflower seeds, pumpkin seeds, sesame seeds',
      sv: 'gevalia, zoegas, lavazza, löfbergs, nescafe, twinings, lipton, pukka, yogi tea, kelloggs, flingor, cornflakes, müsli, granola, havregryn, gröt, havregrynsgröt, mannagrynsgröt, sylt, marmelad, ' +
          'honung, nutella, nougat, kaffe, bryggkaffe, kaffebönor, snabbkaffe, kaffefilter, kaffekapslar, =te, ' +
          'grönt te, svart te, örtte, tepåsar, teblad, kakaodryck, chiafrön, linfrön, solrosfrön, pumpafrön, ' +
          'sesamfrön, frukostflingor'
    },
    snacks: {
      en: 'rich tea, digestive, wafers, prunes, sultanas, currants, dried mango, dried cranberries, dried figs, dried bananas, =mints, breath mints, pork scratchings, pork rinds, hobnobs, jaffa cakes, walkers, marabou, daim, cloetta, fazer, toblerone, snickers, twix, bounty, lindt, haribo, kitkat, oreo, pringles, doritos, cheetos, lays, chips, crisps, potato chips, tortilla chips, nachos, popcorn, =nuts, peanuts, cashews, almonds, walnuts, ' +
          'hazelnuts, pistachios, pecans, raisins, dried fruit, dried apricots, =dates, candy, sweets, chocolate, ' +
          'chocolate bar, =gum, chewing gum, licorice, liquorice, biscuits, cookies, crackers, rice cakes, ' +
          'protein bar, granola bar, snack, snacks, trail mix, mixed nuts, pretzels, cheese puffs, marshmallows, ' +
          'gummy bears, jelly beans, lollipops',
      sv: 'digestive, marabou, daim, dajm, dajmkakor, cloetta, fazer, toblerone, snickers, twix, bounty, lindt, haribo, ahlgrens bilar, läkerol, malaco, kitkat, oreo, ballerina, pringles, doritos, cheetos, lays, estrella, olw, sötmandel, sviskon, aprikoser torkade, chips, ostbågar, ostbåge, påskägg, popcorn, nötter, jordnötter, cashew, cashewnötter, =mandel, mandlar, valnötter, ' +
          'hasselnötter, pistagenötter, pistage, russin, torkad frukt, torkade aprikoser, =dadlar, godis, ' +
          'lösgodis, chokladkaka, choklad, praliner, konfekt, lakrits, tuggummi, pastiller, =kola, karameller, ' +
          'geléhallon, gummibjörnar, vingummi, kex, digestivekex, havrekex, =kakor, småkakor, chokladkex, ' +
          'pepparkakor, mariekex, =rån, riskakor, mellanmål, proteinbar, müslibar, energibar, nachochips, ' +
          'tortillachips, snacks, sötsaker, marshmallows, nötmix, studentmix, saltstänger, salta pinnar'
    },
    drinks: {
      en: 'robinsons, elderflower, fever tree, red bull, monster energy, =ipa, =stout, pepsi max, ramlösa, loka, =water, sparkling water, mineral water, =soda, soda water, =cola, pepsi, coke, fanta, sprite, lemonade, ' +
          'juice, orange juice, apple juice, cordial, energy drink, sports drink, ice tea, iced tea, iced coffee, ' +
          'kombucha, tonic, tonic water, ginger ale, ginger beer, =beer, lager, =ale, cider, =wine, red wine, ' +
          'white wine, rosé, prosecco, champagne, vodka, whisky, whiskey, =gin, =rum, liqueur, smoothie, ' +
          'soft drink, drink, sparkling wine, club soda, seltzer, beverage',
      sv: 'ramlösa, loka, red bull, monster energy, kolsyrat, pepsi max, cider päron, vatten, mineralvatten, kolsyrat vatten, bubbelvatten, läsk, =cola, pepsi, fanta, sprite, juice, ' +
          'apelsinjuice, äppeljuice, saft, dryck, drycker, energidryck, sportdryck, ice tea, iste, kombucha, ' +
          'tonic, tonicvatten, ginger beer, sodavatten, =öl, folköl, lättöl, alkoholfri öl, cider, =vin, rödvin, ' +
          'vitt vin, vitvin, rosévin, mousserande, bubbel, champagne, sprit, vodka, whisky, =gin, likör, lemonad, ' +
          'smoothie, pommac, julmust, påskmust, bordsvatten, grappa, cognac, snaps, glögg, blandsaft'
    },
    household: {
      en: 'fairy liquid, finish tablets, domestos, =cif, dettol, andrex, lightbulb, greaseproof paper, rubber gloves, scourer, tealights, tea lights, toilet duck, toilet paper, toilet roll, loo roll, paper towels, kitchen roll, kitchen paper, napkins, dish soap, ' +
          'washing up liquid, dishwasher tablets, dishwasher tabs, laundry detergent, washing powder, ' +
          'fabric softener, bleach, all purpose cleaner, cleaner, cleaning, sponge, dishcloth, trash bags, ' +
          'bin bags, garbage bags, freezer bags, sandwich bags, cling film, plastic wrap, aluminium foil, ' +
          'aluminum foil, =foil, baking paper, parchment paper, candles, =matches, =lighter, batteries, battery, ' +
          'light bulb, detergent, washing liquid, dishwasher salt, rinse aid, air freshener, toilet cleaner, ' +
          'glass cleaner, kitchen towels, zip bags, bin liners, serviettes, laundry',
      sv: 'muffinsformar, frysburkar, tårtljus, födelsedagsljus, tvättsvamp, skurborste, toalettborste, disktrasor, borste, brödrost, toalettpapper, toapapper, hushållspapper, hushållsrulle, kökspapper, servetter, servett, diskmedel, ' +
          'maskindiskmedel, diskmaskinstabletter, diskmaskinsmedel, tvättmedel, sköljmedel, fläckborttagare, ' +
          'allrengöring, rengöringsmedel, =städ, disktrasa, skurtrasa, disksvamp, diskborste, soppåsar, ' +
          'plastpåsar, fryspåsar, bakplåtspapper, aluminiumfolie, folie, plastfolie, smörgåspåsar, =ljus, ' +
          'värmeljus, blockljus, tändstickor, tändare, batterier, batteri, glödlampa, glödlampor, wc rengöring, ' +
          'toalettrengöring, fönsterputs, avkalkning, glansmedel, diskmaskinssalt, doftspray, avloppsrensare, ' +
          'mopp, dammsugarpåsar, kökshanddukar, papper'
    },
    care: {
      en: 'formula milk, travel sickness tablets, kleenex, sudocrem, calpol, nurofen, panadol, vicks, shaving gel, toothpaste, toothbrush, dental floss, floss, mouthwash, shampoo, conditioner, body wash, shower gel, ' +
          '=soap, hand soap, deodorant, razor, shaving foam, shaving cream, cotton pads, cotton buds, cotton swabs, ' +
          'tampons, =pads, sanitary pads, condoms, =lotion, hand cream, face cream, moisturizer, moisturiser, ' +
          'sunscreen, sun cream, lip balm, vaseline, plasters, band aids, painkillers, paracetamol, ibuprofen, ' +
          'vitamin, nasal spray, throat lozenges, diapers, nappies, baby wipes, wet wipes, baby food, =formula, ' +
          'tissue, hairspray, hair gel, makeup remover, face wash, hand sanitizer, sanitiser, ' +
          'contact lens solution, sunblock, aftershave, panty liners, q tips, cotton wool',
      sv: 'magnesium, kosttillskott, omega 3, handdesinfektion, desinfektion, tandkräm, tandpasta, tandborste, tandtråd, tandpetare, munskölj, schampo, =balsam, duschtvål, ' +
          'duschkräm, tvål, handtvål, flytande tvål, deodorant, =deo, rakhyvel, rakblad, rakskum, bomullstussar, ' +
          'bomullspads, bomull, tampong, tamponger, bindor, trosskydd, mensskydd, kondom, hudkräm, handkräm, ' +
          'ansiktskräm, kräm, solskydd, solkräm, läppbalsam, vaselin, plåster, huvudvärkstablett, värktabletter, ' +
          'alvedon, ipren, treo, vitamin, nässpray, halstabletter, blöjor, blöja, våtservetter, barnmat, välling, ' +
          'modersmjölksersättning, =napp, hårspray, hårgel, sminkborttagning, ansiktstvätt, handsprit, ' +
          'linsvätska, rakvatten, bomullspinnar'
    },
    pets: {
      en: 'guinea pig food, rabbit food, bird feed, cat food, dog food, cat litter, dog treats, cat treats, pet food, bird seed, rawhide, dog chew, ' +
          '=litter, kitty litter, dog biscuits, fish food, hamster food, =pet',
      sv: 'fågelmat, kattmat, hundmat, kattsand, hundgodis, kattgodis, djurmat, fågelfrö, tuggben, hundben, husdjur, ' +
          'kattleksak, hundleksak, foder, torrfoder, våtfoder, kattström, kattströ'
    }
  };

  GS.wordlist = { categories: CATS, dictionary: WORDS };
  if (typeof module === 'object' && module.exports) module.exports = GS;
})(typeof self !== 'undefined' ? self : globalThis);
