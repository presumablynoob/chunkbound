// Incantationem 2.0.3's Bane of the Swine never worked: its enchantment file
// checks the entity tag incantationem:sensitive_to_bane_of_swine for both the
// extra damage and the slowness, but the mod ships the tag as
// incantationem:sensitive_to_bane_of_the_swine (pig, piglin, piglin brute,
// hoglin). A tag nothing defines is empty, so the enchantment did nothing.
// This fills the name the enchantment asks for with the tag the mod ships.
// Delete it once Incantationem fixes the name.
ServerEvents.tags('entity_type', event => {
  event.add('incantationem:sensitive_to_bane_of_swine', '#incantationem:sensitive_to_bane_of_the_swine')
})
