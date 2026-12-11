import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

interface ActivitySlot {
  title: string;
  description: string;
  locationName: string;
  distanceMeters: number | null;
  sourceUrl: string | null;
  setting: string;
}

interface DayPlan {
  dayNumber: number;
  date: string;
  theme: string;
  weather: {
    available: boolean;
    condition?: string;
    minTempC?: number;
    maxTempC?: number;
    rainProbabilityPercent?: number | null;
    recommendedActivityType?: string;
    advisory?: string;
    note?: string;
  };
  morning: ActivitySlot;
  afternoon: ActivitySlot;
  evening: ActivitySlot;
  weatherAlternative: string;
}

interface ItineraryData {
  status: string;
  message?: string;
  tripSummary?: {
    destination: string;
    country: string;
    countryCode: string;
    region: string;
    startDate: string;
    endDate: string;
    days: number;
    travelers: number;
    travelStyle: string;
    interests: string[];
  };
  budget?: {
    currency: string;
    totalBudget: number;
    estimateDisclaimer: string;
    categories: {
      accommodation: number;
      transportation: number;
      food: number;
      activities: number;
      emergencyReserve: number;
    };
    totalEstimatedExpenses: number;
    remainingBudget: number;
    budgetWarning: string | null;
  };
  recommendedPlaces?: Array<{
    name: string;
    distanceMeters: number;
    sourceUrl: string;
  }>;
  itinerary?: DayPlan[];
  sources?: string[];
  limitations?: string[];
}

const root = document.getElementById('app')!;
const app = new App({ name: 'TravelPilot Itinerary View', version: '1.0.0' });

let currentData: ItineraryData | null = null;
let isLoading = false;

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderSlot(label: string, slot: ActivitySlot): string {
  const link = slot.sourceUrl
    ? `<a href="${esc(slot.sourceUrl)}" target="_blank" rel="noopener noreferrer">Wikipedia source</a>`
    : '';
  const dist =
    slot.distanceMeters !== null
      ? ` · ${(slot.distanceMeters / 1000).toFixed(1)} km from center`
      : '';
  return `
    <div class="slot">
      <div class="slot-title">${esc(label)}: ${esc(slot.title)}</div>
      <details>
        <summary>Details (${esc(slot.setting)}${esc(dist)})</summary>
        <p>${esc(slot.description)}</p>
        ${link ? `<p>${link}</p>` : ''}
      </details>
    </div>
  `;
}

function render() {
  if (!currentData) {
    return;
  }

  if (currentData.status !== 'generated' || !currentData.tripSummary || !currentData.budget) {
    root.innerHTML = `
      <div class="card warning">
        <strong>Itinerary Notice:</strong> ${esc(currentData.message || 'Unable to render itinerary.')}
      </div>
    `;
    return;
  }

  const s = currentData.tripSummary;
  const b = currentData.budget;
  const c = b.categories;

  root.innerHTML = `
    <div class="card">
      <div class="header">
        <div>
          <h1 class="title">${esc(s.destination)}, ${esc(s.country)}</h1>
          <p class="subtitle">${esc(s.startDate)} to ${esc(s.endDate)} · ${s.days} day(s) · ${s.travelers} traveler(s)</p>
        </div>
        <span class="badge">${esc(s.travelStyle.toUpperCase())}</span>
      </div>
    </div>

    ${
      b.budgetWarning
        ? `<div class="warning"><strong>Budget Warning:</strong> ${esc(b.budgetWarning)}</div>`
        : ''
    }

    <div class="card">
      <h2 class="title" style="font-size:1rem;margin-bottom:10px;">Planning Budget Breakdown (${esc(b.currency)})</h2>
      <div class="grid">
        <div class="stat"><div class="stat-label">Total Budget</div><div class="stat-val">${esc(b.currency)} ${b.totalBudget.toLocaleString()}</div></div>
        <div class="stat"><div class="stat-label">Accommodation</div><div class="stat-val">${esc(b.currency)} ${c.accommodation.toLocaleString()}</div></div>
        <div class="stat"><div class="stat-label">Transport</div><div class="stat-val">${esc(b.currency)} ${c.transportation.toLocaleString()}</div></div>
        <div class="stat"><div class="stat-label">Food</div><div class="stat-val">${esc(b.currency)} ${c.food.toLocaleString()}</div></div>
        <div class="stat"><div class="stat-label">Activities</div><div class="stat-val">${esc(b.currency)} ${c.activities.toLocaleString()}</div></div>
        <div class="stat"><div class="stat-label">Emergency Reserve</div><div class="stat-val">${esc(b.currency)} ${c.emergencyReserve.toLocaleString()}</div></div>
        <div class="stat"><div class="stat-label">Estimated Total</div><div class="stat-val">${esc(b.currency)} ${b.totalEstimatedExpenses.toLocaleString()}</div></div>
        <div class="stat"><div class="stat-label">Remaining Buffer</div><div class="stat-val">${esc(b.currency)} ${b.remainingBudget.toLocaleString()}</div></div>
      </div>
      <p class="subtitle" style="margin-top:10px;">${esc(b.estimateDisclaimer)}</p>
    </div>

    <div class="card">
      <h2 class="title" style="font-size:1rem;margin-bottom:10px;">Adjust Budget &amp; Regenerate</h2>
      <form id="regen-form" class="controls">
        <div class="field">
          <label for="budget-input">Budget (${esc(b.currency)})</label>
          <input id="budget-input" type="number" min="1" step="100" value="${b.totalBudget}" required />
        </div>
        <div class="field">
          <label for="style-select">Travel Style</label>
          <select id="style-select">
            ${['budget', 'mid-range', 'luxury', 'adventure', 'family', 'relaxation', 'solo']
              .map(
                (st) =>
                  `<option value="${st}" ${st === s.travelStyle ? 'selected' : ''}>${st}</option>`
              )
              .join('')}
          </select>
        </div>
        <button type="submit" ${isLoading ? 'disabled' : ''}>
          ${isLoading ? 'Regenerating...' : 'Regenerate Itinerary'}
        </button>
      </form>
    </div>

    ${(currentData.itinerary ?? [])
      .map(
        (day) => `
      <div class="card day-card">
        <div class="header">
          <div>
            <strong>Day ${day.dayNumber}: ${esc(day.theme)}</strong>
            <div class="subtitle">${esc(day.date)}</div>
          </div>
          <span class="badge">
            ${
              day.weather.available
                ? `${esc(day.weather.condition)} · ${day.weather.minTempC}°–${day.weather.maxTempC}°C`
                : 'Forecast unavailable'
            }
          </span>
        </div>
        ${
          day.weather.advisory
            ? `<p class="subtitle" style="margin-top:8px;">Weather note: ${esc(day.weather.advisory)}</p>`
            : day.weather.note
            ? `<p class="subtitle" style="margin-top:8px;">${esc(day.weather.note)}</p>`
            : ''
        }
        ${renderSlot('Morning', day.morning)}
        ${renderSlot('Afternoon', day.afternoon)}
        ${renderSlot('Evening', day.evening)}
        <p class="subtitle" style="margin-top:8px;"><strong>Backup:</strong> ${esc(day.weatherAlternative)}</p>
      </div>
    `
      )
      .join('')}

    ${
      (currentData.recommendedPlaces ?? []).length > 0
        ? `
      <div class="card">
        <h2 class="title" style="font-size:1rem;margin-bottom:8px;">Nearby Documented Places (Wikipedia GeoSearch)</h2>
        <ul style="margin:0;padding-left:18px;font-size:0.875rem;">
          ${(currentData.recommendedPlaces ?? [])
            .map(
              (p) =>
                `<li><a href="${esc(p.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(
                  p.name
                )}</a> (${(p.distanceMeters / 1000).toFixed(1)} km)</li>`
            )
            .join('')}
        </ul>
      </div>
    `
        : ''
    }
  `;

  const form = document.getElementById('regen-form');
  form?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!currentData?.tripSummary || !currentData?.budget || isLoading) return;
    const budgetEl = document.getElementById('budget-input') as HTMLInputElement;
    const styleEl = document.getElementById('style-select') as HTMLSelectElement;
    const newBudget = Number(budgetEl.value);
    if (!Number.isFinite(newBudget) || newBudget <= 0) return;

    isLoading = true;
    render();
    try {
      const res = await app.callServerTool({
        name: 'create_travel_itinerary',
        arguments: {
          destination: currentData.tripSummary.destination,
          countryCode: currentData.tripSummary.countryCode || undefined,
          startDate: currentData.tripSummary.startDate,
          days: currentData.tripSummary.days,
          travelers: currentData.tripSummary.travelers,
          budget: newBudget,
          currency: currentData.budget.currency,
          travelStyle: styleEl.value,
          interests: currentData.tripSummary.interests,
        },
      });
      applyToolResult(res);
    } catch (err) {
      root.insertAdjacentHTML(
        'afterbegin',
        `<div class="warning">Regeneration failed: ${esc(
          err instanceof Error ? err.message : String(err)
        )}</div>`
      );
    } finally {
      isLoading = false;
      render();
    }
  });
}

function applyToolResult(result: { structuredContent?: unknown; content?: Array<{ type: string; text?: string }> }) {
  if (result.structuredContent && typeof result.structuredContent === 'object') {
    currentData = result.structuredContent as ItineraryData;
    render();
    return;
  }
  const textBlock = result.content?.find((c) => c.type === 'text' && c.text);
  if (textBlock?.text) {
    try {
      currentData = JSON.parse(textBlock.text) as ItineraryData;
      render();
    } catch {
      root.innerHTML = `<div class="card"><pre>${esc(textBlock.text)}</pre></div>`;
    }
  }
}

app.ontoolresult = (result) => {
  applyToolResult(result);
};

app.onhostcontextchanged = (ctx) => {
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (ctx.styles?.css?.fonts) applyHostFonts(ctx.styles.css.fonts);
};

app.connect().then(() => {
  const ctx = app.getHostContext();
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (ctx?.styles?.css?.fonts) applyHostFonts(ctx.styles.css.fonts);
});
