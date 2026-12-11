export async function rollInitiative(actor, token) {
  const prompt = !game.combat ? "NoCombat" : token?.combatant?.initiative != null ? "Reroll" : null;
  if (prompt) {
    const confirmed = await foundry.applications.api.DialogV2.confirm({
      window: { title: game.i18n.localize(`enhancedcombathud.confirm${prompt}InitiativeTitle`) },
      content: game.i18n.localize(`enhancedcombathud.confirm${prompt}InitiativeContent`),
      defaultYes: false,
    });
    if (!confirmed) return;
  }
  return actor.rollInitiative({ rerollInitiative: true, createCombatants: true });
}

export function needsInitiative(actor, token) {
  const combat = game.combat;
  if (!combat || !actor) return false;
  const combatant = token?.combatant ?? combat.getCombatantsByActor(actor)[0];
  return !combat.started || combatant?.initiative == null;
}
