import { barMotion, freezeBar } from "./barMotion.js";

const MODULE = "enhancedcombathud";
const SNAP = 48;

function dockFor(left, bottom, width) {
  const dock = barMotion.dock;
  if (!dock || Math.abs(bottom - dock.bottom) > SNAP) return "custom";
  if (left < SNAP) return "left";
  return Math.abs(left + width / 2 - dock.center) < SNAP ? "center" : "custom";
}

export function startBarDrag(event) {
  const hud = ui.ARGON?.element;
  const bar = hud?.querySelector(".ech-bar");
  if (event.button !== 0 || !bar) return;
  event.preventDefault();
  event.stopPropagation();
  const handle = event.currentTarget;
  const start = bar.getBoundingClientRect();
  const offsetX = event.clientX - start.left;
  const offsetY = event.clientY - start.bottom;
  handle.setPointerCapture(event.pointerId);
  hud.classList.add("ech-bar-dragging");
  game.tooltip.deactivate();

  const move = (moveEvent) => {
    const left = moveEvent.clientX - offsetX;
    const bottom = moveEvent.clientY - offsetY;
    barMotion.drag = { align: dockFor(left, bottom, bar.getBoundingClientRect().width), x: left / window.innerWidth, y: bottom / window.innerHeight };
    ui.ARGON.setPosition();
  };

  const cancel = (keyEvent) => keyEvent.key === "Escape" && handle.releasePointerCapture(event.pointerId);

  const end = async (endEvent) => {
    handle.removeEventListener("pointermove", move);
    handle.removeEventListener("pointerup", end);
    handle.removeEventListener("lostpointercapture", end);
    window.removeEventListener("keydown", cancel, true);
    const drag = barMotion.drag;
    barMotion.drag = null;
    barMotion.frozen = null;
    hud.classList.remove("ech-bar-dragging");
    if (drag && endEvent.type === "pointerup") {
      if (drag.align === "custom") await game.settings.set(MODULE, "barPosition", { x: drag.x, y: drag.y });
      await game.settings.set(MODULE, "barAlign", drag.align);
    }
    ui.ARGON.setPosition();
    if (ui.ARGON._customEdit) freezeBar(hud);
  };

  handle.addEventListener("pointermove", move);
  handle.addEventListener("pointerup", end);
  handle.addEventListener("lostpointercapture", end);
  window.addEventListener("keydown", cancel, true);
}
