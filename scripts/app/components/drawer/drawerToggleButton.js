import { DrawerButton } from "./drawerButton.js";
import { PARTIALS_PATH } from "../../CoreHud.js";

export class DrawerToggleButton extends DrawerButton {
  constructor({ label, icon, isActive, getLevel, onToggle }) {
    super([]);
    this._label = label;
    this._icon = icon;
    this._isActive = isActive;
    this._getLevel = getLevel;
    this._onToggle = onToggle;
  }

  get classes() {
    return ["ability", "drawer-toggle"];
  }

  get template() {
    return `${PARTIALS_PATH}DrawerButton.hbs`;
  }

  get interceptDialogs() {
    return false;
  }

  get label() {
    return this._label;
  }

  get icon() {
    return this._icon;
  }

  get level() {
    return this._getLevel?.() ?? null;
  }

  get active() {
    const level = this.level;
    if (level) return level.value > 0;
    return !!this._isActive?.();
  }

  async toggle(event, delta) {
    await this._onToggle?.(event, delta);
  }

  async getData() {
    const label = foundry.utils.escapeHTML(this.label);
    const icon = this.icon ? `<img src="${foundry.utils.escapeHTML(this.icon)}">` : "";
    const level = this.level;
    const badge = level?.value > 0 ? `<span class="drawer-toggle-level">${level.value}</span>` : "";
    this._buttons = [
      { label: `${icon}${label}` },
      { label: `${badge}<i class="${this.active ? "fas fa-square-check" : "far fa-square"}"></i>` },
    ];
    return super.getData();
  }

  async activateListeners(html) {
    await super.activateListeners(html);
    this.element.classList.toggle("active", this.active);
    this.element.onclick = (event) => this.toggle(event, 1);
    this.element.oncontextmenu = (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.toggle(event, -1);
    };
  }
}
