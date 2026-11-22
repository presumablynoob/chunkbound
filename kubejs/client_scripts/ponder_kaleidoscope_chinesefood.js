//Ponder scenes for the items Kaleidoscope Chinese Food makes in its pickling jar.
//They were written while the pack ran EMI, which never showed the mod's JEI-only
//pickling jar category. JEI shows it now, and the scenes stay as a how-to. Each
//one is a copy of the mod's own pickling jar scene
//(compat/ponder/scenes/PickleJarScenes), with that item's ingredients and text
//swapped in. It reuses the mod's structure and the same timings.

const PICKLE_JAR_STRUCTURE = "kaleidoscope_chinesefood:pickle_jar/introduction";
const PICKLE_JAR_BLOCK = "kaleidoscope_chinesefood:pickle_jar";

const PICKLED_ITEMS = [
    {
        //pickle_jar/salted_egg: #c:salt, #c:eggs, #c:salt
        result: "kaleidoscope_chinesefood:salted_egg",
        name: "Salted Duck Egg",
        ingredients: ["kaleidoscope_chinesefood:salt", "minecraft:egg", "kaleidoscope_chinesefood:salt"],
        addText: "Add two Salt and an Egg"
    },
    {
        //pickle_jar/century_egg: #c:eggs, minecraft:charcoal, #c:salt
        result: "kaleidoscope_chinesefood:century_egg",
        name: "Century Egg",
        ingredients: ["minecraft:egg", "minecraft:charcoal", "kaleidoscope_chinesefood:salt"],
        addText: "Add an Egg, Charcoal and Salt"
    },
    {
        //pickle_jar/chinese_sauerkraut: #c:salt, lettuce, #c:salt. KC lettuce is
        //retired here, so reliable_recipes/kaleidoscope_chinesefood.json swaps it
        //for #c:foods/cabbage.
        result: "kaleidoscope_chinesefood:chinese_sauerkraut",
        name: "Pickled Vegetables",
        ingredients: ["kaleidoscope_chinesefood:salt", "farmersdelight:cabbage", "kaleidoscope_chinesefood:salt"],
        addText: "Add two Salt and a Cabbage"
    }
];

//The block has open, fermenting, done and waterlogged. modifyBlock with a state
//string sets the whole state, so every property is listed.
function jarState(open, fermenting, done) {
    return `${PICKLE_JAR_BLOCK}[open=${open},fermenting=${fermenting},done=${done},waterlogged=false]`;
}

Ponder.registry((event) => {
    const PickleJarBlockEntity = Java.loadClass("com.bmt.kaleidoscope_chinesefood.block.entity.PickleJarBlockEntity");

    PICKLED_ITEMS.forEach((entry) => {
        event.create(entry.result).scene("pickling", `Pickling: ${entry.name}`, PICKLE_JAR_STRUCTURE, (scene, util) => {
            const jar = util.grid.at(2, 1, 2);
            const jarSection = util.select.position(jar);
            const side = util.vector.blockSurface(jar, "west");
            const top = util.vector.blockSurface(jar, "up");

            function setSlot(slot, id) {
                scene.world.modifyBlockEntity(jar, PickleJarBlockEntity, (be) => {
                    be.inventory.setStackInSlot(slot, id ? Item.of(id) : Item.empty);
                });
            }

            scene.configureBasePlate(0, 0, 5);
            scene.showBasePlate();
            scene.idle(20);
            scene.world.showSection(jarSection, "down");
            scene.idle(30);

            //Open the lid
            scene.text(60, "Sneak and right-click to open the lid", side).placeNearTarget();
            scene.showControls(35, top, "down").rightClick().whileSneaking();
            scene.idle(7);
            scene.world.modifyBlock(jar, jarState(true, false, false), false);
            scene.idle(55);
            scene.addKeyframe();
            scene.idle(20);

            //Add the ingredients, one per slot
            scene.text(80, entry.addText, side).placeNearTarget();
            entry.ingredients.forEach((id, slot) => {
                scene.showControls(35, top, "down").rightClick().withItem(id);
                scene.idle(7);
                setSlot(slot, id);
                scene.idle(slot < entry.ingredients.length - 1 ? 35 : 30);
            });
            scene.addKeyframe();
            scene.idle(20);

            //Close the lid and start fermenting
            scene.text(60, "Sneak and right-click to close the lid and start fermenting", side).placeNearTarget();
            scene.showControls(35, top, "down").rightClick().whileSneaking();
            scene.idle(7);
            scene.world.modifyBlock(jar, jarState(false, true, false), false);
            scene.world.modifyBlockEntity(jar, PickleJarBlockEntity, (be) => {
                be.setMaxProgress(36);
                be.setProgress(0);
            });
            scene.idle(55);
            scene.addKeyframe();
            scene.idle(20);

            //Wait, with the progress bar filling
            scene.text(60, "Wait for it to finish...").placeNearTarget();
            scene.showControls(55, util.vector.blockSurface(util.grid.at(2, 3, 2), "up"), "down")
                .withItem("minecraft:clock");
            [9, 18, 27, 36].forEach((progress) => {
                scene.world.modifyBlockEntity(jar, PickleJarBlockEntity, (be) => be.setProgress(progress));
                scene.idle(6);
            });
            scene.idle(30);

            //Done: the lid pops open with the result inside
            scene.world.modifyBlock(jar, jarState(true, false, true), false);
            scene.world.modifyBlockEntity(jar, PickleJarBlockEntity, (be) => {
                be.setProgress(0);
                be.inventory.setStackInSlot(0, Item.of(entry.result));
                be.inventory.setStackInSlot(1, Item.empty);
                be.inventory.setStackInSlot(2, Item.empty);
            });
            scene.text(60, `Open the lid to take out the ${entry.name}`, side)
                .placeNearTarget()
                .colored(PonderPalette.OUTPUT);
            scene.showControls(35, top, "down").rightClick();
            scene.idle(60);
            setSlot(0, null);
            scene.showControls(35, top, "down").withItem(entry.result);
            scene.idle(50);
            scene.world.hideSection(jarSection, "down");
            scene.idle(20);
        });
    });
});
