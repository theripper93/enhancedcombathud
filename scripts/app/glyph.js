export function setGlyph(element, icon) {
  element.querySelector(":scope > .ech-glyph")?.remove();
  if (!ui.ARGON?.isFantasy || !/(\.svg|\/enhancedcombathud\/icons\/[^/]+)$/.test(icon)) return;
  const glyph = document.createElement("span");
  glyph.className = "ech-glyph";
  glyph.style.setProperty("--glyph", `url("${new URL(icon, document.baseURI).href}")`);
  element.style.backgroundImage = "none";
  element.prepend(glyph);
}
