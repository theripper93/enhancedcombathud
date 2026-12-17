import { defaultTheme } from "./config.js";
import { EchThemeOptions } from "./app/EchThemeOptions.js";
import { WorldSettingsMenu, ClientSettingsMenu } from "./app/settingsMenu.js";

export function registerSettings() {
        game.settings.register("enhancedcombathud", "globalTheme", {
        name: game.i18n.localize("enhancedcombathud.settings.globalTheme.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.globalTheme.hint"),
        scope: "world",
        config: false,
        type: String,
        requiresReload: true,
        choices: {
            client: game.i18n.localize("enhancedcombathud.settings.globalTheme.choices.client"),
            world: game.i18n.localize("enhancedcombathud.settings.globalTheme.choices.world"),
        },
        default: "client",
        onChange: () => ui.ARGON.refresh(),
    });

    const globalTheme = game.settings.get("enhancedcombathud", "globalTheme");

    game.settings.register("enhancedcombathud", "echThemeData", {
        name: "Data used for Theming",
        type: Object,
        default: defaultTheme,
        scope: globalTheme,
        config: false,
        onChange: () => {
            ui.ARGON.setColorSettings();
            ui.ARGON.refresh();
        },
    });

    game.settings.register("enhancedcombathud", "styleOnboarding", {
        type: Boolean,
        default: false,
        scope: "world",
        config: false,
    });

    game.settings.register("enhancedcombathud", "hudState", {
        type: Object,
        default: {},
        scope: "client",
        config: false,
    });

    game.settings.register("enhancedcombathud", "targetPickerGuideShown", {
        type: Boolean,
        default: false,
        scope: "client",
        config: false,
    });

    // Define a settings submenu which handles advanced configuration needs
    game.settings.registerMenu("enhancedcombathud", "echThemeOptions", {
        name: game.i18n.localize("enhancedcombathud.settings.thememenu.name"),
        label: game.i18n.localize("enhancedcombathud.settings.thememenu.label"),
        hint: game.i18n.localize("enhancedcombathud.settings.thememenu.hint"),
        icon: "fas fa-bars",
        type: EchThemeOptions,
        restricted: globalTheme === "world",
    });

    game.settings.registerMenu("enhancedcombathud", "worldSettings", {
        name: game.i18n.localize("enhancedcombathud.settings.worldMenu.name"),
        label: game.i18n.localize("enhancedcombathud.settings.worldMenu.label"),
        hint: game.i18n.localize("enhancedcombathud.settings.worldMenu.hint"),
        icon: "fas fa-globe",
        type: WorldSettingsMenu,
        restricted: true,
    });

    game.settings.registerMenu("enhancedcombathud", "clientSettings", {
        name: game.i18n.localize("enhancedcombathud.settings.clientMenu.name"),
        label: game.i18n.localize("enhancedcombathud.settings.clientMenu.label"),
        hint: game.i18n.localize("enhancedcombathud.settings.clientMenu.hint"),
        icon: "fas fa-user",
        type: ClientSettingsMenu,
        restricted: false,
    });

    game.settings.register("enhancedcombathud", "hudStyle", {
        name: game.i18n.localize("enhancedcombathud.settings.hudStyle.name"),
        scope: "world",
        config: false,
        type: String,
        choices: {
            classic: game.i18n.localize("enhancedcombathud.settings.hudStyle.choices.classic"),
            fantasy: game.i18n.localize("enhancedcombathud.settings.hudStyle.choices.fantasy"),
        },
        default: "classic",
        onChange: async (value) => {
            document.body.classList.toggle("ech-style-fantasy", value === "fantasy");
            ui.ARGON._isFantasy = value === "fantasy";
            const target = ui.ARGON._target;
            await ui.ARGON.bind(null);
            if (target) ui.ARGON.bind(target);
        },
    });
    document.body.classList.toggle("ech-style-fantasy", game.settings.get("enhancedcombathud", "hudStyle") === "fantasy");

    game.settings.register("enhancedcombathud", "rangefinder", {
        name: game.i18n.localize("enhancedcombathud.settings.rangefinder.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.rangefinder.hint"),
        scope: "world",
        config: false,
        type: Boolean,
        default: true,
        onChange: () => ui.ARGON.refresh(),
    });

    game.settings.register("enhancedcombathud", "rangepicker", {
        name: game.i18n.localize("enhancedcombathud.settings.rangepicker.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.rangepicker.hint"),
        scope: "world",
        config: false,
        type: Boolean,
        default: true,
        onChange: () => ui.ARGON.refresh(),
    });

    game.settings.register("enhancedcombathud", "rangepickerclear", {
        scope: "world",
        config: false,
        type: Boolean,
        default: false,
        onChange: () => ui.ARGON.refresh(),
    });

    game.settings.register("enhancedcombathud", "openCombatStart", {
        name: game.i18n.localize("enhancedcombathud.settings.openCombatStart.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.openCombatStart.hint"),
        scope: "world",
        config: false,
        type: Boolean,
        default: false,
        onChange: () => ui.ARGON.refresh(),
    });

    game.settings.register("enhancedcombathud", "autoScale", {
        name: game.i18n.localize("enhancedcombathud.settings.autoScale.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.autoScale.hint"),
        scope: "client",
        config: false,
        type: Boolean,
        default: true,
        onChange: () => ui.ARGON.refresh(),
    });

    game.settings.register("enhancedcombathud", "scale", {
        name: game.i18n.localize("enhancedcombathud.settings.scale.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.scale.hint"),
        scope: "client",
        config: false,
        range: {
            min: 0.1,
            max: 1,
            step: 0.01,
        },
        type: Number,
        default: 0.5,
        onChange: () => ui.ARGON.refresh(),
    });

    game.settings.register("enhancedcombathud", "barScale", {
        name: game.i18n.localize("enhancedcombathud.settings.barScale.name"),
        scope: "client",
        config: false,
        range: {
            min: 0.5,
            max: 1,
            step: 0.05,
        },
        type: Number,
        default: 1,
        onChange: () => ui.ARGON.setPosition(),
    });

    game.settings.register("enhancedcombathud", "barAlign", {
        name: game.i18n.localize("enhancedcombathud.settings.barAlign.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.barAlign.hint"),
        scope: "client",
        config: false,
        type: String,
        choices: {
            center: game.i18n.localize("enhancedcombathud.settings.barAlign.choices.center"),
            left: game.i18n.localize("enhancedcombathud.settings.barAlign.choices.left"),
            custom: game.i18n.localize("enhancedcombathud.settings.barAlign.choices.custom"),
        },
        default: "center",
        onChange: () => {
            ui.ARGON.toggleUiElements(!!ui.ARGON.element?.isConnected && !!ui.ARGON._actor);
            ui.ARGON.setPosition();
        },
    });

    game.settings.register("enhancedcombathud", "barPosition", {
        scope: "client",
        config: false,
        type: Object,
        default: { x: 0.5, y: 1 },
        onChange: () => ui.ARGON.setPosition(),
    });

    game.settings.register("enhancedcombathud", "alwaysOn", {
        name: game.i18n.localize("enhancedcombathud.settings.alwaysOn.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.alwaysOn.hint"),
        scope: "client",
        config: false,
        type: Boolean,
        default: false,
        onChange: () => ui.ARGON.refresh(),
    });

    game.settings.register("enhancedcombathud", "leftPos", {
        name: game.i18n.localize("enhancedcombathud.settings.leftPos.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.leftPos.hint"),
        scope: "client",
        config: false,
        type: Number,
        default: 15,
        onChange: () => ui.ARGON.refresh(),
    });

    game.settings.register("enhancedcombathud", "botPos", {
        name: game.i18n.localize("enhancedcombathud.settings.botPos.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.botPos.hint"),
        scope: "client",
        config: false,
        type: Number,
        default: 15,
        onChange: () => ui.ARGON.refresh(),
    });

    game.settings.register("enhancedcombathud", "hideMacroPlayers", {
        name: game.i18n.localize("enhancedcombathud.settings.hideMacroPlayers.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.hideMacroPlayers.hint"),
        scope: "world",
        config: false,
        type: Boolean,
        default: true,
        onChange: () => ui.ARGON.refresh(),
    });

    game.settings.register("enhancedcombathud", "showTooltips", {
        name: game.i18n.localize("enhancedcombathud.settings.showTooltips.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.showTooltips.hint"),
        scope: "client",
        config: false,
        type: Boolean,
        default: true,
        onChange: () => ui.ARGON.refresh(),
    });

    game.settings.register("enhancedcombathud", "tooltipScale", {
        name: game.i18n.localize("enhancedcombathud.settings.tooltipScale.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.tooltipScale.hint"),
        scope: "client",
        config: false,
        range: {
            min: 0.1,
            max: 1,
            step: 0.01,
        },
        type: Number,
        default: 0.7,
        onChange: () => ui.ARGON.refresh(),
    });

    game.settings.register("enhancedcombathud", "fadeOutInactive", {
        name: game.i18n.localize("enhancedcombathud.settings.fadeOutInactive.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.fadeOutInactive.hint"),
        scope: "client",
        config: false,
        type: Boolean,
        default: false,
        onChange: (value) => ui.ARGON.element?.classList.toggle("faded-ui", value),
    });

    game.settings.register("enhancedcombathud", "noBlur", {
        name: game.i18n.localize("enhancedcombathud.settings.noBlur.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.noBlur.hint"),
        scope: "client",
        config: false,
        type: Boolean,
        default: false,
        onChange: () => {
            ui.ARGON.setColorSettings();
            ui.ARGON.refresh();
        },
    });

    game.settings.register("enhancedcombathud", "showConditionsPanel", {
        name: game.i18n.localize("enhancedcombathud.settings.showConditionsPanel.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.showConditionsPanel.hint"),
        scope: "world",
        config: false,
        type: Boolean,
        default: true,
        onChange: () => ui.ARGON.refresh(),
    });

    game.settings.register("enhancedcombathud", "suppressWarnings", {
        name: game.i18n.localize("enhancedcombathud.settings.suppressWarnings.name"),
        hint: game.i18n.localize("enhancedcombathud.settings.suppressWarnings.hint"),
        scope: "world",
        config: false,
        type: Boolean,
        default: false,
    });

    const legacySettings = [
        ["dialogTheme", { scope: "world", type: Boolean, default: true }],
        ["playerDetailsBottom", { scope: "client", type: Boolean, default: false }],
        ["fadeoutDelay", { scope: "client", type: Number, default: 4 }],
        ["fadeoutOpacity", { scope: "client", type: Number, default: 0.1 }],
        ["hideInitiativeButton", { scope: "world", type: Boolean, default: false }],
    ];
    for (const [key, options] of legacySettings) {
        game.settings.register("enhancedcombathud", key, { config: false, ...options });
    }
}

