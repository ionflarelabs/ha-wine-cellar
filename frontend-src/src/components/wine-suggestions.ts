import { html, nothing } from "lit";
import { t } from "../i18n/index";
import type { Wine } from "../models";

export function renderSuggestions(wine: Partial<Wine>) {
  return html`
    ${wine.type !== "spirit" && wine.optimal_from && wine.optimal_until ? html`
      <p><strong>${t("search.peak_range")}</strong> · ${wine.optimal_from} – ${wine.optimal_until}</p>
    ` : nothing}
    ${Array.isArray(wine.suggested_dishes) && wine.suggested_dishes.length ? html`
      <strong>${t("search.dishes")}</strong>
      <ul>${wine.suggested_dishes.map((dish) => html`<li>${dish}</li>`)}</ul>
    ` : nothing}
  `;
}
