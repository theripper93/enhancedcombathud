const MODULE = "enhancedcombathud";

export async function showStyleOnboarding() {
    if (!game.user.isGM || game.settings.get(MODULE, "styleOnboarding")) return;
    const localize = (key) => game.i18n.localize(`${MODULE}.onboarding.${key}`);
    const figure = (style) => `<figure><img src="modules/${MODULE}/icons/onboarding/${style}.webp" alt=""><figcaption>${localize(style)}</figcaption></figure>`;
    const choice = await foundry.applications.api.DialogV2.wait({
        window: { title: localize("title") },
        classes: ["ech-onboarding"],
        position: { width: 640 },
        content: `<p>${localize("content")}</p>${figure("classic")}${figure("compact")}`,
        buttons: [
            { action: "classic", label: localize("keepClassic"), icon: "fa-solid fa-xmark" },
            { action: "compact", label: localize("useCompact"), icon: "fa-solid fa-check", default: true },
        ],
        rejectClose: false,
    });
    if (!choice) return;
    await game.settings.set(MODULE, "styleOnboarding", true);
    if (choice !== "compact") return;
    await game.settings.set(MODULE, "hudStyle", "fantasy");
    await game.settings.set(MODULE, "echThemeData", { ...game.settings.get(MODULE, "echThemeData"), theme: "gilded" });
}
