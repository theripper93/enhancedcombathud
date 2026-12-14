const cache = new Map();

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function resolveMaskUrl(icon) {
  const src = foundry.utils.getRoute(icon);
  if (!cache.has(src)) {
    cache.set(
      src,
      fetch(src)
        .then((res) => (res.ok ? res.blob() : Promise.reject(res.status)))
        .then((blob) => blobToDataUrl(/\.svg(\?|$)/i.test(src) && !blob.type.includes("svg") ? new Blob([blob], { type: "image/svg+xml" }) : blob))
        .catch(() => {
          cache.delete(src);
          return null;
        }),
    );
  }
  return cache.get(src);
}

export function setGlyph(element, icon) {
  const existing = element.querySelector(":scope > .ech-glyph");
  if (!ui.ARGON?.isFantasy || !/(\.svg|\/enhancedcombathud\/icons\/[^/]+)$/.test(icon)) {
    existing?.remove();
    return false;
  }
  if (existing?.dataset.icon === icon) return true;
  existing?.remove();
  const glyph = document.createElement("span");
  glyph.className = "ech-glyph";
  glyph.dataset.icon = icon;
  element.style.backgroundImage = "none";
  element.prepend(glyph);
  resolveMaskUrl(icon).then((url) => {
    if (glyph.parentElement !== element) return;
    if (url) glyph.style.setProperty("--glyph", `url("${url}")`);
    else {
      glyph.remove();
      element.style.backgroundImage = `url("${icon}")`;
    }
  });
  return true;
}
