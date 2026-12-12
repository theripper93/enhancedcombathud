import {ActionPanel} from "../components/main/actionPanel.js";
import {ActionButton} from "../components/main/buttons/actionButton.js";
import { needsInitiative, rollInitiative } from "../initiative.js";
import { setGlyph } from "../glyph.js";


export class PassTurnPanel extends ActionPanel {
  constructor(...args) {
    super(...args);
  }

  get label() {
    return "enhancedcombathud.hud.pass.name";
  }

  async _getButtons() {
    return [
      new PassTurnButton()
    ];
  }

  updateVisibility() {
    super.updateVisibility();
    this._buttons.forEach(button => button.setVisibility());
  }
}

class PassTurnButton extends ActionButton{

  get isTurn() {
    return !!game.combat?.started && game.combat.combatant?.actor === this.actor;
  }

  get needsInitiative() {
    return ui.ARGON.isFantasy && needsInitiative(this.actor, this.token);
  }

  get visible() {
    return ui.ARGON.isFantasy ? !!game.combat?.started || this.needsInitiative : this.isTurn;
  }

  setVisibility() {
    super.setVisibility();
    const initiative = this.needsInitiative;
    this.element.classList.toggle("ech-roll-initiative", initiative);
    if (ui.ARGON.isFantasy) this.element.dataset.tooltip = game.i18n.localize(initiative ? "COMBAT.InitiativeRoll" : this.label);
    this.element.classList.toggle("ech-waiting", ui.ARGON.isFantasy && !initiative && !this.isTurn);
    if (ui.ARGON.isFantasy) setGlyph(this.element, this.icon);
    const turn = this.isTurn && `${game.combat.id}.${game.combat.round}.${game.combat.turn}`;
    if (turn && PassTurnButton.pulse?.turn !== turn) PassTurnButton.pulse = { turn, element: this.element };
    this.element.classList.toggle("ech-turn-start", !!turn && PassTurnButton.pulse.element === this.element);
  }

  get colorScheme() {
    return 4;
  }

  get label() {
    return "enhancedcombathud.hud.endturn.name";
  }

  get icon() {
    return `modules/enhancedcombathud/icons/${this.needsInitiative ? "crossed-swords" : "duration"}.webp`;
  }

  async _onLeftClick(event) {
    if (this.needsInitiative) return rollInitiative(this.actor, this.token);
    if (this.isTurn) game.combat.nextTurn();
  }
}