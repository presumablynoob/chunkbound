//Fills the tags that sort JEI's ingredient list into sections. Chunkbound:
//Enhanced reads them (jei.sortSections in config/chunkbound_enhanced-client.toml)
//and puts each tag's items together at the front of the item list, in the
//order listed there, ahead of JEI's own sort:
//
//  swords, pickaxes, axes, shovels, hoes, tools (everything else you hold to use
//  or fight with), helmets, chestplates, leggings, boots, armor (horse and wolf
//  armor), shields, foods, nether foods, end foods
//
//An item in several of the tags goes in the first one listed, so the broad tools
//and armor tags only collect what the narrower ones before them did not. Inside
//a section JEI's own stages apply, so vanilla comes first (Minecraft heads the
//mod sort order) in creative-menu order, wood to netherite, then modded tiers.
//
//Shipped tags miss too much on their own: many modded tools, weapons, armor and
//foods are in no c: tag at all. So each tag is the matching shipped tags plus a
//predicate over the item registry by item class or food component, which also
//covers whatever a mod adds later.
//
//The tags are synced to the client on join, which is where JEI reads them.
//Retired items get added too and stripped again by Reliable Recipes'
//hidden-item pass, like every other tag.

ServerEvents.tags('item', event => {
  const BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const DataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
  const ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
  const item = name => Java.loadClass(`net.minecraft.world.item.${name}`)
  const SwordItem = item('SwordItem')
  const PickaxeItem = item('PickaxeItem')
  const AxeItem = item('AxeItem')
  const ShovelItem = item('ShovelItem')
  const HoeItem = item('HoeItem')
  const DiggerItem = item('DiggerItem')
  const ShearsItem = item('ShearsItem')
  const FishingRodItem = item('FishingRodItem')
  const BrushItem = item('BrushItem')
  const FlintAndSteelItem = item('FlintAndSteelItem')
  const ProjectileWeaponItem = item('ProjectileWeaponItem')
  const TridentItem = item('TridentItem')
  const MaceItem = item('MaceItem')
  const ShieldItem = item('ShieldItem')
  const ArmorItem = item('ArmorItem')
  const PotionItem = item('PotionItem')
  const BlockItem = item('BlockItem')

  //Classes that make something a food without a food component. Missing mods
  //are skipped. Blocks: food that is placed and eaten off the block (cakes, pies,
  //feasts, Let's Do's plated dishes and Corn Expansion's popcorn bags).
  const classes = names => names.map(n => { try { return Java.loadClass(n) } catch (e) { return null } })
    .filter(c => c !== null)
  const EATEN_BLOCKS = classes([
    'net.minecraft.world.level.block.CakeBlock',
    'vectorwing.farmersdelight.common.block.FeastBlock',
    'vectorwing.farmersdelight.common.block.PieBlock',
    'umpaz.brewinandchewin.common.block.PizzaBlock',
    'umpaz.brewinandchewin.common.block.CheeseWheelBlock',
    'umpaz.brewinandchewin.common.block.UnripeCheeseWheelBlock',
    'umpaz.brewinandchewin.common.block.FieryFonduePotBlock',
    'com.baisylia.cookscollection.block.custom.RusticLoafBlock',
    'com.bmt.kaleidoscope_chinesefood.block.MooncakeBlock',
    'com.soytutta.mynethersdelight.common.block.feasts.BreadLoafBlock',
    'com.soytutta.mynethersdelight.common.block.feasts.MagmaCakeBlock',
    'com.soytutta.mynethersdelight.common.block.feasts.StuffedHoglinBlock',
    'net.bunten.enderscape.block.ChorusCakeRollBlock',
    'com.github.ysbbbbbb.kaleidoscopecookery.block.food.FoodBlock',
    'com.github.ysbbbbbb.kaleidoscopecookery.block.decoration.StackableFoodBlock',
    'net.satisfy.bakery.core.block.BlankCakeBlock',
    'net.satisfy.bakery.core.block.PieBlock',
    'net.satisfy.bakery.core.block.CupcakeBlock',
    'net.satisfy.bakery.core.block.CookieBlock',
    'net.satisfy.bakery.core.block.ChocolateBoxBlock',
    'net.satisfy.foundation.food.FoodBlock',
    'net.satisfy.foundation.food.IngredientEffectFoodBlock',
    'net.satisfy.foundation.block.SliceableCakeBlock',
    'net.satisfy.foundation.block.EatableBoxBlock',
    'net.satisfy.foundation.block.StackableEatableBlock'
  ])
  //Items: pet and animal food, and Let's Do's own food and drink classes.
  const FOOD_ITEMS = classes([
    'net.satisfy.farm_and_charm.core.item.CatFoodItem',
    'net.satisfy.farm_and_charm.core.item.DogFoodItem',
    'net.satisfy.farm_and_charm.core.item.HorseFodderItem',
    'net.satisfy.farm_and_charm.core.item.ChickenFeedItem',
    'vectorwing.farmersdelight.common.item.DogFoodItem',
    'vectorwing.farmersdelight.common.item.HorseFeedItem',
    'net.satisfy.foundation.food.EffectFoodItem',
    'net.satisfy.foundation.food.EffectDrinkItem',
    'net.satisfy.foundation.food.IngredientEffectFoodItem',
    'net.satisfy.foundation.food.PlaceableDrinkItem',
    'net.satisfy.foundation.food.PlaceableEffectFoodItem',
    'net.satisfy.foundation.food.PlaceableIngredientEffectFoodItem'
  ])

  //Foods with no food class or block to tell them by, matched on the full id:
  //KC's plates of food and fruit platters (but not Farmer Chest Plate, which is
  //armor), KC's tea bags, and Farm & Charm's cat and dog food bags.
  const FOOD_IDS = [
    /^kaleidoscope_cookery:(?!farmer_chest_plate$)[a-z_]+_(plate|platter)$/,
    /^kaleidoscope_cookery:[a-z_]+_tea_bag$/,
    /^farm_and_charm:(cat|dog)_food_bag$/
  ]
  //Cooking ingredients that are plain items in no shared tag: grains, salt and
  //oil, tea leaves and coffee beans, raw dishes waiting to be cooked, and the
  //Nether and End mods' mob parts that exist only to be cooked. Found by listing
  //every item the food mods' stations take that nothing else put in a section,
  //then dropping tools, seeds, wild plants, world blocks and materials (straw,
  //tree bark, hides, tusks). Ids that are not registered are skipped below, so
  //a removed mod leaves nothing to clean up here. Listing one that turns out to
  //be edible already changes nothing.
  const INGREDIENTS = [
    'minecraft:wheat', 'minecraft:sugar', 'minecraft:cocoa_beans', 'minecraft:egg',
    'bakery:cake_dough', 'bakery:sweet_dough', 'bakery:sponge_sheet', 'bakery:cornet_shell',
    'cornexpansion:cornmeal', 'cornexpansion:dried_corn', 'cornexpansion:dried_kernels',
    'cookscollection:cooking_oil', 'cookscollection:salt',
    'farm_and_charm:barley', 'farm_and_charm:oat', 'farm_and_charm:kernels', 'farm_and_charm:yeast',
    'farmersdelight:rice',
    'herbalbrews:coffee_beans', 'herbalbrews:dried_black_tea', 'herbalbrews:dried_green_tea',
    'herbalbrews:dried_oolong_tea', 'herbalbrews:rooibos_leaf', 'herbalbrews:yerba_mate_leaf',
    'herbalbrews:lavender_blossom',
    'kaleidoscope_cookery:fresh_tea_leaves', 'kaleidoscope_cookery:dried_tea_leaves',
    'kaleidoscope_cookery:raw_meatball', 'kaleidoscope_cookery:raw_zongzi',
    'kaleidoscope_cookery:raw_bamboo_tube_rice', 'kaleidoscope_cookery:stuffed_dough_food',
    'kaleidoscope_chinesefood:salt', 'kaleidoscope_chinesefood:raw_steamed_rice_rolls',
    'kaleidoscope_chinesefood:raw_bamboo_steamed_egg',
    'kaleidoscope_nether:blaze_heart', 'kaleidoscope_nether:ghast_tentacle', 'kaleidoscope_nether:star_dust',
    'kaleidoscope_nether:wither_rib', 'kaleidoscope_nether:soul_pepper', 'kaleidoscope_nether:raw_strider_meat',
    'mynethersdelight:ghasmati', 'mynethersdelight:pepper_powder', 'mynethersdelight:raw_stuffed_hoglin',
    'kaleidoscope_end:dragon_dust', 'kaleidoscope_end:dragon_egg_liquid', 'kaleidoscope_end:chorus_petal',
    'kaleidoscope_end:ender_mint', 'kaleidoscope_end:optic_nerve', 'kaleidoscope_end:void_conch',
    'kaleidoscope_end:shulker_shell_meat', 'kaleidoscope_end:raw_ender_dragon_meat',
    'kaleidoscope_end:raw_endermite_meat',
    'endersdelight:ender_shard', 'endersdelight:sight_fragments', 'endersdelight:enderman_sight'
  ]
  //Tags whose items count as food. c:foods, plus ingredients that are plain
  //items with no food component: flour (both spellings are in use) and Bakery's
  //jams, which are placed as blocks but never eaten off them.
  const FOOD_TAGS = ['c:foods', 'c:flour', 'c:flours', 'c:jams']

  //Foods are split into overworld, nether and end sections: by mod for the
  //Nether and End food mods, else by a word in the id.
  const NETHER_MODS = ['kaleidoscope_nether', 'mynethersdelight']
  const END_MODS = ['kaleidoscope_end', 'endersdelight', 'enderscape', 'unusualend']
  const NETHER_WORDS = ['nether', 'crimson', 'warped', 'blaze', 'ghast', 'ghasta', 'hoglin', 'zoglin',
    'strider', 'striderloaf', 'magma', 'piglin', 'soul', 'wither', 'basalt', 'lava']
  const END_WORDS = ['end', 'ender', 'enderman', 'endermite', 'chorus', 'shulker', 'purpur', 'dragon', 'void']
  const realm = id => {
    let ns = id.substring(0, id.indexOf(':'))
    let path = id.substring(id.indexOf(':') + 1)
    if (NETHER_MODS.includes(ns)) return 'nether_foods'
    if (END_MODS.includes(ns)) return 'end_foods'
    let words = path.split(/[_\/]/)
    if (words.some(w => END_WORDS.includes(w))) return 'end_foods'
    if (words.some(w => NETHER_WORDS.includes(w))) return 'nether_foods'
    return 'foods'
  }

  const tag = name => `chunkbound:jei_sort/${name}`
  //Armor pieces by equipment slot name.
  const PIECES = { head: 'helmets', chest: 'chestplates', legs: 'leggings', feet: 'boots' }

  //Tag references resolve when the tag loads, so this needs no tag lookups here.
  event.add(tag('swords'), '#minecraft:swords')
  event.add(tag('pickaxes'), '#minecraft:pickaxes')
  event.add(tag('axes'), '#minecraft:axes')
  event.add(tag('shovels'), '#minecraft:shovels')
  event.add(tag('hoes'), '#minecraft:hoes')
  //Every c:tools subtag but shield, which has a section of its own after the
  //armor, plus c:tools/knife, which c:tools does not include.
  ;['bow', 'brush', 'crossbow', 'fishing_rod', 'igniter', 'shear', 'spear', 'mace', 'wrench',
    'mining_tool', 'melee_weapon', 'ranged_weapon', 'knife']
    .forEach(sub => event.add(tag('tools'), `#c:tools/${sub}`))
  event.add(tag('helmets'), '#minecraft:head_armor')
  event.add(tag('chestplates'), '#minecraft:chest_armor')
  event.add(tag('leggings'), '#minecraft:leg_armor')
  event.add(tag('boots'), '#minecraft:foot_armor')
  event.add(tag('armor'), '#c:armors')
  event.add(tag('shields'), '#c:tools/shield')

  const counts = {}
  const add = (name, id) => {
    event.add(tag(name), id)
    counts[name] = (counts[name] || 0) + 1
  }

  //The food tags are resolved here rather than added as #c:foods and so on, so
  //their items can be split by realm too. getObjectIds follows nested tags.
  //Optional entries for items that do not exist are skipped, since one would
  //fail the whole tag.
  const foods = new Set()
  FOOD_TAGS.forEach(t => event.get(t).getObjectIds().forEach(rl => {
    if (BuiltInRegistries.ITEM.containsKey(rl)) foods.add(String(rl))
  }))
  INGREDIENTS.forEach(id => {
    if (BuiltInRegistries.ITEM.containsKey(ResourceLocation.parse(id))) foods.add(id)
  })

  BuiltInRegistries.ITEM.forEach(it => {
    const id = BuiltInRegistries.ITEM.getKey(it).toString()

    //SwordItem covers Fantasy Weapons, all of whose weapons are swords.
    if (it instanceof SwordItem) add('swords', id)
    else if (it instanceof PickaxeItem) add('pickaxes', id)
    else if (it instanceof AxeItem) add('axes', id)
    else if (it instanceof ShovelItem) add('shovels', id)
    else if (it instanceof HoeItem) add('hoes', id)
    else if (it instanceof ShieldItem) add('shields', id)
    else if (it instanceof DiggerItem || it instanceof ShearsItem || it instanceof FishingRodItem
        || it instanceof BrushItem || it instanceof FlintAndSteelItem || it instanceof ProjectileWeaponItem
        || it instanceof TridentItem || it instanceof MaceItem) add('tools', id)

    //AnimalArmorItem (horse and wolf armor) extends ArmorItem; its slot is body.
    //No const inside a block here: Rhino calls a redeclaration on the next item.
    if (it instanceof ArmorItem) add(PIECES[String(it.getEquipmentSlot().getName())] || 'armor', id)

    //Potions are drunk but are not food, so they stay where JEI puts them.
    if (it instanceof PotionItem) return
    //A food component, a food class, a block that is eaten once placed, or the
    //DRINK animation for drinks that have none (Kaleidoscope teacups, Tavern
    //drinks, Brewin' and Chewin' booze). The EAT animation alone is not enough:
    //Create's sandpaper, Envelope's sealed letters and packages and several
    //Unusual End items play it without being food.
    let eaten = foods.has(id) || FOOD_IDS.some(re => re.test(id)) || it.components().has(DataComponents.FOOD)
      || FOOD_ITEMS.some(c => it instanceof c)
      || (it instanceof BlockItem && EATEN_BLOCKS.some(c => it.getBlock() instanceof c))
    let anim = 'NONE'
    if (!eaten) {
      try {
        anim = String(it.getUseAnimation(it.getDefaultInstance()).name())
      } catch (e) {
        //An item whose default stack cannot report an animation is not a food.
      }
      eaten = anim === 'DRINK'
    }
    if (eaten) add(realm(id), id)
  })

  console.info(`[jei sort] tagged by predicate: ${JSON.stringify(counts)}`)
})
