import { HandlebarsApplication, mergeClone } from "../../../lib/utils.js";
import { ArgonComponent } from "../component.js";
import {Effect} from "./effect.js";
import { rollInitiative } from "../../initiative.js";

export class PortraitPanel extends ArgonComponent {
    constructor(...args) {
        super(...args);
        this.refresh = foundry.utils.debounce(this.refresh.bind(this), 100);
    }

    get classes() {
        return ["portrait-hud"];
    }

    get name() {
        return this.actor.name;
    }

    get image() {
        return this.actor.img;
    }

    get description() {
        return "";
    }

    get isDead() {
        return false;
    }

    get isDying() {
        return false;
    }

    get deathIcon() {
        return "fas fa-skull";
    }

    get successes() {
        return 0;
    }

    get failures() {
        return 0;
    }

    get configurationTemplate() {
        return null;
    }

    get effectClass() {
        return Effect;
    }

    async getEffects() {
        const effects = [];
        for(const effect of this.actor.temporaryEffects) {
            effects.push({img: effect.img, name: effect.name, uuid: effect.uuid,tooltip: await foundry.applications.ux.TextEditor.implementation.enrichHTML(effect.description)});
        }
        return effects;
    }

    async getData() {
        const data = {
            name: this.name,
            image: this.image,
            description: this.description,
            isDead: this.isDead,
            isDying: this.isDying,
            deathIcon: this.deathIcon,
            successes: this.successes,
            failures: this.failures,
        };
        return data;
    }

    async activateListeners(html) {
        if (ui.ARGON.isFantasy) this._renderResourceBars();
        super.activateListeners(html);
        html.querySelector(".death-save-btn").addEventListener("click", this._onDeathSave.bind(this));
        if (this.configurationTemplate) html.querySelector("#argon-actor-config")?.addEventListener("click", this._onConfigure.bind(this));
        else html.querySelector(".portrait-actor-configuration")?.remove();
        const toggleMinimizeButton = this._buttons.find((button) => button.id === "toggle-minimize");
        if (toggleMinimizeButton) {
            toggleMinimizeButton.element.addEventListener("click", (e) => {
                toggleMinimizeButton.element.classList.toggle("fa-flip-vertical");
            });
        }
    }

    async _onDeathSave(event) {
        console.error("Argon: PortraitPanel._onDeathSave not implemented");
    }

    async getStatBlocks() {
        return [];
    }

    async _getButtons() {
        return [
            {
                id: "roll-initiative",
                icon: "fa-solid fa-swords",
                label: "Roll Initiative",
                onClick: () => rollInitiative(this.actor, this.token),
            },
            {
                id: "open-sheet",
                icon: "fas fa-suitcase",
                label: "Open Character Sheet",
                onClick: (e) => this.actor.sheet.render(true),
            },
            {
                id: "toggle-minimize",
                icon: "fas fa-caret-down",
                label: "Minimize",
                onClick: (e) => ui.ARGON.toggleMinimize(),
            },
        ];
    }

    refresh() {
        this.render();
    }

    async _renderInner(data) {
        await super._renderInner(data);
        const statBlocks = await this.getStatBlocks();
        for (const block of statBlocks) {
            const sb = document.createElement("div");
            sb.classList.add("portrait-stat-block");
            for (const stat of block) {
                const span = document.createElement("span");
                span.innerText = stat.text;
                span.style.color = stat.color;
                if (stat.id != undefined) span.id = stat.id;
                sb.appendChild(span);
            }
            this.element.appendChild(sb);
        }
        this._buttons = await this._getButtons();
        if (ui.ARGON.isFantasy) {
            const sheetButton = this._buttons.find((button) => button.id === "open-sheet");
            this._buttons = this._buttons.filter((button) => button !== sheetButton && button.id !== "roll-initiative");
            const image = this.element.querySelector(".portrait-hud-image");
            if (sheetButton && image) image.onclick = sheetButton.onClick;
        }
        const buttonsContainer = this.element.querySelector(".player-buttons");
        for (const button of this._buttons) {
            const btn = document.createElement("div");
            btn.classList.add("player-button");
            const icon = document.createElement("i");
            icon.className = button.icon;
            btn.appendChild(icon);
            btn.dataset.tooltip = button.label;
            btn.onclick = button.onClick;
            button.element = btn;
            buttonsContainer.appendChild(btn);
        }
        const deathContainer = this.element.querySelector(".death-saves");
        deathContainer.classList.remove("no-buttons");
        if (!this.isDead && !this.isDying) {
            deathContainer.classList.add("hidden");
        } else {
            if (this.isDead) {
                deathContainer.childNodes.forEach((node) => node.classList && node.classList.add("hidden"));
                deathContainer.classList.add("no-buttons");
                const deathBtn = deathContainer.querySelector(".death-save-btn");
                deathBtn.classList.remove("hidden");
                deathBtn.style.pointerEvents = "none";
            }
        }
        const effectsContainer = this.element.querySelector(".effects-container");
        const effects = await this.getEffects();
        const effectElements = effects.map((effect) => new this.effectClass(effect));
        effectsContainer.innerHTML = "";
        for (const effect of effectElements) {
            effect.element.addEventListener("contextmenu", async (event) => {
                event.preventDefault();
                event.stopPropagation();
                const uuid = effect.effect.uuid;
                const effectToDelete = await fromUuid(uuid);
                const statusEffect = Object.values(CONFIG.statusEffects).find((s) => s.img === effectToDelete.img);

                const response = await foundry.applications.api.DialogV2.confirm({
                    window: {
                        title: game.i18n.localize(`enhancedcombathud.deleteEffectTitle`),
                    },
                    content: game.i18n.localize(`enhancedcombathud.deleteEffectContent`) + game.i18n.localize(effect?.label ?? statusEffect?.name ?? "") + "?",
                    defaultYes: false,
                });
                if (!response) return;
                if (!effectToDelete) {
                    this.token?.toggleEffect(uuid);
                    return;
                }
                await effectToDelete.delete();
                this.render(true);
            });
            effectsContainer.appendChild(effect.element);
        }
        await Promise.all(effectElements.map((effect) => effect.render()));
    }

    _renderResourceBars() {
        const token = this.token?.document ?? this.token;
        const container = document.createElement("div");
        container.classList.add("ech-resource-bars");
        const blocks = [...this.element.querySelectorAll(".portrait-stat-block:not(.player-details)")];
        for (const name of ["bar1", "bar2"]) {
            const bar = token?.getBarAttribute?.(name);
            if (bar?.type !== "bar" || !bar.max) continue;
            const { value, max, temp, rawMax } = this._barTotals(bar);
            const fill = Math.clamp(value / max, 0, 1);
            const tempFill = Math.clamp(temp / max, 0, 1);
            const element = document.createElement("div");
            element.classList.add("ech-resource-bar", `ech-${name}`);
            element.classList.toggle("ech-bar-low", name === "bar1" && fill <= 1 / 3);
            element.style.setProperty("--ech-bar-fill", `${fill * 100}%`);
            element.style.setProperty("--ech-bar-temp", `${tempFill * 100}%`);
            element.style.setProperty("--ech-bar-temp-start", `${tempFill < 1 ? (Math.min(fill, 1 - tempFill) / (1 - tempFill)) * 100 : 0}%`);
            element.style.setProperty("--ech-bar-end", `${Math.min(fill + tempFill, 1) * 100}%`);
            const text = document.createElement("span");
            text.innerText = temp ? `${value} +${temp} / ${max}` : `${value} / ${max}`;
            if (this.actor.isOwner) text.onclick = () => this._editBar(text, bar, value);
            element.appendChild(text);
            container.appendChild(element);
            const values = [value, value + temp].map(String);
            const maxes = [max, rawMax].map(String);
            const match = blocks.find((block) => {
                if (!block.parentElement) return false;
                const numbers = block.textContent.match(/-?\d+/g) ?? [];
                const index = numbers.findIndex((number) => values.includes(number));
                return index !== -1 && numbers.toSpliced(index, 1).some((number) => maxes.includes(number));
            });
            const parent = match?.parentElement;
            match?.remove();
            if (parent && parent !== this.element && [...parent.children].every((child) => child.style.display === "none")) parent.remove();
        }
        const movement = ui.ARGON.components?.portrait === this && ui.ARGON.components.movement?.element;
        if (movement) container.appendChild(movement);
        if (container.children.length) this.element.querySelector(".player-name")?.after(container);
    }

    _barTotals(bar) {
        const data = foundry.utils.getProperty(this.actor.system, bar.attribute);
        const temp = Math.max(Number(data?.temp) || 0, 0);
        const tempmax = Number(data?.tempmax) || 0;
        const value = Number.isNumeric(data?.value) && bar.value === data.value + temp ? data.value : bar.value;
        return { value, temp, max: bar.max === data?.max ? bar.max + tempmax : bar.max, rawMax: data?.max ?? bar.max };
    }

    _editBar(text, bar, current) {
        const input = document.createElement("input");
        input.type = "text";
        input.value = current;
        let cancelled = false;
        input.onkeydown = (event) => {
            event.stopPropagation();
            if (event.key === "Enter") input.blur();
            if (event.key === "Escape") {
                cancelled = true;
                input.blur();
            }
        };
        input.onblur = async () => {
            input.replaceWith(text);
            const raw = input.value.trim();
            if (cancelled || !raw || raw === String(current)) return;
            const { attribute, value, delta, isDelta, isBar } = foundry.applications.hud.BasePlaceableHUD.prototype._parseAttributeInput(bar.attribute, bar, raw);
            if (Number.isFinite(isDelta ? delta : value)) await this.actor.modifyTokenAttribute(attribute, isDelta ? delta : value, isDelta, isBar);
        };
        text.replaceWith(input);
        input.focus();
        input.select();
    }

    async _onConfigure(event) {
        event.preventDefault();
        const template = this.configurationTemplate;

        new (getArgonPortraitConfig(template))(this.actor).render({force: true});
    }
}

function getArgonPortraitConfig(template) {
    return class ArgonPortraitConfig extends HandlebarsApplication {
        constructor(actor) {
            super();
            this.actor = actor;
        }

        get title() {
            return `${game.i18n.localize("Configure")} ${this.actor.name}`;
        }

        static get DEFAULT_OPTIONS() {
            return mergeClone(super.DEFAULT_OPTIONS, {
                tag: "form",
                id: "argon-actor-config-form",
                window: {
                    contentClasses: ["standard-form"],
                },
                form: {
                    handler: this.#onSubmit,
                    closeOnSubmit: true,
                },
                position: {
                    width: 400
                }
            });
        }

        static get PARTS() {
            return {
                content: {
                    template: template,
                    classes: ["standard-form", "scrollable"],
                },
                footer: {
                    template: "templates/generic/form-footer.hbs",
                }
            };
        }

        _prepareContext(...args) {
            const saveButton = {
                type: "submit",
                action: "submit",
                icon: "fas fa-save",
                label: "Save",
            };
            return { actor: this.actor, ...this.actor, buttons: [saveButton] };
        }

        static async #onSubmit() {
            const form = this.element;
            const formData = new foundry.applications.ux.FormDataExtended(form).object;

            await this.actor.update(formData);
            ui.ARGON.refresh();
        }
    }
}