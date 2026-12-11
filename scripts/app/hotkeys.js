function barIsActive() {
  const hud = ui.ARGON;
  return !!(hud?.isFantasy && hud.rendered && hud._actor && hud.components?.custom && !hud.components.custom.hotbarMode);
}

export function interceptHotbarKeys() {
  for (const number of [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]) {
    const action = game.keybindings.actions.get(`core.executeMacro${number}`);
    if (!action || action.onDown.argon) continue;
    const original = action.onDown;
    action.onDown = (context) => {
      if (!barIsActive()) return original(context);
      ui.ARGON.components.custom.activateSlot(number ? number - 1 : 9);
      return true;
    };
    action.onDown.argon = true;
  }
  game.keybindings.initialize();
  Hooks.on("clientSettingChanged", (key) => {
    if (key === "core.keybindings" && ui.ARGON?._actor) ui.ARGON.components?.custom?._relabel();
  });
}
