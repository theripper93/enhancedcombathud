import { ArgonComponent } from "../component.js";
import { ItemButton } from "./buttons/itemButton.js";
import { MacroButton } from "./buttons/macroButton.js";
import { PassTurnPanel } from "../../prefab/passTurnPanel.js";
import { animateBar, freezeBar, unfreezeBar } from "../../barMotion.js";
import { startBarDrag } from "../../barDrag.js";

const MODULE = "enhancedcombathud";
const FLAG = "customSlots";
const HIDDEN_FLAG = "hiddenButtons";
const ORDER_FLAG = "buttonOrder";
const HOTBAR_FLAG = "barHotbarMode";
const SHEET_TYPES = ["Item", "Activity"];

let systemItemButton = null;

class CustomItemButton extends ItemButton {
  async _onLeftClick(event) {
    if (this.item.use) return this.item.use({ event });
    this.item.sheet?.render(true);
  }

  async _onRightClick(event) {
    this.item.sheet?.render(true);
  }

  async _renderInner() {
    await super._renderInner();
    this.element.dataset.tooltip = this.label;
  }
}

class CustomMacroButton extends MacroButton {
  async _onLeftClick(event) {
    this.macro.execute({}, { promptApproval: true });
  }

  async _onRightClick(event) {
    this.macro.sheet?.render(true);
  }

  async _renderInner() {
    await super._renderInner();
    this.element.dataset.tooltip = this.label;
  }
}

function findItemButtonClass(item) {
  let match = null;
  for (const button of ui.ARGON._itemButtons) {
    if (button instanceof CustomItemButton || button.constructor === ItemButton) continue;
    systemItemButton ??= button.constructor;
    if (!match && button.item === item) match = button.constructor;
  }
  return match ?? systemItemButton;
}

function keyLabel(index) {
  const binding = game.keybindings.get("core", `executeMacro${(index + 1) % 10}`)[0];
  if (!binding) return "";
  const keyboard = foundry.helpers.interaction.KeyboardManager;
  return [...(binding.modifiers ?? []), keyboard.getKeycodeDisplayString(binding.key)].join("+");
}

function barPanels() {
  return (ui.ARGON.components.main ?? []).filter((panel) => !(panel instanceof PassTurnPanel) && panel.element.parentElement?.classList.contains("action-hud"));
}

function panelButtons(panel) {
  return (panel._buttons ?? []).flatMap((button) => (button.button1 ? [button.button1, button.button2] : [button]));
}

function* walkButtons(button) {
  if (!button) return;
  yield button;
  yield* walkButtons(button.button1);
  yield* walkButtons(button.button2);
  for (const child of button.panel?._buttons ?? []) yield* walkButtons(child);
  for (const category of button.panel?._subPanels ?? []) for (const child of category._buttons ?? []) yield* walkButtons(child);
}

function classify(doc, item) {
  const panels = barPanels();
  for (const exact of [true, false]) {
    for (const panel of panels) {
      for (const root of panel._buttons ?? []) {
        for (const button of walkButtons(root)) {
          if (button._item === doc || button.item === doc || (!exact && button.item === item)) return panel;
        }
      }
    }
  }
  return null;
}

function itemKey(panel, item) {
  return `${panel.constructor.name}:${item.uuid.replace(ui.ARGON._actor.uuid, "")}`;
}

function buttonKey(panel, button) {
  if (button.isWeaponSet) return `${panel.constructor.name}:${button.isPrimary ? "primary" : "secondary"}`;
  if (button.item?.id) return itemKey(panel, button.item);
  return `${panel.constructor.name}:${button.id ?? button.label}`;
}

function hideKey(panel, button) {
  return button.isWeaponSet && button.item ? itemKey(panel, button.item) : buttonKey(panel, button);
}

function findOriginal(panel, doc) {
  return panelButtons(panel).find((button) => button._item === doc || button.item === doc);
}

function sortByOrder(elements) {
  const order = (element) => Number(getComputedStyle(element).order) || 0;
  return [...Map.groupBy(elements, (element) => element.parentElement.closest(".actions-container") ?? element.parentElement).values()].flatMap((group) => group.sort((a, b) => order(a) - order(b)));
}

function onHideIcon(event, element) {
  const rect = element.getBoundingClientRect();
  const scale = rect.width / element.offsetWidth;
  return event.clientX >= rect.right - 20 * scale && event.clientY <= rect.top + 18 * scale;
}

function pinWrapper(index, stale, orderKey) {
  const wrapper = document.createElement("div");
  wrapper.className = "ech-custom-slot ech-pin";
  wrapper.classList.toggle("stale", stale);
  wrapper.classList.toggle("empty", stale);
  wrapper.dataset.pin = index;
  if (orderKey) wrapper.dataset.orderKey = orderKey;
  wrapper.innerHTML = `<span class="ech-custom-key"></span><a class="ech-custom-remove"><i class="fa-solid fa-xmark"></i></a>`;
  return wrapper;
}

Hooks.on("renderActionPanelArgonComponent", (panel) => {
  const custom = ui.ARGON?.components?.custom;
  if (!custom?._layout || !ui.ARGON.components.main.includes(panel)) return;
  Promise.all(custom._decoratePanel(panel).map((button) => button.render()));
});

Hooks.on("argon-onSetChangeComplete", () => ui.ARGON?.components?.custom?.refreshPanels());

document.addEventListener("dragstart", (event) => ui.ARGON?.components?.custom?._onPinDragStart(event));
document.addEventListener("dragend", () => ui.ARGON?.components?.custom?._clearPinTarget());

Hooks.on("renderPortraitPanelArgonComponent", () => ui.ARGON?.components?.custom?._controls && ui.ARGON.components.custom.placeControls());

Hooks.on("renderHotbar", () => {
  const custom = ui.ARGON?.components?.custom;
  if (custom?._layout && custom.hotbarMode) custom.render();
});

export class CustomSlots extends ArgonComponent {
  constructor(...args) {
    super(...args);
    this._onBarMouseUp = this._onBarMouseUp.bind(this);
    this._onBarClick = this._onBarClick.bind(this);
    this._onDragStart = this._onDragStart.bind(this);
    this._onDragEnd = this._onDragEnd.bind(this);
  }

  get classes() {
    return ["ech-custom-slots"];
  }

  get editing() {
    return !!ui.ARGON._customEdit;
  }

  get hotbarMode() {
    return !!game.user.getFlag(MODULE, HOTBAR_FLAG);
  }

  get entries() {
    return (this.actor?.getFlag(MODULE, FLAG) ?? []).filter(Boolean);
  }

  get hiddenKeys() {
    return this.actor?.getFlag(MODULE, HIDDEN_FLAG) ?? [];
  }

  get buttonOrder() {
    return this.actor?.getFlag(MODULE, ORDER_FLAG) ?? {};
  }

  get bar() {
    return this.element.closest(".ech-bar");
  }

  _resolve(entry) {
    if (!entry?.ref) return null;
    if (entry.type === "Macro") {
      const macro = fromUuidSync(entry.ref, { strict: false });
      return macro ? { doc: macro } : null;
    }
    const [, , itemId, embeddedName, embeddedId] = entry.ref.split(".");
    const item = this.actor?.items.get(itemId);
    if (!item) return null;
    if (!embeddedName) return { doc: item, item };
    try {
      const doc = item.getEmbeddedDocument(embeddedName, embeddedId);
      return doc ? { doc, item } : null;
    } catch {
      return null;
    }
  }

  async getData() {
    const panels = new Map(barPanels().map((panel) => [panel.constructor.name, panel]));
    this._layout = this.entries.map((entry, index) => {
      const resolved = this._resolve(entry);
      const panel = !resolved || entry.panel === null ? null : panels.get(entry.panel) ?? (resolved.item ? classify(resolved.doc, resolved.item) : null);
      return { index, entry, resolved, panel };
    });
    const hotbar = this.hotbarMode;
    const page = ui.hotbar?.page ?? 1;
    this._hotbarMacros = hotbar ? game.user.getHotbarMacros(page) : [];
    return {
      editing: this.editing,
      hotbar,
      page,
      hotbarSlots: this._hotbarMacros.map(({ slot, macro }) => ({ slot, empty: !macro })),
    };
  }

  _fillPin(wrapper) {
    const pin = this._layout[Number(wrapper.dataset.pin)];
    wrapper.draggable = this.editing;
    if (!pin?.resolved) return null;
    const button = this._createButton(pin.resolved);
    wrapper.prepend(button.element);
    this._pinButtons.set(pin.index, button);
    return button;
  }

  _createButton({ doc, item }) {
    if (doc.documentName === "Macro") return new CustomMacroButton({ macro: doc, inActionPanel: true });
    const cls = findItemButtonClass(item);
    if (cls) {
      const button = new cls({ item: doc, inActionPanel: true });
      try {
        button.targets;
        button.ranges;
        button.quantity;
        button.label;
        button.icon;
        return button;
      } catch {
        button.unregisterHooks();
      }
    }
    return new CustomItemButton({ item: doc, inActionPanel: true });
  }

  _decoratePanel(panel) {
    this._pinButtons ??= new Map();
    panel.element.querySelectorAll(":scope > .ech-pin").forEach((element) => element.remove());
    const buttons = [];
    for (const pin of this._layout) {
      if (pin.panel !== panel) continue;
      const wrapper = pinWrapper(pin.index, false, `${panel.constructor.name}:pin:${pin.entry.ref}`);
      panel.element.append(wrapper);
      buttons.push(this._fillPin(wrapper));
    }
    this._applyHidden(panel, buttons.length > 0);
    return buttons.filter(Boolean);
  }

  _applyHidden(panel, hasPins) {
    const hidden = this.hiddenKeys;
    let shown = hasPins;
    for (const button of panelButtons(panel)) {
      const slotKey = buttonKey(panel, button);
      const ownKey = hideKey(panel, button);
      const itemHidden = hidden.includes(ownKey);
      const isHidden = itemHidden || hidden.includes(slotKey);
      button.element.classList.add("ech-hideable");
      button.element.classList.toggle("ech-user-hidden", isHidden);
      button.element.dataset.hideKey = itemHidden ? ownKey : slotKey;
      button.element.dataset.orderKey = slotKey;
      if (isHidden && !this.editing && button.panel?.visible) button.panel.toggle(false);
      if (!isHidden && button.visible !== false) shown = true;
    }
    panel.element.classList.toggle("ech-user-collapsed", !shown && !this.editing);
    if (hasPins) panel.element.classList.remove("hidden");
    panel.element.querySelector(":scope > .ech-edit-slot")?.remove();
    if (this.editing) {
      const slot = document.createElement("div");
      slot.className = "ech-custom-slot empty ech-edit-slot";
      panel.element.append(slot);
    }
    this._applyOrder(panel);
  }

  _orderables(panel) {
    return panel.element.querySelectorAll(":scope > .ech-pin, .ech-hideable");
  }

  _applyOrder(panel) {
    const keys = this.buttonOrder[panel.constructor.name] ?? [];
    for (const element of this._orderables(panel)) {
      const index = keys.indexOf(element.dataset.orderKey);
      element.style.order = index === -1 ? "" : index - keys.length;
      element.draggable = this.editing || element.classList.contains("feature-element");
    }
  }

  refreshPanels() {
    if (!this._layout) return;
    for (const panel of barPanels()) this._applyHidden(panel, this._layout.some((pin) => pin.panel === panel && pin.resolved));
  }

  async _renderInner() {
    await super._renderInner();
    this._pinButtons = new Map();
    const editing = this.editing;
    this.element.classList.toggle("editing", editing);
    ui.ARGON.element?.classList.toggle("ech-editing", editing);
    const buttons = [];
    const grid = this.element.querySelector(".ech-custom-grid");
    const add = grid.querySelector(".ech-custom-add");
    if (!this.hotbarMode) {
      for (const pin of this._layout) {
        if (pin.panel) continue;
        const wrapper = pinWrapper(pin.index, !pin.resolved);
        add.before(wrapper);
        buttons.push(this._fillPin(wrapper));
      }
    } else {
      grid.querySelectorAll("[data-hotbar-slot]").forEach((wrapper, index) => {
        const macro = this._hotbarMacros[index]?.macro;
        if (!macro) return;
        const button = new CustomMacroButton({ macro, inActionPanel: true });
        wrapper.prepend(button.element);
        buttons.push(button);
      });
    }
    this.element.classList.toggle("ech-custom-empty", !editing && !this.hotbarMode && !grid.querySelector(".ech-pin"));
    for (const panel of barPanels()) buttons.push(...this._decoratePanel(panel));
    await Promise.all(buttons.filter(Boolean).map((button) => button.render()));
    this._relabel();
  }

  _relabel() {
    if (!this._pinButtons) return;
    this._order = this.hotbarMode ? [] : [...this.element.querySelectorAll(".ech-pin")].filter((element) => this._pinButtons.has(Number(element.dataset.pin)));
    this._order.forEach((element, index) => (element.querySelector(".ech-custom-key").textContent = index < 10 ? keyLabel(index) : ""));
    this.element.querySelectorAll("[data-hotbar-slot] .ech-custom-key").forEach((element, index) => (element.textContent = keyLabel(index)));
  }

  async activateListeners(html) {
    html.querySelector(".ech-custom-edit").onclick = this._onToggleEdit.bind(this);
    html.querySelector(".ech-custom-hotbar").onclick = this._onToggleHotbar.bind(this);
    html.querySelectorAll("[data-page-delta]").forEach((element) => (element.onclick = () => ui.hotbar.cyclePage(Number(element.dataset.pageDelta))));
    const move = html.querySelector(".ech-custom-move");
    if (move) move.onpointerdown = startBarDrag;
    this._controls = [...html.querySelectorAll(".ech-custom-move, .ech-custom-hotbar, .ech-custom-edit")];
    this.placeControls();
    const bar = this.bar;
    if (!bar) return;
    bar.ondragover = this._onDragOver.bind(this);
    bar.ondragleave = this._onDragLeave.bind(this);
    bar.ondrop = this._onDrop.bind(this);
    bar.addEventListener("dragstart", this._onDragStart, true);
    bar.addEventListener("dragend", this._onDragEnd, true);
    bar.addEventListener("mouseup", this._onBarMouseUp, true);
    bar.addEventListener("click", this._onBarClick, true);
  }

  placeControls() {
    const hud = ui.ARGON.element;
    hud?.querySelectorAll(".ech-custom-controls").forEach((element) => element.remove());
    const host = hud?.querySelector(".ech-hero .player-buttons");
    if (!host) return;
    const group = document.createElement("span");
    group.className = "ech-custom-controls";
    group.append(...this._controls);
    host.append(group);
  }

  _onToggleEdit(event) {
    event.preventDefault();
    const editing = !this.editing;
    if (editing) freezeBar(ui.ARGON.element);
    ui.ARGON._customEdit = editing;
    animateBar(async () => {
      await this.render();
      if (!editing) unfreezeBar();
    });
  }

  async _onToggleHotbar(event) {
    event.preventDefault();
    await game.user.setFlag(MODULE, HOTBAR_FLAG, !this.hotbarMode);
    this.render();
  }

  _editTarget(event) {
    if (!this.editing) return null;
    return event.target.closest(".ech-pin, .ech-hideable");
  }

  _blockTarget(event) {
    const target = this._editTarget(event);
    if (!target || (target.classList.contains("ech-tray-button") && !onHideIcon(event, target))) return null;
    event.preventDefault();
    event.stopPropagation();
    return target;
  }

  _onBarClick(event) {
    this._blockTarget(event);
  }

  _onBarMouseUp(event) {
    const target = this._blockTarget(event);
    if (!target) return;
    if (target.classList.contains("ech-pin")) {
      if (event.button === 2 || event.target.closest(".ech-custom-remove")) this._removePin(Number(target.dataset.pin));
    } else if (event.button === 0 && onHideIcon(event, target)) this._toggleHidden(target.dataset.hideKey);
  }

  _onDragStart(event) {
    const target = this._editTarget(event);
    if (!target) return;
    event.stopPropagation();
    game.tooltip.deactivate();
    const data = target.dataset.orderKey ? { type: "ArgonReorder", key: target.dataset.orderKey } : { type: "ArgonCustomSlot", index: Number(target.dataset.pin) };
    event.dataTransfer.setData("text/plain", JSON.stringify(data));
    this._dragging = target;
    this._previewTarget = null;
  }

  _onPinDragStart(event) {
    if (!ui.ARGON.isFantasy || this.editing || !ui.ARGON.element?.contains(event.target)) return;
    const button = ui.ARGON.itemButtons.find((button) => button.element === event.target);
    const doc = button?._item ?? button?.item;
    if (!doc?.uuid?.startsWith(`${this.actor.uuid}.`) || this.entries.some((entry) => entry.ref === doc.uuid.slice(this.actor.uuid.length))) return;
    const panel = classify(doc, button.item);
    const ghost = document.createElement("div");
    ghost.className = "ech-custom-slot empty ech-pin-ghost";
    freezeBar(ui.ARGON.element, true);
    animateBar(() => {
      this.element.classList.toggle("ech-pin-target", !panel);
      (panel?.element ?? this.element.querySelector(".ech-custom-grid")).append(ghost);
    });
  }

  _clearPinTarget() {
    if (!ui.ARGON.element?.querySelector(".ech-pin-ghost")) return;
    animateBar(() => {
      ui.ARGON.element.querySelectorAll(".ech-pin-ghost").forEach((element) => element.remove());
      ui.ARGON.element.querySelectorAll(".ech-pin-target").forEach((element) => element.classList.remove("ech-pin-target"));
      unfreezeBar();
    });
  }

  _onDragEnd() {
    if (!this._dragging) return;
    this._dragging = null;
    for (const panel of barPanels()) this._applyOrder(panel);
    this.element.querySelectorAll(".ech-custom-grid > .ech-pin").forEach((element) => (element.style.order = ""));
  }

  _previewMove(target) {
    const dragging = this._dragging;
    const group = (element) => element.parentElement.closest(".actions-container") ?? element.parentElement;
    if (!target || target === dragging || group(target) !== group(dragging)) return;
    const items = sortByOrder([...group(dragging).querySelectorAll(".ech-pin, .ech-hideable")].filter((element) => group(element) === group(dragging)));
    const to = items.indexOf(target);
    items.splice(items.indexOf(dragging), 1);
    items.splice(to, 0, dragging);
    items.forEach((element, index) => (element.style.order = index - items.length));
  }

  _clearDropTarget() {
    this.bar?.querySelectorAll(".drop-target").forEach((element) => element.classList.remove("drop-target"));
  }

  _onDragOver(event) {
    event.preventDefault();
    if (this._dragging) {
      const target = event.target.closest(".ech-pin, .ech-hideable");
      if (target === this._previewTarget) return;
      this._previewTarget = target;
      return this._previewMove(target);
    }
    const slot = event.target.closest(this.editing ? ".ech-custom-slot, .ech-hideable" : ".ech-custom-slot");
    if (slot?.classList.contains("drop-target")) return;
    this._clearDropTarget();
    slot?.classList.add("drop-target");
  }

  _onDragLeave(event) {
    if (!this.bar?.contains(event.relatedTarget)) this._clearDropTarget();
  }

  async _onDrop(event) {
    this._clearDropTarget();
    const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
    if (!data?.type) return;
    event.preventDefault();
    event.stopPropagation();
    this._dragging = null;
    const slot = event.target.closest(".ech-custom-slot");
    if (data.type === "ArgonReorder") return this._reorder(data.key);
    if (data.type === "ArgonCustomSlot") return this._savePinOrder();
    const hotbarSlot = slot?.dataset.hotbarSlot;
    if (hotbarSlot) return this._dropOnHotbar(data, Number(hotbarSlot));
    const dropPanel = this.editing ? barPanels().find((panel) => panel.element.contains(event.target)) : null;
    const targetPanel = dropPanel ? dropPanel.constructor.name : this.editing && this.element.contains(event.target) ? null : undefined;
    const entry = await this._entryFromDropData(data, targetPanel);
    if (!entry) return ui.notifications.warn("enhancedcombathud.customSlots.invalidDrop", { localize: true });
    const entries = this.entries;
    if (entries.some((existing) => existing.ref === entry.ref)) return;
    const hidden = [...this.hiddenKeys];
    const panel = barPanels().find((panel) => panel.constructor.name === entry.panel);
    const original = panel && findOriginal(panel, this._resolve(entry).doc);
    const key = original && hideKey(panel, original);
    if (key && !hidden.includes(key)) {
      entry.autoHidden = key;
      hidden.push(key);
    }
    return this.actor.update({ [`flags.${MODULE}`]: { [FLAG]: [...entries, entry], [HIDDEN_FLAG]: hidden } });
  }

  _reorder(key) {
    const panelName = key.split(":")[0];
    const panel = barPanels().find((panel) => panel.constructor.name === panelName);
    if (!panel) return;
    const keys = sortByOrder([...this._orderables(panel)]).map((element) => element.dataset.orderKey);
    return this.actor.setFlag(MODULE, ORDER_FLAG, { [panelName]: keys });
  }

  async _dropOnHotbar(data, slot) {
    if (Hooks.call("hotbarDrop", ui.hotbar, data, slot) === false) return;
    if ((data.documentName ?? data.type) !== "Macro") return;
    const macro = await this._macroFromUuid(data.uuid);
    if (macro) return game.user.assignHotbarMacro(macro, slot);
  }

  async _macroFromUuid(uuid) {
    const macro = await fromUuid(uuid);
    return macro?.inCompendium ? Macro.implementation.create(game.macros.fromCompendium(macro)) : macro;
  }

  async _entryFromDropData(data, targetPanel) {
    if (!data?.uuid) return null;
    const documentName = data.type === "ArgonPin" ? data.documentName : data.type;
    if (documentName === "Macro") {
      const macro = await this._macroFromUuid(data.uuid);
      return macro ? { type: "Macro", ref: macro.uuid, panel: targetPanel ?? null } : null;
    }
    if (data.type !== "ArgonPin" && !SHEET_TYPES.includes(documentName)) return null;
    const prefix = `${this.actor.uuid}.Item.`;
    if (!data.uuid.startsWith(prefix)) return null;
    const entry = { type: documentName, ref: data.uuid.slice(this.actor.uuid.length) };
    const resolved = this._resolve(entry);
    if (!resolved) return null;
    entry.panel = targetPanel !== undefined ? targetPanel : classify(resolved.doc, resolved.item)?.constructor.name ?? null;
    return entry;
  }

  _removePin(index) {
    const entries = this.entries;
    const [removed] = entries.splice(index, 1);
    const restore = removed?.autoHidden && !entries.some((entry) => entry.autoHidden === removed.autoHidden);
    const hidden = this.hiddenKeys.filter((key) => !restore || key !== removed.autoHidden);
    const update = { [FLAG]: entries, [HIDDEN_FLAG]: hidden };
    const orderKey = `${removed?.panel}:pin:${removed?.ref}`;
    const order = this.buttonOrder[removed?.panel];
    if (order?.includes(orderKey)) update[ORDER_FLAG] = { [removed.panel]: order.filter((key) => key !== orderKey) };
    return this.actor.update({ [`flags.${MODULE}`]: update });
  }

  _savePinOrder() {
    const pins = sortByOrder([...this.element.querySelectorAll(".ech-custom-grid > .ech-pin")]).map((element) => Number(element.dataset.pin));
    const entries = this.entries;
    const next = [...entries];
    [...pins].sort((a, b) => a - b).forEach((slot, index) => (next[slot] = entries[pins[index]]));
    return this.actor.setFlag(MODULE, FLAG, next);
  }

  _toggleHidden(key) {
    const keys = new Set(this.hiddenKeys);
    if (!keys.delete(key)) keys.add(key);
    return this.actor.setFlag(MODULE, HIDDEN_FLAG, [...keys]);
  }

  activateSlot(index) {
    const element = this._order?.[index];
    const button = element && this._pinButtons.get(Number(element.dataset.pin));
    if (!button?.element.isConnected) return;
    button.element.dispatchEvent(new MouseEvent("mouseup", { button: 0, bubbles: true, cancelable: true }));
  }

  updateItem(item) {
    const prefix = `.Item.${item.id}`;
    if (this._layout?.some((pin) => pin.entry.ref?.startsWith(prefix) && !this._resolve(pin.entry) !== !pin.resolved)) this.render();
  }
}
