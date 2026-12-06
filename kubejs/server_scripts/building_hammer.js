// Sand and quartz made by breaking blocks with a Just Hammers hammer in the
// crafting grid.
//
// The hammer stays in the grid and loses 1 durability per craft. Only KubeJS can
// do that, through damageIngredient; a Reliable Recipes `add` rule would eat the
// hammer. The other building shortcuts are add rules in
// config/reliable_recipes/minecraft.json.
//
// The stone-tier hammers are retired (config/reliable_remover/justhammers.json),
// so the iron hammer is the first one. While they existed, a damaged stone hammer
// plus cobblestone also matched Just Hammers' own repair recipe
// (justhammers:repair takes the tier's repair material).
ServerEvents.recipes(event => {
  if (!Platform.isLoaded('justhammers')) return
  const HAMMER = '#justhammers:hammer'

  const hammered = (id, result, block) => {
    event.shapeless(result, [block, HAMMER])
      .damageIngredient(HAMMER)
      .id(`chunkbound:building/${id}`)
  }

  hammered('sand_from_sandstone', '4x minecraft:sand', '#c:sandstone/uncolored_blocks')
  hammered('red_sand_from_red_sandstone', '4x minecraft:red_sand', '#c:sandstone/red_blocks')
  hammered('sand_from_cobblestone', 'minecraft:sand', '#c:cobblestones/normal')
  hammered('quartz_from_quartz_block', '4x minecraft:quartz', 'minecraft:quartz_block')
})
