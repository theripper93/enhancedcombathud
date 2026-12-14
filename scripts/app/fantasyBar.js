import { PassTurnPanel } from "./prefab/passTurnPanel.js";
import { barMotion } from "./barMotion.js";

const BAR_WITH_TABS = 4 / 3;

function createSection(tag, cls) {
  const element = document.createElement(tag);
  element.classList.add(cls);
  return element;
}

export function composeFantasyBar(hud, html, custom) {
  const { weaponSets, portrait, drawer, movement, buttonHud, main } = hud.components;
  const trays = createSection("div", "ech-trays");
  const bar = createSection("div", "ech-bar");
  const hero = createSection("section", "ech-hero");
  const actions = createSection("section", "action-hud");
  const customSection = createSection("section", "ech-custom");
  const endTurn = createSection("section", "ech-endturn");

  movement?.element.classList.add("ech-movement");
  buttonHud?.element.classList.add("ech-button-hud");
  hero.append(...[portrait, weaponSets, movement, buttonHud, drawer].filter(Boolean).map((component) => component.element));
  customSection.append(custom.element);

  for (const component of main) {
    if (!component._preparedButtons?.length) continue;
    if (component instanceof PassTurnPanel) {
      component.element.classList.add("ech-pass-turn");
      endTurn.append(component.element);
    } else actions.append(component.element);
  }

  bar.append(hero, actions, customSection, endTurn, createSection("div", "ech-bar-glass"));
  html.append(trays, bar);
  hud._buttonPanelContainer = trays;
  return bar;
}

export function centerTray(panel, button) {
  const trays = panel.parentElement;
  const bar = trays?.parentElement?.querySelector(".ech-bar");
  const anchor = button?.closest(".actions-container") ?? button;
  if (!bar || !anchor?.isConnected) return;
  const barRect = bar.getBoundingClientRect();
  const scale = barRect.width / bar.offsetWidth || 1;
  const anchorRect = anchor.getBoundingClientRect();
  const half = (panel.offsetWidth * scale) / 2;
  const target = anchorRect.left + anchorRect.width / 2;
  const center = half * 2 >= barRect.width ? barRect.left + barRect.width / 2 : Math.clamp(target, barRect.left + half, barRect.right - half);
  panel.style.left = `${(center - trays.getBoundingClientRect().left) / scale}px`;
}

const OBSTACLES = "#scene-controls, #players-active, #players-inactive, #chat-message, #chat-controls, #sidebar-tabs, #sidebar-content";
const MARGIN = 8;
const TABS = ".actions-uses-container, .player-buttons, .ech-custom-tab, ul.ability-toggle";

export function fitFantasyBar(html) {
  const bar = html?.querySelector(".ech-bar");
  if (!bar) return;
  const tabs = [...bar.querySelectorAll(".action-hud .actions-uses-container")].map((tab) => [tab, tab.offsetWidth]);
  for (const [tab, width] of tabs) if (width) tab.parentElement.style.minWidth = `${width}px`;
  if (html.classList.contains("ech-fitting")) return;
  const parent = html.parentElement.getBoundingClientRect();
  const ratio = parent.width / html.parentElement.offsetWidth;
  const width = bar.offsetWidth * ratio;
  if (!width) return;
  const align = barMotion.drag?.align ?? game.settings.get("enhancedcombathud", "barAlign");
  const center = parent.left + parent.width / 2;
  const minimized = html.classList.contains("minimize-hud") ? (parseFloat(getComputedStyle(document.getElementById("hotbar") ?? document.body).height) || 60) / bar.offsetHeight : 1;
  if (align === "custom") return placeCustomBar(html, bar, ratio, width, center, minimized);
  if (barMotion.frozen && !barMotion.frozen.hold && !ui.ARGON?._customEdit) barMotion.frozen = null;
  if (barMotion.frozen && !barMotion.drag) {
    const { fit, left: anchor } = barMotion.frozen;
    html.style.transform = `scale(${fit})`;
    html.style.transform = `translateX(${(anchor - bar.getBoundingClientRect().left) / ratio}px) scale(${fit})`;
    return;
  }
  const alignLeft = align === "left";
  if (html.style.transform.startsWith("translate(")) html.style.transform = "";
  const bottom = bar.getBoundingClientRect().bottom;
  barMotion.dock = { center, bottom };
  const top = bottom - bar.offsetHeight * ratio * BAR_WITH_TABS;
  let left = 0;
  let right = window.innerWidth;
  for (const element of document.querySelectorAll(OBSTACLES)) {
    const r = element.getBoundingClientRect();
    if (!r.width || !r.height || r.left >= window.innerWidth || r.bottom < top || r.top > bottom) continue;
    const onLeft = (r.left + r.right) / 2 < center;
    if ((onLeft && alignLeft) || getComputedStyle(element).visibility === "hidden") continue;
    if (onLeft) left = Math.max(left, r.right);
    else right = Math.min(right, r.left);
  }
  left += MARGIN;
  right -= MARGIN;
  const fit = Math.min(minimized, Math.min(1, (right - left) / width) * game.settings.get("enhancedcombathud", "barScale"));
  barMotion.fit = fit;
  const half = (width * fit) / 2;
  const target = alignLeft ? left + half : Math.clamp(center, left + half, Math.max(left + half, right - half));
  const shift = (target - center) / ratio;
  const transform = fit === 1 && !shift ? "" : `translateX(${shift}px) scale(${fit})`;
  if (html.style.transform !== transform) html.style.transform = transform;
}

function placeCustomBar(html, bar, ratio, width, center, minimized) {
  const fit = Math.min(minimized, Math.min(1, (window.innerWidth - MARGIN * 2) / width) * game.settings.get("enhancedcombathud", "barScale"));
  barMotion.fit = fit;
  html.style.transform = `scale(${fit})`;
  const rect = bar.getBoundingClientRect();
  barMotion.dock = { center, bottom: rect.bottom };
  const top = Math.min(rect.top, ...[...html.querySelectorAll(TABS)].map((tab) => tab.getBoundingClientRect()).filter((r) => r.height).map((r) => r.top));
  const { x, y } = barMotion.drag ?? game.settings.get("enhancedcombathud", "barPosition");
  const left = Math.clamp(x * window.innerWidth, MARGIN, Math.max(MARGIN, window.innerWidth - MARGIN - rect.width));
  const bottom = Math.clamp(y * window.innerHeight, rect.bottom - top + MARGIN, window.innerHeight);
  html.style.transform = `translate(${(left - rect.left) / ratio}px, ${(bottom - rect.bottom) / ratio}px) scale(${fit})`;
}
