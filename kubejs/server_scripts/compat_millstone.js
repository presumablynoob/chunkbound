// Kaleidoscope Cookery millstone equivalents of other mods' milling.
// Only food ingredients are milled here - the pack keeps the millstone for
// cooking (see reliable_recipes/kaleidoscope_cookery.json).
//
// These recipes have no counterpart in any mod jar - the pack invents them. A
// Reliable Recipes `add` rule could carry the JSON, but each recipe is gated on
// which mods are loaded, and whether `neoforge:conditions` survive an `add` is
// untested - so they stay here until it is. Migrated out of
// CBTweaks/data/chunkbound/recipe/.
//
// The mod_loaded conditions each recipe carried in the datapack become Platform
// .isLoaded guards. event.custom takes the raw recipe JSON, which is what these
// modded types need - only create and kaleidoscope_cookery have KubeJS builders here.
ServerEvents.recipes(event => {
  const when = (mods, id, recipe) => {
    if (mods.every(m => Platform.isLoaded(m))) event.custom(recipe).id(id)
  }

  when(["cornexpansion", "kaleidoscope_cookery"], 'chunkbound:compat/millstone/cornexpansion/farm_and_charm/mincer/corn_flour', {
    type: "kaleidoscope_cookery:millstone",
    ingredient: {
      item: "cornexpansion:dried_kernels"
    },
    result: {
      id: "cornexpansion:corn_flour",
      count: 2
    }
  })

  when(["cornexpansion", "kaleidoscope_cookery"], 'chunkbound:compat/millstone/cornexpansion/farm_and_charm/mincer/cornmeal', {
    type: "kaleidoscope_cookery:millstone",
    ingredient: {
      tag: "cornexpansion:seeds/corn"
    },
    result: {
      id: "cornexpansion:cornmeal",
      count: 2
    }
  })

  when(["farm_and_charm", "kaleidoscope_cookery"], 'chunkbound:compat/millstone/farm_and_charm/mincer/flour', {
    type: "kaleidoscope_cookery:millstone",
    ingredient: {
      tag: "farm_and_charm:wheat"
    },
    result: {
      id: "farm_and_charm:flour",
      count: 4
    }
  })
})
