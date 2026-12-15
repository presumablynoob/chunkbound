# Chunkbound

A NeoForge 1.21.1 Minecraft modpack instance. Most work here is **datapack and
resourcepack editing** to unify overlapping content between food/farming mods
(Farm & Charm, Farmer's Delight, Candlelight, Kaleidoscope Cookery, Bakery,
Brewin' & Chewin', Cornexpansion, Dungeons Delight).

Everything below is a hard-won finding from working on this pack. Several of
these failure modes are **completely silent** — read before assuming something
is broken, and before assuming something works.

## Where things live

| Path | What it is |
|---|---|
| `config/reliable_recipes/`, `reliable_remover/`, `reliable_replacer/` | Rule files, one per mod per folder. **First choice for any change.** |
| `config/paxi/datapacks/CBTweaks/` | The pack's datapack. Recipe/tag/loot overrides that no rule or script can express. |
| `config/paxi/resourcepacks/CBResources/` | The pack's resourcepack. Textures, lang, ponder structures. |
| `kubejs/startup_scripts/` | Item component edits (food effects, stack sizes) — not datapack-able. |
| `kubejs/client_scripts/` | Lang renames and Ponder scenes. |
| `kubejs/server_scripts/` | Runtime tag/recipe edits that need code, such as recipes generated from the registry or tags filled by a predicate. Second choice after a `reliable_*` rule, ahead of a datapack. |
| `mods/` | Mod jars — the source of truth for what a mod actually does. |
| `chunkbound_info/` | Pack documentation and its tooling. Not loaded by the game. |
| `mods/chunkbound_enchanted-*.jar` | The pack's own mod, **Chunkbound: Enchanted**. Its source is a separate repo at `C:\Users\Sunny Lin\Documents\chunkbound-enchanted`, pushed to the private GitHub repo `presumablynoob/chunkbound-enchanted` (branch `master`). Rebuild there with its `build-and-install.cmd`, which swaps the jar here; never edit the jar. By default (`naturalEnchantments = STRIP`) no natural source gives enchantments at all, modded ones included, except that since 2.24.0 loot and spawned mob gear keep theirs at their dimension's levels (`dimensionLevels`, `SpawnedGear`): level I in the Overworld and unlisted dimensions, up to one below the max in the Nether, and vanilla's roll in the End with a 25% chance (`endOverMaxChance`) that a max-level roll goes one past the max. Books, the table and trades stay stripped. Mob gear is set at `EntityJoinLevelEvent`, since `enchantItemFromProvider` is not told the dimension, skipping mobs loaded from disk and entities rebuilt by `restoreFrom` (dimension change). Since 2.25.0 End gear is rarer: tools, weapons and armor spawned there are made diamond (`endDiamondGear`: a lower tier word at the start of the id, such as `iron_` or `golden_`, swapped for `diamond_` in the same mod, where that item exists; netherite stays), and enchanted End gear gets one to `endExtraEnchantments` (2) more enchantments, picked by weight from `#minecraft:on_random_loot` with the End's level rules. Since 2.26.0 every tool, weapon or armor piece from an End loot chest has 1 to 3 Void Forged enchantments, one past the max (`endChestVoidForgedMin`/`Max`, `SpawnedGear.voidForge`): ones it has are raised first, then new ones from the same pool are added, and one-level enchantments never count. A roll counts as chest loot when the table's param set is `chest` or its id has a `chests/` or `chest/` folder (`SpawnedGear.isChestLoot`), since many mod chest tables leave the type out; `/loot give @s loot minecraft:chests/end_city_treasure` in the End tests it. An Unrepairable item is named "Void-Forged <item>" (`voidTouchedNames`, `ItemStackMixin` on `getHoverName`, so chat and the hotbar show it too); in tooltips that prefix and each over-max enchantment shimmer purple (`EnchantTooltip.glow`, recoloured every frame), and the advanced view says "Void Forged" in place of "Max level". Since 2.26.1 the advanced view also says "Max level" under a maxed enchantment with no quest (one-level ones such as Silk Touch, `EnchantTooltip.maxLines`); before, that line came only with a quest. An item with an enchantment past its max is Unrepairable (`unrepairableOverMax`, read off the enchantments): a red tooltip line, no anvil, grindstone-combine, crafting-grid or XP repair, no heirloom transfer from it or anvil use as the right-hand item, `setDamageValue` cannot lower its damage, and it breaks for good at 0 durability instead of going Broken. Its 82 shaped recipes (book in the middle, themed items around it, `mod_loaded`-gated for modded books) are the only way to get level-I books. They are defined only in the mod's `src/main/book_recipes.txt`, one 3x3 grid per book, and generated at build time. Tweak them there, not with pack-side rules. Anvils cannot raise levels; higher levels come only from per-item quests, shown in the tooltip as a short meter with done/goal, and in full (next level and the task) in the advanced view. Maxed enchantment names are drawn in gold. Modded enchantments fall back to "use up durability". Merchant Orders calls trade listings directly, so the book trade is stripped at the listing itself. Since 1.4.0 it has three switchable modules: crafting, quests and anvil. The anvil module also stops items breaking. At 0 durability an item stays, broken, with no attributes, no gameplay enchantments (NeoForge's `GetEnchantmentLevelEvent`) and no use, until it is repaired at an anvil or grindstone. Its tooltip then reads just "Broken". Since 1.5.0 anvil repairs always cost 1 level and never hit Too Expensive. Since 2.4.0 no anvil use shows Too Expensive: any cost of 40 or more is capped at 39 (`noTooExpensive`). Since 2.5.0 renaming alone costs 1 level, and vanilla's doubling prior-work penalty (`repair_cost`) is swapped for a flat `costPerEnchantment` (2) levels per enchantment already on the left item (`flatWorkCost`). Since 2.6.0 the mod rebalances the losers of vanilla's exclusive sets (`rebalance` package, README "Rebalanced enchantments"), keeping each id. Since 2.14.0 they are named Thermal Protection and Impact Protection (classes `ThermalProtection`, `ImpactProtection`), not Resistance. First is Fire Protection, renamed Thermal Protection: its data file in the jar adds `#minecraft:is_freezing` to the damage it protects against, any worn piece stops powder snow slowing the wearer (block drag in `PowderSnowBlockMixin`, frost slowdown in `LivingEntityMixin`; it still sinks and freezes), and fire or cold damage it blocks can charge each piece (20% per piece level, 2-6% of a full charge). Since 2.10.0 Blast Protection is Impact Protection: its data file adds `generic.knockback_resistance` (0.05 per level per piece), an explosion that reaches a wearer keeps only its nearest blocks (80% spared + 5% per summed level, on `ExplosionEvent.Detonate`), and an explosion or knockback hit it takes can charge each piece the same way. Since 2.22.0 Impact Protection also cuts heavy hits: on `LivingDamageEvent.Pre`, after armor, one attack or explosion is cut along a curve (2.22.1, `ImpactProtection.heavyDamage`): for a full set (16 summed levels; fewer scale it down) nothing below 1.5 hearts (2.22.2), then the cut share of each further point rises from 0 to 100% at 9 hearts, so up to 9 hearts lands at most 5, and each point past that lands 5%, the damage that lands rounded down to a whole point (2.22.2; since 2.22.4 fewer levels scale the rounding down with the rest of the cut, where before one Impact I piece took a 3.9 hit to 3); credited to a third quest `heavy_damage_reduced` (NeoForge's `DamageContainer` reduction hooks only run when a protection enchantment already applies, so it works on the final amount). Since 2.11.0 neither enchantment rolls anything on hits: the **Trigger Armor Ability** key (named Discharge Armor before 2.14.1) (default Left Alt, fires on release, `client.DischargeKey` -> `rebalance.Discharge`) makes every worn piece with 10% charge pay 10%, then Impact throws back and stuns (the mod's own Stunned effect: no movement, flying speed or jump, no damage or projectiles, 3 seconds) and Thermal burns by day and freezes by night every hostile mob, or mob targeting the player, within 4 + 0.5 per paid level blocks. Immunity is deliberately not checked. Since 2.12.0 tooltips end with key hints: "Press [Alt] to trigger ability" on Thermal, Impact or Projectile Protection armor (the bound key's name) and "Hold [Shift] to view tasks" on enchanted items with a quest, in the default view; "Max level" is drawn in the maxed colour. Since 2.13.0 Projectile Protection (name kept) covers every ranged attack: its data file protects against `#chunkbound_enchanted:ranged` (`#minecraft:is_projectile` plus `sonic_boom` and `indirect_magic`: Warden, guardian beams, evoker fangs, Harming potions). Each ranged hit on a player has 3% per summed level (max 60%) to be negated; a projectile is turned back at its shooter on `ProjectileImpactEvent` (wearer becomes owner, shulker bullets retargeted via `ShulkerBulletAccessor`), anything else is dealt back to the attacker, and each piece gains 2-6% charge. Negated hits count toward no damage-reduced quest, only `ranged_deflected`. Its discharge is an aimed sonic boom (48 blocks since 2.17.0, within 1 block of the line, or the first solid block, 4 + 1 per paid level as `sonic_boom`, Warden knockback), which unlike the other two also hits passive mobs and villagers. MoreJS cancels `slotsChanged` on an emptied table slot, so `EnchantmentMenuMixin` clears the three options itself there; otherwise the next item to charge showed none. Since 2.15.0 Mending is Tempering (id kept, `repair_with_xp` dropped from its data file): each anvil repair raises the item's `minecraft:max_damage` by 2% of the base per material unit or 8% per sacrificed copy, up to +50% (`rebalance.Tempering`). It shares the exclusive set `#chunkbound_enchanted:exclusive_set/upkeep` with the new `chunkbound_enchanted:overflow`, which lowers that item's overcharge threshold to 60% (`Charge.overchargeThreshold(stack)`); Since 2.16.0 a Tempering item's charge is still measured against its prototype's durability (`Charge.baseDurability`), so Tempering never grows the charge, and its book takes a nether star. The anvil module also does heirloom transfers (`anvil.Heirloom`, `heirloomTransfer`): an unenchanted item plus an enchanted one of the same kind moves the enchantments, quest progress and charge share onto the new item. Since 2.16.0 Infinity combines with everything (no `exclusive_set` in the jar's `infinity.json`, removed from vanilla's `exclusive_set/bow` and Incantationem's `exclusive_set/fuse_shot`) and a bow with it needs no arrows (`rebalance.Infinity` on `LivingGetProjectileEvent`). Since 2.19.0 Riptide (`rebalance.Riptide`, hooked by `mixin.TridentItemMixin`) launches out of water and rain too, for 5% of a full charge (free in water or rain; vanilla-only with the charge module off), every launch throws hostile mobs within 4 blocks straight up (about 3/5/7 blocks at I-III, bosses skipped), the launch cancels fall damage until landing, and landing on the ground slams nearby hostiles (2 damage per level, knockback). Its quest is `riptide_seconds` or the new `riptide_tossed`. Riptide stays exclusive with Loyalty and Channeling. Since 2.18.0 Bane of Arthropods is Bane (`rebalance.Bane`): every direct hit on any mob adds a stack of the mod's Bane effect (I to V, capped at the weapon's Bane level, 5 seconds from the latest Bane hit), each stack makes the mob take 10% more damage from every source and slows it 10%, vanilla's arthropod damage and Slowness are dropped from the data file, and a mob with it cannot teleport (`EntityTeleportEvent.EnderEntity`, which Endermen and Shulkers fire). Smite (`rebalance.Smite`) multiplies a hit against a full-health mob by 1.35x (Smite I) to 1.75x (V) for undead and 1.05x to 1.25x for other mobs, and a hit on a non-boss undead (`#c:bosses` excluded) has 2% per level to call a visual-only lightning bolt that kills it. Both use custom `post_attack` effect types (`rebalance.EnchantEffects`) in the jar's copies of their data files. Their quests are a random pick per level like the armor ones: Bane `bane_applied` or `bane_damage` (kill_arthropod dropped), Smite `kill_undead`, `opening_strike` or `smiting`. Since 2.21.0 it reworks two Unusual End enchantments through copies of their data files in its jar, which win because its `neoforge.mods.toml` orders it `AFTER` `unusualend` (mod data packs load in mod-list order): Bolok's Head protects only against flying into walls (`#chunkbound_enchanted:wall_impact`; as shipped it covered every armor-bypassing damage, falls included, despite its description), and Bolok's Fury is a revenge hit (`rebalance.BoloksFury`: 1.10x-1.30x on the entity that last hurt the wielder, quest `revenge_hits`) instead of a full-health bonus that copied Smite. Impact Protection never covered wall impacts. 2.21.0 also adds books, descriptions, details and quests for Rebound, Bolok's Wings, Joust, Arcane Recovery and Benevolence. `Disabled` takes curses (`removeCurses`) and the `disabledEnchantments` ids (default Allurement's Reforming and Dungeons and Taverns' Photosynthesis, the free self-repairs; since 2.21.0 also Unusual End's Bonding, which no code reads, and Everlasting, which only rescues dropped items from the void, and Enderscape's Mirror enchantments Lightspeed and Transdimensional) out of the game: level 0 through `GetEnchantmentLevelEvent`, stripped from player inventories once a second, and hidden from the creative menu, JEI and the details tab. Since 2.22.3 `hiddenEnchantments` hides ids from those three places but leaves them working; by default Dungeons and Taverns' boss-only `nova_structures:boss_behaviour`, `shulker_boss` and `shulker_miniboss` ("Illegal enchantment"), which disabling would strip from its bosses' weapons. Since 2.22.4 both id lists are parsed once per config load: `Disabled.isDisabled` runs for every enchantment on every `GetEnchantmentLevelEvent`, and used to parse the list on each call. The same release skips the charge handler unless the item is overcharged (charged and uncharged items read their stored levels), and puts the "no charge" message under the Discharge cooldown. Reliable Remover's `remove_enchantment` was not used, because when an item would be left with no enchantments it rolls a random allowed one onto it. Uncharged items no longer lose a level; charge is only a bonus. Since 2.7.0 JEI has an "Enchantment Details" tab (R/U on any book): a scrolling in-depth explanation from the mod's `src/main/enchant_details.txt` (block format, no digits; all 93 enchantments written, checked against each mod's data or code) plus the enchantments it can't be combined with. Since 2.20.0 a page is a header (book, name, mod) over one scrolling panel (since 2.20.1 light text with a shadow over a dark tint) with Description, Applies To (one cycling slot per kind of item) and Exclusive Enchantments (level-I books) sections; the slots are real `RENDER_ONLY` JEI slots in `compat/jei/DetailsPanel`. `GuiGraphics.enableScissor` ignores the pose, so a widget drawn under JEI's translate has to transform its scissor rectangle itself. Tooltip descriptions are capped at three sentences by the build. Since 2.0.0 a fourth module, charge, gives every enchanted item a magic charge (`chunkbound_enchanted:charge`, actions left; a full charge lasts half the item's durability, and an item never charged counts as 50%). Every action (a melee swing, a block mined, a bow/crossbow/trident release, a fish, a hit taken for armor) uses 1. Above 80% every enchantment works one level higher, even past max. That goes through `GetEnchantmentLevelEvent`, so stored levels, quests and anvils are unaffected. The enchanting table charges enchanted items instead of enchanting them, with vanilla's bookshelf cost formula and more charge per lapis at higher requirements. The tooltip shows a segmented charge meter under the name, and +1 on the enchantment names while overcharged. Since 1.6.0 it has its own enchantment descriptions, one per enchantment in the pack, shown on enchanted books (inventory and JEI) and not on items. They are written only in the mod's `src/main/enchant_descriptions.txt`, one `id = text` line each, merged into its lang file at build time, with a fallback to a mod's own `.desc` key. The Enchantment Descriptions mod is removed, and Item Descriptions' own `[enchantment_descriptions]` is off in `config/item_descriptions.toml`, because it switches itself on when Enchantment Descriptions is absent. The build rejects a `potion:` id vanilla does not have (`strong_fire_resistance`, `strong_slow_falling`), since one would make the whole recipe fail to load. Since 2.1.0 a tooltip has exactly two views: default (charge meter, short quest meters, book descriptions) and advanced while Shift, Ctrl or Alt is held (`advancedKey`): the charge percentage and state, each enchantment's quest and full meter. Since 2.17.0 both views keep the default view's width: quest tasks wrap to it and the charge meter is at least that wide. Since 2.18.0 that width is at least `minWidth` (220 px, client config, capped at half the screen less 40 on a narrow screen), and both quest meters are a share of it (`compactBarWidth` and `barWidth`, 60%; the old `compactBarLength`/`barLength` space counts are gone). Since 2.14.0 items show no descriptions by default (the `itemDescriptions` setting is gone). Since 2.23.0 holding Alt (`descriptionKey`, client config) puts an item's tooltip in a third, description view: each enchantment's description, wrapped to the tooltip's width, in place of its quest lines, with the hint "Hold [Alt] to display descriptions". It wins over the advanced key, and `advancedKey = ANY` now means Shift or Ctrl. Alt in an inventory never fires the armor ability key, which is `KeyConflictContext.IN_GAME` and ignored while a screen is open. The old `questKey`, `chargeKey`, `compactQuests` and `showKeyHint` settings are gone. Since 2.2.0 no quest rewards getting hurt: armor quests count hearts of damage that worn armor and armor enchantments took off the hit (`DamageContainer.Reduction.ARMOR` + `ENCHANTMENTS` from `LivingDamageEvent.Post`, credited in full to every worn piece's quest of the matching kind), and Thorns counts damage it deals. Settings are in its NeoForge config screen (the three `config/chunkbound_enchanted-*.toml` files), except quests: each enchantment's quest and the exact goal for every level-up are in the mod's `src/main/enchant_quests.txt`, one `id = task, goal, goal, ...` line per quest (since 2.14.0 several lines give an enchantment a choice: each item picks one at random per level, stored in `chunkbound_enchanted:quest_choice` by `quest/QuestChoices` on level-up and on a once-a-second inventory scan; Thermal, Impact and Projectile Protection also offer `discharge_hits` ("Hit N mobs with <enchantment> ability"; player-facing text says "ability", never "discharge"), and Projectile Protection `ranged_deflected`), packed into the jar (no `config/` copy) and sent by the server to every player. `build-and-install.cmd` in the mod folder builds it and swaps the jar in `mods/`; close the game first. The mod's README lists each hook, the quest table and every setting. |
| `mods/chunkbound_enhanced-*.jar` | The pack's second mod, **Chunkbound: Enhanced**: every edit to *other* mods that no config, datapack, `reliable_*` rule or KubeJS script can express, to tie them into the pack. Source at `C:\Users\Sunny Lin\Documents\chunkbound-enhanced`, built and installed with its own `build-and-install.cmd`. One package and one config section per edited mod (`com.chunkbound.enhanced.bettercombat`, `[betterCombat]`), each edit with its own switch, and no hard dependency on the mods it edits. 1.0.0 moves Better Combat's "Attack Range" line into the "When in Main Hand" block: Better Combat looks for that header before the attribute block exists in this pack, so its line fell back to the top of the tooltip. 1.1.0 adds mixins, each in `mixin.<modid>` and applied only when that mod is installed (`EnhancedMixinPlugin`), compiled against the jars in `mods/` (`pack_mods` in its `gradle.properties`). The first hooks Tooltip Overhaul's `RenderUtils.getEffect`, so an item overcharged by Chunkbound: Enchanted gets the `nebula` effect (`overchargeEffect`), and other items keep their usual one. 1.3.0 fixes Tooltip Overhaul's equipment comparison (Left Shift) and pinned tooltips dropping everything added through NeoForge's `RenderTooltipEvent.GatherComponents`, such as the charge meter: TO rebuilds those tooltips in `TextUtils.getTooltipComponentsFrom` and never fires the event, so `TextUtilsMixin` fires it for them (`gatherComparisonTooltips`). 1.2.0 adds its first vanilla edit and a common config: `minecraft/FightBonus` gives hostile mobs a player really fought 2x experience and 1.5x stackable loot (`[minecraft]` in `config/chunkbound_enhanced-common.toml`), to make fighting pay better than a mob farm. Each mob's persistent data totals the damage it took and the part from real players or their pets, each hit capped at the health it had left; the bonus needs at least half from players, so fall, lava and crusher farms that let a player finish mobs off get vanilla drops. Fake players and monster-spawner mobs never qualify. 1.4.0 sorts JEI's ingredient list into sections: the items of each tag in `jei.sortSections` (the pack's `chunkbound:jei_sort/*` tags) come first, in that order, ahead of JEI's own sort stages (`mixin.jei.IngredientSorterComparatorsMixin`), and keeps those items out of JEI++'s built-in suffix groups (`mixin.jei_plus_plus.StackGroupManagerMixin`). 1.5.0 keeps Tooltip Overhaul tooltips on screen (`keepTooltipsOnScreen`): with its item preview panel shown, TO's second placement pass (`TooltipPositionCalculator.adjustPosition`) checked the bottom edge with the preview panel's height, so near the bottom of the screen the taller tooltip ran off it; `mixin.tooltipoverhaul.TooltipPositionCalculatorMixin` clamps the result again with the tooltip's own size. TO already flips a tooltip to the cursor's other side, clamps it, and scrolls one taller than the screen (`AUTO_SCROLL_TOOLTIPS`). 1.6.0 gives the Nether and End better odds of rare and legendary Pokemon (`[cobblemon]` in the common config, see "Cobblemon rarity buckets"); it compiles against the Cobblemon jar plus `kotlin-stdlib` from Maven Central as compileOnly, because Cobblemon's API takes Kotlin function types. 1.7.0 gives active Cobblemon Raid Dens Xaero's Minimap waypoints (see "Xaero's Minimap radar"); compiling against Raid Dens also needs the GeckoLib jar. 1.8.0 lets a right-click on a den dismiss its waypoint, and says "<Pokemon> added to PC!" when a Raid Pouch from a catch is opened (see "Raid Den rewards go to the PC"). 1.9.0 makes JEI's ingredient-grid tooltips (a slot cycling through many items, pinned with Shift) pan their grid slowly down and back up with pauses at each end, since their scrollbar can't be grabbed under Spatial GUI (`mixin.jei.IngredientGridTooltipComponentMixin` answers `getScrollPixelOffset` from `jei.AutoPan`; `jei.autoPanTooltipGrids`). 1.10.0 makes Tooltip Overhaul name an item's mod from NeoForge's creator mod id (`mixin.tooltipoverhaul.ModNameUtilsMixin`, `tooltipOverhaul.creatorModName`): TO's footer used the registry namespace, so enchanted books, potions, tipped arrows and spawn eggs said Minecraft, and JEI's blue mod-name line (the enchantment's mod, e.g. Allurement) no longer matched TO's name and stayed as an extra line. 1.11.0 puts back Polymorph's JEI support (`mixin.polymorph.jei`, `[polymorph] jeiRecipeTransfer` in the common config), which JEI 19.76 broke; see "Polymorph makes vanilla crafting conflicts harmless". A mixin in a two-level package such as `mixin.polymorph.jei` needs both mods installed. 1.12.0 moves Cobblemon's "Check out the starters!" prompt from the top-right toast slot, under Xaero's minimap, to the top left under the FPS counter (`mixin.cobblemon.CobblemonToastMixin`, `[cobblemon] moveStarterPrompt`, `starterPromptX` 2 and `starterPromptY` 14 in the client config). It is a vanilla toast (`PartyOverlay.starterToast`), matched by its title key and translated again inside `CobblemonToast.render`; other toasts stay top right. 1.13.0 hides mods' join chat messages (`minecraft/JoinMessages`, `mixin.minecraft.ChatComponentMixin`, `[minecraft] hideJoinMessages` in the client config): from logging in until `joinMessageSeconds` (15) after the loading screen closes, every system line reaching `ChatComponent.addMessage(Component)` is dropped unless its translation key or text matches `joinMessageKeep` (command replies, `chat.type.*`, deaths, `multiplayer.*`, KubeJS). Player chat takes the signed overload and always shows. Each hidden line is logged as `Hid a join chat message: <text>`, which is where to look when a join-time notice seems missing. A `mixin.minecraft` package always applies. 1.13.1 works out each JEI ingredient's section once per sort instead of on every comparison, and the Cobblemon rarity boost remembers which dimensions are boosted instead of building a dimension id for every spawn entry it weighs. 1.14.0 keeps AdvancedCoreInfo's scroll boxes (AdvancedLootInfo's loot trees in JEI) clipped under Spatial GUI (`mixin.aci.spatial_gui.AbstractScrollWidgetMixin`, `[advancedCoreInfo] clipUnderSpatialGui` in the client config): ACI sets its scissor only while Minecraft's main framebuffer is bound (`AbstractScrollWidget.isOnMainRenderTarget`), and Spatial GUI draws every screen into its own window-sized capture target (`ScreenExtractor.captureTarget`), so a scrolled tree drew past its box. The mixin also counts that capture target as the main one. A mod whose scroll box leaks only under Spatial GUI likely has the same main-framebuffer check. 1.15.0 lets every End mod's biomes generate in The Beyond's End (`thebeyond.BeyondEndBiomes`, `[theBeyond]` in the common config; see "The End is The Beyond's"); it compiles against The Beyond and TerraBlender. 1.16.0 gives Chunkbound: Enchanted's Void-Forged items (an enchantment past its max) Tooltip Overhaul's amethyst frame (`[tooltipOverhaul] voidTouchedFrame` in the client config): the frame is Enhanced's own entry in `assets/chunkbound_enhanced/tooltipoverhaul/custom_frames.json` (TO reads that path in every namespace), a copy of TO's amethyst entry listed under the made-up item `chunkbound_enhanced:void_touched_frame` so it never matches by itself, and `mixin.tooltipoverhaul.CustomFrameManagerMixin` returns it from `CustomFrameManager.of`, because TO's frame conditions (durability, enchanted, custom name, enchantment ids, NBT) cannot see an over-max level. 1.17.0 fixes durability bars that looked cropped in chests (`[minecraft] solidSlotItemBars` in the client config). Immersive Interfaces draws a chest's whole interior as a glyph in its title (`container.chest` is `Chest\uec01\uea01`, glyph `gui/interfaces/chests/chest.png`). `AbstractContainerScreen.render` draws the title after the slots with the depth test off for the GUI but on for text, so the glyph stopped at the items, which write depth, and covered the bars, which vanilla fills with the depth-less `RenderType.guiOverlay()`. Only the part of a bar in front of the item showed, so its length seemed to change once the item left the chest. `mixin.minecraft.GuiGraphicsMixin` swaps in its own `SlotBarRenderType` in `renderItemDecorations` while `AbstractContainerScreenMixin` marks a `renderSlot`: `gui_overlay`'s shader with the depth test switched on, set to ALWAYS, and depth writes on. Vanilla's ALWAYS shard (`NO_DEPTH_TEST`, function 519) skips `enableDepthTest`, and a disabled depth test writes no depth, so the shard overrides `setupRenderState` to enable it. `RenderType.gui()` was tried first, and its LEQUAL test let parts of the item cover the bar. When another resource pack's GUI art hides something in slots but not the items, look for a title glyph drawn after them. The same release darkens the slots on that chest art and on the pack's anvil, a picture in `textures/gui/container/anvil.png` that marks no slots (`shadeSlots`, `slotShade` 20%): `SlotShade` fills each non-player slot of a `ChestMenu` whose title holds a private-use glyph, or of an `AnvilMenu` whose anvil texture comes from a pack other than `vanilla`, right after `renderLabels`, at z 50 with `RenderType.gui()`, so it darkens the art but stays behind items and bars. 1.18.0 gives the End its own, much better Pokemon odds than the Nether (`endRarityDimensions` and the `end*Multiplier`s in `[cobblemon]`, see "Cobblemon rarity buckets"). Enchanting work stays in Chunkbound: Enchanted. |

Overriding a mod's file means recreating its exact path under
`CBTweaks/data/<namespace>/...`. Read the original out of the jar first.

## Working rules

1. **Verify against the jars, don't infer from names.** Read the actual recipe,
   tag, loot table or class before changing it. Several assumptions in this repo
   turned out backwards when actually checked.
2. **Absence of a log error does not mean it works.** Wrong tag paths, `forge:`
   namespace tags, and removed 1.21 loot conditions all fail with no output.
3. **Datapacks need a world reload; resourcepacks need a client restart** (or
   F3+T). `/reload` does not pick up resourcepack changes.

---

## The big one: KubeJS beats datapacks

`ServerEvents.tags` runs **after** datapacks finish loading. A script
`event.add()` silently overwrites a datapack `remove`, with no error and no
warning.

Symptom seen here: `farm_and_charm:tomato` kept reappearing in `c:crops/tomato`,
`c:foods`, `c:vegetables` and others, no matter what the datapack said. The
cause was one line in a KubeJS script re-adding it every load.

**Before writing a tag override, grep `kubejs/` for the item.** If a script
touches the same tag, fix the script — the datapack cannot win.

```bash
grep -rn "namespace:item_id" kubejs/ | grep -vE ":[0-9]+:\s*//"
```

---

## Tags

**Paths fail silently.** A tag must live at
`data/<namespace>/tags/<registry>/<name>.json`. We had `data/origins/meat.json`
— missing the `tags/item/` segment — which Minecraft simply never read. No
error, no warning, the removal just didn't happen. If a tag override "doesn't
work", check the path first.

**NeoForge defines `c:` tags too.** Not just mods. `c:foods/raw_meat` and
`c:drinks/milk` both come from the loader. Scanning only `mods/*.jar` gives
wrong answers — twice here it led to a false "that tag doesn't exist"
conclusion. Include `.probe/source_jars/neoforge-*-sources.jar` in tag scans.

**Some mods use the legacy plural path.** `tags/items/` instead of 1.21's
`tags/item/` — letsdocompat and a few others. Mirror the source file's exact
path so the override lines up either way.

**Resolve transitively when hunting an item.** Mozzarella looked like one direct
reference; it was actually reachable by nine recipes through
`candlelight:cheeses` → `c:cheeses` and `cornexpansion:cheese` → `c:cheeses`.
Follow `#tag` entries recursively or you will miss most usages.

**`remove` is a NeoForge extension.** Include `"values": []` alongside it —
vanilla's codec expects a `values` key.

**An override file at the path does not mean *your* item is handled.** CBTweaks
tag files are `remove` lists that merge with the jar's values, so
`data/c/tags/item/seeds.json` existing says nothing about whether
`kaleidoscope_cookery:wild_rice` is still in `c:seeds`. Checking "is there an
override?" reports false negatives. Always resolve the merged tag: feed every
jar's values, then apply CBTweaks' `values`/`remove` in load order, and inspect
the result. Same for recipes and loot — read the CBTweaks file when one shadows
the jar path, and skip anything containing `neoforge:false`.

**Identical tags confuse recipe viewers.** When two tags contain exactly the
same items, EMI may label an ingredient with either name. `c:crops/cabbage` and
`c:foods/cabbage` both resolve to the same two items, so a recipe using
`foods/cabbage` can display as `crops/cabbage`. That is cosmetic, not a bug.

**Knife tags are unified - all three resolve to the same 15 items.** Farmer's
Delight loot gates on `farmersdelight:tools/knives`, Kaleidoscope loot gates on
`kaleidoscope_cookery:kitchen_knife`, and **102 recipe files** across FD, MND,
Cultural Delights, Miner's Delight, Brewin' & Chewin', Starcatcher and Ender's
Delight gate on `c:tools/knife`. As shipped these disagreed: KC already pulled
`#farmersdelight:tools/knives` transitively, but `c:tools/knife` held only FD's
own five knives, so no Kaleidoscope kitchen knife worked in any FD recipe. Two
additive CBTweaks files fix it - `data/farmersdelight/tags/item/tools/knives.json`
adds the two new knives, and `data/c/tags/item/tools/knife.json` adds
`#farmersdelight:tools/knives` transitively so the sets stay equal as mods come
and go. Side effect worth knowing: `bakery:bread_knife` now works for FD recipes.

**A mod can break that by adding straight to `c:tools/knife`.** Farm & Charm
1.1.27 put its three new cleavers (`#farm_and_charm:cleavers`) into
`c:tools/knife` and nowhere else, so they worked in FD recipes but not on FD
cutting boards or as KC kitchen knives. The fix is to add the source tag to
`farmersdelight:tools/knives` too. `c:tools/knife` then reaches it twice, which
is harmless. After a bump, check whether any jar's `c/tags/item/tools/knife.json`
names something that `farmersdelight:tools/knives` does not.

**The Kaleidoscope suite is tagged `c:foods` by predicate, not by list.**
Cookery, Nether and End tag none of their foods `c:foods`, so they were invisible
to anything keyed on it: wd's Selling Bin, REMI's food
grouping, and now the JEI food sections. `kubejs/server_scripts/kaleidoscope_food_tags.js` walks the
item registry and adds any item in those three namespaces that has a
`minecraft:food` component **or** plays the EAT/DRINK animation — the teacups and
clay-pot milk tea are drinks with no food component, so a component check alone
misses them. Plated dishes eaten bite by bite off the placed block (KC's
`FoodBiteBlock`, which Nether and End reuse via `FoodBiteRegistry`) go in
`c:foods/edible_when_placed`, the tag NeoForge uses for cake and which `c:foods`
includes. This stays a KubeJS job even though Reliable Recipes 3.8.0 added an
`add_to_tag` action: a rule names its items, and these ids are only knowable from
code. A datapack would need the same hand-kept list. The script carries a
`// priority: 1` header so it runs before `jei_sort_tags.js`, which reads the
finished `c:foods`. KubeJS sorts scripts by that header, higher first, then by path,
so without it the JEI sort ran first and missed the items added here.

**wd's Selling Bin cannot be removed.** The standalone jar went on 2026-12-08, but
Starcatcher (4.4 and 5.0) ships `wds-selling-bin-1.6` inside its own jar
(`META-INF/jarjar/`), so the mod still loaded and still wrote
`config/selling_bin-*.toml`. Both are tracked as an installed mod's configs.
Removing it would need Starcatcher gone too. The standalone `selling_bin-2.0` is
back since 2026-12-12; JarJar loads the higher version, so 2.0 runs, not the
bundled 1.6.

Retired items are added too and then stripped again, because Reliable Recipes'
hidden-item pass runs at the RETURN of `ReloadableServerResources.updateRegistryTags`,
after `ServerEvents.tags`. `Hidden items integration removed N` going up is the
check that this still holds.

**A broken biome tag does not necessarily stop worldgen.** medieval_buildings
lists 12 Terralith biomes plus a misspelled `biomeswevegone:skyrise_vale` (the
real id is `skyris_vale`) as *required* entries in its four
`has_structure/*` tags, so KubeJS logs `Couldn't load tag ... missing following
references` and vanilla follows with `Not all defined tags ... are present in
data pack`. Those two messages look conclusive. They are not — the structures
still generate, most likely because Structurify's `StructureMixin` wraps
`Structure.biomes()` and resolves the biome set itself. Do not infer "this never
spawns" from tag errors; **check in game before writing a fix or a bug report.**
An override for such a tag needs `"replace": true`, since a merging override
leaves the broken entries in place and the tag still fails.

**Kaleidoscope Cookery 1.6.0 ships the same kind of break, with a real cost.**
Its `cookery_mod_items` and `carryon:block_blacklist` tags list nine
`kaleidoscope_cookery:kalc/quark/*` furniture items as required entries, and
those only register when Quark is installed — it is not here. Both tags fail
whole. Carry On is not installed either, so the blacklist does not matter, but
`cookery_mod_items` is the trigger of KC's `advancement/root.json`, so the KC
advancement tab cannot unlock. Upstream bug (the entries need
`"required": false`).

**Incantationem's Bane of the Swine needs a tag alias.** 2.0.3's enchantment file checks
`#incantationem:sensitive_to_bane_of_swine` for its damage and slowness, but the jar ships
`sensitive_to_bane_of_the_swine`, so the enchantment did nothing at all, silently.
`kubejs/server_scripts/incantationem_tags.js` adds the shipped tag to the name the enchantment
asks for. Delete it when Incantationem fixes the name.

---

## Recipes

**Disabling a recipe: use a condition, not `{}`.**

```json
{ "neoforge:conditions": [ { "type": "neoforge:false" } ] }
```

An empty `{}` also disables the recipe but logs a parse error every launch (28
of them, here). NeoForge's `ConditionalOps` returns
`DataResult.success(Optional.empty())` *before* it ever parses the body, so with
a false condition no `type` field is needed and nothing is logged.

**`{}` is fine for loot tables**, though — every field in a loot table is
optional, so it parses as an empty table and drops nothing, silently.

**Result keys differ by recipe type.** Getting this wrong throws
`No key id in MapLike[...]` or `No key item in MapLike[...]`:

| Recipe type | Result shape |
|---|---|
| `farm_and_charm:pot_cooking` | `"result": { "id": "...", "count": 1 }` |
| `farmersdelight:cutting` | `"result": [ { "item": { "id": "...", "count": 1 } } ]` |

**`forge:` tags are dead on NeoForge 1.21.** `forge:tools/knives` is defined by
nothing, so a recipe using it can never be crafted — and it does *not* error,
because an undefined tag is just empty. Use `c:` equivalents (`c:tools/knife`).

**A plausible-looking `c:` tag can be undefined too.** Cultural Delights asks
for `c:foods/milk` in four cooking recipes; nothing in this pack defines that
path, so all four were uncraftable in silence. The live tag is `c:drinks/milk`
(NeoForge, FD and Cobblemon all contribute), resolving to
`minecraft:milk_bucket`, `farmersdelight:milk_bottle` and
`cobblemon:moomoo_milk` — and FD's own soups use it. Dungeons Delight has the
same bug in three recipes, left alone because all three are gated on
`neoforge:mod_loaded: twilightforest`, which is not installed.

**A mod update can rename every hook an override depends on, silently.** Cultural
Delights 0.18.1 is the worst case seen here: it dropped the `culturalrecipes`
data namespace its recipes had always shipped under and folded all 273 files
into `culturaldelights`, renamed the `add_corn` biome modifier to
`add_wild_corn`, merged the two-block `corn` / `corn_upper` crop into one `corn`
block with a `height` property, and deleted the `culturaldelights:cooked_chickens`
tag outright. Five separate pack overrides pointed at the old names, and not one
of them logged anything - a `remove_recipe` id that matches nothing, an override
at a path no mod reads, and a `neoforge:none` cancelling a biome modifier that no
longer exists all fail exactly as quietly as they would succeed. (Reliable
Recipes 3.5.1 now warns about the first of those: `A <action> rule filters on
recipe id '<id>', but no loaded recipe has that id`. The other two are still
silent.)

**Cultural Delights is removed** (2026-11-22). 0.19.1 declares `incompatible`
with `cookscollection` in its `neoforge.mods.toml`, so the launch failed at mod
loading. It sat disabled for a while with its overrides kept, then went for
good: its CBTweaks overrides, both rule files, the `squid`/`glow_squid` loot
restorations, its `c:hidden_from_recipe_viewers` entries and its five F&C pot
compat recipes are all deleted. Reinstalling it means rebuilding them all
against the new jar.

**Key `remove_recipe` on `output` rather than `id` wherever the results are
themselves retired items.** That is what this pack did for Cultural
Delights, and it is what would have made the rename a non-event: an output rule
does not care what a recipe is called or which folder it moved to, and it picked
up the new `culturaldelights:corn_kernels` crafting recipe 0.18.1 added without
anyone noticing it existed. The constraint from the Kaleidoscope batch still
applies - only do this where every listed result is retired, or an output rule
takes out half the pack.

**After any content-mod bump, re-resolve the overrides against the new jar.**
Recipe ids, loot table paths, block names, tag names and biome modifier file
names are all part of a mod's data surface, and none of them are stable across
versions. The sweep that catches this is: list `data/<ns>/` in the old and new
jars, diff the two listings, and check every path this pack shadows or names
against the new side.

**An override whose path no jar ships is not dead, it is a new recipe.** Farm &
Charm renamed `recipe/lettuce.json` and `tomato.json` to `lettuce_from_bag` and
`tomato_from_bag`, and 1.1.30 moved `mincer/bacon` to `cutting_board/bacon`. The
three CBTweaks overrides kept loading as extra recipes under the old ids, while
the renamed jar recipes made retired F&C items and were dropped. No log line
for either. They are now `add` rules under the new ids in
`reliable_recipes/farm_and_charm.json`. The sweep that found them indexes every
`data/` path across the jars (nested jars, the vanilla jar, the NeoForge sources
jar and the Paxi zips too) and lists CBTweaks files outside `chunkbound/` and
`tags/` that match none.

When an ingredient tag moves from empty to populated it can collide with another
recipe of the same type, which for a modded type is silent — resolve every
recipe of that type to concrete item sets and compare before shipping the fix.

**An unscoped `replace_input` also rewrites recipes a mod adds later, and that
can create a collision.** `global.json` sends `farm_and_charm:minced_beef`,
`bacon` and `chicken_parts` to the Farmer's Delight items. Farm & Charm 1.1.27
then added smelting, smoking and campfire recipes for those three raw items. The
rules rewrote them onto FD's inputs, where they competed with FD's own
`beef_patty`, `cooked_bacon` and `cooked_chicken_cuts` recipes of the same
vanilla types, and a furnace or campfire takes the first match. The fix was to
retire the three new F&C cooked items, which drops their recipes, and to
`remove_recipe` the two `cooked_beef_from_minced_beef_*` recipes, whose result is
vanilla and so survives the retirement. After a bump, run every **new** jar recipe
through the rule targets, and compare the rewritten inputs against the existing
recipes of the same type.

**Matching a water bottle** needs a component ingredient, since `minecraft:potion`
alone accepts every potion:

```json
{ "type": "neoforge:components", "items": "minecraft:potion",
  "components": { "minecraft:potion_contents": { "potion": "minecraft:water" } } }
```

This works wherever the recipe uses the vanilla `Ingredient` codec — check the
serializer references `Ingredient.CODEC` or `CODEC_NONEMPTY` before relying on it.

**Some recipes cannot be overridden at all.** letsdocompat ships *zero* recipe
files and synthesises them at runtime via a `RecipeManagerMixin`. Its broken
`simple_tomato_soup` cannot be fixed by any datapack; it needs a mod update.

**Polymorph makes vanilla crafting conflicts harmless.** Two recipes with the
same crafting-grid input normally mean first-match-wins and the loser becomes
uncraftable. This pack ships `polymorph`, which shows a picker so the player
chooses which result to take. Retargeting an ingredient onto a shape another mod
already uses is therefore fine — e.g. `kaleidoscope_cookery:straw_block` and
`farmersdelight:rice_bale` are both a 3×3 of `farmersdelight:rice_panicle`, and
both stay obtainable.

**Polymorph's JEI support comes from Chunkbound: Enhanced since JEI 19.76**
(2026-12-07). Polymorph 1.1.0's JEI module hooks `RecipeTransferUtil.transferRecipe`
and `packets.PacketRecipeTransfer`. JEI 19.76 moved the first to
`RecipeTransferService` and the second to `packets.legacy`, beside three new
transfer packets. Both mixins then found no target, and Polymorph logged "The
integration module for jei will be disabled". After that, JEI's + button left
Polymorph on its default recipe, not the one picked in JEI. Enhanced 1.11.0 does
the same two things at the new places. Drop its `mixin.polymorph.jei` once a
Polymorph release supports the new JEI.

Still **report a conflict when you create one** — it is a real change to how
crafting feels, just not a blocker. Say which recipes collide and that Polymorph
resolves it.

**This only covers `minecraft:crafting_shaped` and `minecraft:crafting_shapeless`.**
Polymorph does not arbitrate modded recipe types — a cooking pot, millstone,
stockpot, cutting board or similar picks one match with no player choice, so a
collision there *does* silently make a recipe unobtainable. Always check for
same-type collisions before retargeting an ingredient, and warn about those.
Group by recipe `type` when checking; two recipes sharing an ingredient are only
in conflict if they are the same type.

**An item with no recipe may just be compat-gated.** Kaleidoscope Nether ships
the only recipes for `mapo_tofu` and `mapo_tofu_rice` under
`data/youkaishomecoming/recipe/pot/` behind `neoforge:mod_loaded:
youkaishomecoming`, which is not installed. The items still register and still
appear in EMI; only the recipes are conditional, so they read as "unviewable".
Seven KN items are in this state across `youkaishomecoming`, `betternether` and
`cataclysm`. Before calling an unobtainable item a bug, check every producing
recipe for a `mod_loaded` condition. The full Kaleidoscope Nether / End audit -
duplicate ingredients, empty tags, overlapping mob drops and 11 failing loot
modifiers - is tracked in
[issue #15](https://github.com/presumablynoob/chunkbound/issues/15).

**A mod with only JEI categories had invisible recipes under EMI.** EMI only
reads JEI plugins when JEI is installed, and the pack ran EMI without JEI until
the move to JEI. Kaleidoscope Chinese Food 1.2.0 ships its pickling jar, freezer
(freezing and refrigerating) and mooncake mold categories in `compat/jei/` only,
so Salted Duck Egg, Century Egg, Pickled Vegetables and Raw Mooncake looked
uncraftable. JEI shows them now.
Raw Mooncake has no recipe at all: `MooncakeMoldItem` turns KC's
`stuffed_dough_food` into it when you hold right-click with the dough in the main
hand and the mold in the off hand. The three jar items get Ponder scenes in
`kubejs/client_scripts/ponder_kaleidoscope_chinesefood.js`, copied from the mod's
own `PickleJarScenes`. Those scenes call the block entity's public `inventory`
field and `setProgress`/`setMaxProgress` through `Java.loadClass`, the same way
the mod does. When an item "has no recipe", check the mod for a `compat/jei`
package before assuming the recipe is missing.

The same mod also had three recipes on retired KC items: Pickled Vegetables
(`kaleidoscope_cookery:lettuce`), Stuffed Eggplant (`raw_cut_small_meats`) and
Yellow Croaker Tofu Soup (`kaleidoscope_cookery:flour`), counting the `flex_*`
copies in its built-in `fuzzy_cooking_recipes` datapack. All of them were being
dropped silently. `reliable_recipes/kaleidoscope_chinesefood.json` retargets them
to `#c:foods/cabbage`, `#c:foods/raw_meat` and `#c:flour`. Those are the tags KC's
own retargets and recipes already use. No other pot recipe pairs eggplant with
meat, so the raw-meat swap creates no collision.

**The pack's building shortcuts are `add` rules in
`reliable_recipes/minecraft.json`**, ids `chunkbound:building/*`: gravel from a
cobblestone/sand checker, red sand from dye, clay blocks back to clay balls,
log versions of chests and sticks, and copper rails (6 copper and a stick
give 16). The iron rail rule uses the id `minecraft:rail`, so it *replaces*
vanilla's recipe. The shape is unchanged and it gives 24 instead of 16. Powered,
detector and activator rails are overridden the same way at double output (12),
copied from NeoForge's tag-based versions of those recipes rather than the
vanilla jar's. Create's `controller_rail` gets the same treatment in
`reliable_recipes/create.json`. Railings and grab rails are decoration and stay
stock. The stick recipe is two stacked logs. While Vinery was installed
that was also its `grapevine_stem` shape. With Vinery gone, no other recipe
uses it. In the crafting
grid, sand comes only from sandstone or cobblestone plus a Just Hammers hammer,
and quartz from a quartz block plus a hammer, all in
`kubejs/server_scripts/building_hammer.js`. That has to be KubeJS, because
`damageIngredient` is the only way to keep the hammer and cost it 1 durability.
The stone-tier hammers are retired, so the cheapest is the iron hammer. A damaged
stone hammer plus cobblestone used to match Just Hammers' own
`justhammers:repair` as well, which takes the tier's repair material. Before adding
another, run its inputs against every jar's crafting recipes with tags resolved.

**Let's Do Vinery is removed** (2026-11-28). While it was here, its eight grapes
(red and white, in plain, savanna, taiga and jungle) each made their own juice.
Each wine needed one exact juice type: `JuiceUtil.juiceItem` maps `red_general`
to plain red juice only. So the variants were about which wines you could make,
not cosmetic. A bridge to Kaleidoscope Tavern's grapes went with it. Two findings
from that work still apply:

- **Tavern's pressing tub is purely recipe-driven.**
  `PressingTubBlockEntity.press` does `quickCheck.getRecipeFor` on a single input,
  and the serializer uses `Ingredient.CODEC`. Tags or array ingredients are enough
  to open it to another mod's fruit. It is a modded type, so keep inputs from
  overlapping. Its grape juice recipe reads `c:fruits/grapes`, which only Tavern
  defines.
- **`add_to_tag` takes `items` (or `id`) and `tag` (or `tags`).** It is parsed in
  `RecipeRuleParser.parseTagRule` with the same string matcher as
  `remove_from_tag`. It has never been used live here.

Nothing else broke when Vinery left. Let's Do Furniture's eight `dark_cherry_*`
recipes are gated on it. Candlelight's `glass_drinks` and `wine_glass_drinks`
tags list its wines as optional entries. Architectury and Foundation stay for the
other Let's Do mods. `config/moreculling.toml` and `config/furniture-startup.toml`
still name `vinery`, but both are toggles their own mods rewrite, so they were
left alone.

**KubeJS errors on Create's old `fluid_stack` fluids, but the game does not.**
Create 6 still reads the pre-6.0 `{"type": "fluid_stack", "fluid": …, "amount": …}`
shape through `FluidIngredientOld`, so such a recipe loads. KubeJS's Create schema
only knows `neoforge:single`. On a top-level recipe it logs a WARN and falls back
to vanilla. Inside a `create:sequenced_assembly` step there is no fallback, so it
logs an ERROR per fluid step. Create Cobblemon Balls Overhaul 0.0.4 ships 14 recipes
in the old shape. Only `sequenced_assembly/ball_lids/ancient_origin_ball_lid` gave
errors (four), and an `add` rule with the same id and `neoforge:single` fluids, in
`reliable_recipes/createmonballsoverhaul.json`, silences them. That recipe's first
deploying step names `unfinished_master_ball` instead of the lid's own
transitional item, which looks like an upstream copy-paste bug. It is left as
shipped.

**Unusual End 2.3.1b ships its Farmer's Delight compat in the 1.20 format.** All
13 `farmersdelight:cooking`/`cutting` recipes failed to parse: `"container":
{"item": …}` where FD 1.21 wants `{"id": …}`, cutting results as flat
`{"item": "<id>", "count": N}` instead of `{"item": {"id": …, "count": N}}`, a
bare-string `sound`, the old `farmersdelight:tool_action` and the dead
`neoforge:tools/knives` / `c:tools/knives` tags. `reliable_recipes/unusualend.json`
re-adds each under its own id in FD's current shape, tools copied from FD's own
`pumpkin` and `oak_log`. No same-type collision: Ender's Delight's chorus recipes use
different ingredient sets, and nothing else cuts chorus flowers. The same jar's
`blueprint:generates_overrides` trim-material tag listed the trim *items*
(`prismalite_gem`…) rather than the `trim_material` ids, so the tag failed whole.
CBTweaks replaces it with the four `unusualend:*_material` ids, and the jar ships
their palettes. Its crystal torch blockstate has no `face=ceiling` variants, which
CBResources adds as the floor model flipped. Incision's white candlestick dye recipe
asks for `#minecraft:candlestick`, which nothing defines (the mod only ships a
`neoforge:candlestick` *block* tag), so `reliable_recipes/incision.json` points it
at `incision:candlestick`.

**`recipes/` (plural) is not a recipe folder.** 1.21 reads
`data/<ns>/recipe/`. Miner's Delight ships its Create integration at
`data/minersdelight/recipes/create/filling/…`, so those four filling and
emptying recipes have never loaded — no error, they are simply invisible to the
recipe manager. Check the path before "fixing" a recipe that seems absent, and
do not bother overriding one at a path nothing reads.

---

## Loot tables

**`random_chance_with_looting` was removed in 1.21.** Any loot modifier still
using it fails to load, so its drops silently never happen — seven Dungeons
Delight items were dropping at a rate of zero. Convert to:

```json
{ "condition": "minecraft:random_chance_with_enchanted_bonus",
  "unenchanted_chance": <chance>,
  "enchanted_chance": { "type": "minecraft:linear",
                        "base": <chance + multiplier>,
                        "per_level_above_first": <multiplier> },
  "enchantment": "minecraft:looting" }
```

`base = chance + multiplier` — confirmed against vanilla's own
`entities/drowned.json` in the 1.21.1 client jar.

**Double-tall plants lose tool context.** Breaking either half destroys the
other as a knock-on, and *that* removal carries no tool and no breaking entity.
So a `half: lower` gate can never see your shears when you break the top half.
Gate on the player instead, and drop the half condition entirely:

```json
{ "condition": "minecraft:entity_properties", "entity": "this",
  "predicate": { "type": "minecraft:player" } }
```

The knock-on removal has no entity, so it yields nothing — exactly one drop from
either half, with the tool correctly detected. Trade-off: explosions and pistons
then drop nothing.

**Every `global_loot_modifiers.json` entry needs a real file.** A dangling
`cbtweaks:seed_swapper` entry errored on every launch for a modifier that never
existed.

**Deleting a pool entry silently buffs everything left.** Loot weights are
relative, so removing entries shrinks the denominator and every survivor gets
more common. To take something out *without* changing anyone else's odds, add
back the removed weight as an empty entry:

```json
{ "type": "minecraft:empty", "weight": 38 }
```

`minecraft:empty` is a real 1.21.1 entry type — vanilla uses it in 19 tables,
e.g. `chests/ancient_city` at weight 75. KC's `village_chest` went from 104 total
weight to 74 after four removals; a weight-38 empty restored all six survivors to
their exact original per-roll chance. Entries with no `weight` key default to 1,
so a uniform pool needs an empty of weight 1 per entry removed.

**One chest rolls exactly one loot table.** The chest's block entity carries a
single `LootTable` string baked in by the structure piece that placed it — there
is no "merge every mod's table" step. The only way several mods land in one chest
is NeoForge global loot modifiers, which run *after* the base table and can
attach to any table id.

So a mod's own chest table gets contributions from nobody unless a GLM names it.
KC's `village_chest` is reached only through its five village kitchen houses
(`data/kaleidoscope_cookery/structure/village/houses/*_kitchen.nbt`, injected
into vanilla jigsaw pools); of the 125 loot modifiers across this pack's mods,
every chest-targeting one points at `minecraft:chests/...`, so nothing adds to
KC's table. Editing it does not touch ordinary village loot, and vice versa.

Structure `.nbt` files are gzipped — searching the raw bytes for a loot table id
finds nothing. Decompress first (`gzip.decompress`), then look for `LootTable`.

**`neoforge:can_tool_perform_action` is dead in NeoForge 1.21.** The ToolAction
→ ItemAbility rename made it `neoforge:can_item_perform_ability`, and the field
`action` became `ability`. Both changed:

```json
{ "condition": "neoforge:can_item_perform_ability", "ability": "pickaxe_dig" }
```

One bad condition kills the **whole** modifier — NeoForge logs
`Could not decode GlobalLootModifier with json id ...` once and the drop simply
never happens. Miner's Delight's `breaking_infested_blocks` shipped this way, so
infested blocks never gave silverfish eggs. Only the 23 valid ItemAbilities are
accepted; confirm against `ItemAbilities` in the NeoForge sources jar.

**GLM files honour `neoforge:conditions`.** `LootModifierManager` parses through
`IGlobalLootModifier.CONDITIONAL_CODEC`, so the usual `neoforge:false` stanza
disables one cleanly and logs nothing — same pattern as recipes.

**The 33 loot errors in the 2026-12-07 log are fixed in CBTweaks.** Each kind,
and what was done:

- **`No key table`:** Farmer's Delight's `add_loot_table` takes `table`. Miner's
  Delight's `add_loot_abandoned_mineshaft` and My Nether's Delight's two bastion
  modifiers wrote `lootTable`, so their chest loot never appeared. The overrides
  are copies with the key renamed.
- **`kaleidoscope_cookery:addition` (4):** Kaleidoscope Nether's chest, bartering
  and nether wart modifiers name a serializer that no jar registers, back to KC
  1.4.1. The two bastion chests are now `neoforge:add_table` with the same
  `loot_table_id`. KN's bartering items are merged into vanilla's pool instead.
  `data/minecraft/loot_table/gameplay/piglin_bartering.json` in CBTweaks is the
  1.21.1 vanilla table plus KN's five item entries at their own weights (60 added
  to vanilla's 459). So 11.6% of barters give a KN item in place of a vanilla
  one, and the amount a barter gives is unchanged. KN's modifier is
  `neoforge:false` so nothing is added twice. An `add_table` would have given a KN
  item on top of the normal one in about 43% of barters, because its table is one
  roll with a `minecraft:empty` entry of weight 80 out of 140. No jar replaces the
  vanilla barter table. My Nether's Delight's `piglin_food` modifier still runs on
  the result. If a mod later ships its own copy, CBTweaks wins and hides it. Nether wart is off as well: its added table
  does not exist, and KN already overrides `minecraft:blocks/nether_wart`.
- **`Not a JSON object: null` (7):** KN's `global_loot_modifiers.json` lists seven
  `integration/eternalnether/*` entries, but the jar ships those files under
  `bygonenether/`. The seven paths are `neoforge:false` stubs. Neither mod is
  installed.
- **`baked_bat_wing`:** Miner's Delight's knifeless cooked-bat-wing modifier names
  an item that does not exist. The knife version gives `smoked_bat_wing`, so the
  override does too.
- **`breaking_infested_blocks`:** it still used the dead
  `can_tool_perform_action`. Its silverfish-egg drop already lives in the seven
  CBTweaks infested block tables (see "A GLM may be invisible in EMI"), so the
  modifier is `neoforge:false` rather than repaired.
- **Loot tables for unregistered blocks (17):** KN's `doll_0`-`8` and Kaleidoscope
  Chinese Food's `doll_0`-`5` register only with the Kaleidoscope Doll mod
  (`KaleidoscopeDollIntegration`), which is not installed. Unusual End's
  `warped_endstone_sprouts` and `celestial_fluid` appear in no class. Each one is
  a `{}` table. Drop the doll ones if Kaleidoscope Doll is added.
- **`match_tool` in a mob table:** KN's `blaze` and `hoglin` tables, added through
  `neoforge:add_table`, gate their looting pools on `minecraft:match_tool`. A mob's
  loot context has no tool, so those pools never dropped (the log says
  `Parameters [<parameter minecraft:tool>] are not provided`). The overrides check
  the attacker's main hand with `entity_properties` and the 1.21
  `predicates: {"minecraft:enchantments": ...}` shape. KN's old top-level
  `enchantments` key is ignored by 1.21's item predicate, so copying it across
  would have matched any weapon. The other KN mob tables use KC's
  `advance_entity_match_tool`, which works.

**Mods overwrite vanilla entity loot outright.** Cultural Delights ships its own
`data/minecraft/loot_table/entities/squid.json` and `glow_squid.json`, replacing
the drop entirely — squid gave `culturaldelights:squid` *instead of* an ink sac,
not alongside it. To undo that, copy the table back out of the 1.21.1 client jar
rather than hand-writing it; diff the result against vanilla to prove it matches.
Global loot modifiers layered on the same entity (Miner's Delight's knife
scavenging) are unaffected and keep working. Delete the restored copies when the
mod that overwrote the table leaves. No jar here overwrites the squid tables
any more, so the pack ships none.

**A GLM may be invisible in EMI even when it works.** AdvancedLootInfo attributes
a modifier to a block by looking for a loot-table-id condition it recognises. If
the modifier gates on a mod's own condition — Miner's Delight uses
`minersdelight:block_tag` — ALI cannot tell which blocks it applies to and logs
`Unable to locate destination for GLM farmersdelight:add_item`. The drop happens;
nothing advertises it. To make it discoverable, move the drop into the block loot
tables themselves (it then shows under `ali:block_loot`) and disable the mod's
GLM with `neoforge:false` so drops do not double. Resolve the modifier's block
tag first — `minersdelight:infested_blocks` needed seven tables, including
`minecraft:infested_cobblestone` via `#c:cobblestones/infested`.

---

## Data maps

NeoForge data maps (`data/<ns>/data_maps/<registry>/<name>.json`) drive
behaviour that looks code-only. Miner's Delight's copper pot fills and pours cups
purely through `minersdelight:cup_variant`, which maps each soup item to its cup
form. Emptying that map kills the whole mechanic at the source, which is far
cleaner than disabling recipes and hoping the block stays unobtainable:

```json
{ "replace": true, "values": {} }
```

`DataMapFile` takes `replace` (bool, default false), `values` and `remove`.
**Data maps merge across packs like tags**, and CBTweaks loads after mod data, so
`replace: true` discards every earlier contribution — which matters because two
different mods were both writing to that one file. That also makes the override
source-agnostic: a future mod adding entries to the same map is cancelled too,
with no list to maintain.

**Mods register items into other mods' namespaces.** MyNethersDelight's compat
cups are `minersdelight:rock_soup_cup`, `minersdelight:egg_soup_cup` and three
more — Miner's Delight ids, shipped inside the MyNethersDelight jar, models under
`assets/minersdelight/`. Enumerating one mod's jar therefore *misses* items that
carry its namespace. When building a list of "every item mod X adds", scan
`assets/<namespace>/models/item/` across **all** jars, not just that mod's:

```bash
python - <<'PY'
import zipfile, glob, re
for j in glob.glob("mods/*.jar"):
    for n in zipfile.ZipFile(j).namelist():
        m = re.match(r'assets/minersdelight/models/item/(.+)\.json$', n)
        if m: print(j, m.group(1))
PY
```

---

## KubeJS

Installed: **KubeJS 2101.7.2**, Rhino 2101.2.7, plus **kubejs-create 2101.3.1**.
Docs at <https://kubejs.com/wiki> — but it spans every MC version, so confirm
anything version-sensitive against the jar before relying on it.

### What is available here

Event namespaces: `StartupEvents` (`init`, `postInit`, `registry`,
`modifyCreativeTab`), `ServerEvents` (`recipes`, `afterRecipes`, `tags`,
`compostableRecipes`, `recipeTypeRegistry`, `specialRecipeSerializers`,
`command`, `commandRegistry`, `generateData`, `loaded`, `tick`), `ItemEvents`
(`modification`, `modifyTooltips`, `dynamicTooltips`, `foodEaten`, `crafted`,
`smelted`, `pickedUp`, `rightClicked`, `toolTierRegistry`, `armorTierRegistry`),
`BlockEvents`, `PlayerEvents`, `EntityEvents` (`spawned`, `checkSpawn`, `death`,
`hurt`), `LevelEvents`, `NetworkEvents`, `ClientEvents` (`lang`, `tick`,
`paintScreen`, debug info), `RecipeViewerEvents` (`removeEntries`,
`removeRecipes`, `addEntries`, `groupEntries`, …).

**Worldgen is still not usable on 1.21.1.** The wiki's worldgen support stops at
1.20.1 and says outright it does not work there. Biome spawn lists, features and
the `neoforge:none` cancellations stay datapack files — see the phantom section
below.

### Recipes

**Vanilla types have builders — do not reach for `event.custom` first.**
`event.shaped`, `event.shapeless`, `event.smelting`, `event.blasting`,
`event.smoking`, `event.campfireCooking`, `event.stonecutting`,
`event.smithing`, each chainable with `.xp()`, `.id()` and friends.

**Modded types get `event.recipes.<namespace>.<type>(…)` only where a recipe
schema is registered, and the authoritative list for this install is
`DocumentedRecipes` in the ProbeJS dump** —
`.probe/@side-only/server/events/recipes/index.d.ts`. Exactly **four namespaces**
have builders here:

| Namespace | Builders |
|---|---|
| `minecraft` | the 9 vanilla types |
| `kubejs` | `shaped`, `shapeless` |
| `create` | 17 — mixing, crushing, milling, pressing, filling, emptying, … |
| `kaleidoscope_cookery` | 7 — `pot`, `flex_pot`, `stockpot`, `flex_stockpot`, `millstone`, `chopping_board`, `steamer` |

**Do not test this by grepping jars for `kubejs/recipe_schema`.** A schema
arrives two different ways and that path only catches one. Create's come from
kubejs-create as data (`data/create/kubejs/recipe_schema/*.json`, a `keys` list
with `parent` inheritance and `functions` for extra builder methods).
Kaleidoscope Cookery's come from a **code plugin inside the KC jar itself** —
`kubejs.plugins.txt` plus `compat/kubejs/recipe/*RecipeSchema.class` — with no
data file anywhere. Read `DocumentedRecipes` instead; it reflects whatever
actually registered.

**Everything else needs `event.custom({…})`**, which takes the raw recipe JSON —
the same object the datapack file holds. Farm & Charm and Farmer's Delight ship
no KubeJS integration, so `farm_and_charm:pot_cooking`, `farmersdelight:cooking`
and `farmersdelight:cutting` all go that route. **But check first whether a
Reliable Recipes `add` rule will do** — it takes the same raw JSON, for any type,
and sits higher in the hierarchy (see "Adding and overriding recipes" below).

Removal and retargeting take a **filter** object — `{output, input, mod, type,
id}`, combinable, with `not:` for negation and an array for OR:

```js
event.remove({ type: 'minecraft:campfire_cooking', output: 'minecraft:cooked_chicken' })
event.replaceInput({ id: 'examplemod:x' }, 'minecraft:stick', '#minecraft:saplings')
```

`replaceInput` is filter-scoped, but so is Reliable Recipes' `replace_input`
(scope it with `id`), so the same source going to two different targets in
different recipes is a rule, not a reason to use KubeJS —
`reliable_recipes/kaleidoscope_cookery.json` already does this for
`raw_cut_small_meats`.

### Zero-arg Java methods are properties in Rhino

`SceneBuildingUtil.select()`
is `util.select`, not `util.select()`. Calling it throws
`TypeError: Cannot call property select ... it is not a function`. Same applies
to `util.vector` and `util.grid`.

**Script load ≠ script run.** The Ponder error above logged
`3/3 scripts loaded, 0 errors` at startup and only threw hours later when a
scene was opened. A clean startup log does not mean a script is correct.

**Changing food properties** is `ItemEvents.modification` in `startup_scripts/`
(food is an item component in 1.21, not datapack-editable). Use `modifyFood`,
not `setFood`, to keep the existing nutrition.

**`modifyFood` silently inflates saturation.** KubeJS's `FoodBuilder`
constructor reads `FoodProperties.saturation()` — the *absolute* value — into
its `saturation` field, but `build()` passes that same field to
`FoodConstants.saturationByModifier(nutrition, value)`, which is
`nutrition * value * 2`. Read as absolute, written as a modifier. So **any**
`modifyFood` round-trip re-multiplies saturation, even one that only adds an
effect. `candelight_food_effects.js` did exactly that on four dishes for months.

Always set the saturation explicitly in the same call, and remember the value is
a **modifier**, not the saturation:

```js
event.modify('candlelight:lasagne', item => {
  item.modifyFood(food => {
    food.saturation(0.7)   //Candlelight's own modifier -> 10 * 0.7 * 2 = 14.0
    food.effect('farmersdelight:comfort', 4800, 0, 1.0)
  })
})
```

`modifier = targetSaturation / (nutrition * 2)`. Nutrition needs no
compensation — it round-trips as an int. Do **one** `modifyFood` per item; a
second pass re-triggers the same inflation, so fold effects and values together.

**Effect tooltips come from the item class, not the food component.** Farm &
Charm's `ConsumableItem` and `EffectFoodItem` override `appendHoverText` to list
a food's effects; a plain `net.minecraft.world.item.Item` renders nothing, so
effects added via `modifyFood` work when eaten but are invisible in EMI. Mods
mix both — Miner's Delight registers `seasoned_arthropods` and `weird_caviar` as
FD `ConsumableItem` (tooltips appear) but `insect_wrap` and `insect_sandwich` as
plain `Item` (nothing). Item class is fixed at registration and cannot be
changed from a datapack or KubeJS. Draw the lines yourself in a *client* script,
matching FD's placement — line 1, under the name and above the id — and its
zero-padded `MM:SS`:

```js
ItemEvents.modifyTooltips(event => {
  event.modify('minersdelight:insect_wrap', tooltip => {
    tooltip.insert(1, [
      Text.blue(Text.translate('effect.minecraft.haste').append(' (01:00)'))
    ])
  })
})
```

`event.add()` appends *below* the id and the EMI hint lines, which looks nothing
like the native rendering — use `modify` + `insert`. FD's own tooltips are gated
on its `ENABLE_FOOD_EFFECT_TOOLTIP` config; hand-drawn ones are not.

**Reading a mod's food values** means decompiling, since 1.21 food lives in
code. Most delight-likes keep a `FoodValues`-style class (`MDFoodValues`,
`CandlelightFoods`, `MNDFoodValues`, FD's `FoodValues`); parse `nutrition:(I)`
and `saturationModifier:(F)` pairs out of its `<clinit>`. Watch for items that
skip the class entirely — Candlelight's `chicken_with_vegetables` reuses vanilla
`Foods.GOLDEN_CARROT`, so it appears in no food-values table at all.

**Check whether a script block is even live.** Three server scripts here were
100% commented out, so deleting them changed nothing — but the tags they *used*
to manage had no datapack replacement either. Verify with:

```bash
git show HEAD:path/to/script.js | grep -vE "^\s*//" | grep -cvE "^\s*$"
```

---

## Resource packs (CBResources)

**Ponder structures are assets, not data.** They live at
`assets/<ns>/ponder/<name>.nbt` and are replaced by a *resource* pack. PonderJS
falls back to `ponderjs:basic` (a 5×10×5 structure, floor at y=0) unless a scene
passes one explicitly via the four-argument
`scene(id, title, structureId, storyboard)` overload.

**Enchanted book textures need CIT Resewn.** Enchantment Enhancements v3.0 (in
`resourcepacks/`) gives each enchantment its book through OptiFine CIT files
(`optifine/cit`, `mcpatcher/cit`) and a 1.21.4+ `items/enchanted_book.json`.
1.21.1 reads neither, so every book looked the same until CIT Resewn (NeoForge
port, `citresewn`, 2026-12-06) went in. The pack covers vanilla enchantments, plus a
few for Farmer's Delight, BetterEnd and Nova Structures; the pack's other modded
enchantments keep the plain book. Its vanilla books work only through the
`optifine/cit` files, which name ids; the `mcpatcher/cit` ones use pre-1.13 numeric
ids, which CIT Resewn parses as `minecraft:<number>` and never matches.

The pack's own books go in CBResources: one
`assets/minecraft/optifine/cit/chunkbound/<path>.properties` per enchantment
(`items=enchanted_book`, `enchantmentIDs=<id>`, `texture=` a full
`assets/minecraft/textures/item/chunkbound_books/<path>.png` path, like Enchantment
Enhancements' own). Overflow is the first (2026-12-07). Drafts for the other 38
untextured enchantments that can be obtained are in
`chunkbound_info/enchanted_book_drafts/`. Curses and disabled enchantments need none,
since the mod strips them. `python -I chunkbound_info/book_sheet.py` draws every
retextured book of an installed enchantment, one per enchantment (level I or
level-less), into `chunkbound_info/enchanted_book_sheet.png`, all drawn alike
so a new one can be judged against the rest. It reads only the `optifine/cit` root, the one that works.

**Lang files merge per key.** Adding
`assets/<othermod>/lang/en_us.json` with a single key does *not* wipe that mod's
other translations — `ClientLanguage` folds every pack's file into one map. Safe
to add one key under another mod's namespace.

**EMI effect descriptions** come from `effect.<namespace>.<id>.description`
(emiffect falls back to `.desc`). Without one it shows
*"The effect appears to have no descriptions..."*.

**A mod's lang file can name effects that do not exist.** Kaleidoscope Nether
1.1.2's `en_us.json` keys its effects as `crimson_buff`, `warped_buff`,
`star_blessing_buff`, `ghost_buff`, `lava_walker` and others, but `KNEffects`
registers `crimson`, `warped`, `star_blessing`, `ghost` and `tropical_strider`
(only `zh_cn.json` matches), so five effects showed raw keys in English. Take
ids from the `DeferredRegister.register` strings in the registry class, not from
the lang file. The mod-authored descriptions are not reliable either: KE's Mint
claims only magic damage is reduced, but its `LivingDamageEvent$Pre` handler cuts
**all** damage by 80%. Read the handler before trusting a description.
`CBResources/assets/kaleidoscope_{nether,end}/lang/en_us.json` carry the fixes.

**House style for any effect description we write.** Match emiffect's vanilla
set: open with a verb and drop the subject ("Increases…", "Prevents…",
"Lets you…", "Stops…"), with "you" only as an object, and end with "Higher
levels …" only when the code actually reads the amplifier. No numbers - no
percentages, durations or "Slowness II". Plain words a kid would understand;
Minecraft terms like mobs, smelted and Endermen are fine. One or two short
sentences. "Greatly reduces damage taken, stops knockback, and heals you
quickly." - not "Damage taken is reduced by 80%", and not "You take much less
damage". Work out the behaviour from the code first; the wording is simple, the
facts still have to be right.

**Tag display names** come from `tag.item.<namespace>.<path>`, dots replacing
`:` and `/`.

**Ponder text keys are `<namespace>.ponder.<scene>.header` / `.text_N`.**
`PonderLocalization` builds them as namespace + `.ponder.` + path, and `text_N`
counts the scene's `showText` calls in order. A scene registered with empty
default strings (`title("pickle_jar", "")`, `.text("")`) shows nothing but lang.
Kaleidoscope Chinese Food 1.2.0's `en_us.json` writes its pickling jar keys as
`ponder.kaleidoscope_chinesefood.pickle_jar.*`. That order is wrong, so Ponder
never reads them. Its `zh_cn`/`zh_tw` files have the right order. The scene
itself is fine, so the fix is the corrected keys in
`CBResources/assets/kaleidoscope_chinesefood/lang/en_us.json`, not a PonderJS
rewrite. Lang merges per key, so this leaves the mod's other strings alone.
When a mod's ponder text is broken, compare its en_us keys against its zh_cn
keys first.

---

## Foliage interaction (Sway + Interactive Foliage)

Sway is what makes plants bend away from the player. **It has no tags and no
block list in its config** - `SwayAPI.isInteractive` is just "is this block in
the registry", and `SwayRegistry.initialize()` fills it with about 90 hardcoded
vanilla blocks. Modded coverage comes from **Interactive Foliage**, which Sway
depends on: its `ModCompatRegistry` calls `SwayAPI.register(block, 1.0f)` for
hardcoded id lists. 2.3.0 (2026-12-09) added Regions Unexplored, Oh The Biomes
We've Gone and Cobblemon to Biomes O' Plenty and Farmer's Delight, plus mods not
installed here. In this pack it names 427 plant blocks. Its lists still miss 37
Regions Unexplored and 15 BWG plants, and every food, End and Nether plant mod.
A plant off every list is what "this plant does not react" turns out to mean.

`kubejs/startup_scripts/sway_modded_plants.js` fills the gap by describing the
plants with a predicate - `BushBlock` subclasses Sway does not already know -
rather than naming ids, so a plant mod added later needs no edit, which is the
failure those hardcoded lists already demonstrate. It skips any block Sway or
Interactive Foliage registered by name, so a new Interactive Foliage list takes
over without an edit. Its postInit log has two lines: plants registered by name,
and the 174 (2026-12-09) that bend only through the script. A mod dropping out
of the second line after an update means Interactive Foliage now names it. `BushBlock` is the common
ancestor of essentially everything Sway registers by hand. Sugar cane and the
vines have their own pipelines and are not `BushBlock`s, so the predicate cannot
reach them.

**All the bending lives in the wrapped model, which is why registering late is
not a cosmetic problem.** `SwayModel` is a `BakedModel` wrapper that calls
`SwayBehaviorDeformer.deform`; Sway's own `ModelBlockRendererMixin` only records
the current block position for it. Interactive Foliage's
`NeoforgeFoliageHooks.wrapModels` listens to `ModelEvent.ModifyBakingResult` and
swaps in those wrappers for every block interactive **at bake time**. A block
registered after the bake therefore has an unwrapped model that can never bend,
and the plant draws twice: the static unwrapped model from the chunk mesh, plus a
bending copy from the GPU renderer.

**Turning off Interactive Foliage's GPU renderer is not the fix, though it looks
like one.** `"gpuRenderer": false` does remove the second copy, and the teardown
is clean - `GpuFoliageRenderer.drawFrame` reads the toggle and the false branch
calls `deactivate`, which does `clearArea()`, re-meshes the affected columns and
`discardAll()`. But the copy it removes is the *bending* one, so the modded
plants stop reacting to the player entirely. Confirmed in game. The GPU renderer
is not the cause of anything here; an unwrapped model is.

**So the only fix is to get the model wrapped: register before the bake, or
re-bake afterwards.** Nothing KubeJS exposes lands between the block registries
being complete and the models being baked. `ClientEvents.loggedIn` is obviously
too late. `StartupEvents.postInit` is the latest hook that still has full
registries and is *also* too late, which is easy to get wrong: compared against
the atlas upload it looks early enough, but the reload that bakes the models
**starts** before it. Measured here - reload begins 18:56:36.918, postInit runs
18:56:44.685, atlas uploads about half a second later - with the bake on worker
threads inside that window. **Compare a registration against the start of the
reload, not the atlas line.** `ClientEvents.atlasSpriteRegistry` looks like the
answer and is not: `ATLAS_SPRITE_REGISTRY` is declared in KubeJS's `ClientEvents`
and referenced nowhere else in the jar, so it never fires.

That leaves two bad options - press F3+T once a session, or call
`Minecraft.getInstance().reloadResourcePacks()` on first world join and freeze it
for four seconds - and one good one.

**Register a global behaviour with a predicate instead of enumerating blocks.**
`SwayAPI.registerGlobalBehavior(key, priority, Predicate<Block>)` hands Sway a
*test*, and `BlockPipelineRegistry` evaluates it lazily inside
`hasPipeline`/`buildPipeline`, which is what `isInteractive` calls. So the answer
is correct at bake time regardless of when the predicate was handed over, and no
populated block registry is needed at the moment of the call - which sidesteps
the whole race, because the thing that could not be done early was *enumerating*
the registry, not describing it. `StartupEvents.init` is early enough, running
before the first resource reload even starts. `registerGlobalBehavior` clears
`CACHED_PIPELINES` wholesale, so late additions still take.

The five behaviours and priorities mirror what `SwayAPI.register` sets for a
single block - `setPipeline` assigns `(i + 1) * 100` down its list - so a
two-block plant behaves like vanilla tall grass. Have the predicate skip anything
already in `SwayAPI.getRegistry()`: Sway's own vanilla set and Interactive
Foliage's compat lists both go through `SwayAPI.register`, and leaving them to
their explicit pipelines avoids stacking a second copy of every behaviour on top.

`SWAY_EXCLUDE` in the script is still there for plants that come out wrong, and
drops an id from the predicate. It is empty: the doubling turned out to hit every
block the sweep touched rather than particular ones, so a blacklist was the wrong
tool for it.

`GpuFoliageSplit.isFoliage` has the same shape of problem - it snapshots
`SwayAPI.isInteractive` across the whole block registry on first use and there is
exactly one write to that field in the class, so it is **never invalidated**.
That is also how you tell the two apart: F3+T repairs a doubled plant, and it
could not do that if the snapshot were to blame, so the model wrapping is.

**Interactive Foliage's settings are `config/mc2_interactivefoliage.json`, plus
Sway's `config/sway.json`, and both are tracked.** Read from the 2.3.0 jar
(2026-12-09):

- `gpuDistance` is how far out the GPU renderer takes over plants, in chunks
  (`GpuFoliageRenderer.nearRadius`). `performance` is
  `ceil((sway maxDistance + 4) / 16)`, so 2 chunks at the pack's 16-block
  interaction radius. `adaptive` is half the render distance up to 8, and a
  smaller share beyond that. `half` and `full` are what they say. Plants further
  out stay in the normal chunk mesh and do not bend. The pack uses `performance`,
  and `weatherWindDistance` takes the same values.
- Under an Iris shader pack it draws its plants again in the shadow pass
  (`mixin.iris.ShadowRendererMixin`).
- **Its cost is meshing, not frame rate** (measured 2026-12-09 in a Regions
  Unexplored prairie, Complementary + Euphoria shaders on, render distance 8).
  Standing still, Classic (renderer off) and Low stayed within about 2% of each
  other. What the renderer adds is meshing each plant section on the render thread
  as chunks load. A teleport away and back meshed 1445 sections at Default
  (702 ms of meshing, 85 ms of uploads, 8 frames over 30 ms) against 513 at
  `performance` (287 ms, 18 ms, 3 frames). Classic meshed none. The first world
  join is the worst case: one section took 110 ms before the JIT warmed up.
  Standing FPS drifted by 30% over one session with no setting changed, so compare
  settings back to back at one spot, never across runs.
- **IF logs its own timings** when a file named `mc2-foliage-timing` exists in the
  game folder at startup: "Foliage slow frame" for frames over 30 ms, and "Foliage
  burst" with sections meshed, meshing and upload times. Delete it afterwards.
- `wavingLeaves` waves every leaf block, but only with Fancy leaves. The pack
  sets it `false`, since leaves far outnumber plants.
- How strongly plants move: `wavingIntensity` (0.1 to 2.0, calm-wind waving,
  pack 0.6) and Sway's `intensity` (0.5 to 2.0 on the screen, how hard players
  and mobs push plants, pack 0.75).
- `blacklist` (new in 2.3.0, set from the config screen) takes block ids, `#tags`
  or states, each with a mode: no interaction, no animation, or fully disabled.
- The Toggle Mod key only flips Sway's `enabled`. The GPU renderer keeps running,
  so it is no way to measure the renderer's cost.
- The presets set all of the above together. Low is `performance` with weather
  wind off; Classic is the renderer off.
- 2.3.0 is under the MC2 Software License, which allows reading the code but is
  unclear on runtime patches, so tune it by config, not from Chunkbound: Enhanced.

**F3+T is the diagnostic.** A resource reload re-fires `ModifyBakingResult`, so
if a doubled plant resolves itself after one, the registration was simply too
late. It also makes a stale registration testable without a restart.

Because this is all client rendering and `SwayAPI.register` reaches Sway's client
behaviour classes, a startup script doing this needs
`Platform.isClientEnvironment()` as well as `Platform.isLoaded('sway')` - startup
scripts run on both sides.

---

## EMI tab order

**EMI is no longer installed** (2026-11-22, the pack moved to JEI). This
section and the two EMI sections after the JEI one are kept as reference in case
it returns. Every file they describe has been deleted from CBResources.

Category order is data-driven. EMI's `emi:category_properties` reload listener
reads `category/properties` and takes an `order` int per category; lower sorts
earlier, and `getOrder` returns **0** for any category with no entry.

Ours lives at
`CBResources/assets/emi/category/properties/chunkbound.json`:

```json
{ "farmersdelight:cutting": { "order": -910 },
  "ali:block_loot":         { "order": 700 } }
```

**The namespace must be `emi`, not ours.** The loader does
`if (!id.getNamespace().equals("emi")) continue;` — a file under
`assets/chunkbound/emi/...` is skipped with no error. The *filename* is free
(EMI ships `emi.json`, and any mod may ship its own); every file merges, so
only declare the categories you care about and avoid redeclaring another pack's
keys, which makes the winner depend on resource order.

EMI's own baseline runs `minecraft:crafting` -1000 through `emi:tag` 1000, with
`stonecutting` -800, `smithing` -750, `brewing` -650, `world_interaction` -600,
`fuel` 900, `composting` 910, `info` 950.
Everything else in this pack — ~41 modded cooking categories and all 15 `ali:*`
loot categories — shipped with no order at all, so they tied at 0 and fell back
to registration order, which is why tabs moved around between launches.

Current bands: cooking -910..-826 (kept ahead of stonecutting so the block stays
contiguous), block drops 700, loot tables 720+, effects 800. Steps of 2 leave
room to insert.

Category ids are easiest to enumerate from lang keys — `emi.category.<ns>.<path>`
across every mod jar. Note the loot tabs come from **AdvancedLootInfo** (`ali:`),
not EMI Loot; `config/emi_loot_config.toml` is a leftover from a mod that is no
longer installed.

This is a *resource* pack, so it needs a client restart or F3+T.

---

## JEI layout and Spatial GUI

The pack moved from EMI to JEI on 2026-11-22. JEI's live client settings are in
`config/jei/client/jei-client.ini`. `config/jei/client/default/` is
mezz_config's default layer (`LayeredConfigSchemaPathResolver`), and both are
tracked.

**Spatial GUI moves JEI's lists once.** `JeiCompat.alignLists` sets the
ingredient list to LEFT/CENTER and the bookmark list to RIGHT/CENTER through
JEI's config API, then sets `jeiAlignmentChecked: true` in
`config/spatial-gui.json5` and never touches them again. LEFT is what puts the
item list flush against the inventory. JEI has no margin setting, so the gap
comes from `horizontalAlignment = RIGHT` with `maxColumns` one below what the
space fits. Keep `spatial-gui.json5` tracked, because a clone without the flag
gets realigned to LEFT on its first launch.

**JEI's GUI colours are a resource.** JEI 19.70 reads `assets/jei/gui/colors.json`
(keys such as `recipeTextWidgetText`, `recipeScrollBoxText`, `pageNavigationText`),
and a pack may list only the colours it changes. CBResources sets
`interactiveIngredientTooltipScreenDim` to `0x00000000`: holding Shift over a
multi-item slot pins its tooltip, and JEI's `PinnedTooltipRenderer` then filled the
whole screen with that colour (`0x40000000`), which under Spatial GUI darkened every
in-world panel.

## JEI item grouping (JEI++)

JEI has no grouping. The collapsed entries in its item list come from **JEI++**
(`jei_plus_plus`, `StackGroupManager`), switched in
`config/jei_plus_plus-client.toml`. It has 45 built-in suffix groups
(`StackGroupCatalog`: `_wool` … `_slab`, `_log`, `_ingot`, `_sword`, `_boat`,
`_sapling`, `_seeds`, `_flower`, `_leaves`, `_sign` and more). They match the
end of the item path, and `mixNamespaceGroups` merges every mod's items into one
group. There is also an NBT-variant group.

**Custom groups are JSON in `config/jei_plus_plus/stack_groups/`**, re-scanned
every 0.5 s by file stamp, so edits show without a restart. A file is one group,
an array, or `{"groups": [...]}`. Each group needs an `id`, and the `type` is
`tag`, `group` or `regex`:
- `tag` takes `tag`, plus optional `contents` as more tags.
- `group` takes `contents` as item ids or `#tags`. `item:` prefixes are accepted.
- `regex` takes `regex` or `regexes`, tested with `Matcher.matches()` against the
  full `namespace:path`.

All three take `exclusions`, `name` (literal text, or a lang key if it looks like
one), `enabled` and `priority` (default 0). The list is sorted by priority, high
first, and the first match wins. The id `jei_plus_plus:default/<name>` overrides
a built-in group.

The pack's groups are in `stack_groups/chunkbound.json`, 153 in all:
- 26 at priority 0. These cover raw fish, dyes, discs, sherds, trim templates
  and spawn eggs, plus the Cobblemon and Mega Showdown item tags (Poké Rods is
  `cobblemon:poke_rods`).
- 5 at priority 10 for the netherite reskins. Every Fantasy Weapons weapon is a
  netherite sword reskin (`FWWeaponBasicSwordItem extends SwordItem`), and every
  Fantasy Armor piece is a reskin of the matching netherite piece. Each group
  holds the netherite item plus the reskins: `fantasy_weapons:weapon_[a-z_]+`,
  and `fantasy_armor:[a-z_]+_helmet` and so on. That leaves out
  `blazing_stone` and `moon_crystal`. The `_dyed` names are models, not items.
  The netherite item is the group's icon because a group tile shows its first
  member, and Minecraft sorts first in `ingredient-list-mod-sort-order.ini`.
- 46 regex groups at priority 10, for colour and wood families:
  - Create: Vibrant Vaults, with Create's own undyed vault, packager, frogport,
    requester and stock link folded in.
  - Let's Do Furniture: its wood pieces, plus its fabric curtains, lamps, pouffes
    and sofas, which are named `<piece>_<colour>`, the reverse order.
  - Another Furniture.
  - Decorative Storage barrels, crates, baskets, trays and hanging pieces.
- 23 added 2026-12-05, after the built-ins went off:
  - 13 `group`s by item id, at priority 0. Seven vanilla items whose variants
    differ only by components: suspicious stew, ominous bottle, painting, tipped
    arrow, and potion, splash and lingering potion. Then one per Sophisticated
    Backpacks tier (plain, copper, iron, gold, diamond, netherite), which
    collapses that tier's dyed colours. Its JEI plugin registers `MAIN_COLOR` and
    `ACCENT_COLOR` as subtypes, which is why colours are separate entries.
  - 10 regexes at priority 10: Waystones portstones and sharestones (plain plus
    colours), Comforts sleeping bags and hammock cloths, Create Cobblemon Balls
    Overhaul half apricorns, apricorn bits and `*_ball_lid` (the `unfinished_*`
    lids included, but not the `stamped_*` and `rubber_stamp` lids), and
    Numismatics bank, ID and authorized cards. The bank-card regex lists the 16
    dye colours, because `[a-z_]+_card` also matches `*_id_card` and
    `*_authorized_card`, and at equal priority the first group in the file wins.
- 24 `chunkbound:copper/<base>` regexes at priority 10, one per copper item that
  oxidises, each holding the base item, its exposed, weathered and oxidized
  stages and the four waxed copies: vanilla's copper blocks, cut copper, slabs,
  stairs, doors, trapdoors, grates and bulbs, Copper Age Backport's (all in
  `minecraft:`, plus `copperagebackport:copper_button`), Create's shingles and
  tiles, Architect's Palette's copper nub and Starcatcher's copper hook. Two
  exceptions to the naming: vanilla's base block is `copper_block` but its stages
  are `exposed_copper` and so on, with `waxed_copper_block`; and Starcatcher spells
  `oxidised_copper_hook` and has no waxed hooks. The families were found by
  stripping `(waxed_)?(exposed_|weathered_|oxidized_)?` from every item id in the
  jars and the vanilla jar. Create's `weathered_iron_*` and My Nether's Delight's
  `waxed_hoglin_trophy` match that and are not copper, so they are left out. A new
  mod's copper blocks need a new group.
- 18 `chunkbound:wood/*` groups at priority 0, one per wood shape across every
  wood type: logs, stripped logs, wood, stripped wood, planks, stairs, slabs,
  doors, trapdoors, fences, fence gates, buttons, pressure plates, signs, hanging
  signs, boats, boats with chest, and Starcatcher's boats with tackle box. The
  shapes after the logs are `group`s of the vanilla tags (`#minecraft:planks`,
  `#minecraft:wooden_stairs` and so on), so a new wood mod is picked up without an
  edit. Boats exclude `#minecraft:chest_boats`, which `minecraft:boats` contains.
  The tags miss a few items, listed by id: the bamboo, powdery and chorus nest
  mosaics and their stairs and slabs, Unusual End's `chorus_nest_planks_door`,
  trapdoor, fence gate and mosaic fence, and Enderscape's and My Nether's
  Delight's fence gates (BoP's are only in `c:fence_gates/wooden`, which the group
  also reads). The four log groups are name regexes (`_log`/`_stem`,
  `_wood`/`_hyphae`, with and without `stripped_`), because no tag tells a log
  from its wood block and Regions Unexplored leaves its `_wood` blocks out of
  `minecraft:logs`. Their exclusions drop name matches that are not wood: Architect's
  Palette's cod and salmon logs, the mushroom stems, Unusual End's gloopilon stem,
  Ender's Delight's five feast `*_wood` items and Farm & Charm's silo wood. The
  log-like `*_block`s (bamboo, powdery, chorus cane) and Regions Unexplored's
  `brimwood_log_magma`, the one log not named `*_log`, are added by id. Signs include
  Farmer's Delight's canvas signs, and stairs and slabs include Architect's
  Palette's board stairs and slabs, because the tags do. Vertical slabs are
  not grouped. Checked against the tags resolved from every jar, the vanilla
  jar, NeoForge and CBTweaks; Grandfather Clocks is still the only item in two
  groups.
- 11 more wood groups at priority 0. Leaves (`#minecraft:leaves`, plus BoP's
  bramble and null leaves and Enderscape's veiled leaves, which the tag misses),
  saplings (`#minecraft:saplings` plus the veiled sapling, without Regions
  Unexplored's saguaro cactus flower, which its mod tags as a sapling), bookshelves
  (`#c:bookshelves`, so not the chiseled one), crafting tables
  (`#c:player_workstations/crafting_tables`), the vanilla-style `minecraft:*_shelf`
  shelves from Copper Age Backport, and Architect's Palette's wooden vertical slabs,
  boards and board walls. Candlelight's cabinets and shelves and Farmer's Delight's
  cabinets (`#farmersdelight:cabinets`, which includes My Nether's Delight's four)
  get per-mod groups, like Let's Do Furniture's. Enderscape's `murublight_shelf`
  is a fungus that grows on walls, not furniture, and stays out of Shelves.

The furniture groups sit at 10 because built-ins are priority 0 and Deco Storage's
`tray_with_*_planks` would otherwise fall into the built-in `_planks` group.
JSON groups come before built-ins at equal priority anyway: they are added to the
list first, and `List.sort` is stable. Grandfather Clocks is at 20, because
`furniture:[a-z_]+_clock` also matches it.

**Every built-in group is off** (2026-12-05): all 45 entries under
`[defaultGroups]` in `config/jei_plus_plus-client.toml`, plus
`nbtGroupingEnabled`, the NBT-variant group, so potions and enchanted books show
every variant. Grouping is done by hand, in JSON groups only. Before this, only
the five tool groups were off, so tools sat loose in the Tools section (see "JEI
list order" below). The old Knives group is gone. `stackGroupingEnabled`,
`tagGroupingEnabled` and `jsonGroupingEnabled` must stay on, or the JSON groups go
too. To collapse an item's NBT variants, use a `group` with that item id:
`parseEntryMatcher` compares only the item's registry key, so a plain id matches
every component variant of it. Read from the bytecode, not yet confirmed in game.

The regexes were tested against every item model id in the jars. Each item
matches exactly one group, apart from that clock pair. Before adding a group,
run the same check.

## JEI list order: sections, not groups

The item list starts with fifteen sections, then everything else: swords,
pickaxes, axes, shovels, hoes, other tools and weapons, helmets, chestplates,
leggings, boots, other armor (horse and wolf), shields, foods, Nether foods,
End foods. Inside each, JEI's
own stages put vanilla first, in creative-menu order (wood to netherite), then
modded tiers by mod. Nothing is collapsed; this is only order, apart from the
JEI++ groups above. A collapsed group per category was tried first and
rejected: the point is to find these items together, not hide them behind a
click.

- **The order is Chunkbound: Enhanced's.** JEI's sort stages (`MOD_NAME`,
  `INGREDIENT_TYPE`, `ALPHABETICAL`, `CREATIVE_MENU`, `TAG`, `ARMOR`,
  `MAX_DURABILITY`) cannot express "these tags first". `TAG` sorts by each item's
  own most specific tag. Enhanced 1.4.0 puts a section comparator in front of
  JEI's (`jei.sortSections` in `config/chunkbound_enhanced-client.toml`, a list
  of item tags). JEI's stages still order each section and the rest.
- **The tags are the pack's.** The fifteen `chunkbound:jei_sort/*` tags are
  filled by `kubejs/server_scripts/jei_sort_tags.js`. Shipped tags miss too
  much: many modded tools, weapons, armor and foods are in no `c:` tag. Each tag
  combines the matching shipped tags with a predicate over the item registry:
  - Swords, pickaxes, axes, shovels, hoes: the vanilla tag plus the item class
    (`SwordItem` covers every Fantasy Weapons weapon).
  - Tools: other `DiggerItem`s, bows and crossbows (`ProjectileWeaponItem`),
    tridents, maces, shears, fishing rods, brushes and flint and steel, plus
    every `c:tools/*` subtag but `shield`, and `c:tools/knife`.
  - Helmets to boots: `ArmorItem` by equipment slot, plus the vanilla
    `head_armor` to `foot_armor` tags. Armor: the rest of `ArmorItem` (slot
    `body`) plus `c:armors`.
  - Shields: `ShieldItem` plus `c:tools/shield` (Enderscape's Rubble Shields,
    Unusual End's Enderblob Shield). Cobblemon's Ability Shield and Mega
    Showdown's Rusted Shield are not shields.
  - Foods: a `minecraft:food` component, the DRINK animation, `c:foods`, a
    pet or animal food class (F&C cat food, dog food, horse fodder, chicken
    feed, FD horse feed), a Let's Do `foundation.food` item class, or a block
    item whose block is eaten once placed (cakes, FD feasts and pies, Bakery
    pies, cupcakes, cookies and chocolate boxes, Let's Do's plated dishes and
    Corn Expansion's popcorn bags, KC's `FoodBlock`s, B&C's cheese wheels, ripe
    and unripe, and fiery fondue, Cook's Collection's rustic loaf, KCF's mooncake
    block). Each mod's block classes were listed and read for this; a new food
    mod needs the same check. A few have nothing to tell them by and are matched on the
    id: KC's `*_plate` and `*_platter` blocks (not `farmer_chest_plate`, which
    is armor; plates go through KC's `PlateRegistry` onto a plain
    `HorizontalDirectionalBlock`), KC's `*_tea_bag` items (plain `Item`), and
    F&C's `cat_food_bag` and `dog_food_bag`. Those had no food
    component and sat loose in the list. Cooking ingredients that are plain
    `Item`s are added too: `c:flour` and `c:flours` (both spellings are in use,
    with different members), `c:jams` (Bakery's jams), and an `INGREDIENTS` id
    list: vanilla wheat, sugar, cocoa beans and eggs, then grains, salt, oil,
    tea leaves, coffee beans, raw dishes and the
    Nether/End mods' cooking-only mob parts. That list came from a scan
    (2026-12-06) of every item the food mods' stations take that no rule put in
    a section, with tools, seeds, wild plants, world blocks and materials
    dropped by hand. A new food mod needs the same scan. Corn Expansion's dough
    and syrup carry a food component and were already in; its flour, cornmeal
    and kernels are plain `Item`s. The block and item classes are an
    explicit list in the script: a name match on `Food|Cake|Pie|Feed` also hit
    `BoneMealGrassBlock`, `WishingPieceItem`, cake stands, feeding troughs and
    Spice of Life's food book. Potions are left out. `c:foods` is resolved in
    the script with `TagWrapper.getObjectIds()` (recursive) instead of added
    as `#c:foods`, so its items can be split, and ids no item has are skipped,
    since one required missing entry fails the whole tag.
  - Foods are split three ways, `foods`, `nether_foods` and `end_foods`: by mod
    for the Nether and End food mods (Kaleidoscope Nether, My Nether's Delight;
    Kaleidoscope End, Ender's Delight, Enderscape, Unusual End), otherwise by a
    whole word of the id (`chorus`, `shulker`, `ender` → End; `blaze`,
    `strider`, `crimson`, `magma` → Nether). Whole words, so `lavender` is not
    `lava` and `tender` is not `ender`. The EAT animation alone is not a food:
    Create's sandpaper, Envelope's sealed letters and packages and several
    Unusual End items play it, and they landed in the foods section.
  An item in several tags goes in the first section listed, so the broad tools
  and armor tags only collect what the narrower ones missed.
- **Tags reach JEI through the client's synced tags**, so check in a joined
  world. JEI sorts when its runtime starts.
- **Effects get their section from JEI's own config.**
  `ingredientSortStages` in `config/jei/client/jei-client.ini` starts with
  `INGREDIENT_TYPE` (it used to start with `MOD_NAME`). Each ingredient type is
  then one block, in `ingredient-list-type-sort-order.ini`'s order: items,
  Envelope addresses, fluids, JEED's effects (last, since 2026-12-06). With `MOD_NAME` first, effects were
  spread through the list by mod.
- **JEI++'s built-in suffix groups can drag a whole group into a section.** A
  group tile sits where its first member sorts. Buddha Jumps Over the Wall (a KC
  food) matched `_wall`, so every wall showed up among the foods; a flower hat
  matched `_flower` and took the flowers into the armor. Enhanced's
  `mixin.jei_plus_plus.StackGroupManagerMixin` makes `matchesDefaultGroup` refuse
  any item in a section tag (`jeiPlusPlus.keepSectionsOutOfSuffixGroups`). JSON
  groups skip that method, so the netherite reskin groups still work. A JSON
  group mixing section and non-section items would have the same problem. With
  every built-in group off (see above), the mixin has nothing left to do, but it
  matters again if any built-in group is switched back on.

## Better Combat weapon types

**Better Combat picks a weapon's animations by item id, from
`config/bettercombat/fallback_compatibility.json`, unless a datapack gives the
item its own `weapon_attributes` file.** `WeaponAttributesFallback.initialize`
walks the item registry, skips ids matching `blacklist_item_id_regex` and items
with no attack damage modifier, and gives each item the `weapon_attributes` of
the **first** `fallback_compatibility` entry whose regex is found in the full
`namespace:path` id (`Matcher.find`, not a whole match). Mods' own weapon names
decide the rest: `greatsword` gets the claymore, `halberd` the halberd, and so on.

Fantasy Weapons ships no attributes, and its weapons are all named
`fantasy_weapons:weapon_<name>_<type>`, so each one used to get whatever its
type word matched, and polearms and a few others got nothing. Every one is a
netherite sword reskin, so two entries at the top of the list override that:
`^fantasy_weapons:.*spear` gets `bettercombat:trident` (seven spears, including
the soldier greatspear), and `^fantasy_weapons:` gets `bettercombat:sword`.
They have to stay above the stock entries, because the first match wins. The
file is tracked for this. The rest of `config/bettercombat/` stays ignored.

## Inventory FPS is GPU-bound

A spark profile with the creative inventory open (2026-12-03) put 35% of the
render thread in `glfwSwapBuffers`, waiting on the GPU. So cutting CPU work does
not raise inventory FPS. Turning off Continuity's `emissive_textures` was tried
and gained nothing visible, so it is back on. It would remove 10.7% of render
thread time: with it on, Continuity wraps every model, and each item drawn goes
through Sodium's slower FRAPI path (`EmissiveBakedModel.emitItemQuads` ->
`MutableQuadViewImpl.fromVanilla`). The only emissive textures are about 16 `_e`
ore textures from Mega Showdown and Cobblemon Raid Dens and the G-Max Orbeetle
skin. Revisit it if the pack ever becomes CPU-bound.

The rest of that profile: 23% drawing the screen (JEI's list 12.5%, the slots
5%) and 27% drawing the world. About 8% of the world share is the player model,
drawn in Iris's shadow pass and the main pass because Spatial GUI's
`viewMode: THIRD_PERSON` moves the camera behind the player. The GPU-side
suspects are that third-person view under Euphoria shaders and Spatial GUI's
in-world panel.

To read a spark link without the web viewer, download
`https://spark-usercontent.lucko.me/<code>`. It is a protobuf `SamplerData`:
threads in field 2, each with a flat node list (field 3) linked by
`children_refs` (field 9), and per-node `times` (field 8).

## Super Resolution needs its shader compatibility mode

Super Resolution (`super_resolution` 0.9.2-alpha.2, GPL-3.0, added 2026-12-09)
renders the world at a lower resolution and upscales it. **Under a shader pack
that is not written for it, it switches itself off**: with Complementary
Reimagined + Euphoria Patches its settings page shows "Shader Compatibility
Warning" and greys out the enable switch, so as installed it did nothing.
`enable_unstable_incompatible_shader_support = true` in
`config/super_resolution/config.toml` (restart needed) makes it run anyway. The
mod warns that this mode can blur, ghost and crash. Measured 2026-12-09 at about
2560x1440, standing still at one spot, frame cap off: 106-112 FPS native,
162-188 FPS with FSR 1 at ratio 1.7 (its defaults). Still frames looked almost
the same. The pack now ships FSR 2 at ratio 1.35, chosen in play the same day
and not measured.

- Its settings are under Video Settings, at the bottom of the left-hand mod list.
  The enable switch there did not respond to a click from computer use; edit the
  file with the game closed instead.
- DLSS is listed but needs its files downloaded from the settings screen first.
  NVIDIA's library then writes `nvngx*.log` files into the folder, which are
  gitignored. `skip_init_vulkan` is set by the mod from the OS, so a diff in it
  alone is not a pack change.
- On its first launch it sets `earlyWindowControl = false` in `config/fml.toml`
  and asks for a restart (NeoForge's early loading window cannot do the OpenGL
  version it needs). `fml.toml` is untracked, so a clone goes through that
  restart once.
- Each launch it extracts its native DLLs (16 MB) into
  `config/super_resolution/libraries/` and caches compiled shaders in
  `shader_caches/`. Both are gitignored and `config.toml` is tracked. The mod
  first wrote it with LF endings, then rewrote it with CRLF once its settings
  were saved in game, so it follows the blanket CRLF rule for `.toml`.

**An unexplained error once repeated every 5 seconds.** In one session
(2026-12-09 20:34-20:53, the first with Super Resolution and FISM in a world) the
render thread logged `Negative index in crash report handler (0/47)` every 5
seconds from world load to quit, each right after an `oshi.util.FileUtil` debug
line. That means something was building a `CrashReport` (whose `SystemReport`
queries OSHI) and discarding it. Four later sessions in the same world, with
and without FISM, logged none. No mod jar references `CrashReport` in a way
that explains it. If it comes back, run `/spark profiler` while it happens to
name the caller.

## Streams Reflowing performance is tuned by config only

Streams Reflowing (added 2026-12-08) is All Rights Reserved and its licence forbids
decompiling or reverse engineering it, so this pack never patches it from
Chunkbound: Enhanced or reads its classes. Tune it through
`config/streamsreflowing.properties` (world side) and
`streamsreflowing-client.properties` (particles), and read its log lines.

Its first planning pass logs what terrain costs here: `a chunk's heights cost
17.69 reads ... (139.5 ms a fill, 7.9 ms a read)`, and `fast terrain mode OFF for
minecraft:overworld` even with `fastTerrainEstimate=true`. A height read is that
slow because of this pack's terrain generation, so planning cost is mostly set by
the settings marked "new worlds only" (`terrainAccuracyLevel`, `watershedSize`,
`adaptiveGridRead`). A world locks those when it is created and logs `it keeps
that for good`. Changed from the defaults (2026-12-08):

- `adaptiveGridRead=false`: reads rugged land by estimate instead of in full.
  New worlds only.
- `bankFeatures=2` (was 3, every water edge) and `underwaterFlora=2` (was 3, all
  water): the mod's bank scenery and underwater plants stay on its own streams and
  lakes, so ocean and vanilla-river chunks skip that pass. Newly generated land
  only.
- Client: `streamParticleScanRadius=128` (was 512), `maxStreamParticlesPerTick=400`
  (was 1000), and `waterfallFoam=1`, so only Particular's and Subtle Effects' foam
  shows at waterfalls, not theirs plus the mod's own.
- Client: `streamDebris=false`, so no sticks and leaves drift on stream water.
- `playerPush=0.8` (was 1.2; 1.0 is vanilla's push), so a player can swim
  upstream, and `boatPush=1.0` (was 2.0). Both cover all flowing water, not only
  the mod's, and on a server each player's own game applies them (for a boat, the
  steering player's). `mobPush` (1.2) is unchanged.

`offloadRegionBuilds` would let players' games plan streams for a server, but it
sends them the world seed, so it stays off.

`welcomeMessage=false` drops its one-time chat notice on a world's first join.

**Livestock is All Rights Reserved too**, and its `LICENSE.txt` forbids
modification and decompiling, so it is also config-only. Its join chat line ("You
begin your farming journey with the Livestock Handbook.") is sent together with
the free handbook, and the only switch for either is `giveStarterGuideBook` in
`config/livestock-common.toml`. It stays `true`: Chunkbound: Enhanced 1.13.0's
join-message filter hides the line, so players keep the free handbook without it.
The handbook is also crafted from a book and a `livestock:farm_nest`.

## Testing in game without CurseForge

`python -I chunkbound_info/tools/launch_game.py --world "Claude Test"` starts the
instance offline, with the command the Minecraft launcher would build from the
version JSONs in `Install/versions/`, and joins that save through vanilla quick
play. No account is involved: the player is `ClaudeTest` with an offline UUID, so
in an existing world it arrives as a new player. Singleplayer only. It refuses
to start while another game runs from this folder. The classpath ends with
`versions/<neoforge>/<neoforge>.jar`, not the vanilla `1.21.1.jar`:
BootstrapLauncher drops the first through `-DignoreList`, while the second would
be a second, unignored copy of every vanilla class. Confirmed 2026-12-08: about
74 s to the world, same as a CurseForge launch.

Computer use can then screenshot and drive the window (grant `javaw.exe`).
Clicks take coordinates in the screenshot's full-resolution frame, not the scaled
image's pixels.

**Biome novelty was tried in Chunkbound: Enhanced and dropped** (2026-12-11).
It answered TerraBlender's per-cell weighted region pick (`WeightedRandomLayer.apply`
on `InitialLayer` and the End's `BiomeInitialLayer`) and saved every choice per
cell, favouring regions that would bring biomes not used nearby. Two findings stand.
First, a cell's choice has to be fixed the first time anything asks for it, and
stronghold placement, the spawn search and structure checks ask for about 1000
overworld cells, all land within 2000 blocks of spawn, before anyone explores, so a
"not placed lately" version picks those at stock odds. Second, even steered by
distance, it barely mattered: on a 6000-block strip, strength 4 changed 2 of 6 land
areas, and strength 12 only traded biomes, because the competing regions map one
climate to overlapping biomes. It was not worth the worldgen risk.

To test worldgen like that, force-load a strip from a datapack `#minecraft:load`
function. `forceload` generates on the server thread before the player joins, and
ModernFix's watchdog logs a thread dump while it does, which is not a hang.
`save-all` cannot go in that function, since functions run at level 2. Wait for
the first autosave, then read the region files. A game killed before it leaves
them empty, and Windows can show 0 bytes for a region file the game still holds open.

## The End is The Beyond's

**The Beyond replaces the whole End generator, so other mods' End biomes need
Chunkbound: Enhanced to generate** (2026-12-12). Its built-in `beyond_terrain`
pack ships `dimension/the_end.json` with its own chunk generator, noise settings
(`the_beyond:the_end`, y 0 to 256) and biome source. Built-in mod packs sit above
CBTweaks in the pack list, so a CBTweaks override of that file loses, and it would
only reach new worlds anyway, since level.dat keeps each world's End definition.
The biome source picks one biome per 3D cell (about 200 blocks each way) from the
fixed lists in that file: a land pool (`tainted_end_biomes`, all equally likely)
and void pools. What each other End mod used, and what happened:

| Mod | How it adds End biomes | Under The Beyond |
|---|---|---|
| Enderscape | TerraBlender `EndBiomeRegistry` (land biomes), its `new_terrain` pack (multi-noise), surface rules prepended to the End generator at the end of `MinecraftServer.createLevels` | its three void biomes are in The Beyond's void lists; Veiled Woodlands, Magnia Crags, Celestial Grove and Corrupt Barrens never generated |
| Biomes O' Plenty | TerraBlender `EndBiomeRegistry`, TerraBlender END surface rules | never generated, and TerraBlender sets the END surface category only for vanilla's `TheEndBiomeSource` |
| Unusual End | Blueprint `modded_biome_slices` over vanilla biomes, Blueprint surface-rule modifier | worked: Blueprint wraps whatever biome source the End has (`ModdedBiomeSlicesManager`, at `IntegratedServer.loadLevel`) |
| Kaleidoscope End | no biomes | - |

Enhanced 1.15.0 (`[theBeyond]` in `config/chunkbound_enhanced-common.toml`) fixes
both halves on `ServerAboutToStartEvent` at `HIGHEST`, before The Beyond's own
handlers and before Blueprint wraps the source:

- Every biome in `#minecraft:is_end` that no Beyond pool holds goes into the land
  pool through The Beyond's own API, `BeyondEndBiomeSourceApi.injectBiomesIntoTaintedPool`.
  The pool went from 8 to 16. It is runtime-only, so existing worlds get the new
  biomes in End chunks they have not generated yet. A biome mod added later needs no
  edit if it tags its biomes `is_end`; a void or cave biome tagged that way would land
  in the land pool and belongs in `excludedEndBiomes`.
- The End generator's surface rule is wrapped in TerraBlender's
  `NamespacedSurfaceRuleSource` with every mod's END rules except TerraBlender's own
  `minecraft` default. That entry would replace The Beyond's rules for the vanilla
  biomes. Setting TerraBlender's rule category instead would have dropped Enderscape's
  rules: TerraBlender builds and caches the rule the first time it is read, and
  Enderscape reads it and writes a new one later, at `createLevels`.

Side effect: Warped Reef is a "land-rate" void biome, given one void cell per land
biome, so it went from 1 void cell in 9 to 1 in 17 and stays as common as any single
land biome. Verified in a fresh End (six forceloaded 4096-block strips, 7700 chunks,
same seed): before, none of the seven biomes appeared; after, each covered 900 to
1400 chunks with its own ground (veiled end stone, corrupt overgrowth, magnia, algal
and null end stone, white sand), and every Beyond biome still appeared.

**Warped Reef did generate all along; `/locate` points above it.** The Beyond's
locate is 3D and returns the cell's position, such as y=200, but Unusual End places
the reef islands at y 15 to 115 (`warped_isles`, `warped_citrine_isles`,
`warped_rock_1_feature`), so a teleport to the located spot finds empty sky.
`warped_rock_1_feature` also logs `Detected setBlock in a far chunk` (202 times in one
session): the rock is bigger than a feature may reach. That is upstream.

**A fresh End in a copy of a save**: copy `level.dat` only, drop
`Data.WorldGenSettings.dimensions."minecraft:the_end"` and `Data.Player`, and the
End is rebuilt from today's datapacks (`WorldDimensions` fills a dimension missing
from level.dat from the registry). The tools used for this, an NBT and region reader
plus a per-biome terrain report, were scratch scripts; no NBT library is installed.
Closing the game with a plain `taskkill /PID` (no `/F`) saves the world on the way out.

## Performance mods: what overlaps

Audited 2026-12-08 against the mod jars and the launch log. Removed:

- **toofast**: all three of its `@ModifyConstant`s were skipped every launch,
  because ImFast (added 2026-12-08) changes the same constants at a higher priority.
- **FpsReducer2**: with `waitingTime = 0` its idle timer was off, so all it did was
  lower the frame rate in the background, which Dynamic FPS already does.
- **Does Potato Tick**: it hard-stopped entity ticks beyond 4 chunks, overlapping
  Immersive Optimization's distance-based tick skipping, and froze Cobblemon
  despawn ages (see "Cobblemon spawn tuning").
- **Quantified API**: a library no installed mod depends on. It ran a Vulkan probe
  at every startup.
- The leftover `flerovium` and `jeirewired` `.jar.disabled` files.

Kept on purpose, though they look like overlaps:

- **Redirected**: about 4 of its 91 enum-array mixins are skipped where Lithium and
  More Culling already redirect the same calls. The rest still save allocations.
- **particle_core and Smart Particles**: Sodium 0.8 does not cull particles, so
  Smart Particles' camera culling is unique; particle_core speeds up each particle
  (vertex and light caching, async ticking). Both cap counts, and Smart Particles'
  5000 is the lower cap.
- **Krypton, Chunk Sending, ServerCore**: they help only a real server's network
  and ticking. ServerCore's activation range and dynamic settings are both off.
- **Noisium and zfastnoise**: both speed up noise generation and both mix into
  `NoiseChunkGenerator`, with no conflict logged. They matter only while new chunks
  generate.

## HUD: ImmediatelyFast batching is off

**`hud_batching` is `false` in `config/immediatelyfast.json`** (2026-12-02),
and the file is tracked for that reason. With Enderscape 1.0.9 installed, the
crosshair attack indicator was drawn stretched into a long triangle with one
corner dragged away. Disabling mods one at a time pinned it on Enderscape, but no
Enderscape code touches the crosshair: its four HUD layers (Nebulite tool, mirror,
enderman stare, debug) return early unless active, and its client mixins cover
fog, light, sky, music and FOV. Turning off ImmediatelyFast's HUD batching fixed
it with Enderscape still installed. The likely trigger is Enderscape's Nebulite
sprites joining the GUI atlas and moving the indicator's sprite. That is a
guess, not something read out of the code. Spatial GUI 1.13.1 and Gnetum were
suspected first and ruled out in game. Before turning batching back on, check the
attack indicator with a sword in hand.

## Xaero's Minimap radar

**The live radar categories are
`config/xaero/minimap/profiles/entity_radar_categories/default.cfg.json`**, the
one file tracked under `config/xaero/` (the `.gitignore` re-includes it level by
level). `default_radar_categories_client.json` beside it is only Xaero's template
for new profiles. Xaero rewrites the profile file whenever radar settings change
in game, so edit it with the game closed.

- Dropped items are hidden by `"displayed": false` on the `items` category.
- The root `excludeList` takes entity ids. It holds the item frames, including
  Lootr's "Item Frame with Loot" (`lootr:item_frame`), and a few fish and the
  Starcatcher bobber. `item;<item id>` entries exclude dropped items of that item.
- **The radar shows entities only.** Its hard rules
  (`EntityRadarCategoryHardRules`) are all entity tests. Cobblemon Raid Dens has
  no den entity: a den is the `raid_crystal_block` / `raid_home_block` block and
  its block entity, and the boss exists only during a raid. So dens cannot be
  added to the radar by config.
- **Dens get waypoints instead, from Chunkbound: Enhanced 1.7.0**
  (`[cobblemonRaidDens]` in `config/chunkbound_enhanced-client.toml`). An active
  den (`active=true`, a raid type and a boss, the test Raid Dens uses for its
  beam) within 50 blocks gets a Xaero third-party waypoint. Its waypoint is
  removed once its chunk is loaded and it is no longer active, which is what
  reaching its maximum clears does. Since 1.8.0, right-clicking a den also
  removes its waypoint, and the den gets no new one until it has been seen
  inactive and has reset. Xaero never saves third-party waypoints, so
  the list lives in `chunkbound_raid_dens.txt` in Xaero's per-server folder. Not
  yet confirmed in game.

## Raid Den rewards go to the PC

Cobblemon Raid Dens 0.14.4 puts a caught raid Pokemon straight into the PC
(`RewardHandler.givePokemonToPlayer` -> `PCStore.add`), never the party, and gives
the Raid Pouch in the same step. That read in play as the Pokemon going missing.
While a player is in `cobblemonraiddens:raid_dimension` their party is also a
temporary copy (`RaidStoreFactory` hands Cobblemon a `RaidPartyStore`), restored on
leaving (`RaidUtils.leaveRaid` -> `removePlayerParty`).

Chunkbound: Enhanced 1.8.0 shows "<Pokemon> added to PC!" on the action bar when a
pouch that came with a caught Pokemon is opened (`pouchPcMessage` under
`[cobblemonRaidDens]` in `config/chunkbound_enhanced-common.toml`). Catching and
passing build identical pouches (`bonus_loot` is true only after a failed catch), so
the mod tags the pouch itself at the catch, in its `minecraft:custom_data`. Not yet
confirmed in game.

## Tooltips: Foundation vs Tooltip Overhaul

**Let's Do Foundation's improved tooltips are off.** It adds its own rarity
title (`RarityTitleTooltip`, item icon plus name) and a `RaritySpacerTooltip`
to any item registered through `FoundationRarities.register`. Bakery,
Candlelight, Farm & Charm and Vinery register theirs. Tooltip Overhaul draws its
own icon, title and divider on top, so on those items the divider landed across
the id line. Corn Expansion registers no rarities, which made it look like a
per-item bug. `enableImprovedTooltips = false` in `config/foundation-common.toml`
makes `RarityTooltipFrame.sprite()` return null, so `decorate` leaves the
tooltip alone. Rarity name colours are a separate toggle and stay on.

**Tooltip Overhaul uses the compact layout**, with the mod name and rarity in a
footer (`TOOLTIP_LAYOUT = "compact"`, `SHOW_RATING = true` in
`config/tooltipoverhaul/tooltipoverhaul.toml`). `DefaultText.renderCompactFooter`
draws that row at the tooltip's bottom minus `MAIN_PANEL_PADDING_Y` minus 8, so at
the stock padding of 2 the text ends 1 px above the frame. Under Spatial GUI's
tilt that looked like the tooltip was cut off at the screen edge, when the
frame's bottom corners were all there. The padding is 4. Before calling a tooltip
clipped, enlarge the screenshot and look for the frame's bottom corner ornaments.

## EMI recipe filters

`assets/emi/recipe/filters/<name>.json` removes recipes from EMI. It is the same
`emi` namespace rule as above. The format is `{"filters": [{"id": …, "category":
…}]}`. Each value is an exact id or a `/regex/`. Keys inside one object are ANDed,
and the regex uses `Matcher.find()`, so anchor it with `^`. EMI also reads
`recipe/additions` the same way, with two types: `emi:info` (`stacks`, `text`)
and `emi:world_interaction` (`left`, `right`, `output`).

**EMI Let's Do Compat now duplicates three mods' own plugins.** Farm & Charm
1.1.29, Vinery 1.5.6 and Bakery 2.1.11 ship native EMI plugins. The addon
(`emi-letsdo-compat` 2.0.3) still registers its own tabs for F&C and Vinery. Where
the two use the same tab id (`farm_and_charm:stove`, `roaster`, `drying`,
`vinery:wine_fermentation`), every recipe shows twice in one tab. The croissant,
a Bakery recipe of type `farm_and_charm:stove`, is how this was noticed. Where
the ids differ (`pot_cooking` vs `cooking_pot`, `crafting_bowl` vs `doughing`,
`mincer` vs `mincing`, `apple_mashing` vs `apple_press_mashing`), the result is a
second tab instead. The addon names its recipes
`emi_letsdo_compat:<counter>` through `MockRecipeIdGenerator`, while the native
plugins use the real recipe id. So
`CBResources/assets/emi/recipe/filters/chunkbound.json` drops
`^emi_letsdo_compat:` ids from `^(farm_and_charm|vinery):` tabs and leaves
everything else alone.

The addon stays installed, because what it adds is still unique. Herbalbrews
has no EMI plugin of its own. The `emi_letsdo_compat:cake_cut` and
`grape_mashing` tabs cover things no native plugin shows. Its real cake-cut
recipe files are named `emi_letsdo_compat:cake_cut/...`, but their tab id does
not match the category regex, so the filter keeps them. Re-check this filter
whenever a Let's Do mod or the addon updates. The tab order file now uses the
native ids.

## EMI index editing

`assets/emi/index/stacks/<name>.json` edits the item index — `removed` (drop
stacks), `added` (`{"added": …, "after": …}`), `filters` (id strings, or a
`/regex/`), `disable`. Same namespace rule as category properties: the loader
does `getNamespace().equals("emi")`, so the file must sit under `assets/emi/`
whatever we call it. Every file in the folder merges.

**An ingredient string needs three parts.** `EmiStackSerializer`'s bare-string
form is matched against

```
^([\w_\-./]+):([\w_\-.]+):([\w_\-./]+)(\{.*\})?$
```

— that is `type:namespace:path`, e.g. `item:artifacts:cowboy_hat`. A natural
looking `"artifacts:cowboy_hat"` has only two parts, matches neither the regex
nor the `isJsonObject` branch, and is **discarded with no log line** — the whole
entry silently does nothing. Prefer the explicit object form, as
`cbtweaks.json` already does for effects:

```json
{ "removed": [ { "type": "item", "id": "artifacts:cowboy_hat" } ] }
```

**EMI dedupes the index on item + `DataComponentPatch`**
(`EmiStackList$StrictHashStrategy`), not on item alone. So one item occupies two
index slots whenever two sources contribute stacks whose components differ, even
though both render identically.

**A duplicate whose stacks differ only by *random* NBT cannot be de-duplicated
from a pack.** A pair of mods since removed hit this here: one item registered
into two creative tabs, and one contributor rolled a **fresh random data
component per entry**, so the two stacks differed in NBT and the dedupe
legitimately kept both. Each available lever failed for its own reason, so don't
re-attempt this shape of fix:

- `removed` compares **strictly, including NBT**, and rolled values change on
  every index rebuild, so no fixed stack ever matches. In-game Ctrl+Click hides
  (`edit-mode`) go stale for the same reason.
- `filters` matches `EmiStack.getId().toString()` and does catch every copy, but
  `EmiHidden.isDisabled()` re-applies filters at *render* time, which suppresses
  an `added` replacement too — the items vanish entirely. Tested.
- `c:hidden_from_recipe_viewers` is all-or-nothing, same result.

EMI's data format cannot express "keep exactly one of two randomly-rolled
stacks"; such a fix belongs upstream in the offending mod.

---

## Retiring a duplicate item

**Removal now goes through Reliable Remover, not the datapack sequence below.**
`reliable_remover` reads JSON rule files from `config/reliable_remover/` (not
gitignored, so they reach a clone) and its `remove` action covers creative tabs,
EMI/JEI/REI, loot tables, player inventories, storage, world drops and villager
trades in one declaration:

```json
[ { "action": "remove", "items": [ "namespace:item_id" ] } ]
```

Beyond `items`, a rule can select with `blocks`, `fluids`, `effects`, `tags`,
`mod` (a whole namespace), `patterns` (regex, `/.*_sword/`), `nbt`, `registry`,
`tag_type`, `dimensions` and `advancements`, and `not` inverts a condition.
Granular actions exist too — `remove_creative`, `remove_loot`,
`remove_chest_loot`, `remove_trade`, `remove_enchantment`, `remove_potion` — 19
in all as of 3.9.3. 3.8.0 added `remove_painting`, which keeps a painting variant
from being picked and hides it everywhere. 3.7.2 made removal rules cover item
frames too. Global toggles live in `config/reliable_remover.json`; 3.3.0
renamed `removeItemsFromEmi` to `removeItemsFromRecipeViewers` (default true), so
the old key in our file is ignored — edit the new name if it ever needs to change.
Docs:
<https://moddedmc.wiki/en/project/reliable-remover/latest/docs/reliable-remover/usage>

**Reliable Remover's own `remove_recipe` action works since 3.9.0.** 3.3.0
added `Action.REMOVE_RECIPE` and a `removeRecipes` toggle, and up to 3.8.x its
only reader was `RuleManager.isRecipeBlocked`, which no installed mod called. 3.9.0
(which needs Reliable Recipes 3.9.0) wires it up. Reliable Recipes asks
`ReliableRecipesAPI.isRecipeOutputHidden` about each recipe's result, passing the
context `recipe_output`, and the remover's `RuleManager.isHiddenFromRecipes`
answers true for removed items and for items under a `remove_recipe` rule. So a
Remover `remove_recipe` drops every recipe that *makes* the item and leaves the
item itself in the game. Read from the 3.9.3 bytecode, not yet confirmed in game.
It selects by item, not by recipe id, so id-keyed removals still belong in
Reliable Recipes' own `remove_recipe` (below).

**A removed item's recipes are dropped anyway — by Reliable Recipes.** After its
rules run, `RecipeModifier.processCustomRecipeJson` asks the remover (through the
registered item hider) about every recipe and drops it if **any result** — a
`result`/`results`/`output` object, string or array entry — **or anything under
`input`, `reagent`, `ingredients` or `key`** is a removed item. Present since 3.2.0.
Two consequences:

- A `remove_recipe` rule keyed on `output` for a retired item is redundant with
  the `remove` rule; it does no harm, and documents intent.
- A recipe that still *consumes* a retired item and was not rewritten does not
  show up broken — it **vanishes**. Up to 3.3.1 only those four keys were
  checked, so a retired item under `ingredient` (singular, as smelting and
  cutting use) slipped through. 3.5.1 checks `ingredient` as well, and adds a
  post-parse pass over each recipe's real `Ingredient`s that logs `RecipeModifier
  removed N recipes with hidden inputs`. `container` is still not checked.
- **3.5.1 treats an array of alternatives as hidden only when every alternative
  is.** Before, one retired option in a `[ {…}, {…} ]` slot dropped the whole
  recipe. Now the recipe stays and goes on to parse. That exposed
  `kaleidoscope_nether:pot/gilded_barbaric_roast`: its meat slots list
  `kaleidoscope_cookery:raw_cut_small_meats` (retired) beside
  `kaleidoscope_cookery:raw_donkey_meat`, which exists in no jar. The recipe used
  to vanish quietly. It now logs `Parsing error ... raw_donkey_meat`, and it is
  still absent. That is an upstream KN bug, not a regression.

`RemovalRule` does have a `replace_with` field (JSON is snake_case via
`@SerializedName`; the Java fields are `replaceWith`/`tagType`, and 3.4.0 adds
`replaceComponents` to set data components on the substitute) which forwards to
`ReliableRecipesAPI.registerItemReplacement`, but that mapping is **global per
item**, still so in 3.4.0, so it cannot express two different targets for one source item — and this
pack needs exactly that (`raw_cut_small_meats` → `minecraft:mutton` in
donkey_burger but a tag in stuffed_tiger_skin_pepper). Use Reliable Recipes'
per-recipe `replace_input` for those, not `replace_with`.

**A `replace_with` on a tag also rewrites recipes that name the tag's items
directly** (Remover and Recipes 3.6.0). The expansion lives in
`RecipeModifier.getExpandedReplacements`, which reads only
`ReliableRecipesAPI.getReplacements()`, the `replace_with` map. Reliable Recipes'
`replace_input` rules go through `applyRuleReplacement` and still match the
ingredient exactly as written. The changelog line reads as if it covered both,
which is easy to misread. The pack's only `replace_with` rules are on single
items (the stone tools below), so it is not affected. If one is ever added to a
tag such as `#farm_and_charm:raw_pork`, which holds KN ham and piglin meat, it
would rewrite ham's own recipes as well.

What Reliable Remover replaces cleanly: `c:hidden_from_recipe_viewers` entries,
creative tab presence, loot, world drops, storage, trades and mob equipment —
including sources a datapack sweep misses, like Bountiful bounty pools.

**Where `replace_with` swaps instead of deletes** (3.9.5, read from the
bytecode): `RemovalRule.createReplacement` is called from the mixins on
`RandomizableContainer` (chest loot as it rolls), `ItemEntity` (world drops,
including Cobblemon's Kleavor dropping stone axes), `LivingEntity` (mob
equipment), `ItemFrame`, `ServerPlayer` (inventories) and `AnvilMenu`, and
recipe inputs go through `registerItemReplacement`. Villager trades are not on
that list, so a retired item's trade is dropped, not swapped.

### Stone tools are retired for copper

Copper Age Backport (`copperagebackport`) adds copper tools and armor in the
`minecraft` namespace. Since 2026-12-03 the five vanilla stone tools are retired
in `reliable_remover/minecraft.json`, each with `replace_with` its copper
counterpart, so stone tools in loot, drops, mob hands and existing inventories
turn into copper ones. The recipes that consumed them (FTB Quests'
`loot_crate_opener`) take the copper pickaxe instead. Cobblemon's
`augurite_axe` (black augurite on sticks) makes a stone axe and is dropped by the
hidden-output pass unless the replacement also rewrites results, which is not
confirmed. Just Hammers' five stone-tier hammers (`stone_hammer`,
`stone_reinforced_hammer`, `stone_impact_hammer`,
`stone_reinforced_impact_hammer`, `stone_destructor_hammer`) are retired
outright in `reliable_remover/justhammers.json`, so the iron hammer is the first.
No core recipe consumes a stone hammer; only their unlock advancements name one.

**Enderscape's Mirror is retired** (2026-12-07), Mirror and Cracked Mirror, in
`reliable_remover/enderscape.json`. The plan is a `/home` command instead, still
to be chosen, so the trip home costs no grind. The Mirror's only source was End
City vault loot, and nothing crafts with it; Nebulite stays for the Magnia
Attractor. Its three advancements (`mirror_teleport`, `long_distance`,
`transdimensional`) can no longer be earned.

**Copper Age Backport's End flash is off** (`"endFlashEnabled": false` in
`config/copperagebackport.json`, 2026-12-06). It is a backport of the newer End sky
flash, with a sound and a light tint. The switch is read when a client level is
created (`ClientLevelMixin`), so it applies on the next join or dimension change.
The mod does not write the key into its file by itself, so a fresh config lacks it
and defaults to on.

**Copper ore is mineable with a wooden pickaxe**, or nothing could start the
copper tier: `CopperTier` uses `INCORRECT_FOR_STONE_TOOL`, so copper tools mine
what stone did, but copper ore itself sat in `minecraft:needs_stone_tool`. A
`remove_from_tag` rule in `reliable_recipes/minecraft.json` takes
`copper_ore` and `deepslate_copper_ore` out of `needs_stone_tool`,
`incorrect_for_wooden_tool` and `incorrect_for_gold_tool`. Reliable Recipes'
`TagModifier.applyToRegistry` runs every tag rule over both the item and the
block registry, so block tags work. It edits tags **after** they are resolved,
which is why the two `incorrect_for_*` tags are named too: they already hold
copper ore through `#needs_stone_tool`, and removing it from that tag alone
would change nothing. Raw copper blocks from ore veins still need copper tier.
Not yet confirmed in game.

### Reliable Replacer

Block-level worldgen swaps, rule files in `config/reliable_replacer/` (a JSON
array). `inputs` → `output`, filtered by `biomes`, `dimensions`, `structures`,
`features`, coordinate bounds, `neighbors`, `probability` and `not`; `retrogen`
applies the swap to **already-generated chunks**, and `player_blocks: false`
spares anything a player placed. JSON keys are snake_case (`keep_states`,
`output_state_properties`) via `@SerializedName`, as with the other two mods.
There is also a `remove` boolean for deleting a block outright.

Use it to stop a retired mod's blocks reaching the world at all, rather than
patching their drops afterwards. `config/reliable_replacer/kaleidoscope_cookery.json` does
this for KC's tomato crop.

**KC's crops only enter the world through village kitchen houses.** KC ships no
wild-crop feature and no biome modifier; `kaleidoscope_cookery:tomato_crop` is
baked into three of its five structure NBTs (`plains`, `savanna`, `taiga`
`_kitchen.nbt`), each at `age=7`. `lettuce_crop` and `rice_crop` appear in no
structure, so they never generate. KC's `worldgen/processor_list/crop_replace`
(which would diversify tomato into chili/lettuce) is referenced by nothing in any
jar and appears vestigial. Structure NBTs are gzipped **and** a regex over the
decompressed bytes bleeds between palette entries — parse the NBT properly before
trusting a block state read out of one.

Crop age ranges differ between mods: KC's is `age=0..7`, Farmer's Delight's is
`age=0..3` plus `ropelogged`. So `keep_states` must be **false** on a cross-mod
crop swap — copying `age=7` onto the FD block is an invalid state. Pin the age
with `output_state_properties` instead.

**Farm & Charm's retired crops came back through a new feature.** The pack
cancels F&C's `add_wild_lettuce`, `add_wild_onions` and `add_wild_tomatoes`.
1.1.27 then added an `abandoned_field` feature in four biome variants. Each one
plants a field of one crop with matching storage bags beside it, and the forest
and savanna variants listed `lettuce_crop`, `onion_crop` and `tomato_crop`. The
CBTweaks overrides of those two `configured_feature` files drop the three
entries and keep the rest, so the fields still generate. The feature's
`entries` are picked per field, so removing some does not change how often a
field appears. When a mod adds worldgen, check what blocks it places against
the remover list.

### Reliable Recipes

Rule files live in `config/reliable_recipes/`, as a **flat top-level JSON array**
of rules, each with an `action`. Read at server start and on data reload.

Recipe actions (`RecipeRule$Action`): `remove`, `replace_input`,
`replace_output`, `prevent_repair`, `set_repair_material` — the JSON action names
are `remove_recipe`, `replace_input`, `replace_output`, `prevent_repair`,
`set_repair_material`. Tag actions (`TagRule$Action`): `remove_from_tag`,
`clear_tag`, `remove_all_tags`, and since 3.8.0 `add_to_tag`, which adds items or
blocks to an existing tag. Whether `add_to_tag` takes a `#tag` value as well as
item ids is untested; the knife tags need that to move out of CBTweaks.

```json
[
  { "action": "remove_recipe", "id": ["minecraft:wooden_pickaxe"] },
  { "action": "replace_input", "target": "minecraft:stick",
    "replacement": "minecraft:bamboo", "id": "examplemod:reinforced_sword" },
  { "action": "remove_from_tag", "tag": "c:foods", "id": ["examplemod:x"] }
]
```

Recipes are selected by `output`, `id`, `mod`, `type` or `input`; a `/…/` string
is a regex, `+#` (or `{"expand": true}`) expands a tag to its members, and `not`
/ `or` / `and` combine conditions. Since 3.3.0 `type` also matches on the path
alone (`"pot_cooking"`). `remove_recipe` is what replaces a `neoforge:false`
stanza, and `replace_input` replaces a hand-written retarget. Since 3.8.2
`remove_recipe` takes `items` as an alias for `output`, and a `remove_recipe` with
no filter at all is skipped with a log warning instead of removing every recipe.
3.8.0 also lets `remove_recipe` catch recipes that other mods add while recipes
load, and 3.7.0 hides removed recipes, and recipes that use hidden items, in JEI.

### Adding and overriding recipes

**Reliable Recipes adds recipes from its rule files — this pack long assumed it
could not.** It is not a `RecipeRule$Action`, which is why reading the enum
missed it: `RecipeConfigIO.computeCustomRecipes` collects recipe objects from the
same files, and `RecipeModifier.modifyRecipesJson` puts them into the recipe JSON
map at the head of `RecipeManager.apply`, before anything is parsed. So the normal
codec reads them, and **any recipe type works**, modded ones included. Present in
3.2.0 as well.

```json
{ "action": "add", "id": "farm_and_charm:pot_cooking/chocolate",
  "recipe": { "type": "farm_and_charm:pot_cooking", ... } }
```

The other accepted shapes: `add` with the recipe fields inline instead of under
`recipe`, a bare recipe object with a `type` and no `action` sitting in the rule
array, or an object holding a `recipes` / `custom_recipes` / `recipe_additions`
array. `add_recipe` is an alias. An `id` with no namespace is prefixed
`reliable_recipes:`; with no `id` at all one is derived from the file path.

**An `add` whose `id` matches an existing recipe replaces it**, because it is a
`Map.put` into the same map the jar recipes are already in. That makes an `add`
the rule-file equivalent of a CBTweaks recipe override, and it covers everything
`replace_input`/`replace_output` cannot: a result count, an ingredient count, a
custom field like `farm_and_charm:pot_cooking`'s `container`, or a whole new
shape. Added recipes skip the rules (a `replace_input` does not touch them) but
still go through the hidden-item drop described under Reliable Remover. A loaded
batch logs `Loaded N custom recipe(s) from reliable_recipes`.

**Confirmed in game.** `kubejs/server_scripts/bakery_jar_retired.js` was
replaced by two `add` rules in `reliable_recipes/bakery.json`, overriding
Bakery's jar-shipped `farm_and_charm:pot_cooking/chocolate` and `/pudding` to use
a glass bottle instead of the retired `bakery:jar`. The log showed `Loaded 2
custom recipe(s) from reliable_recipes`, no new parse errors, and KubeJS's
summary going from `removed 2` to `removed 0` — the override needed no removal,
and the two ids did not end up live twice.

Those two adds are gone again, because **`bakery:jar` is no longer retired**
(2026-10-11). Bakery 2.1.8 moved every jam onto its new Jam Pot
(`bakery:small_cooking_pot`, recipe type `bakery:jam_cooking`), and the pot
bottles only into the jar. `SmallCookingPotBlockEntity.isJar` compares against
`ObjectRegistry.JAR` in code, so no data change can point it at a glass bottle.
The cake `give_item` overrides and the chocolate/pudding adds went with the
retirement.

**Jams are Jam Pot only** (2026-11-23). The pack used to keep its own jam
routes on the F&C pot (five `add` rules in `reliable_recipes/bakery.json`) and
the FD pot (five recipes in `compat_cooking_pot.js`, which KC's stockpot also
picked up). Each cost 3 fruit + sugar + a jar for one jam. The Jam Pot gives 3
jams from 2 fruit + sugar, plus a jar per jam, so all ten were deleted. Don't
add them back: Bakery itself dropped its F&C-pot jams when it added the Jam Pot.
The one thing lost is jam with no player present, since the Jam Pot needs
stirring and can burn.

**The KC millstone is for cooking ingredients only** (2026-11-24). It ships
96 recipes, most of them ore doubling, wool to string, flowers to dye and stone
polishing. All but 13 are removed: `remove_recipe` id lists in
`reliable_recipes/kaleidoscope_cookery.json` (82) and `kaleidoscope_nether.json`
(3), plus four pack-made ones dropped from `compat_millstone.js`. What stays makes
salt, oil, rice, flour, cornmeal, corn flour, sugar, blaze powder, magma cream,
star dust, wither rib and strider shell. Outputs used by just one or two dishes
were removed on purpose, since all of them can be made another way. Crystal Lamb
Chop's amethyst and Wither Bone Soup's coal are two examples. The lists are by
id, so a millstone recipe a mod adds later is kept until someone checks it.

**The KC millstone also runs every `create:milling` recipe.** KC's
`compat/create/MillstoneCompat` hooks `MillstoneMatchRecipeEvent$Post`, the same
way the stockpot falls back to FD cooking. When no millstone recipe matches, it
tries Create's milling recipes, and it lists all of them under the millstone in
the recipe viewer. That brought about 60 Create recipes back (dyes, wool to
string, bone meal, gravel to flint) after the KC removals, with no config switch
to stop it. **This is left alone for now** (2026-11-28), by choice, including
`create:milling/sandstone`. Either millstone still turns sandstone into sand
without a hammer.

The attempt to turn it off had two halves. One was a startup-script
`NativeEvents.onEvent('lowest', MillstoneMatchRecipeEvent$Post, …)` that put the
raw output back whenever its id was `MillstoneRecipeSerializer.EMPTY_ID`. The
other was a client-script `RecipeViewerEvents.removeRecipes` →
`removeFromCategory('kaleidoscope_cookery:millstone', <every create:milling id>)`,
with the ids read from the synced recipe manager, since JEI removal takes exact
ids. It died at startup with `TypeError: redeclaration of var MillstoneMatchPost`,
because the `const`s sat inside a top-level `if` block. **Rhino 2101 rejects a
`const` declared in a top-level block.** Use an early `return` inside an event
callback, or wrap the block in a function. The same goes for a `const` inside an
`if` or `try` block in a callback that runs more than once, such as a
`BuiltInRegistries.ITEM.forEach` body. `jei_sort_tags.js` died on its second
armor item with `redeclaration of var piece`. A `const` or `let` at the top of
the callback body is fine. Neither half ever ran, so the approach
itself is still untested.

The same mod registers two recipe types worth knowing: `reliable_recipes:brewing`
(`input`, `reagent`, `output` — data-driven potion brewing, applied through
`PotionBrewingMixin`) and `reliable_recipes:crafting_transmute` (`input`,
`material`, `material_count`, `result`, `add_material_count_to_result`, keeping
the input's components — 1.21.2's transmute recipe, backported).

**The two mods are wired together.** `reliable_remover`'s `CommonClass` calls
`ReliableRecipesAPI.registerContextualItemHider(...)` at init, and Reliable
Recipes' `TagModifier.applyHiddenItemRules()` then walks every registered item,
asks `isItemHidden(stack, "tag:item")`, and strips every hidden item out of
**every** item tag (and block tags via `"tag:block"`). It logs
`Hidden items integration removed {} item-tag associations.`

So with both installed, an item removed by Reliable Remover **is already gone
from every tag** — the datapack's per-tag `remove` files for a retired item are
redundant. Check that log line before deleting them, since this only holds while
both mods are present.

**That log line cannot confirm a tag file *before* you delete it.** It counts
memberships that survive datapack processing, so while a CBTweaks `remove` file
is in place its item contributes 0 either way. The check only runs in one
direction: delete the tag file first, relaunch, and confirm the number goes
**up**. It resolves nested tags, so one item can move it by several — dropping
`c:crops/corn.json` moved it 156 -> 162, `corn_cob` being reachable through
`cornexpansion:corn`, `c:crops`, `farm_and_charm:corn`, `farm_and_charm:crops`
and `tide:bait_plants`. Take "it went up" as the pass condition rather than
predicting an exact delta.

### An item id and a tag id can be the same string

**Fixed upstream in Reliable Recipes 3.4.1** ("hiding an item removing recipes
that use a tag with the same name"). The account below is how it behaved up to
3.3.1. The `replace_input` rules it led to are kept, because they also move those
recipes onto the shared `c:` tag.

**Removing an item kills any item tag that shares its id, and every recipe using
that tag is silently dropped from the recipe manager.** Farm & Charm registers
both an item `farm_and_charm:tomato` and an item *tag* `farm_and_charm:tomato`
(likewise `onion`). Putting the item in a Reliable Remover `remove` rule took the
tag with it, and the 11 live recipes that asked for `#farm_and_charm:tomato` —
Candlelight's `fresh_garden_salad`, `harvest_plate`, `salad`,
`tomato_mozzarella_salad` and `tomato_soup`, `bakery:vegetable_sandwich`, both
Create mixing variants — vanished. `Loaded NNNNN recipes` fell by exactly that
count, and nothing was logged.

The tag's *contents* are a red herring: `farm_and_charm:tomato` forwards to
`#c:crops/tomato`, which still held `farmersdelight:tomato`. Restoring the
datapack's tag `remove` files changed nothing, which is what ruled the tag
contents out.

**Check for the collision before removing anything** — look for the item's own
id as a tag path, across every jar:

```bash
for j in mods/*.jar; do
  unzip -Z1 "$j" "data/<ns>/tags/item*/<item_path>.json" 2>/dev/null \
    && echo "  ^ collides, shipped by $j"
done
```

The fix stays in the rule files. Point the recipes at the surviving tag with
`replace_input`, and keep the item in the remover:

```json
{ "action": "replace_input", "target": "#farm_and_charm:tomato",
  "replacement": [ "#c:crops/tomato" ] }
```

`RecipeRule` parses a `#`-prefixed string into `TagKey.create(Registries.ITEM,
…)` for both `target` and `replacement`, so tag → tag is a supported shape, and
with no selector it rewrites every recipe that names the tag — including jar
recipes CBTweaks does not shadow. Verified: recipes returned to 13224, the count
predicted for the batch.

**The same string can be both a tag and an item, and `#` is the only thing
telling them apart.** A rule targeting `#farm_and_charm:onion` does *not* touch a
recipe asking for the bare item `farm_and_charm:onion`, and both forms appear in
this pack — `pot_cooking/potato_soup` uses the tag, `onion_bag` uses the item.
Retiring the item leaves the item-form recipes broken while the tag-form ones
look fine, so **check which form each recipe uses before assuming one rule covers
them**; the two bag recipes were nearly shipped broken on that assumption:

```bash
grep -rhoE '"(tag|item)"[[:space:]]*:[[:space:]]*"farm_and_charm:onion"' <jars>/ | sort -u
```

**`target` matches on the ingredient as written, not on what the tag resolves
to** — so an **empty** tag is a perfectly good target. That matters because
retiring an item empties its leaf tags, and the recipes still naming them are
exactly the ones needing a rewrite. Confirmed in game: `#c:crops/lettuce` holds
nothing since KC's lettuce was retired, and a rule targeting it still rewrote all
20 stockpot recipes onto `#c:foods/cabbage`. A removed **item** works as a target
the same way.

**The recipe count cannot verify a `replace_input` batch.** A rewritten recipe is
still a recipe, and so is one whose rule silently failed to match — both count
the same. The count only catches a rule matching *too much*. Whether it matched
at all is an in-game or EMI check, every time.

**And it drifts on its own, so a small delta proves nothing either way.** Adding
Dungeons and Taverns, which ships **zero** recipe files, moved it from 12890 to
12891. So jar recipe-file counts do not predict the loaded total, and an attempt
to confirm a `remove_recipe` batch by subtracting the two was wrong by enough to
look like the rule had failed. Treat the count as a smoke alarm for a rule
matching far too much - dozens, as the `#farm_and_charm:tomato` collapse was -
and use EMI for anything finer.

**Locate a small delta with KubeJS's own summary before chasing it.** KubeJS
logs `Found N recipes` (the set after the datapacks and Reliable Recipes, before
scripts) and `Added A recipes, removed R recipes`, and the loaded total is
`N - R + A - <parse errors>` exactly. That splits a delta into "came from the
scripts" and "was already in the set KubeJS was handed". The drift lives in the
second: two 23 Sept launches with nothing changed found 12897 and 12898, and the
Reliable Recipes `add` pilot looked like it had lost a recipe (13018 -> 13017)
until the same split put the -1 in `Found`, not in either rule. A `/reload` is
the cleanest A/B, since it keeps everything else in the session fixed — the three
new jam recipes moved 13017 to exactly 13020 that way.

### `replace_output` is unusable for most modded recipe types

**It rewrites the result correctly and then wraps it in an array.** A rule
retargeting `kaleidoscope_cookery:cooked_rice` produced
`"result": [{"count": 9, "id": "farmersdelight:cooked_rice"}]` where
`kaleidoscope_cookery:stockpot` expects a single object, so the codec threw
`Not a JSON object: [...]` and the recipe failed to load *entirely* — the right
item in the wrong shape is worse than no rule at all.

Eleven such rules cost 16 recipes and added 16 parse errors in one launch. FD
cooked rice vanished from the game, because the stockpot is deliberately its only
source. **Use an `add` rule with the recipe's own id for a result swap** (see
"Adding and overriding recipes").

The cause was probably the array, not `replace_output` itself. Those rules were
written with an array `replacement`, as every rule here was at the time (see the
next section). In 3.3.1 a bare-string `replace_output` takes the `withReplaced`
path, which swaps `id` inside the result object and keeps `count`. So it may now
work for single-object results, but **that is untested**. `add` stays the
confirmed route until someone tries one bare-string rule and checks it in EMI.

**No `replace_*` rule can change a result's count or an ingredient's arity
either.** Those were the other blockers in the retarget sweep —
`mincer/minced_beef` goes 1 -> 2, the four jams go from 2 ingredients to 4. An
`add` with the same id handles all of it, since it takes the whole recipe JSON.

### `replace_input`'s `replacement` must be a bare string, never a `[...]` array

Correction to the note above: **`replace_input` is *not* unaffected** — writing
`"replacement"` as a JSON array hits the same array-wrapping failure as
`replace_output`, just gated by the target recipe's ingredient codec instead of
firing on every recipe. Every rule in this pack was written the array way
(`"replacement": ["#c:foods/tomato"]`), copying the shape of the mod's own
`recipe_example.json.disabled`, which uses a *two*-element array to demonstrate
the genuinely-multi-value case. With one element, that array is pure liability.

Confirmed by decompiling `RecipeModifier.mutateJsonRecursively` in
`reliable_recipes-neoforge-1.21.1-3.2.0.jar`: when a matched ingredient sits
inside a plural `ingredients`/`inputs` JSON array (`isIngredientListKey` true —
the exact shape `farmersdelight:cooking`, `cookscollection:baking`,
`culturaldelights:cooking`/`tofu`/`aging` and others use) *and* `replacement` is
a `JsonArray`, the method does `outputArray.add(innerArray)` — nesting the whole
replacement array as one element — instead of flattening its contents in. The
result is exactly the observed parse error,
`Not a JSON object: [{"tag":"c:foods/tomato"}]`. The same method's
`JsonPrimitive` branch (taken when `replacement` is a bare string) does the
correct thing in both the list-array context and the single-object context:
copies the matched object, swaps its `tag`/`item` property in place, and inserts
that one clean object — no array, no nesting.

This had been silently breaking real recipes for a long time: `farmersdelight:
cooking/dumplings`, `.../ratatouille`, `.../tomato_sauce`, `.../cabbage_rolls`,
`.../squid_ink_pasta`, `.../baked_cod_stew`, `cookscollection:baking`'s two
`ratatouille` sources, `culturaldelights:cooking/empanada`,
`.../cinnamon_mint_curry`, `.../corn_dog`, `tofu/dumplings`,
`tofu/cinnamon_mint_curry`, `aging/chilling/bloody_mary`,
`aging/fermenting/rotten_tomato`, and two `starcatcher_delight` FD-compat stews —
all failing to load entirely. Unwrapping the arrays took `Loaded NNNNN recipes`
from 12889 to 12905 and cleared every one of those parse errors, confirmed in
game. The count only moved because these recipes had never loaded at all; it
still cannot confirm a `replace_input` that parses but targets the wrong thing.
Before the fix, the breakage only surfaced as
`Parsing error loading recipe ...: Not a JSON object: [...]` in the log, one line
per broken recipe, easy to mistake for a stack of unrelated third-party mod bugs
since several genuinely-unrelated ones (missing soft-dependency fluids/items in
`create_factory`, `emi_letsdo_compat`) sit right next to them in the same log
block.

**Read the error text, not just the recipe id.** `brewinandchewin:pizza_from_dough`
sat in the same block and looked like one more victim, but its error is
`Unknown registry key ... item: farmersdelight:dough`. That is a stale id: FD's
dough is `farmersdelight:wheat_dough`, and the recipe, a `cookscollection:baking`
alternative shipped in the **cookscollection** jar rather than B&C's, was broken
upstream. `reliable_recipes/cookscollection.json` retargets it to
`#c:foods/dough`. `target` matches the string as written, so an id that was
never registered works as a target, the same way a removed item does. B&C's own
crafting-grid `pizza` recipe was never affected.

**The fix: never wrap a single-value `replacement` in `[...]`.** Write
`"replacement": "#c:foods/tomato"`, not `"replacement": ["#c:foods/tomato"]`.
Reserve the array form for a rule that genuinely wants multiple alternative
replacements (this pack has none). Every existing rule across
`config/reliable_recipes/*.json` was converted this way in one pass; if a new
rule ever needs multiple alternatives, expect it to still only work for recipe
types using a lenient (NeoForge-patched) `Ingredient` codec — verify in-game the
same way `replace_output`'s limitation is verified, by checking the recipe
actually loads, not just that the rule "applied."

**Rewritten in 3.3.1, and the rule still stands.** 3.3.1 deletes
`mutateJsonRecursively` and routes `replace_input`/`replace_output` through
`RecipeJsonMutator.applyRule`, the class 3.3.0 shipped unused. The new code
treats an array `replacement` as deliberate *alternatives*:
`replaceObject` builds `new Expansion(list, true)` for any array, **one element
included**, and `walkArray` then adds it to an `ingredients`/`inputs` list as a
single nested array (`[[{"tag": …}]]`). That is the same shape that failed
before, now by design rather than by accident, so a recipe type whose list
codec wants objects still fails to parse. The array is flattened only outside
an ingredient-list key. A bare-string `replacement` still swaps the
`item`/`tag`/`id` field inside the matched object and keeps its other fields.
Keep writing bare strings. Read off the 3.3.1 bytecode, not yet confirmed in game.

### Loot belongs in LootJS

**LootJS and MoreJS are installed** — `lootjs-neoforge-1.21.1-3.7.0` and
`morejs-neoforge-1.21.1-0.16.0` — and they extend KubeJS into areas core KubeJS
does not reach. Confirm the surface from the ProbeJS dump
(`.probe/@side-only/server/events/index.d.ts`), which lists `LootJS` and `MoreJS`
alongside the core namespaces.

| Namespace | Use for |
|---|---|
| `LootJS.lootTables` | `getLootTable`, `getBlockTable`, `getEntityTable`, `clearLootTables`, `forEachTable` |
| `LootJS.modifiers` | `addBlockModifier`, `addTableModifier`, `removeGlobalModifiers` |
| `MoreJS` | villager and wanderer trades, potion brewing, enchanting, structure load |

`removeGlobalModifiers` logs what it did — `[LootJS] Removed 1 global loot
modifiers: ...` — which is rare and worth using as the verification.

**LootJS has no raw-JSON entry point.** There is no loot equivalent of
`event.custom`; `MutableLootTable` is a builder, so a datapack table has to be
re-expressed by hand rather than moved across verbatim. Only convert a table
whose intent survives that translation exactly.

**Loot is much harder to verify than recipes.** A recipe is either in EMI or it
is not; a mistranslated table may only show up one break in twenty, or only with
a particular tool, or only on one half of a double-tall plant. Convert a few at a
time, grouped by shape, and prefer leaving a hand-written table alone over a
translation you cannot check.

**One bad call silently skips every table after it.** An exception inside
`LootJS.lootTables` aborts the whole handler — the tables already processed keep
their changes, the rest are never touched, and the only sign is one line in the
log. `Loaded N/N KubeJS server scripts ... 0 errors` refers to *load* and is
printed before the handler runs, so it says nothing; grep for
`Error in 'LootJS` instead.

Seen here: `addAlternativesLoot` exists, but on the loot **modifier** builder
(`LootJS.modifiers`), not on a pool. Calling it on a `MutableLootPool` throws
`Cannot find function addAlternativesLoot`, which left one barley table cleared
mid-build and two later tables untouched. In a pool, alternatives go through
`pool.addEntry(LootEntry.alternative(a, b))`.

**`ItemFilter` is not a global binding**, so a `match_tool` predicate carrying an
enchantment — silk touch, say — has no obvious expression. The BoP lavender table
stays a datapack file for that reason.

### Where a change belongs — reliable_*, then KubeJS, then the datapack

This pack is being tuned for performance, and the three mechanisms do not cost
the same. **Use the highest one on this list that can express the change:**

1. **A `reliable_*` rule file.** `remove_recipe` for a `neoforge:false` stanza,
   `replace_input` for a hand-written ingredient retarget, `add` for a new
   recipe or a whole-recipe override (result swaps, count or arity changes,
   custom fields), `remove` for an item retirement, `remove_from_tag` for a tag
   `remove` list, `add_to_tag` for a listed tag addition, Reliable Replacer for a
   worldgen block override.
2. **A KubeJS script (or LootJS / MoreJS).** Recipes generated by code rather
   than listed, and — until tested — recipes gated on which mods are loaded.
   Reliable Recipes 3.5.0's changelog says `add` recipes respect
   `neoforge:conditions`, which would let the gated compat recipes in
   `compat_millstone.js`, `compat_cooking_pot.js` and `compat_pot_cooking.js`
   move to rule files. That is unconfirmed in game, and
   `Platform.isLoaded('modid')` is still the known-good gate. Also the only home
   for item-component edits (food, stack size), tag additions chosen by a
   predicate, and client-side lang/tooltip work.
3. **A CBTweaks datapack file.** Last resort, for what neither of the above can
   express: the data map, the vanilla loot restorations, the `minecraft:empty`
   weight rebalance, the `neoforge:none` biome modifiers, and the two Farm &
   Charm abandoned-field `configured_feature` overrides.

**Two things not to forget when moving work up to KubeJS.** `ServerEvents.tags`
runs *after* datapacks, so a script `add()` silently overwrites a datapack
`remove` — the failure documented at the top of this file. And a script that
loads cleanly has not necessarily run; `3/3 scripts loaded, 0 errors` says
nothing about whether a recipe callback threw. Verify with `Loaded NNNNN
recipes`, not with the script log.

Items already retired the old way are being migrated to the reliable_* suite
gradually, a few at a time, not in one sweep.

### Rule file naming — one file per mod, per folder

**A rule file is named after the mod its contents come from, and there is at most
one per mod in each of the three folders.** `config/reliable_recipes/farm_and_charm.json`,
`config/reliable_remover/culturaldelights.json`, and so on. Never name a file
after the batch, the item, or the mechanic — `kc_meats.json`, `mincer.json` and
`dried_corn.json` were all renamed away from that.

Use the **mod id**, not the display name: `cornexpansion.json`, not
`corn_expansion.json`.

**The one exception is `global.json`, for rules that are genuinely pack-wide.**
A `replace_input` rule is unscoped, so it rewrites every recipe naming its
target no matter which mod ships it — filing that under one mod misrepresents
what it touches. The test is factual rather than a judgement call: **resolve the
target across every jar and count the distinct jars that ship a matching
recipe.** More than one, it belongs in `global.json`; exactly one, it belongs in
that mod's file.

```bash
grep -rl '"c:crops/tomato"' <extracted-jar-recipes>/ \
  | sed 's|.*/jr/||' | cut -d/ -f1 | sort -u    # >1 jar -> global.json
```

**Count jars, not namespaces.** `culturaldelights:corn_cob` appears under two
namespaces, `culturalrecipes` and `farmersdelight` — but the Cultural Delights
jar ships both recipes, so the rule is not pack-wide and lives in
`culturaldelights.json`. Namespaces mislead because mods register into each
other's constantly here; the jar is what actually leaves when a mod is removed,
which is the property the filing convention exists to serve.

Measuring beat guessing here. `#farm_and_charm:tomato` looks like a Farm & Charm
rule and reaches `bakery` and `cornexpansion` recipes; `kaleidoscope_cookery:cooked_rice`
reaches Kaleidoscope Nether. Both had been filed under a mod that understated
them. Meanwhile `#farm_and_charm:onion`, `#c:crops/lettuce` and
`culturaldelights:corn_dough` really are single-namespace and stay put.

Scoping a cross-mod rule with `"mod": "<namespace>"` to keep it in a mod file is
the *wrong* fix — it was tried and reverted. It duplicates one rule across every
affected mod (14 rules where 4 would do, five of them new files holding a single
cosmetic rewrite), and it makes correctness depend on whether `mod` matches the
recipe id's namespace or the shipping jar, which is not established.

**Cost to accept:** a departed mod's sweep now has to check `global.json` too, not
just `<modid>.json` and `data/<modid>/`.

Two consequences worth knowing:

- **"The mod it's from" means the jar that ships the content, not the namespace
  of the id.** `minecraft:flour_from_{1..8}_wheat` are shipped by the KC jar, so
  they live in `reliable_recipes/kaleidoscope_cookery.json`. The 17
  `culturalrecipes:` ids are shipped by Cultural Delights, so they live in
  `reliable_recipes/culturaldelights.json`. Mods register into other mods'
  namespaces constantly here — file by jar.
- **Different `action`s or keyings coexist in one file.** A rule file is a flat
  top-level array, so a file can hold several rules.
  `reliable_recipes/kaleidoscope_cookery.json` carries one `remove_recipe` keyed
  on `output` (the eight meats) and a second keyed on `id` (the other 17). Do not
  split a mod into two files to separate them.

This keeps the mod-removal sweep trivial: when a mod goes, delete its file from
each of the three folders alongside its `data/<modid>/` overrides.

The mods' own shipped example files are kept but renamed to `.json.disabled`, the
extension the loaders skip — `swapper.json` was live and logged two
`examplemod:input_block` warnings every launch until it was disabled.

**Done: all of Kaleidoscope Cookery** — the eight meats and the ten
flour/dough/lettuce/tomato/rice items, plus its crop worldgen swap:

| File | What |
|---|---|
| `reliable_remover/kaleidoscope_cookery.json` | `remove`, 18 items |
| `reliable_recipes/kaleidoscope_cookery.json` | `remove_recipe` × 2 — 8 by `output`, 17 by `id` — plus `replace_input` for `#c:crops/lettuce` |
| `reliable_replacer/kaleidoscope_cookery.json` | `tomato_crop` → FD tomatoes, retrogen |

That retired 93 CBTweaks files. **Key on `output` only when the result is itself
a retired item** — the nine KC recipes needed `id` keying because their results
include `minecraft:bone` and `kaleidoscope_cookery:sashimi`, and output-keying
would have removed every bone recipe in the pack.

KC 1.6.0 made the chicken and rabbit `chopping_board` cuts multi-result —
`result` is now an array of the cuts plus one `minecraft:bone`. The output rule
still matches them on the cuts, and removing the whole recipe is right since its
point is the retired item; just do not read "the rule matched" as "every result
was retired".

What deliberately stays hand-written: the ~57 *retarget* recipes (stockpot rice,
sticky rice cakes, the soups, `straw_block`, `tomato_platter`, and the five meat
consumers). Reliable Recipes' `replace_input` could express simple swaps, but
these are heterogeneous rewrites, and `replace_with` on the remover is global per
item so it cannot handle two targets for one source. Those reasons predate the
discovery of `add`: an `add` rule with the recipe's own id expresses any of them,
so they are now candidates to move into `reliable_recipes/` like the rest. The three crop loot tables
stay as `{}` — deleting them would fall back to KC's own table and drop the
retired items again.

Retiring these emptied seven leaf tags (`c:grain/rice`, `c:crops/lettuce`,
`c:seeds/rice`, `c:seeds/lettuce`, `c:seeds/tomato`, `c:vegetables/lettuce`,
`c:foods/lettuce`). Thirty jar recipes still name them, but **all thirty are
shadowed by CBTweaks retargets**, so nothing live is broken. When checking this,
resolve the live recipe — override if present, else jar — because scanning jar
files alone reports thirty false alarms.

Verified three ways, and these are the checks to repeat for the next batch:
`Loaded 12430 recipes` unchanged before and after deleting the 58 (the mixin
filters the JSON map at the head of `RecipeManager.apply`, so removals show up in
that count); `Hidden items integration removed 4 item-tag associations.` after
emptying one tag's `remove` list; and per-reload error count steady at 20.
**EMI's tag view is not a valid check** — `EmiTagsMixin` hides removed items from
tag listings whether or not they are still tag members.

**Known conflict, accepted deliberately.** `stuffed_tiger_skin_pepper` asked for
`c:foods/raw_meats` (plural), which *nothing* defines — NeoForge's real tag is
`c:foods/raw_meat` (singular) and merely references the plural as an optional
sub-tag, so the recipe silently resolved empty and was uncraftable. It now uses
`c:foods/raw_meat`, which collides with same-type KC recipes because
`green_chili` is in `c:crops/chilipepper`:

| Variant | Colliding input | Loses to |
|---|---|---|
| `pot` (4+4) | chicken, `chicken_cuts` | `spicy_chicken` |
| `flex_pot` (1+1) | chicken/beef/pork/rabbit and their cuts | `spicy_chicken`, `braised_beef`, `stir_fried_pork_with_peppers`, `spicy_rabbit_head` |

`kaleidoscope_cookery:pot` is a modded type, so Polymorph does not arbitrate and
one match silently wins. Mutton, `mutton_chops`, `tasty_tail`, shulker filet,
arthropod, spider leg and minced strider are clean in both. This was chosen over
a narrower tag on purpose — do not "fix" it back.

### The legacy datapack sequence

Kept for reading existing overrides, not as the default for new work. The pack
folds duplicates into one surviving item — usually KC's into Farmer's Delight,
but not always. The full sequence, in order, was:

1. Point every recipe that consumed it at the surviving tag or item.
2. Disable every recipe that *produced* it (`neoforge:false`).
3. Retarget or strip every loot table that dropped it.
4. Strip it from every tag — resolve merged tags, do not trust file presence.
5. Add it to `c:hidden_from_recipe_viewers` so EMI stops listing it.

Retired so far: KC's `flour`, `raw_dough`, `lettuce`, `lettuce_seed`, `tomato`,
`tomato_seed`, `rice`, `rice_panicle`, `wild_rice`, `cooked_rice`, and the eight
meat items (`raw`/`cooked` × `lamb_chops`, `cow_offal`, `pork_belly`,
`cut_small_meats`). Each should end up in exactly one tag — the hidden one.
Verify with a sweep that re-resolves recipes, loot and tags with overrides
applied, rather than trusting that each individual edit landed.

**The survivor is not always the FD item.** `farmersdelight:dog_food` was
retired in favour of `farm_and_charm:dog_food` — same display name, and the pack
had already retargeted F&C's `crafting_bowl/dog_food` recipe onto `c:` tags.
Check which version the pack already invested in before assuming the direction.

Cooked rice is deliberately **stockpot-only**: KC's nine `stockpot/rice_N`
recipes were retargeted to output `farmersdelight:cooked_rice` and FD's own
`cooking/cooked_rice` is disabled. That is a gameplay choice, not an oversight —
do not "fix" it by re-enabling the FD recipe. KC's `pot/egg_fried_rice` and
`flex_pot/egg_fried_rice` already asked for `#c:foods/cooked_rice`, so stripping
the KC item from that tag fixed them for free; the nine
`cooked_rice_to_sticky_rice_cake_N` recipes needed the swap by hand.

Three traps this sequence hits repeatedly:

- **A tag can't be a recipe result.** Ingredients can move to `#c:foods/tomato`,
  but a result needs a concrete item, so producing recipes either get retargeted
  to the FD item or disabled.
- **Stripping a leaf tag can empty it.** `c:crops/lettuce`, `c:grain/rice` and
  `c:seeds/rice` had only the KC item, so they are now empty; any recipe still
  pointing at them would become uncraftable. Check who references a tag before
  emptying it. Where the leaf keeps other members (`c:crops/tomato` → FD tomato)
  the strip alone is enough and recipes need no edit.
- **Recipes and loot are not the only sources.** Bountiful (since removed) handed items out as
  villager bounty rewards from
  `data/bountiful/bounty_pools/<namespace>/<profession>_rews.json` — how
  `farmersdelight:dog_food` stayed obtainable long after its recipe was
  disabled. It reads them with `ResourceManager.listResources`, so only the
  highest-priority file per path is seen and a CBTweaks copy overrides the mod's
  outright. Retarget the entry's `content` to the surviving item instead of
  deleting the entry: a pool has no `minecraft:empty` equivalent, so removing
  one raises every other reward's chance. (`config/bountiful/bounty_pools/` is a
  separate user-config folder, empty in this pack.)

Retiring an item can orphan neighbours — check for recipes that consumed it and
now have no input, and for crops whose seed is gone. Planting is code-driven
(`BlockItem`), so a seedless crop block stays placeable by command but cannot be
obtained.

**It can also take away a cooking route the survivor relied on.** Brewin' &
Chewin's `apple_jelly`, `glow_berry_marmalade` and `sweet_berry_jam` were the FD
cooking-pot recipes for exactly Bakery's apple, glowberry and sweetberry jam inputs
(three fruit + sugar, glass bottle). Retiring them left those three jams on the
F&C pot alone, while strawberry and chocolate, which had our own compat recipes,
kept every station — a visible gap in EMI. `compat_cooking_pot.js` covered all
five until Bakery's Jam Pot made those routes redundant (see "Jams are Jam Pot
only"). When retiring a duplicate, list the stations its recipes ran on and
check the survivor still has each.

**KC's stockpot runs every `farmersdelight:cooking` recipe.**
`compat/farmersdelight/CookingPotCompat` hooks `StockpotMatchRecipeEvent$Post`:
when no stockpot recipe matches, it tries FD's cooking-pot recipes with the same
input and takes that result, and it lists them under the stockpot in the recipe
viewer too. So adding an FD cooking recipe adds a stockpot one for free, and a
stockpot "equivalent" with no recipe file behind it is this fallback, not a bug.
A real stockpot recipe always wins over it.

---

## Mob spawning

**Phantoms are moved out of the Overworld.** They never spawn there; instead they
spawn in four soul/undead Nether biomes (`minecraft:soul_sand_valley`,
`incendium:weeping_valley`, `incendium:withered_forest`,
`biomesoplenty:withered_abyss`) and throughout the End. The rule is split because
neither mechanism can do the whole job:

| Half | Where |
|---|---|
| Deny in the Overworld, cap Nether height | `kubejs/server_scripts/phantoms_no_overworld.js` |
| Add to biome spawn lists, limit density | `CBTweaks/data/chunkbound/neoforge/biome_modifier/phantom*.json` |

**Use `EntityEvents.spawned`, never `EntityEvents.checkSpawn`.** KubeJS's own docs
say checkSpawn "only fires for entities from a `BaseSpawner` or world
generation". The vanilla insomnia spawner is neither, so a checkSpawn gate never
sees a phantom - the old `phantoms_end_only.js` was written that way and could
not have worked. `spawned` fires for anything about to be added to a level, so it
catches the insomnia spawner, spawn eggs and `/summon` alike. It also fires for
entities loaded from a save, so cancelling removes existing mobs when their chunk
loads.

**KubeJS 2101 has no worldgen or biome API.** The server-side namespaces are
BlockEvents, EntityEvents, FTB\*, ItemEvents, LevelEvents, LootJS, MoreJS,
NetworkEvents, PlayerEvents, RecipeViewerEvents and ServerEvents - none edits a
biome's spawn list. Biome spawn changes must be datapack `neoforge:add_spawns`
files, and they belong in CBTweaks, not `kubejs/data/`.

**Incendium rewrites the Nether to 192 blocks tall** - `min_y 0, height 192` in
its `data/minecraft/worldgen/noise_settings/nether.json`, moving the bedrock roof
from ~127 to ~191. That is 64 extra blocks of open air and it inflates flying-mob
spawns. `neoforge:add_spawns` has **no height field**, so the cap is enforced in
the KubeJS script instead (`NETHER_PHANTOM_MAX_Y`).

**Weight alone cannot make a mob rare in the End.** The End's monster pool is
enderman and nothing else (weight 10), so any addition takes a large share
whatever its weight. Use `neoforge:add_spawn_costs`, which limits *density*
rather than probability - the spawner sums a charge for nearby mobs of that type
and refuses to spawn once the budget is exceeded. Ours is `charge 1.0` /
`energy_budget 0.06`, far tighter than vanilla's own soul sand valley
(`charge 0.7` / `energy_budget 0.15`).

**Mob Control 2.0.0 was tried and removed. Do not reinstall it.** A rule with
`type="control"` deleted *every* mob in the world at spawn time: nothing spawned
naturally, spawn eggs did nothing, and `/summon` answered "Unable to summon
entity". Its `SummonCommandMix` returns null when the freshly built entity is not
alive, and `MobMix` calls `Mob.discard()` followed by `setHealth(0)` on the
original as part of the control path's rebuild. It does this with or without
`set.*` options, and logs nothing at all - the only visible symptom is the summon
message.

**In Control is installed (10.3.1) with one rule.** Its mob caps came out
(2026-12-03, see "Mob caps" below). Since 2026-12-07 `config/incontrol/spawn.json`
denies 20% of natural creeper spawns (`"random": 0.2`, `"spawntype": "natural"`,
`"result": "deny"`), so creepers are 20% rarer around every player; spawners, eggs
and `/summon` are untouched. Every other file there is an empty list.
It cannot *create* a spawn per biome - its own spawner (`spawner.json`) has no
biome filter (`SpawnerConditions` covers dimension, distance, height, day count,
liquid and mob caps; `PositionCheck` adds cave, structure, light, time, season and
sky), and biome conditions exist only on `spawn.json` rules, which can allow or
deny a spawn the game already attempts. Denying is what a cap needs, so caps were
all it was ever used for. The phantom changes never went through it.

**Gamerules were not the problem, and are worth ruling out first.** Parse them
straight out of the save rather than trusting the menu: `doMobSpawning`,
`doInsomnia`, `Difficulty` and `DifficultyLocked` all live in
`saves/<world>/level.dat`, gzipped NBT, with gamerule values stored as strings.

### Mob caps

**There are no mob caps now** (2026-12-03). Hostile, passive and water mobs spawn
at vanilla rates (creepers aside, see above). Until then `spawn.json` held
three deny rules, added for server performance: 25 hostile mobs per player, 25
vanilla passive mobs per player, and 15 aquatic mobs per player, all natural
spawns only. None of them touched phantoms. The notes below are kept for
writing a cap again. Everything in them was read out of
`incontrol-1.21-10.3.0.jar`; the mod's wiki is thin and several of these are the
opposite of what the key names suggest.

**`mincount`, not `maxcount`, is what a cap wants.** `maxcount` matches while
`count < amount`; `mincount` matches once `count >= amount`. A deny rule must
fire *at* the cap, so it takes `mincount`.

**`perplayer` scales the threshold, it does not scope the count.** Counting is
dimension-wide over every loaded entity (`RuleCache$CachePerWorld.count` walks
`ServerLevel.getEntities().getAll()`); `perplayer: true` just multiplies `amount`
by `getValidPlayers()`, the non-spectator players in that level. So "25 per
player" means 25 x N across the whole dimension, refreshed every
`cacheRetentionTicks` (10).

**Hostile and passive are Java `instanceof` tests, not tags.** `hostile` is
`Enemy`, `passive` is `Animal && !Enemy`. Everything else is *neutral*, and
`CountInfo` has **no neutral counter** - `parseCountInfo` accepts only `hostile`,
`passive`, `all`, `mod` and `mob`, even though `RuleCache` tracks a neutral total
internally. So a neutral cap has to be written as an explicit `mob` list.

**Water mobs are neutral, which is why the old aquatic rule existed.** `Squid` and
`AbstractFish` (-> `Cod`, `Salmon`, `TropicalFish`, `Pufferfish`) both extend
`WaterAnimal extends PathfinderMob` - neither `Animal` nor `Enemy` - as do
`Dolphin`, `GlowSquid` and `Tadpole`, so all eight escaped both of the first two
rules and were a large share of the spawn budget. `Turtle`, `Axolotl` and `Frog`
*do* extend `Animal` and are already covered by the passive rule; `Guardian` and
`ElderGuardian` are `Enemy` and covered by the hostile one. Bats
(`AmbientCreature`) and villagers stay uncapped, deliberately - they are few.

**Resolve these against the 1.21.1 srg jar, not the patched NeoForge jar.**
`neoforge-<ver>-client.jar` carries only the ~1562 classes NeoForge actually
patches, so `javap` on `Squid` there fails; the full deobfuscated hierarchy is in
`Install/libraries/net/minecraft/client/1.21.1-*/client-1.21.1-*-srg.jar`.

**`minecraft:aquatic` is the wrong tag for this** - it also holds `turtle`,
`axolotl`, `guardian` and `elder_guardian`, which the other two rules already
cap, so it would double-count. And **`CountInfo`'s `mob` does not take tags at
all**: `parseCountInfo` handles a primitive or an array of ids through
`findEntity`, and its "Bad entity tag in count description!" branch is just the
fallback for anything else. An explicit id list is the only option.

**`when` defaults to `position`**, i.e. `MobSpawnEvent$PositionCheck`, which
vanilla fires only from `NaturalSpawner` and from spawner blocks; `spawntype:
["natural"]` drops the spawner blocks. Breeding never reaches it, so breeding
needs no exemption. `MobSpawnType.valueOf` is called with no try/catch at rule
parse time, so a misspelled spawn type throws.

**Rules with unknown keys are rejected** - `GenericAttributeMapFactory.validate`
errors on any key it does not know, so there is no room for a `_comment`. That is
why this section exists.

`mincount`/`maxcount` are `Type.JSON`: the object is `toString()`ed and re-parsed
by `CountInfo.parseCountInfo`, so a JSON object literal works directly. Inside it,
`mod` restricts the count to one namespace and combines with `hostile`/`passive`
(`RuleCache$CountPerMod`). Multi-valued keys go through `JSonTools.asArrayOrSingle`,
so `"spawntype": "natural"` and `["natural"]` are equivalent.

**Wild Pokemon are `Animal`s, which is why the old passive cap was scoped to
`minecraft`.** `PokemonEntity extends ShoulderRidingEntity -> TamableAnimal ->
Animal`, so an unscoped passive count is dominated by Cobblemon and vanilla
animals would stop spawning entirely. A jar-wide scan for direct `Animal`
subclasses found only `PokemonEntity` and BWG's `ManOWar`, so `mod: "minecraft"`
covers every farm animal in the pack bar that one.

**In Control cannot cap Cobblemon at all - do not try.** Two independent reasons:

- Cobblemon's `SingleEntitySpawnAction` calls `Mob.finalizeSpawn` directly.
  NeoForge only rewrites that call into `EventHooks.finalizeMobSpawn` for the 23
  vanilla classes listed in the coremods jar's `finalize_spawn_targets.json`, so
  **`FinalizeSpawnEvent` never fires for a Pokemon** - and `PositionCheck` does
  not either, since that is `NaturalSpawner`'s.
- `when: "onjoin"` *does* see them, but `EntityJoinLevelEvent` also fires from
  `PersistentEntitySectionManager#addNewEntity` for entities **loaded from disk**,
  and In Control never checks `loadedFromDisk()`. A deny there deletes saved wild
  Pokemon as their chunks load. Gating on `spawntype` does not help: `Mob`
  persists its spawn type to NBT as `neoforge:spawn_type`, so a disk-loaded mob
  still reports `NATURAL`. This is the same trap as `EntityEvents.spawned` in
  KubeJS, documented above.

**Cobblemon's own limiter is the Pokemon cap, and it is a density, not a total.**
`Spawner.calculateSpawnActionsForArea` counts `PokemonEntity`s with
`getCountsTowardsSpawnCap()` in `AABB.ofSize(zoneCenter, 48, 1000, 48)` - `ofSize`
takes the full width, so that is **48 x 48, a 3 x 3 chunk column** (hence the `/ 9`
and `ENTITY_LIMIT_CHUNK_RANGE = 3`) - and bails when
`nearby / 9 >= max(pokemonPerChunk, spawner.maxPokemonPerChunk)`. The box is
centred on each pass's *zone*, which `PlayerSpawner` picks at a random spot 16-64
blocks from the player (`minimum`/`maximumSpawningZoneDistanceFromPlayer`), so
each 48 x 48 patch of that ring fills to the cap on its own. Expect several boxes'
worth in view, not one. The spot is not uniform round the player:
`PlayerSpawner.getZoneInput` aims within 90 degrees either side of the direction of
travel when the player moves faster than 0.1 blocks a tick, and picks any direction
only when they stand still, so spawns land ahead of a moving player.
The check also runs once before a pass, so a box one under the cap can still take
`maximumSpawnsPerPass` (2 here) more. Herds do not get past that:
`PokemonHerdSpawnDetail.onSelection` narrows the rest of the pass to the same herd,
and each member is its own spawn action. This section said 96 x 96 and "per player"
until 2026-11-29, which was wrong. Tune the cap in `config/cobblemon/main.json`, not
In Control.

**There is no per-player total anywhere in Cobblemon.** Checked in the 1.8.4 jar
(2026-12-03): a scan of every class for `pokemonPerChunk`,
`maximumSpawnsPerPass`, `ticksBetweenSpawnAttempts` and `countsTowardsSpawnCap`
finds only the spawners, `PokeSnackSpawnerFactory`, `PokemonEntity`, the config
and `DataKeys`, and the only count is the per-patch one above. How many Pokemon surround a player is the patch cap,
plus the per-pass overshoot, times the number of patches the 16-64 ring holds,
plus whatever the despawn ramp has not cleared yet.

**One Cobblemon habitat had a broken jigsaw.** In
`data/cobblemon/structure/habitats/sunflowerbed_clearing5.nbt`, the jigsaw that
joins the tree piece names `minecraft:dirt_block` as its final state, and that block
does not exist. Structure Essentials parses every jigsaw's final state when a
template loads and rethrows the error, so the whole template failed. Vanilla would
throw at placement instead. CBTweaks ships a copy with `minecraft:dirt`
(2026-12-07). The fix changes only that string and its length prefix. Recheck it
after a Cobblemon bump.

**Cobblemon 1.8.4 deleted six spawn presets that datapacks still name.** Between
1.8.1 and 1.8.4, `data/cobblemon/spawn_detail_presets/` lost `end_city`,
`illager_structures`, `nether_structures`, `ocean_monument`, `ocean_ruins` and
`pillager_outpost`. A spawn that names a missing preset logs
`Unknown preset name: <name>` once and loads without the preset's conditions
(`SpawnDetailAdapter` logs the null lookup and drops it; a bare name defaults to
the `cobblemon:` namespace).
The ATM x MSD datapack's Hoopa spawn uses `end_city`, so without the preset it
can spawn anywhere in the End instead of only at End Cities. That datapack ships
its own `nether_structures` and `ocean_monument`, and nothing here uses the other
three, so only `end_city` errored. CBTweaks restores it at
`data/cobblemon/spawn_detail_presets/end_city.json`, copied from the 1.8.1 jar.
Presets merge by path like any data file. After a Cobblemon bump, diff the
preset folder and grep the log for `Unknown preset name`.

### Cobblemon spawn tuning

**The pack ships these at stock, bar three.** A tightening pass was tried for server
performance and reverted - every intermediate setting read as too sparse in play,
so Cobblemon's own defaults are the baseline. The deviations are deliberate:

- **Smaller, more frequent batches** (2026-12-03): `maximumSpawnsPerPass` 4 -> 2
  and `ticksBetweenSpawnAttempts` 33.3 -> 15.0. The request was Pokemon appearing
  sooner, with fewer around a player at once. Since no per-player total exists
  (see the limiter note above), the lever is the overshoot. With the cap bailing at
  3, a pass can start on a patch holding 2, so the most a patch can reach is
  `2 + maximumSpawnsPerPass`: 6 before, 4 now. Throughput is
  `maximumSpawnsPerPass / ticksBetweenSpawnAttempts`: 4 / 33.3 = 0.120 spawns a
  tick (144 a minute) before, 2 / 15 = 0.133 (160 a minute) now, about 11% more.
  A pass now comes every 0.75 s instead of 1.67 s, so a fresh area fills sooner.
  The costs are both known and accepted. Passes per player go from 36 to 80 a
  minute, about 2.2x the spawn scan CPU. And a pass can only spawn 2, so **herds
  arrive two at a time**: 2064 of the 5221 spawn entries across the jars are
  `pokemon-herd`, with `maxHerdSize` 3-8, and a herd spawns its leader plus one
  follower. (Before this, the interval went 30.0 -> 33.3, a 10% cut, put on the
  interval because 4 -> 3 per pass would have been a 25% cut.)
- `pokemonPerChunk` 1.0 -> 0.88 -> 0.77 -> 0.65 -> 0.33, six Pokemon fewer per
  3 x 3 chunk patch (not per player - see the limiter note above). The bail test is float `nearby / 9f >= value`, so the cap only moves in
  steps of 1/9 and a value **between** steps does nothing: 0.9 bails at the same
  `nearby` (9) as 1.0. The step down to bailing at 8 needs `value <= 8/9 = 0.8889`,
  and 0.889 is just *above* that, so it is a no-op too. 0.88 sat safely under that
  boundary; 0.77 sits under the next one, `7/9 = 0.7778`. The 2026-11-29 request
  was "15% fewer": 0.77 x 0.85 = 0.65 bails at 6 (`6/9 = 0.6667`, and it stays
  above `5/9 = 0.5556`), so the ceiling went 6 -> 5, the nearest step to 15%. That still looked crowded,
  because the cap is per patch, so it went to 0.33 the same day: it bails at 3
  (`3/9 = 0.3333`, and it stays above `2/9 = 0.2222`), which allows 2 per patch.

**Cobblemon 1.8.4 spawns more without any config change, which is why the cap
went down a second step.** `Spawner.constrainArea` used to start from the
zone's bottom corner, nudge it up or down by `maxVerticalCorrectionBlocks`, and
discard the zone when that failed. 1.8.4 searches up and down from the zone's
centre, centres the zone vertically on the ground it finds, and checks the
whole box is loaded (`isBoxLoaded`) instead of two corners. Far fewer zones are
thrown away on uneven ground, so areas reach the cap faster and stay near it.
The cap test in `calculateSpawnActionsForArea` and the `countsTowardsSpawnCap`
count are byte-identical between 1.8.1 and 1.8.4. Only the fill rate moved, not
the ceiling. After a Cobblemon bump, diff `api/spawning/spawner/Spawner` as well
as `main.json`. The old jar is still in `.git/lfs/objects` under the oid of its
LFS pointer.

The reference below is kept because
every value was read out of the jar and the arithmetic is not what the names
suggest; get these wrong and a change does nothing, or does the opposite.

| Key | Stock | What it actually does |
|---|---|---|
| `pokemonPerChunk` | 1.0 (pack: 0.33) | `Spawner.calculateSpawnActionsForArea` counts `PokemonEntity`s with `getCountsTowardsSpawnCap()` in a 48 x 1000 x 48 box (3 x 3 chunks) around the spawning zone and bails when `nearby / 9 >= max(pokemonPerChunk, spawner.maxPokemonPerChunk)`. 1.0 therefore allows 8 wild Pokemon in that column, 0.77 allows 6, 0.65 allows 5 and 0.33 allows 2 - per 48 x 48 patch, not per player, and a pass can overshoot by up to `maximumSpawnsPerPass`. The config value is read live, but the `max` also takes the spawner's copy from construction, so a lowered value needs a restart. |
| `pokeSnackPokemonPerChunk` | 2.0 | Same formula for `PokeSnackBlockEntity`'s `FixedAreaSpawner`. **A derived value, not an independent one:** because of the `max(...)`, anything at or below `pokemonPerChunk` does nothing at all. Move it whenever `pokemonPerChunk` moves. |
| `ticksBetweenSpawnAttempts` | 30.0 (pack: 15.0) | `PlayerSpawner` runs one pass **per player** this often. Each pass does the 48 x 1000 x 48 `getEntitiesOfClass` plus zone generation, so this is the most expensive knob of the set. Copied into the `PlayerSpawner` when the player joins, so a change needs a rejoin or restart. The first pass after joining is a fixed 100 ticks, not this value. |
| `maximumSpawnsPerPass` | 4 (pack: 2) | Passed as the `max` argument to `SpawningSelector.select`. Spawn throughput is `maximumSpawnsPerPass / ticksBetweenSpawnAttempts`, and **this is the cheap half of that ratio** - the expensive scan has already happened by the time it applies, so changing it adds or removes spawns at near-zero CPU. It is also the per-pass overshoot past the density cap, and the largest herd one pass can spawn. |
| `minimumDistanceBetweenEntities` | 14.0 | Inflates the zone AABB in `CobblemonSpawningZoneGenerator`; `AreaSpawnablePositionResolver` then rejects positions within it of an existing entity. It interacts with `pokemonPerChunk`: at 20-block spacing a 48 x 48 area only fits about 5 positions, so a raised spacing can make a raised density ceiling unreachable. Tune the two together. |
| `despawnerNearDistance` / `despawnerMinAgeTicks` | 32.0 / 600 | **Leave these alone.** Together they are the only thing stopping a Pokemon vanishing while a player walks toward it. |
| `despawnerFarDistance` / `despawnerMaxAgeTicks` | 96.0 / 3600 | The outer bounds of the despawn ramp below. |

`CobblemonAgingDespawner.shouldDespawn` reads:

```
age < despawnerMinAgeTicks            -> keep
PokemonEntity.isBusy() or isPassenger -> keep
dist = distance to the nearest player in the level
dist < despawnerNearDistance          -> keep
age > despawnerMaxAgeTicks
  or dist > despawnerFarDistance      -> despawn
otherwise despawn once
  age > (1 - (dist - near) / (far - near)) * (maxAge - minAge)
```

so the further out a Pokemon is, the sooner it goes. With the pack's numbers a
Pokemon older than 30s goes as soon as the nearest player is about 83 blocks
away (`(1 - (83 - 32) / 64) * 3000 = 600`). Three things stretch that in
practice (read from the 1.8.4 jar, 2026-11-29):

- **The age is `PokemonEntity.ticksLived`**, which only `tick()` advances and
  nothing saves to NBT. A Pokemon reloaded from disk starts again at 0 and gets a
  new 30s grace period.
- **Immersive Optimization slows that age, but not the check.** It cancels
  `ServerLevel.tickNonPassenger` at its head on the ticks it skips, more of them
  the further an entity is from players. `ServerLevel` calls `checkDespawn` before
  `tickNonPassenger`, so despawn checks run every tick while `ticksLived` grows
  more slowly far away. Does Potato Tick, removed 2026-12-08, froze the age outright
  beyond 4 chunks, so a Pokemon under 30s old that a player walked past could never
  despawn; Immersive Optimization covers the same distant entities without that.
- **`savePokemonToWorld: true` (stock) keeps wild Pokemon through a chunk unload,
  so the pack sets it to `false` (2026-11-29).**
  `PokemonEntity.shouldBeSaved` returns true for an unowned, non-NPC Pokemon when
  that flag is on, or when `isPersistenceRequired` (name tag, a held item it can
  drop). With the flag off, only those and pasture-tethered Pokemon are saved.
  Owned ones are recalled anyway. So anything not despawned before its chunk
  stops ticking (fast travel, the frozen young ones above) is written to disk and
  comes back when you return.

Note `despawnerFarDistance`
should stay clear of `maximumSpawningZoneDistanceFromPlayer` (64): set equal, a
freshly spawned Pokemon becomes despawn-eligible 30s later without the player
moving, which is spawn/despawn churn that costs more than it saves.

**`BasicSpawner` copies `pokemonPerChunk` into its own field at construction**, and
`PlayerSpawner` is built when a player joins, so a mid-session config change does
not reach existing spawners. Restart to test.

**If tuning is retried, move one knob at a time.** The reverted pass changed seven
at once and there was no way to attribute the sparseness to any of them.

### Cobblemon rarity buckets

**Every spawn rolls a rarity bucket, then a species.** Read from the 1.8.4 jar
(2026-12-03). `SpawningSelector.select` loops up to `maximumSpawnsPerPass` times;
each time it takes a herd's guaranteed bucket or calls `Spawner.chooseBucket`, which
copies the bucket table, lets every influence's `affectBucketWeights` change the
copy, and picks by weight. `selectSpawnAction` then picks among that bucket's
entries whose conditions fit a candidate spot, by `weight` (after each influence's
`affectWeight`). **If nothing in the rolled bucket fits, the pass stops there.**
The world table is `worldBuckets` in the jar's
`data/cobblemon/spawning/best-spawner-config.json`, five tiers summing to 100:
common 94, uncommon 5, boss 0.3 (Alpha herds, 1142 entries), rare 0.5, ultra-rare
0.2. Poke Snacks, fishing and habitats have their own four-tier tables with
rare 4.125 and ultra-rare 1.375. The table is data, so a datapack can override it,
but only for every dimension at once.

**Legendaries come from the ATM x MSD datapack**, plus a few from MissingMon;
Cobblemon itself spawns none. They sit in the rare and ultra-rare buckets, tied to
biome tags (`#cobblemon:is_end`, `#cobblemon:nether/is_wasteland`, ...). In End
biomes every ultra-rare entry is a legendary-type species, and about 30% of the
rare weight is Ultra Beasts. In the Nether they are only about 4% of the
ultra-rare weight, because Cobblemon's own Nether ultra-rares outweigh them.
Species labels in the jar: `legendary` (71), `mythical` (23), `paradox` (20),
`ultra_beast` (11), `restricted` (27).

**Chunkbound: Enhanced 1.6.0 boosts both in the Nether and End** (`[cobblemon]` in
`config/chunkbound_enhanced-common.toml`): rare bucket x1.5, ultra-rare x2, and
legendary-type species x2 weight. It adds a builder to
`PlayerSpawnerFactory.influenceBuilders`, the public per-player hook, so the
influence is attached when a player logs in; the settings themselves are read on
every roll.

**Since Enhanced 1.18.0 the End gets far better odds than the Nether** (2026-12-13), to
make exploring it pay. `rarityDimensions` is now just the Nether, at the values above;
`endRarityDimensions` (the End) uses its own multipliers: uncommon x2, rare x8, ultra-rare
x6, boss x4 (Alpha herds, which the Nether boost leaves alone), and legendary-type
species x3. That puts about 5.8% of End rolls in the rare, ultra-rare or boss bucket,
against 1.4% in the Nether and 1% in the Overworld. Confirmed in game with a datapack
function running `spawnpokemonfrompool 8` 200 times in the End (with `pokemonPerChunk`
raised and spacing lowered for the test): 19 Ultra Beasts, legendaries, mythicals and
Alphas in 627 spawns, and none in 689 with every End multiplier set to 1. Their spawn
announcements reach `logs/latest.log` as `[CHAT]` lines, which is how to count them.
What those buckets hold in the End: rare is Beldum's line (herds too), nine Ultra
Beasts, Solosis herds, and Snowy Castform and Frigibax's line in vanilla and BoP End
biomes only; ultra-rare is all legendary-type (Hoopa at End Cities, Nihilego,
Eternatus, Giratina, Koraidon, Miraidon, Necrozma, Deoxys, Jirachi, Poipole); boss is
Alpha Unown, Metagross, Beheeyem, Malamar and Reuniclus herds, plus Sigilyph and
Gothitelle at End structures.

The pack adds nine more End spawns of its own (2026-12-14), in the same
`chunkbound_end_<species>.json` files: Dialga, Palkia and Rayquaza (ultra-rare, weight 2,
level 70), Cosmog (ultra-rare 2, 10-36), Solgaleo and Lunala (ultra-rare 1, 70), all
`min_perfect_ivs=3` like the datapack's legendaries, and Salamence's line (rare: Bagon 30,
Shelgon 9, Salamence 2.5), after Cobblemon's own Aether sky-island spawns. These are the
restricted and powerhouse species that fit a space-and-dragons End; Metagross, Hydreigon,
Dragapult and Baxcalibur already spawned there. `legendaryLabels` now also holds
`restricted` (every one is labelled `legendary` too, so it changes no weights) and
`powerhouse` (Cobblemon's ten pseudo-legendaries, finals only). **`/checkspawn` needs room
for the biggest Pokemon**: on uneven End ground Dialga, Rayquaza, Solgaleo, Giratina,
Eternatus and Necrozma were missing from its list, and on a cleared 31x31 platform every
one showed. It also can't run from a function, even a macro one: its bucket argument has
a `requires` predicate that fails for a non-player source when the line is parsed.

**End Pokemon need End ground in `#cobblemon:natural`** (2026-12-13). Almost every
spawn entry, End ones included, carries the `natural` preset, which requires the block
under the Pokemon to be in that tag. Cobblemon fills it from vanilla tags plus
`#c:end_stones`, so only end stone, Biomes O' Plenty's algal and null end stone and Unusual
End's warped end stone counted. Enderscape's veiled end stone, overgrowths, mirestone and
magnia, The Beyond's plated end stone and nacre, and Unusual End's gloopstone spawned
nothing, which left Enderscape's biomes and much of The Beyond's land empty. CBTweaks'
`data/cobblemon/tags/block/natural.json` adds `#the_beyond:end_floor_blocks`,
`#enderscape:rubblemite_spawnable_on`, `#unusualend:gloopstone_valid_placement` and a few
Unusual End and BoP ground blocks, all optional. It is a CBTweaks file rather than an
`add_to_tag` rule because that rule has never been tried with `#tag` entries. Confirmed in
game with `/execute if block ... #cobblemon:natural`. The End's common bucket (94% of
rolls) held only Unown as shipped (2000 weight across singles and herds); the Hisuian
Qwilfish and Overqwil entries for the End need a submerged shipwreck cove. The Beyond's
dimension file also names four `endercon:` biomes from a mod that is not installed. The pack adds 41 End species of its own (2026-12-13), one file each at
`CBTweaks/data/cobblemon/spawn_pool_world/chunkbound_end_<species>.json`, all
`#cobblemon:is_end` with the `natural` preset, levels 25-45 / 35-55 / 45-60 by stage:
13 common lines (Cleffa, Lunatone, Solrock, Bronzor, Chingling, Natu, Duskull, Gastly,
Shuppet, Swablu, Drifloon, Noibat, Munna; 6960 weight) and 8 uncommon lines (Deino, Dreepy,
Litwick, Honedge, Sableye, Misdreavus, Golett, Baltoy; 286 weight). Every other datapack puts
its spawn files in the `cobblemon` namespace, so these do too, with a prefix that replaces no
shipped file. `/checkspawn common` in the End listed them all, Unown herds at about 13%.

**Cobblemon has data-driven spawn rules** (`data/<ns>/spawn_rules/*.json`, loaded
into `CobblemonSpawnRules` and added to every player spawner's influences). Their
`weight` and `filter` components take Molang selectors on the spawn detail and the
spot, so a per-entry weight change by dimension could be a datapack. No component
touches the bucket table, which is why the bucket boost needed code. The jar ships
only a disabled example, `pikachu_bright.json`.

---

## Effects

**Read the category from bytecode, never the name.** Each effect class's
constructor passes a `MobEffectCategory`. Several mods mix all three in one
registry, and Kaleidoscope Cookery registers *everything* as BENEFICIAL because
its `BaseEffect(int)` constructor hardcodes it — including Hinder and Flatulence.

**Effect ids come from the ProbeJS dump**, which is the only complete list:
`.probe/@special/types/index.d.ts`, the `type MobEffect = ...` union. **171 here**
(was 152 when BENEFICIAL_EFFECTS.md was generated — regenerate it before trusting
that list).

Compiled results:
[BENEFICIAL_EFFECTS.md](chunkbound_info/BENEFICIAL_EFFECTS.md)
(also published to the repo wiki).

---

## Bountiful

**Bountiful is no longer installed** (2026-11-22). Its config, the Cobblemon
decree and pools in CBTweaks, and the decree's lang key are deleted. This
section is kept because the Cobblemon criteria crash below would come straight
back with it.

Bounties are **generated**, not authored. A *decree* is the category item a board
draws from; a *bounty* is what the generator produces from that decree's pools.
`initialCountPreference` and `fillerCountPreference` in `config/bountiful/bountiful.json`
are both **1-2**, so one bounty is at most two objectives against two rewards.
`BountyCreator` builds one side, takes the bounty's rarity from the highest-rarity
initial entry, then fills the other side to matching worth. So the two sides don't
need equal ceilings - their *worth ranges* just have to overlap, allowing up to two
entries each.

**Decrees merge by id, pools merge by filename.** `Decree.merged` does a set union
on `objectives` and `rewards` keyed by the filename, gated by `replace`. A file at
`bounty_decrees/<anything>/butcher.json` therefore *adds* pools to Bountiful's own
butcher decree rather than replacing it. Same for pools: Bountiful ships
`bounty_pools/farmersdelight/chef_rews.json` and `bounty_pools/supplementaries/chef_rews.json`,
two files feeding one pool named `chef_rews`. Use a fresh filename for a new decree
(ours is `cobblemon.json`), an existing one to extend.

`canSpawn`, `canReveal` and `canWanderBuy` all default to **true**, so a decree with
no `linkedProfessions` still reaches players.

**Objective display names come from `name`, not lang.** `getTranslation()` keys off
`contentToTranslationKey()` - the entry's *`content`* with `:` and `/` replaced by
`.` - so every objective sharing a trigger collapses onto one key. Eighteen
`cobblemon:catch_pokemon` objectives cannot have eighteen different lang strings;
they all render as "Catch_pokemon". `BountyTypeCriteria.textOnBounty` checks
`entry.getName()` first and only falls back to the translation, so set `name` per
entry. (CobbledBounties ships `bountiful.entry.<entryId>` keys that do nothing for
this reason.) Decree names *are* id-keyed, so `bountiful.decree.<id>.name` works -
that one belongs in CBResources, being a resource.

### Never use a Cobblemon trigger in a `criteria` objective

**This hard-crashes the game.** Bountiful's `criteria` objective builds
`{"trigger": content, "conditions": conditions}` and decodes it with vanilla's
`Criterion.CODEC`, so `content` must be a registered criterion trigger and
`conditions` is ordinary advancement-criterion JSON. To decide whether a firing
trigger matches an objective, `registerCriterionStuff` compares
`trigger.getClass()`. That is fine for vanilla, where each trigger has its own
class - but **all 19 of Cobblemon's triggers are instances of one class**,
`com.cobblemon.mod.common.advancement.criterion.SimpleCriterionTrigger`. So *any*
Cobblemon trigger firing gets matched against *any* Cobblemon criteria objective,
and the predicate is applied to a condition decoded for a different trigger.

Every Cobblemon condition class then casts its context unguarded:

| Objective's trigger | Condition class | Casts context to |
|---|---|---|
| `catch_pokemon` | `CaughtPokemonCriterion` | `CountablePokemonTypeContext` |
| `pokemon_defeated`, `catch_shiny_pokemon` | `CountableCriterion` | `CountableContext` |

Winning a battle fires `pokemon_defeated` with a plain `CountableContext`; held
against a `catch_pokemon` objective that cast fails, the exception escapes
`PokemonBattle.tick`, and Showdown is left mid-write - the visible crash is a Graal
`TypeError: Cannot read property 'write' of undefined`, which points at Cobblemon
and hides the real cause. Look for the `ClassCastException` earlier in the log.

Dropping only the catch objectives does **not** help: `CountableContext` is not a
supertype of `Pokemon`, `LevelUpContext`, `EvolvePokemonContext` and the rest, so a
`pokemon_defeated` objective crashes on a level-up or an evolution instead. Kambrik
guards this with `isSubclassOf` in `testAgainst`, but that is only on its `handlers`
list; Bountiful registers via `subscribe()` and takes the unguarded `subscribers`
path.

**Safe ways to express Cobblemon objectives**, all used in `cobblemon_objs.json`:

- `"type": "entity"` with `"content": "cobblemon:pokemon"` - Bountiful's own kill
  hook, never touches the criteria system. No species detail.
- `"type": "criteria"` on **`minecraft:player_killed_entity`** - vanilla
  `KilledTrigger` is a different class, so Cobblemon triggers cannot class-match it.
  Filter species with an NBT predicate on the entity:
  `{"entity": {"type": "cobblemon:pokemon", "nbt": "{Pokemon:{Species:\"cobblemon:tauros\"}}"}}`.
  Species lives directly in the `Pokemon` compound; verify with
  `/data get entity @e[type=cobblemon:pokemon,limit=1,sort=nearest]`.
- `"type": "item"` / `"item_tag"` deliveries.

Note all of these track **killing** a Pokemon, never a battle defeat -
`PokemonEntity` does not override `die()`, so weapon kills go through vanilla kill
attribution while battle faints go through `recallWithAnimation()`/`remove()` and
fire nothing vanilla. Type-filtered *catching* is unreachable from Bountiful; that
is **Cobblemon Quests**' job, whose `CobblemonTask` has `pokemons`,
`pokemonTypes` and an `actions` list including `defeat` (battle) and `kill`
(entity death), driven off `CobblemonEvents.BATTLE_VICTORY` — but it is **not
installed**: 1.2.0 crashes on Cobblemon 1.8 and the reloaded fork will not load
(see "Check a fat jar for package overlap" below).

Cobblemon reference values, read from the jar rather than guessed: EXP candy yields
are XS 100, S 800, M 3000, L 10000, XL 30000 (`CandyItem.DEFAULT_*_CANDY_YIELD`),
and Rare Candy calls `getExperienceToNextLevel()` - one level, so 721 exp at lv15
but 7651 at lv50. Levels are cubic, so lv1->15 costs *less* than lv15->20; price
candy against a mid-level target, not a fresh one.

---

## Git & repo conventions

- `main` is the working branch. Commit and push only when asked.
- **Never commit `CLAUDE.md` on its own.** Its edits are almost always findings
  from a change being made anyway, so fold them into that change's commit —
  a separate docs commit per batch just clutters the history.
- `emi.json`, `minecraftinstance.json` and `options.txt` are **untracked** —
  each is rewritten every launch with per-user state. `minecraftinstance.json`
  was tracked until it was noticed that it carries the installing machine's
  `installPath`, `guid`, `playedCount` and `timePlayed`, so every pull rewrote
  one contributor's manifest with another's; it also blocked pulls outright
  whenever an incoming commit touched it. The cost is that a fresh clone is not
  auto-detected as a CurseForge instance — create one on NeoForge 21.1.248 and
  point it at the folder; `mods/` still supplies the jars.
- Per-mod runtime config that's pure per-machine/user noise (`config/attributefix/`,
  `xaero`, `sodium-options.json`, …) is gitignored and untracked on purpose.
  Config holding actual gameplay/balance data we edit
  (`config/biomeswevegone/`, `config/cobblemon/`,
  `config/regions_unexplored/`) is tracked — don't add it back to `.gitignore`.
- **A removed mod's items in `c:hidden_from_recipe_viewers` break the whole tag.**
  CBTweaks' copy lists plain item ids, which are required entries. One id with
  no registered item fails the tag, and every item it hides shows up again in
  JEI. Artifacts' `aqua_dashers` and `strider_shoes` had to come out with the jar
  (2026-11-28). When a mod goes, grep this tag for its namespace.
- **BWG's `config/biomeswevegone/world_generation.json` produces empty diffs.**
  It is tracked because it carries four biome on/off toggles
  (`allium_shrubland`, `eroded_borealis`, `pumpkin_valley`, `shattered_glacier`)
  and three region weights, so it has to reach a clone. BWG rewrites it with a
  different key order whenever the mod list changes, which surfaces as a diff
  with no value changes; commit the reorder rather than reaching for
  `.gitignore`.
- **Any config file an edit needs to touch gets un-gitignored, every time.**
  If a task requires changing a value inside a currently-ignored `config/...`
  path, remove that path from `.gitignore` as part of the same change — don't
  make a gameplay-relevant edit to a file git can't see.
- **`.gitignore` is whitelist-style**: everything under `/` is ignored unless
  explicitly `!`-listed. New root files need an entry or they silently never
  reach a clone.

**Adding a mod: triage its generated config before doing anything else.** Every
new mod drops files into `config/` on first launch. Decide each one:

- **Contains toggles** — settings a pack author would plausibly tune (rates,
  feature switches, balance numbers, mod-preference lists): **track it.**
- **Pure regenerated runtime state** — no authored values, just whatever the
  mod recomputes each launch: **gitignore it**, in the "mods rewrite on every
  launch" block, alphabetically.

Being rewritten every launch is *not* the test on its own — nearly all of them
are, which is what the CRLF churn is about. The test is whether a human would
ever want a value in there to reach a clone.

**One carve-out, from `flywheel-client.toml`:** a file that has toggles but also
embeds a *machine-derived* value gets gitignored anyway, because it produces a
diff on every machine no matter what. Flywheel's is
`defineInRange("workerThreads", -1, -1, Runtime.getRuntime().availableProcessors())`,
so NeoForge writes `# Range: -1 ~ <this host's CPU count>` into the file and it
churned 16 -> 32 -> 16 -> 32 -> 6 across four commits without ever carrying a
real edit. Static bounds like `# Range: -1 ~ 100` are fine — the disqualifier is
specifically a bound computed from the host. Confirm by reading the mod's
`ModConfigSpec` builder in the jar, not by eyeballing the comment.

Check line endings at the same time: if the new config is CRLF on disk, its
path pattern needs an `eol=crlf` rule in `.gitattributes` (see below).

**Check a fat jar for package overlap before committing it.** A mod that shades
its dependencies can ship a library another mod already ships, and two JPMS
modules exporting the same package is a *split package* — the JVM refuses to
build the module layer and the game dies in `BootstrapLauncher` before a single
mod initialises:

```
java.lang.module.ResolutionException: Modules cobblemon and cobblemon_quests
export package org.bson.assertions to module fabric_loot_api_v3
```

**No crash report is written**, because nothing has started yet. The only symptom
is `logs/latest.log` ending right after the mod list at a fraction of its usual
size — 82 KB against the normal ~470 KB here. Diff the size against a working log
before hunting elsewhere.

Seen with `cobblemon_quests-reloaded` 1.3.6, a 2.5 MB jar carrying 398
`org/bson/**` classes; Cobblemon ships 403 of its own including the same
`org/bson/assertions/Assertions`. The 65 KB 1.2.0 build bundles none, which is why
that one boots. **A jar that is suddenly far larger than the build it replaces is
the tell** — check what it shades before trusting it:

```bash
python - <<'EOF'
import zipfile, glob, os, collections
owners = collections.defaultdict(list)
for j in glob.glob("mods/*.jar"):
    for n in zipfile.ZipFile(j).namelist():
        if n.endswith(".class") and "/" in n:
            owners[n.rsplit("/", 1)[0]].append(os.path.basename(j))
for pkg, js in owners.items():
    if len(set(js)) > 1 and not pkg.startswith(("net/minecraft", "assets", "data")):
        print(pkg, sorted(set(js)))
EOF
```

This is not fixable from the pack side — the overlap is inside a distributed jar,
so it needs a slim build from the mod or the older version.

**But the older version does not survive Cobblemon 1.8.** Cobblemon 1.8 renamed
the `PokedexEntryProgress` constants — `ENCOUNTERED` → `SEEN`, `CAUGHT` → `OWNED`
(the 1.8.1 enum is `UNREGISTERED, SEEN, OWNED`). Cobblemon Quests 1.2.0 was built
against 1.7 and reads `CAUGHT` as the first instruction of its
`POKEDEX_DATA_CHANGED` handler, so **every** Pokédex gain — first sighting, first
catch of a species or form, evolution, trade, fossil, starter — throws
`NoSuchFieldError: ... PokedexEntryProgress CAUGHT` and crashes the game as a
"Ticking entity" (the ball entity mid-catch, for a capture). Its dependency range
is the open-ended `[1.7.0,)`, so the loader raises nothing and the pack boots and
plays normally until the first new Pokédex entry. When bumping Cobblemon, check
every addon's references into its API — a dependency range is not a
compatibility claim.

**So Cobblemon Quests is removed**, jar and `config/cobblemon_quests/` both. Nothing
used it: the only FTB Quests chapter, `starting_out`, has plain `item` and `xp`
tasks. Reinstalling needs a build compiled against Cobblemon 1.8 *and* free of the
shaded `org/bson` above — check both before it goes back in.

### Line endings

**`.gitattributes` patterns match case-insensitively on Windows.** The LFS rule
was `mods/Cobblemon*.jar`, which quietly swept in `cobblemon_quests-*.jar` as
well — `git check-attr filter -- <file>` is what shows it. Only
`Cobblemon-neoforge-*.jar` genuinely needs LFS (123 MB, over GitHub's 100 MB hard
limit); the rule is now `mods/Cobblemon-*.jar`, which still covers
`cobblemon-battle-extras` but no longer the underscore-named Quests jar. After
narrowing a filter rule, `git add --renormalize <file>` restores the affected
file as a real blob — otherwise it stays an LFS pointer in the index.

Every blob in the repo is **LF**. `.gitattributes` is `* text=auto eol=lf`, with
`eol=crlf` overrides for the paths whose writers emit Windows endings — all
`config/**/*.toml` (NeoForge's config writer), all `*.snbt` (FTB), plus
`xaerohud.txt`, `badoptimizations.txt` and `defaultoptions/options.txt`. `eol`
only affects the working directory; `text=auto` still normalizes to LF on commit.

**Not every `.toml` comes from NeoForge's writer.** More Culling writes its own
`config/moreculling.toml` with LF endings, so the blanket CRLF rule would check
it out wrong and it would show as modified on every launch. It has an `eol=lf`
exception *below* the toml rule, since later `.gitattributes` lines win. So do
Subtle Effects' five files under `config/subtle_effects/`, which go through
fzzy_config's writer. Chloride, Water Config (`waterconfig.toml`) and Mods Optimizer's
`config.toml` are LF as well, and have the same kind of exception. Check a new mod's files before assuming they are CRLF.

**Count the bytes with Python, not with the Git Bash tools.** In this shell
`file` reported the CRLF `jei-client.ini` as plain LF, `grep -c $'\r$'` returned
counts above the line count on pure-LF files, and `sed -i` silently rewrote a
CRLF file as LF, which would then have churned as soon as JEI saved it.
`open(f, "rb").read().count(b"\r\n")` is the reliable test. After editing a
CRLF file with `sed`, convert it back.

The point is to make checkout write exactly what the mods write. When it doesn't,
files show as **modified with a completely empty `git diff`**: git records the
on-disk size at checkout, the mod rewrites the file with different endings, the
size shifts by one byte per line, and `ie_modified()` returns "changed" on the
size mismatch *without hashing* — while `diff` applies the CRLF filter and finds
nothing. `git update-index --refresh` will not clear it.

Diagnose by comparing the recorded size to the real one — the delta equals the
line count exactly:

```bash
git ls-files --debug config/terrablender.toml | grep size   # index
wc -c < config/terrablender.toml                            # disk
```

`git add` on the affected files clears it (content is identical, so nothing
stages — it just refreshes the stat cache). The durable fix is the `eol=crlf`
rule, which is what keeps a fresh clone from hitting it once.

**Non-JSON files in a datapack are harmless.** Verified two ways: the shipped
`MSD item pack` zip contains `readme.txt` and `chud.jpeg` at its root and loads
fine, and this pack launched cleanly with markdown files in the CBTweaks root.
Minecraft only reads `pack.mcmeta`, `pack.png` and `data/`; loaders filter to
`.json` anyway — mods even ship `.js` and `.zs` files inside `data/`.

**Never keep two copies of the same datapack file.** `kubejs/data/` and
CBTweaks both had `kaleidoscope_cookery/loot_table/chest/village_chest.json`;
whichever loaded last silently won, and they had drifted apart. All datapack
content now lives in CBTweaks.

**Removing a mod strands its CBTweaks overrides.** Dungeons Delight was pulled
but 13 files stayed under `data/dungeonsdelight/`, and its five
`recipe/monster_cooking/*.json` then errored on every reload with
`Unknown registry key ... recipe_serializer: dungeonsdelight:monster_cooking` —
the serializer left with the jar. Sweep `data/<modid>/` and any
`chunkbound/recipe/compat/**/<modid>/` when a mod goes.

**Delete its config files too.** `config/` should hold nothing but files a
currently-installed mod reads. A departed mod's leftovers are dead weight that
later reads as real setup — `config/emi_loot_config.toml` sat here long after
EMI Loot was gone and was mistaken for the source of the loot tabs, which
actually come from AdvancedLootInfo. Remove the config alongside the jar, in the
same commit, and drop its `.gitignore` entry if it had one. Look wider than
`config/<modid>.*`: mods also write `config/<modid>/` directories,
`<modid>-client.toml` / `-common.toml` / `-server.toml` triples, and files under
another mod's namespace, so list what the jar actually created rather than
guessing from the id.

**A startup crash report names the last mod to trip, not the one that broke.**
When any mod fails to construct, NeoForge logs `Failed to wait for future Mod
Construction`, stops loading configs and refuses every later event ("Cowardly
refusing to send event ... to a broken mod state"). The first mod whose client
tick reads a config then throws `Cannot get config value before config is
loaded` — and *that* is what the crash report shows. Seen with Hourglass blamed
for a Tim Core failure. Grep the log for `Failed to create mod instance` before
reading the crash report's stack.

The same Hourglass crash also follows a registry failure. Look for `Failed to
wait for future Registry initialization` and the `encountered an error while
dispatching the ...RegisterEvent` list under it. Only the first entry matters:
once one mod's item registration throws, later mods' items are never bound, and
they fail with `Trying to access unbound value`. Copper Age Backport 0.1.4 threw
`Adding duplicate key 'ResourceKey[minecraft:armor_material / minecraft:copper]'`
because its `CopperArmorMaterial.COPPER` supplier registered the material on
every read, once per armor piece. BWG, GlitchCore and Create: Numismatics were
listed after it, all knock-ons. Fixed upstream in 0.1.5; the pack runs
0.1.5.1-pre.

**Entity Model Features 3.3.13 breaks startup here; stay on 3.3.12.** Its
`rendering.MixinPlayerEntityRenderer` injects into `PlayerRenderer.renderHand`
with a sugar `@Local ModelPart`. In this pack that method has two `ModelPart`
locals, so the injection fails with `InvalidImplicitDiscriminatorException: Found
2 candidate variables but exactly 1 is required`. The resulting
`MixinTransformerError` takes Puzzles Lib down while it loads, and with it Pick Up
Notifier, Fast Item Frames, Pixelshot and Overflowing Bars. The crash report then
blames Hourglass, as described above. EMF 3.3.12 with ETF 7.2.7 is the last
working pair (2026-11-29). Check the log for this mixin before taking another EMF
update.

**JEI Rewired is removed and JEI is on 19.76.1** (2026-12-07). JEI Rewired 1.3.4
(a JEI speed-up that mixes into about 30 JEI internal classes) declared
`jei [19.70.0.469,19.71)` for 1.21.1, so JEI 19.76.1 failed mod loading
(2026-12-05) and JEI was held at 19.70 until Rewired went. Reinstalling it needs a
build whose `neoforge.mods.toml` range covers the current JEI. JEI Optimizer is
built per JEI version (`1.2.3-19.76`), so bump it together with JEI.
Chunkbound: Enhanced's `IngredientSorterComparatorsMixin` also hooks JEI
internals, so check it in the log after any JEI bump.

**Just Enough Threads runs JEI plugins off the main thread.** Its `asyncStartup`
calls each plugin on a `justenoughthreads-start` thread. Architect's Palette's
plugin calls `removeIngredientsAtRuntime`, which JEI asserts runs on the main
thread, so it threw partway through `registerRecipes`. Everything it registered
after that call was missing from JEI. `mainThreadPlugins` in
`config/justenoughthreads-client.toml` now lists `architects_palette` (2026-12-07).
When the log shows `A JEI API method is being called by another mod from the wrong
thread` from `justenoughthreads-start`, add that plugin's mod id there.
`config/jeioptimizations.properties` belonged to JEI Optimizations, which is no
longer installed (the log lists it as `MISSING`). It was deleted.

**Toast Control is removed** (2026-12-13). Chloride 2.0.3 declares it `incompatible`,
so the game stopped in the pre-loading phase. Placebo stays: Fast Furnace, Fast Suite and
Fast Workbench need it.

**Cubes Without Borders is removed** (2026-12-05). Chloride 2.0.1 declares it
`incompatible`, because both replace Sodium's fullscreen option, and Chloride's
option replaces it.

**Horseman is removed** (2026-12-08), because Icy's Better Horses overlapped it
almost everywhere (checked against Horseman 1.5.15 and Icy's 2.1.8). Neither named
the other, and both loaded without a mixin error, since every shared hook was an
`@Inject`, `@ModifyReturnValue` or `@WrapOperation` and neither used `@Overwrite`.
But Icy's does most of what Horseman did, each through its own mixin on the same
method: free camera when mounted, turning the horse instead of the rider,
dismounting where the rider looks, no rearing, a lowered head, see-through horses,
leaf passthrough, powder snow, the moved-wrongly fix, creative taming, a mounted
HUD in place of the food bar, and a whistle in place of the copper horn. Where both
injected at `HEAD` of the same method and cancelled (`getDismountLocationForPassenger`,
`getRiddenRotation`, `mobInteract`, `quickMoveStack`), whichever mixin ran first
won. The riskiest pair was the horse inventory: Horseman's lead slot inserted a
slot in `HorseInventoryMenu`'s constructor, while Icy's rebuilds the menu with its
own gear, banner and chest slot indices. What went with Horseman and Icy's lacks:
hitching to fences, horses in boats, shears taking off a chest, faster mounted
block breaking, swimming while ridden and the mounted camera-lag fix. Before
adding another horse mod, compare its mixin targets with Icy's.

**Tim Core can fail to construct at random.** Its `AbstractMod` constructor
subscribes to `CobblemonEvents.HABITAT_SPAWN_ACTIVATED`, and three mods here run
that constructor — Tim Core, Capture XP and Spawn Notification — in parallel on
the mod-loading workers. Cobblemon's `PrioritizedList` is a plain `ArrayList`, so
two concurrent `subscribe` calls can corrupt it:
`ArrayIndexOutOfBoundsException: Index 1 out of bounds for length 0` inside
`ArrayList.add`, which is impossible single-threaded. First seen 2026-09-23, in
none of the 96 earlier launch logs. Relaunching clears it; the fix is upstream
(subscribe during setup, not construction).

**Diff error counts against an older log before blaming an update.** Several
errors that looked like fresh regressions after a mod bump were present at the
same per-reload count weeks earlier. Normalise for reload count — one launch can
reload resources three or four times, multiplying every message:

```bash
zcat logs/2026-08-10-6.log.gz | grep -c "same id:"   # baseline
grep -c "same id:" logs/latest.log                    # now
```

---

## Useful investigation commands

**`unzip`'s `*` does not cross a `/`, so `data/*` matches nothing at all.** A
sweep written as `unzip -p "$j" 'data/*'` greps an empty stream and reports every
jar clean; `data/*/recipe/*.json` silently sees only the recipes one level deep,
missing every `smelting/…` and `cutting/…` file. Both shapes were used here and
both produced confident, wrong "no other jar does this" answers. Use `data/**`,
and sanity-check a new pattern against a jar you know contains a hit:

```bash
unzip -p mods/<known>.jar 'data/**' | wc -c   # 0 means the pattern is wrong,
                                              # not that the jar is empty
```

```bash
# what actually defines / contributes to a tag (include NeoForge!)
for j in mods/*.jar; do unzip -p "$j" "data/c/tags/item/foods/onion.json" 2>/dev/null \
  && echo "  ^ $j"; done
unzip -p .probe/source_jars/neoforge-*-sources.jar "data/c/tags/item/foods/onion.json"

# an effect / recipe / food class's real behaviour.
# javap is NOT on PATH in the bash tool - use the JDK's copy:
JAVAP="/c/Program Files/Java/jdk-21/bin/javap.exe"
"$JAVAP" -p -c -constants -cp mods/<mod>.jar <fully.qualified.Class>

# static field values (food tables, effect categories) live in <clinit>
"$JAVAP" -p -c -constants -cp mods/<mod>.jar <Class> | sed -n '/static {}/,$p'

# which lambda backs an inline registration: read BootstrapMethods
"$JAVAP" -v -p -cp mods/<mod>.jar <Class>   # then match InvokeDynamic #N

# mod jars are readable by name; the vanilla client jar is obfuscated,
# so javap on net.minecraft.* fails - use known values or the sources jar

# the GitHub CLI is installed but NOT on PATH
GH="/c/Program Files/GitHub CLI/gh.exe"; "$GH" issue list

# vanilla reference data (loot tables, tags) - authoritative for 1.21.1
unzip -p "$MC_INSTALL/versions/1.21.1/1.21.1.jar" data/minecraft/loot_table/entities/drowned.json

# group launch errors by cause instead of reading 600 lines
grep "Parsing error loading recipe" logs/latest.log \
  | sed -E 's/.*JsonParseException: //' | sort | uniq -c | sort -rn
```
