const MODULE = "enhancedcombathud";
const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const fields = foundry.data.fields;
const CLASSIC_ONLY = ["autoScale", "scale", "leftPos", "botPos", "hideMacroPlayers"];
const COMPACT_ONLY = ["barScale", "barAlign"];

class ArgonSettingsMenu extends HandlebarsApplicationMixin(ApplicationV2) {
    static DEFAULT_OPTIONS = {
        tag: "form",
        position: { width: 560 },
        window: { contentClasses: ["standard-form"] },
        form: { handler: ArgonSettingsMenu.#onSubmit, closeOnSubmit: true },
    };

    static PARTS = {
        form: { template: `modules/${MODULE}/templates/settings-menu.hbs`, scrollable: [""] },
        footer: { template: "templates/generic/form-footer.hbs" },
    };

    static KEYS = [];

    get title() {
        return game.i18n.localize(`${MODULE}.settings.${this.constructor.MENU}.name`);
    }

    get keys() {
        const compact = game.settings.get(MODULE, "hudStyle") === "fantasy";
        return this.constructor.KEYS.filter((key) => (key !== "rangefinder" || game.modules.get("levels-3d-preview")?.active) && !(compact ? CLASSIC_ONLY : COMPACT_ONLY).includes(key));
    }

    async _prepareContext() {
        return {
            entries: this.keys.map((key) => (key === "rangepicker" ? targetPickerEntry() : settingEntry(key))),
            buttons: [{ type: "submit", icon: "fa-solid fa-floppy-disk", label: "SETTINGS.Save" }],
        };
    }

    static async #onSubmit(event, form, formData) {
        const values = formData.object;
        let reload = false;
        for (const key of this.keys) {
            const changes = key === "rangepicker" ? { rangepicker: values.rangepicker !== "off", rangepickerclear: values.rangepicker === "clear" } : { [key]: values[key] };
            for (const [name, value] of Object.entries(changes)) {
                if (value === undefined || value === game.settings.get(MODULE, name)) continue;
                await game.settings.set(MODULE, name, value);
                reload ||= !!game.settings.settings.get(`${MODULE}.${name}`).requiresReload;
            }
        }
        if (reload) foundry.applications.settings.SettingsConfig.reloadConfirm({ world: this.constructor.MENU === "worldMenu" });
    }
}

function settingEntry(key) {
    const setting = game.settings.settings.get(`${MODULE}.${key}`);
    const options = { label: setting.name, hint: setting.hint, initial: setting.default };
    let field;
    if (setting.type === Boolean) field = new fields.BooleanField(options);
    else if (setting.type === Number) field = new fields.NumberField({ ...options, required: true, ...setting.range });
    else field = new fields.StringField({ ...options, required: true, choices: setting.choices });
    field.name = key;
    return { field, value: game.settings.get(MODULE, key) };
}

function targetPickerEntry() {
    const prefix = `${MODULE}.settings.rangepicker`;
    const choices = Object.fromEntries(["off", "on", "clear"].map((choice) => [choice, `${prefix}.choices.${choice}`]));
    const field = new fields.StringField({ label: `${prefix}.name`, hint: `${prefix}.hint`, required: true, choices });
    field.name = "rangepicker";
    const value = !game.settings.get(MODULE, "rangepicker") ? "off" : game.settings.get(MODULE, "rangepickerclear") ? "clear" : "on";
    return { field, value };
}

export class WorldSettingsMenu extends ArgonSettingsMenu {
    static MENU = "worldMenu";
    static KEYS = ["globalTheme", "hudStyle", "openCombatStart", "hideMacroPlayers", "rangepicker", "rangefinder", "showConditionsPanel", "suppressWarnings"];
}

export class ClientSettingsMenu extends ArgonSettingsMenu {
    static MENU = "clientMenu";
    static KEYS = ["alwaysOn", "barScale", "barAlign", "autoScale", "scale", "leftPos", "botPos", "showTooltips", "tooltipScale", "fadeOutInactive", "noBlur"];
}
