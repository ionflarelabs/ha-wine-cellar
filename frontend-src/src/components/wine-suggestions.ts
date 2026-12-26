import { html, noChange, nothing } from "lit";
import { getLanguage, t } from "../i18n/index";
import type { Wine } from "../models";
import { peakPeriod, validPeak } from "../utils/search";

export function renderPeak(wine: Partial<Wine>, today: string) {
  const peak = peakPeriod(wine, today);
  if (!peak) return nothing;
  const format = (day: string) => new Date(day + "T12:00:00").toLocaleDateString(getLanguage());
  return html`<small class="peak-period" style="display:block;white-space:normal">
    <strong>${peak.active ? "★ " + t("search.peak") : t("search.peak_range")}</strong>
    · ${format(peak.from)} – ${format(peak.until)}
  </small>`;
}

export function renderPeakEditor(
  wine: Partial<Wine>,
  update: (field: "optimal_from" | "optimal_until", value: string | null) => void
) {
  if (wine.type === "spirit") return nothing;
  return html`
    <fieldset style="min-width:0;border:1px solid var(--wc-border);border-radius:10px;margin:12px 0">
      <legend>${t("search.peak_range")}</legend>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr));gap:8px">
        ${(["optimal_from", "optimal_until"] as const).map((key) => html`
          <div class="form-group" style="min-width:0">
            <label>${t(`search.${key}`)}
              <input type="date" min="1000-01-01" max="2999-12-31" style="min-width:0;box-sizing:border-box;width:100%"
                .value=${wine[key] === "invalid" ? noChange : wine[key] || ""}
                @input=${(event: Event) => {
                  const input = event.target as HTMLInputElement;
                  update(key, input.validity.badInput ? "invalid" : input.value || null);
                }} />
            </label>
          </div>
        `)}
      </div>
      <small role="status">${t(validPeak(wine) ? "search.peak_help" : "search.peak_error")}</small>
    </fieldset>
  `;
}

export function renderSuggestions(wine: Partial<Wine>) {
  return html`
    ${Array.isArray(wine.suggested_dishes) && wine.suggested_dishes.length ? html`
      <strong>${t("search.dishes")}</strong>
      <ul>${wine.suggested_dishes.map((dish) => html`<li>${dish}</li>`)}</ul>
    ` : nothing}
  `;
}
