import {ArgonComponent} from "../component.js";
import { localize } from "../../CoreHud.js";
import { DrawerToggleButton } from "./drawerToggleButton.js";

export class DrawerPanel extends ArgonComponent {
    constructor(...args) {
        super(...args);
        this.refresh = foundry.utils.debounce(this.refresh.bind(this), 100);
    }

    get classes() {
        return ["ability-menu"];
    }

    get elementType() {
        return "div";
    }

    get title() {
        return "Drawer Panel";
    }

    get categories() {
        return [];
    }

    async getData() {
        this._processCategories();
        return {
            title: this.title,
            categories: this._categories,
        };
    }

    _processCategories() {
        let categories = this.categories;
        const title = this.title;
        if (!categories[0]?.categories) categories = [{title, categories}];
        if (game.settings.get("enhancedcombathud", "showConditionsPanel")) categories = [...categories, this.conditionsPanel];
        this._categories = categories
    }

    get conditionsPanel() {
        const buttons = Object.values(CONFIG.statusEffects)
            .map((status) => ({ status, label: game.i18n.localize(status.name ?? status.label ?? status.id) }))
            .sort((a, b) => a.label.localeCompare(b.label, game.i18n.lang))
            .map(({ status, label }) => new DrawerToggleButton({
                label,
                icon: status.img ?? status.icon,
                isActive: () => this.actor.statuses.has(status.id),
                getLevel: () => this.getConditionLevel(status),
                onToggle: (event, delta) => this.changeCondition(status, delta),
            }));
        return {
            title: "enhancedcombathud.hud.conditions.name",
            icon: "fa-solid fa-bolt",
            categories: [
                {
                    gridCols: "1fr auto",
                    captions: [{ label: "enhancedcombathud.hud.conditions.name" }, { label: "" }],
                    buttons,
                },
            ],
        };
    }

    getConditionLevel(status) {
        return null;
    }

    async changeCondition(status, delta) {
        if (delta > 0) await this.actor.toggleStatusEffect(status.id);
    }

    refresh() {
        for (const panel of this._categories ?? []) {
            for (const category of panel.categories) {
                for (const button of category.buttons ?? []) {
                    if (button instanceof DrawerToggleButton) button.render();
                }
            }
        }
    }

    async activateListeners(html) {
        html.querySelectorAll(".ability-toggle .ability.ability-title").forEach(el => {
            el.addEventListener("click", (event) => {
                const index = el.dataset.index;
                this._expandPanel(index);
            });
        })
    }

    _expandPanel(index) {
        if(isNaN(index)) return;
        if (index !== null && !this.element.querySelector(`.collapsible-panel[data-index="${index}"]`)) index = null;
        const el = this.element.querySelector(`.ability-toggle .ability.ability-title[data-index="${index}"]`);
        const element = ui.ARGON.element[0];
        const ratio = parseFloat(element?.style.transform.split(" ")[0].replace(/[^0-9.]+/g, "") ?? 1);
        const scaleHeight = ui.ARGON.isFantasy ? window.innerHeight * 0.5 : (window.innerHeight - (document.querySelector(".portrait-hud")?.offsetHeight || 200) * ratio) / ratio - 70;
        let expanded = null;
        this.element.querySelectorAll(`.ability-toggle .ability.ability-title`).forEach(el => el.classList.remove("active"));
        this.element.querySelectorAll(`.collapsible-panel`).forEach(el => {
            if(el.style.maxHeight !== "0px") expanded = el.dataset.index;
            el.style.maxHeight = "0px"
        });
        if (expanded != index) {
            ui.ARGON._lastExpandedDrawer = index;
            this.element.querySelector(`.collapsible-panel[data-index="${index}"]`).style.maxHeight = `${scaleHeight}px`;
            el.classList.add("active");
        } else {
            ui.ARGON._lastExpandedDrawer = null;
        }
        document.body.classList.toggle("ech-show-ability-menu", expanded != index);
    }

    async _renderInner() {
        await super._renderInner();
        const buttonPromises = [];
        for (const panel of this._categories) {
            const panelIndex = this._categories.indexOf(panel);
            for (const category of panel.categories) {
                const index = panel.categories.indexOf(category);
                const container = this.element.querySelector(`.collapsible-panel[data-index="${panelIndex}"] .ability-title[data-index="${index}"]`);
                if (!container) continue;
                if (!category.buttons) continue;
                const buttons = [...category.buttons].reverse();
                for (const button of buttons) {
                    button._parent = this;
                    container.after(button.element);
                    button.setGrid(category.gridCols);
                    button.setAlign(category.captions.map((caption) => caption.align));
                    buttonPromises.push(button.render());
                }
            }
        }
        await Promise.all(buttonPromises);
        this.element.querySelectorAll(`.collapsible-panel`).forEach(el => {el.style.maxHeight = "0px"});
        this._expandPanel(ui.ARGON._lastExpandedDrawer);
        return this.element;
    }
}