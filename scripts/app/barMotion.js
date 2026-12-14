export const barMotion = { fit: 1, frozen: null, drag: null, dock: null };

export function freezeBar(html, hold = false) {
  const bar = html?.querySelector(".ech-bar");
  barMotion.frozen = bar ? { fit: barMotion.fit, left: bar.getBoundingClientRect().left, hold } : null;
}

export function unfreezeBar() {
  barMotion.frozen = null;
  ui.ARGON?.setPosition();
}

function nameElements(html) {
  const used = new Set();
  const name = (element, key) => {
    const id = `ech-${key}`.replace(/[^\w-]/g, "_");
    if (used.has(id)) return;
    used.add(id);
    element.style.viewTransitionName = id;
  };
  const bar = html?.querySelector(".ech-bar");
  if (!bar) return;
  bar.querySelectorAll(".action-hud .actions-uses-container[data-title]").forEach((plate) => name(plate, `plate-${plate.dataset.title}`));
  bar.querySelectorAll("[data-order-key]").forEach((element) => name(element, element.dataset.orderKey));
  bar.querySelectorAll(".ech-custom-grid > .ech-pin").forEach((element) => name(element, `pin-${element.dataset.pin}`));
  for (const key of ["custom-add", "endturn"]) {
    const element = bar.querySelector(`.ech-${key}`);
    if (element) name(element, key);
  }
}

function clearNames() {
  ui.ARGON?.element?.querySelectorAll("[style*='view-transition-name']").forEach((element) => (element.style.viewTransitionName = ""));
}

export async function animateBar(update) {
  const html = ui.ARGON?.element;
  if (!document.startViewTransition || !ui.ARGON?.isFantasy || !html?.isConnected) return update();
  nameElements(html);
  document.documentElement.classList.add("ech-view-transition");
  const transition = document.startViewTransition(async () => {
    await update();
    ui.ARGON.setPosition();
    clearNames();
    nameElements(ui.ARGON.element);
  });
  await transition.finished.catch(() => {});
  clearNames();
  document.documentElement.classList.remove("ech-view-transition");
}
