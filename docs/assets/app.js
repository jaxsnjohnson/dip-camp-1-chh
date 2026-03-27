const DATA_ENDPOINTS = {
  board: "data/board-state.json",
  districts: "data/districts.json",
  sites: "data/sites.json",
  assets: "data/assets.json",
  archive: "data/archive.json",
  npcs: "data/npcs.json",
  players: "data/players.json",
  factions: "data/factions.json",
  docs: "data/doc-index.json"
};

const STORAGE_KEY = "prelude-to-iron-dashboard-state-v1";
const VIEWS = [
  "dashboard",
  "map",
  "districts",
  "assets",
  "players",
  "factions",
  "sites",
  "archive",
  "npcs",
  "docs"
];

const VIEW_LABELS = {
  dashboard: "Dashboard",
  map: "Map",
  districts: "Districts",
  assets: "Assets",
  players: "Players",
  factions: "Factions",
  sites: "Sites",
  archive: "Archive",
  npcs: "NPCs",
  docs: "Docs"
};

const DEFAULT_STATE = {
  activeView: "dashboard",
  pinned: [],
  drawer: null,
  filters: {
    assetController: "all",
    assetDistrict: "all",
    assetVisibility: "all",
    assetSearch: "",
    mapMode: "none",
    mapValue: "all",
    npcDistrict: "all",
    npcLane: "all"
  },
  collapsedSections: {}
};

const app = {
  data: null,
  indexes: null,
  state: loadPersistentState(),
  searchQuery: "",
  mapSvgText: null
};

const dom = {
  main: document.getElementById("main-content"),
  drawer: document.getElementById("detail-drawer"),
  statusStrip: document.getElementById("status-strip"),
  clearSearch: document.getElementById("clear-search"),
  globalSearch: document.getElementById("global-search")
};

document.addEventListener("DOMContentLoaded", init);

async function init() {
  bindGlobalEvents();
  renderLoadingState("Loading control board...");

  try {
    app.data = await loadAllData();
    app.indexes = buildIndexes(app.data);
    render();
  } catch (error) {
    renderErrorState(error);
  }
}

function bindGlobalEvents() {
  document.addEventListener("click", handleGlobalClick);
  document.addEventListener("change", handleGlobalChange);

  dom.globalSearch.addEventListener("input", () => {
    app.searchQuery = dom.globalSearch.value.trim();
    renderMain();
  });

  document.addEventListener("input", (event) => {
    const filterKey = event.target.dataset.filterKey;
    if (!filterKey) {
      return;
    }
    if (event.target.tagName === "INPUT") {
      app.state.filters[filterKey] = event.target.value;
      persistState();
      renderMain();
    }
  });

  dom.clearSearch.addEventListener("click", () => {
    app.searchQuery = "";
    dom.globalSearch.value = "";
    renderMain();
  });
}

function handleGlobalClick(event) {
  const navButton = event.target.closest("[data-view]");
  if (navButton) {
    setActiveView(navButton.dataset.view);
    return;
  }

  const openButton = event.target.closest("[data-open-type]");
  if (openButton) {
    const openView = openButton.dataset.openView;
    if (openView) {
      app.state.activeView = openView;
    }
    app.state.drawer = { type: openButton.dataset.openType, id: openButton.dataset.openId };
    persistState();
    if (openView) {
      render();
    } else {
      renderDrawer();
    }
    return;
  }

  const pinButton = event.target.closest("[data-pin-key]");
  if (pinButton) {
    togglePinned(pinButton.dataset.pinKey);
    render();
    return;
  }

  const collapseButton = event.target.closest("[data-collapse]");
  if (collapseButton) {
    toggleCollapsed(collapseButton.dataset.collapse);
    renderMain();
    return;
  }

  const closeDrawerButton = event.target.closest("[data-close-drawer]");
  if (closeDrawerButton) {
    app.state.drawer = null;
    persistState();
    renderDrawer();
  }
}

function handleGlobalChange(event) {
  const filterKey = event.target.dataset.filterKey;
  if (!filterKey) {
    return;
  }

  app.state.filters[filterKey] = event.target.value;

  if (filterKey === "mapMode") {
    app.state.filters.mapValue = "all";
  }

  persistState();
  renderMain();
}

async function loadAllData() {
  const entries = await Promise.all(
    Object.entries(DATA_ENDPOINTS).map(async ([key, path]) => {
      const response = await fetch(path);
      if (!response.ok) {
        throw new Error(`Failed to load ${path}: ${response.status}`);
      }
      return [key, await response.json()];
    })
  );

  return Object.fromEntries(entries);
}

function buildIndexes(data) {
  const byId = (items) => Object.fromEntries(items.map((item) => [item.id, item]));
  const groupByDistrict = (items, districtField = "district_ids") => {
    const grouped = {};
    items.forEach((item) => {
      const districts = item[districtField] || [];
      districts.forEach((districtId) => {
        if (!grouped[districtId]) {
          grouped[districtId] = [];
        }
        grouped[districtId].push(item);
      });
    });
    return grouped;
  };

  const siteToAssets = {};
  data.assets.forEach((asset) => {
    (asset.site_ids || []).forEach((siteId) => {
      if (!siteToAssets[siteId]) {
        siteToAssets[siteId] = [];
      }
      siteToAssets[siteId].push(asset);
    });
  });

  const districtToSites = groupByDistrict(
    data.sites.map((site) => ({ ...site, district_ids: [site.district_id] }))
  );

  const districtToAssets = groupByDistrict(data.assets);
  const districtToNpcs = groupByDistrict(data.npcs);

  return {
    districtsById: byId(data.districts),
    sitesById: byId(data.sites),
    assetsById: byId(data.assets),
    archiveById: byId(data.archive),
    playersById: byId(data.players),
    factionsById: byId(data.factions),
    docsById: byId(data.docs),
    districtToSites,
    districtToAssets,
    districtToNpcs,
    siteToAssets
  };
}

function render() {
  renderStatusStrip();
  renderNavState();
  renderMain();
  renderDrawer();
}

function renderStatusStrip() {
  const board = app.data.board;
  const trackerTone = toneForValue(
    board.trackers.find((tracker) => tracker.id === "global-tension").value,
    6
  );

  dom.statusStrip.innerHTML = [
    renderStatusChip("Current Day", board.current_day),
    renderStatusChip("Static", board.static_state, toneForStatic(board.static_state)),
    renderStatusChip("Haze Candidate", board.pressure_beats.haze_candidate),
    renderStatusChip("Shroud Candidate", board.pressure_beats.shroud_candidate),
    renderStatusChip("War Clock", `${board.trackers[0].value}/6`, trackerTone)
  ].join("");
}

function renderNavState() {
  document.querySelectorAll(".nav-button").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === app.state.activeView);
  });
}

function renderMain() {
  if (!app.data) {
    return;
  }

  if (app.searchQuery) {
    dom.main.innerHTML = renderSearchView(app.searchQuery);
    return;
  }

  switch (app.state.activeView) {
    case "dashboard":
      dom.main.innerHTML = renderDashboardView();
      break;
    case "map":
      dom.main.innerHTML = renderMapView();
      hydrateMap();
      break;
    case "districts":
      dom.main.innerHTML = renderDistrictsView();
      break;
    case "assets":
      dom.main.innerHTML = renderAssetsView();
      break;
    case "players":
      dom.main.innerHTML = renderPlayersView();
      break;
    case "factions":
      dom.main.innerHTML = renderFactionsView();
      break;
    case "sites":
      dom.main.innerHTML = renderSitesView();
      break;
    case "archive":
      dom.main.innerHTML = renderArchiveView();
      break;
    case "npcs":
      dom.main.innerHTML = renderNpcsView();
      break;
    case "docs":
      dom.main.innerHTML = renderDocsView();
      break;
    default:
      dom.main.innerHTML = renderDashboardView();
  }
}

function renderDrawer() {
  if (!app.state.drawer) {
    dom.drawer.innerHTML = `
      <div class="drawer-empty">
        <p class="drawer-eyebrow">Detail Drawer</p>
        <h2>Select a district, site, asset, player, faction, archive component, NPC, or doc.</h2>
        <p>The drawer will keep linked information visible while you move through the board.</p>
      </div>
    `;
    return;
  }

  const entity = resolveEntity(app.state.drawer.type, app.state.drawer.id);
  if (!entity) {
    dom.drawer.innerHTML = `
      <div class="drawer-empty">
        <p class="drawer-eyebrow">Detail Drawer</p>
        <h2>The selected item no longer matches the current data.</h2>
      </div>
    `;
    return;
  }

  dom.drawer.innerHTML = renderDrawerBody(app.state.drawer.type, entity);
}

function renderDashboardView() {
  const { board, districts, players, factions, docs } = app.data;
  const pinned = renderPinnedCards();
  const recentDocs = docs.filter((doc) => doc.recent).slice(0, 6);

  return `
    ${renderViewHeader(
      "Dashboard",
      "A fast operational read on the hidden board: trackers, pressure, alerts, players, factions, and recent source docs."
    )}
    <div class="section-stack">
      ${pinned}
      ${renderPanel(
        "dashboard-trackers",
        "Global Trackers",
        `
          <div class="metrics-grid">
            ${board.trackers.map((tracker) => renderTrackerCard(tracker)).join("")}
          </div>
        `
      )}
      ${renderPanel(
        "dashboard-alerts",
        "Operational Alerts",
        `
          <div class="entity-grid">
            ${board.alerts.map((alert) => renderAlertCard(alert)).join("")}
          </div>
        `
      )}
      ${renderPanel(
        "dashboard-districts",
        "District Pressure Summary",
        `
          <div class="district-grid">
            ${districts.map((district) => renderDistrictCard(district, true)).join("")}
          </div>
        `
      )}
      ${renderPanel(
        "dashboard-players",
        "Player Lanes",
        `
          <div class="entity-grid">
            ${players.map((player) => renderPlayerCard(player, true)).join("")}
          </div>
        `
      )}
      ${renderPanel(
        "dashboard-factions",
        "Faction Quick Jumps",
        `
          <div class="entity-grid">
            ${factions.map((faction) => renderFactionCard(faction, true)).join("")}
          </div>
        `
      )}
      ${renderPanel(
        "dashboard-docs",
        "Recent Source Docs",
        `
          <div class="doc-grid">
            ${recentDocs.map((doc) => renderDocCard(doc)).join("")}
          </div>
        `
      )}
    </div>
  `;
}

function renderMapView() {
  const highlightOptions = renderMapHighlightOptions();
  const highlightSummary = renderMapHighlightSummary();

  return `
    ${renderViewHeader(
      "Map",
      "District-scale visual board with site markers, highlight filters, and jump links into the hidden campaign state."
    )}
    <div class="map-shell">
      <div class="map-stage">
        <div class="filter-row">
          <label>
            <span class="mini-label">Highlight Mode</span>
            <select data-filter-key="mapMode">
              <option value="none" ${selected(app.state.filters.mapMode === "none")}>No highlight</option>
              <option value="controller" ${selected(app.state.filters.mapMode === "controller")}>Faction / Controller</option>
              <option value="player" ${selected(app.state.filters.mapMode === "player")}>Player lane</option>
              <option value="assetType" ${selected(app.state.filters.mapMode === "assetType")}>Asset class</option>
            </select>
          </label>
          <label>
            <span class="mini-label">Filter Value</span>
            <select data-filter-key="mapValue">
              ${highlightOptions}
            </select>
          </label>
        </div>
        <div id="map-host" class="map-host loading-state">Loading district network...</div>
      </div>
      <aside class="map-sidebar">
        <div class="section-stack">
          <div class="detail-card">
            <p class="mini-label">Highlight Read</p>
            <div class="legend-grid">
              ${highlightSummary}
            </div>
          </div>
          <div class="detail-card">
            <p class="mini-label">Usage</p>
            <ul class="compact-list">
              <li>Click a district node to inspect its sites, assets, NPCs, and source doc.</li>
              <li>Click a site marker to trace linked assets and archive custody.</li>
              <li>Use highlight filters to follow one controller, one player lane, or one asset class.</li>
            </ul>
          </div>
        </div>
      </aside>
    </div>
  `;
}

function renderDistrictsView() {
  return `
    ${renderViewHeader(
      "Districts",
      "District cards for mood, controller, adjacency, and action profile."
    )}
    <div class="district-grid">
      ${app.data.districts.map((district) => renderDistrictCard(district, false)).join("")}
    </div>
  `;
}

function renderAssetsView() {
  const assetTypes = unique(app.data.assets.map((asset) => asset.type));
  const visibleAssets = filterAssets();

  return `
    ${renderViewHeader(
      "Assets",
      "Filterable asset roster keyed by controller, district, visibility, and current task."
    )}
    <div class="table-shell">
      <div class="panel-content">
        <div class="filter-row">
          <label>
            <span class="mini-label">Controller</span>
            <select data-filter-key="assetController">
              <option value="all" ${selected(app.state.filters.assetController === "all")}>All controllers</option>
              ${unique(app.data.assets.map((asset) => asset.controller))
                .map(
                  (controller) =>
                    `<option value="${escapeHtml(controller)}" ${selected(
                      app.state.filters.assetController === controller
                    )}>${escapeHtml(controller)}</option>`
                )
                .join("")}
            </select>
          </label>
          <label>
            <span class="mini-label">District</span>
            <select data-filter-key="assetDistrict">
              <option value="all" ${selected(app.state.filters.assetDistrict === "all")}>All districts</option>
              ${app.data.districts
                .map(
                  (district) =>
                    `<option value="${district.id}" ${selected(
                      app.state.filters.assetDistrict === district.id
                    )}>${district.id} ${escapeHtml(district.name)}</option>`
                )
                .join("")}
            </select>
          </label>
          <label>
            <span class="mini-label">Visibility</span>
            <select data-filter-key="assetVisibility">
              <option value="all" ${selected(app.state.filters.assetVisibility === "all")}>All visibility</option>
              ${unique(app.data.assets.map((asset) => asset.visibility))
                .map(
                  (visibility) =>
                    `<option value="${escapeHtml(visibility)}" ${selected(
                      app.state.filters.assetVisibility === visibility
                    )}>${escapeHtml(visibility)}</option>`
                )
                .join("")}
            </select>
          </label>
          <label>
            <span class="mini-label">Search Assets</span>
            <input data-filter-key="assetSearch" value="${escapeHtml(app.state.filters.assetSearch)}" placeholder="Search WTC-03, courier, Nightglass..." />
          </label>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Asset</th>
            <th>Controller</th>
            <th>Location</th>
            <th>Visibility</th>
            <th>Task</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          ${visibleAssets.map((asset) => renderAssetRow(asset)).join("")}
        </tbody>
      </table>
    </div>
    ${
      visibleAssets.length === 0
        ? `<div class="empty-state">No assets match the current filters.</div>`
        : ""
    }
    <div class="helper-text">Asset classes currently in use: ${assetTypes.map((type) => `<code>${escapeHtml(type)}</code>`).join(", ")}</div>
  `;
}

function renderPlayersView() {
  return `
    ${renderViewHeader(
      "Players",
      "Each player lane summarized by ground, NPC trust map, and opening options."
    )}
    <div class="entity-grid">
      ${app.data.players.map((player) => renderPlayerCard(player, false)).join("")}
    </div>
  `;
}

function renderFactionsView() {
  return `
    ${renderViewHeader(
      "Factions",
      "Operational summaries keyed by active assets, priority sites, and escalation pressure."
    )}
    <div class="entity-grid">
      ${app.data.factions.map((faction) => renderFactionCard(faction, false)).join("")}
    </div>
  `;
}

function renderSitesView() {
  return `
    ${renderViewHeader(
      "Sites",
      "Stable site registry linking conflict points back to districts, assets, and archive custody."
    )}
    <div class="entity-grid">
      ${app.data.sites.map((site) => renderSiteCard(site)).join("")}
    </div>
  `;
}

function renderArchiveView() {
  return `
    ${renderViewHeader(
      "Archive",
      "Automatica archive components, authenticity state, and genuine backup paths."
    )}
    <div class="entity-grid">
      ${app.data.archive.map((component) => renderArchiveCard(component)).join("")}
    </div>
  `;
}

function renderNpcsView() {
  const visibleNpcs = filterNpcs();

  return `
    ${renderViewHeader(
      "NPCs",
      "Named operational cast by district and access lane."
    )}
    <div class="table-shell">
      <div class="panel-content">
        <div class="filter-row">
          <label>
            <span class="mini-label">District</span>
            <select data-filter-key="npcDistrict">
              <option value="all" ${selected(app.state.filters.npcDistrict === "all")}>All districts</option>
              ${app.data.districts
                .map(
                  (district) =>
                    `<option value="${district.id}" ${selected(
                      app.state.filters.npcDistrict === district.id
                    )}>${district.id} ${escapeHtml(district.name)}</option>`
                )
                .join("")}
            </select>
          </label>
          <label>
            <span class="mini-label">Lane</span>
            <select data-filter-key="npcLane">
              <option value="all" ${selected(app.state.filters.npcLane === "all")}>All lanes</option>
              ${unique(app.data.npcs.map((npc) => npc.lane))
                .map(
                  (lane) =>
                    `<option value="${escapeHtml(lane)}" ${selected(
                      app.state.filters.npcLane === lane
                    )}>${escapeHtml(lane)}</option>`
                )
                .join("")}
            </select>
          </label>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>NPC</th>
            <th>Lane</th>
            <th>District</th>
            <th>Public Loyalty</th>
            <th>Known By</th>
          </tr>
        </thead>
        <tbody>
          ${visibleNpcs.map((npc) => renderNpcRow(npc)).join("")}
        </tbody>
      </table>
    </div>
    ${
      visibleNpcs.length === 0
        ? `<div class="empty-state">No NPCs match the current filters.</div>`
        : ""
    }
  `;
}

function renderDocsView() {
  return `
    ${renderViewHeader(
      "Docs",
      "Source index linking browser summaries back to the markdown canon."
    )}
    <div class="doc-grid">
      ${app.data.docs.map((doc) => renderDocCard(doc)).join("")}
    </div>
  `;
}

function renderSearchView(query) {
  const groups = buildSearchGroups(query);
  const groupNames = Object.keys(groups);

  return `
    ${renderViewHeader(
      `Search: ${escapeHtml(query)}`,
      "Cross-entity search across districts, sites, assets, archive components, players, factions, NPCs, and docs."
    )}
    ${
      groupNames.length === 0
        ? `<div class="empty-state">No matches found for <code>${escapeHtml(query)}</code>.</div>`
        : `<div class="search-results">
            ${groupNames
              .map(
                (group) => `
                  <section class="search-group">
                    <div class="panel-header">
                      <h3 class="panel-title">${escapeHtml(group)}</h3>
                      <span class="chip">${groups[group].length} match${groups[group].length > 1 ? "es" : ""}</span>
                    </div>
                    ${groups[group].map((item) => renderSearchRow(item)).join("")}
                  </section>
                `
              )
              .join("")}
          </div>`
    }
  `;
}

function renderViewHeader(title, description) {
  return `
    <div class="view-header">
      <div>
        <p class="eyebrow">${escapeHtml(VIEW_LABELS[app.state.activeView] || "Control Board")}</p>
        <h2>${escapeHtml(title)}</h2>
        <p>${escapeHtml(description)}</p>
      </div>
    </div>
  `;
}

function renderPanel(id, title, content) {
  const collapsed = Boolean(app.state.collapsedSections[id]);
  return `
    <section class="panel ${collapsed ? "hidden-panel" : ""}">
      <div class="panel-header">
        <h3 class="panel-title">${escapeHtml(title)}</h3>
        <button class="collapse-button" type="button" data-collapse="${id}">
          ${collapsed ? "Expand" : "Collapse"}
        </button>
      </div>
      <div class="panel-content">${content}</div>
    </section>
  `;
}

function renderTrackerCard(tracker) {
  return `
    <article class="metric-card">
      <p class="mini-label">${escapeHtml(tracker.label)}</p>
      <div class="metric-value">${tracker.value}<small> / ${tracker.max}</small></div>
      <p class="metric-meta">${escapeHtml(tracker.state_text)}</p>
      <div class="metric-footer">
        ${renderChip(`Tone`, trackerToneText(tracker.value, tracker.max), toneForValue(tracker.value, tracker.max))}
        ${sourceLink(tracker.source_path)}
      </div>
    </article>
  `;
}

function renderAlertCard(alert) {
  return `
    <article class="entity-card">
      <div class="card-title-row">
        <div>
          <p class="mini-label">Alert</p>
          <h3 class="card-title">${escapeHtml(alert.label)}</h3>
        </div>
        ${renderChip(alert.severity, alert.severity.toUpperCase(), alert.severity)}
      </div>
      <div class="card-footer">
        ${alert.links
          .map((link) => {
            const [type, id] = link.split(":");
            return entityButton(type, id, `${id}`, type === "district" || type === "site" ? "map" : type === "asset" ? "assets" : "");
          })
          .join("")}
      </div>
    </article>
  `;
}

function renderDistrictCard(district, compact) {
  const linkedSites = app.indexes.districtToSites[district.id] || [];
  const linkedAssets = app.indexes.districtToAssets[district.id] || [];
  return `
    <article class="district-card" data-pressure="${district.pressure_rating}">
      <div class="card-title-row">
        <div>
          <p class="mini-label">${district.id}</p>
          <h3 class="card-title">${escapeHtml(district.name)}</h3>
          <p class="card-subtitle">${escapeHtml(district.mood)} · ${escapeHtml(district.controller)}</p>
        </div>
        ${renderPinButton(`district:${district.id}`)}
      </div>
      <div class="card-meta">
        <p><strong>Links:</strong> ${district.links.map((link) => `<code>${link}</code>`).join(", ")}</p>
        <p><strong>Pressure:</strong> ${district.pressure_rating}/4</p>
      </div>
      ${
        compact
          ? ""
          : `
            <ul class="detail-list">
              <li><strong>Easy:</strong> ${escapeHtml(district.easy_actions.join(", "))}</li>
              <li><strong>Risky:</strong> ${escapeHtml(district.risky_actions.join(", "))}</li>
              <li><strong>Conspicuous:</strong> ${escapeHtml(district.conspicuous_actions.join(", "))}</li>
            </ul>
          `
      }
      <div class="card-footer">
        ${entityButton("district", district.id, "Open", "map")}
        ${linkedSites.length ? entityButton("site", linkedSites[0].id, `${linkedSites.length} site${linkedSites.length > 1 ? "s" : ""}`, "sites") : ""}
        ${linkedAssets.length ? entityButton("asset", linkedAssets[0].id, `${linkedAssets.length} asset${linkedAssets.length > 1 ? "s" : ""}`, "assets") : ""}
        ${sourceLink(district.source_path)}
      </div>
    </article>
  `;
}

function renderPlayerCard(player, compact) {
  const playerStatus = app.data.board.player_statuses.find((status) => status.id === player.id);
  return `
    <article class="entity-card">
      <div class="card-title-row">
        <div>
          <p class="mini-label">${escapeHtml(player.role)}</p>
          <h3 class="card-title">${escapeHtml(player.name)}</h3>
          ${
            playerStatus
              ? `<p class="card-subtitle">Readiness ${playerStatus.readiness} · Exposure ${playerStatus.exposure}</p>`
              : ""
          }
        </div>
        ${renderPinButton(`player:${player.id}`)}
      </div>
      <ul class="compact-list">
        <li><strong>Strong ground:</strong> ${player.strong_districts.map((districtId) => `<code>${districtId}</code>`).join(", ")}</li>
        <li><strong>Risky ground:</strong> ${player.risky_districts.map((districtId) => `<code>${districtId}</code>`).join(", ")}</li>
        <li><strong>Faultline:</strong> ${escapeHtml(player.cabinet_faultline || "No cabinet faultline mirrored.")}</li>
        ${
          compact
            ? ""
            : `<li><strong>Trust:</strong> ${escapeHtml(player.trust_npcs.join(", "))}</li>
               <li><strong>Suspect:</strong> ${escapeHtml(player.suspect_npcs.join(", "))}</li>
               <li><strong>Inner circle:</strong> ${escapeHtml(player.inner_circle_style || "No summary mirrored.")}</li>
               <li><strong>Notable:</strong> ${escapeHtml((player.notable_figures || []).join(", "))}</li>`
        }
      </ul>
      <div class="card-footer">
        ${entityButton("player", player.id, "Open", "players")}
        ${entityButton("faction", factionIdForPlayer(player.id), "Faction", "factions")}
        ${sourceLink(player.source_path)}
        ${player.inner_circle_path ? sourceLink(player.inner_circle_path, "Cabinet") : ""}
      </div>
    </article>
  `;
}

function renderFactionCard(faction, compact) {
  return `
    <article class="entity-card">
      <div class="card-title-row">
        <div>
          <p class="mini-label">Faction</p>
          <h3 class="card-title">${escapeHtml(faction.name)}</h3>
          <p class="card-subtitle">Primary districts ${faction.primary_districts.map((districtId) => `<code>${districtId}</code>`).join(", ")}</p>
        </div>
        ${renderPinButton(`faction:${faction.id}`)}
      </div>
      <ul class="compact-list">
        <li><strong>Priority sites:</strong> ${faction.priority_sites.map((siteId) => `<code>${siteId}</code>`).join(", ")}</li>
        <li><strong>Assets:</strong> ${faction.active_assets.map((assetId) => `<code>${assetId}</code>`).join(", ")}</li>
        <li><strong>Faultline:</strong> ${escapeHtml(faction.cabinet_faultline || "No leadership faultline mirrored.")}</li>
        ${
          compact
            ? ""
            : `<li><strong>Leadership:</strong> ${escapeHtml(faction.leadership_summary || "No summary mirrored.")}</li>
               <li><strong>Active ops:</strong> ${escapeHtml(faction.active_operations.join(" | "))}</li>
               <li><strong>Escalation:</strong> ${escapeHtml(faction.escalation_pressures.join(" | "))}</li>`
        }
      </ul>
      <div class="card-footer">
        ${entityButton("faction", faction.id, "Open", "factions")}
        ${sourceLink(faction.source_path)}
        ${faction.leadership_path ? sourceLink(faction.leadership_path, "Leadership") : ""}
      </div>
    </article>
  `;
}

function renderSiteCard(site) {
  const linkedAssets = app.indexes.siteToAssets[site.id] || [];
  return `
    <article class="entity-card">
      <div class="card-title-row">
        <div>
          <p class="mini-label">${site.id}</p>
          <h3 class="card-title">${escapeHtml(site.name)}</h3>
          <p class="card-subtitle">${escapeHtml(site.controller)} · ${site.district_id}</p>
        </div>
        ${renderPinButton(`site:${site.id}`)}
      </div>
      <p class="card-meta">${escapeHtml(site.operational_value)}</p>
      <div class="card-footer">
        ${entityButton("site", site.id, "Open", "sites")}
        ${entityButton("district", site.district_id, site.district_id, "map")}
        ${
          linkedAssets.length
            ? entityButton("asset", linkedAssets[0].id, `${linkedAssets.length} linked asset${linkedAssets.length > 1 ? "s" : ""}`, "assets")
            : ""
        }
        ${sourceLink(site.source_path)}
      </div>
    </article>
  `;
}

function renderArchiveCard(component) {
  return `
    <article class="entity-card">
      <div class="card-title-row">
        <div>
          <p class="mini-label">${component.id}</p>
          <h3 class="card-title">${escapeHtml(component.name)}</h3>
          <p class="card-subtitle">${escapeHtml(component.authenticity)} · ${escapeHtml(component.controller)}</p>
        </div>
        ${renderPinButton(`archive:${component.id}`)}
      </div>
      <p class="card-meta"><strong>Custody:</strong> ${escapeHtml(component.custody)}</p>
      <p class="card-meta">${escapeHtml(component.notes)}</p>
      <ul class="compact-list">
        ${
          component.backup_paths.length
            ? component.backup_paths.map((path) => `<li>${escapeHtml(path)}</li>`).join("")
            : `<li>No genuine backup path listed in the current mirror.</li>`
        }
      </ul>
      <div class="card-footer">
        ${entityButton("archive", component.id, "Open", "archive")}
        ${sourceLink(component.source_path)}
      </div>
    </article>
  `;
}

function renderDocCard(doc) {
  return `
    <article class="doc-card">
      <div class="card-title-row">
        <div>
          <p class="mini-label">${escapeHtml(doc.category)}</p>
          <h3 class="card-title">${escapeHtml(doc.title)}</h3>
        </div>
        ${renderPinButton(`doc:${doc.id}`)}
      </div>
      <p class="card-meta">${escapeHtml(doc.summary)}</p>
      <div class="card-footer">
        ${entityButton("doc", doc.id, "Inspect", "docs")}
        ${sourceLink(doc.path)}
      </div>
    </article>
  `;
}

function renderAssetRow(asset) {
  return `
    <tr>
      <td>
        ${buttonLink(asset.name, "asset", asset.id, "assets")}
        <div class="helper-text mono">${asset.id}</div>
      </td>
      <td>${escapeHtml(asset.controller)}<div class="helper-text">${escapeHtml(asset.type)}</div></td>
      <td>${escapeHtml(asset.location)}</td>
      <td>${renderChip("Visibility", asset.visibility, visibilityTone(asset.visibility))}</td>
      <td>${escapeHtml(asset.task)}</td>
      <td>${escapeHtml(asset.stress_notes)}</td>
    </tr>
  `;
}

function renderNpcRow(npc) {
  return `
    <tr>
      <td>
        ${buttonLink(npc.name, "npc", npc.name, "npcs")}
        <div class="helper-text">${escapeHtml(npc.role)}</div>
      </td>
      <td>${escapeHtml(npc.lane)}</td>
      <td>${npc.district_ids.map((districtId) => `<code>${districtId}</code>`).join(", ")}</td>
      <td>${escapeHtml(npc.public_loyalty)}</td>
      <td>${escapeHtml(npc.known_by.join(", "))}</td>
    </tr>
  `;
}

function renderSearchRow(item) {
  return `
    <div class="search-row">
      <div>
        <p class="mini-label">${escapeHtml(item.group)}</p>
        <h3 class="card-title">${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.summary)}</p>
      </div>
      <div class="inline-links">
        ${item.action}
      </div>
    </div>
  `;
}

function renderDrawerBody(type, entity) {
  if (type === "district") {
    return renderDistrictDrawer(entity);
  }
  if (type === "site") {
    return renderSiteDrawer(entity);
  }
  if (type === "asset") {
    return renderAssetDrawer(entity);
  }
  if (type === "player") {
    return renderPlayerDrawer(entity);
  }
  if (type === "faction") {
    return renderFactionDrawer(entity);
  }
  if (type === "archive") {
    return renderArchiveDrawer(entity);
  }
  if (type === "npc") {
    return renderNpcDrawer(entity);
  }
  if (type === "doc") {
    return renderDocDrawer(entity);
  }
  return `<div class="drawer-empty"><h2>No detail available.</h2></div>`;
}

function renderDistrictDrawer(district) {
  const sites = app.indexes.districtToSites[district.id] || [];
  const assets = app.indexes.districtToAssets[district.id] || [];
  const npcs = app.indexes.districtToNpcs[district.id] || [];
  const players = app.data.players.filter(
    (player) =>
      player.strong_districts.includes(district.id) || player.risky_districts.includes(district.id)
  );

  return renderDrawerLayout(
    district.id,
    district.name,
    `Mood ${district.mood} · Controller ${district.controller}`,
    [
      renderDrawerSection(
        "Action Profile",
        `
          <ul class="detail-list">
            <li><strong>Easy:</strong> ${escapeHtml(district.easy_actions.join(", "))}</li>
            <li><strong>Risky:</strong> ${escapeHtml(district.risky_actions.join(", "))}</li>
            <li><strong>Conspicuous:</strong> ${escapeHtml(district.conspicuous_actions.join(", "))}</li>
            <li><strong>Links:</strong> ${district.links.map((link) => entityButton("district", link, link, "map")).join(" ")}</li>
          </ul>
        `
      ),
      renderDrawerSection(
        "Linked Sites",
        sites.length
          ? sites.map((site) => entityButton("site", site.id, `${site.id} ${site.name}`, "sites")).join(" ")
          : "No mapped sites."
      ),
      renderDrawerSection(
        "Linked Assets",
        assets.length
          ? assets.map((asset) => entityButton("asset", asset.id, `${asset.id} ${asset.name}`, "assets")).join(" ")
          : "No mapped assets."
      ),
      renderDrawerSection(
        "Known NPCs",
        npcs.length
          ? npcs.map((npc) => entityButton("npc", npc.name, npc.name, "npcs")).join(" ")
          : "No NPCs mirrored for this district."
      ),
      renderDrawerSection(
        "Player Pressure",
        players.length
          ? players.map((player) => entityButton("player", player.id, player.name, "players")).join(" ")
          : "No direct player lane mapped."
      )
    ],
    district.source_path
  );
}

function renderSiteDrawer(site) {
  const district = app.indexes.districtsById[site.district_id];
  const assets = app.indexes.siteToAssets[site.id] || [];
  const archiveComponents = app.data.archive.filter((component) =>
    `${component.custody} ${component.backup_paths.join(" ")}`.includes(site.id)
  );

  return renderDrawerLayout(
    site.id,
    site.name,
    `${site.controller} · ${site.district_id}`,
    [
      renderDrawerSection("Operational Value", `<p>${escapeHtml(site.operational_value)}</p>`),
      renderDrawerSection(
        "District",
        district ? entityButton("district", district.id, `${district.id} ${district.name}`, "map") : "Unknown"
      ),
      renderDrawerSection(
        "Linked Assets",
        assets.length
          ? assets.map((asset) => entityButton("asset", asset.id, `${asset.id} ${asset.name}`, "assets")).join(" ")
          : "No linked assets."
      ),
      renderDrawerSection(
        "Archive Links",
        archiveComponents.length
          ? archiveComponents
              .map((component) => entityButton("archive", component.id, `${component.id} ${component.name}`, "archive"))
              .join(" ")
          : "No archive component or backup path mirrored here."
      )
    ],
    site.source_path
  );
}

function renderAssetDrawer(asset) {
  const districts = asset.district_ids
    .map((districtId) => app.indexes.districtsById[districtId])
    .filter(Boolean);
  const sites = (asset.site_ids || []).map((siteId) => app.indexes.sitesById[siteId]).filter(Boolean);

  return renderDrawerLayout(
    asset.id,
    asset.name,
    `${asset.controller} · ${asset.type}`,
    [
      renderDrawerSection(
        "Operational State",
        `
          <ul class="detail-list">
            <li><strong>Location:</strong> ${escapeHtml(asset.location)}</li>
            <li><strong>Reliability:</strong> ${escapeHtml(asset.reliability)}</li>
            <li><strong>Visibility:</strong> ${escapeHtml(asset.visibility)}</li>
            <li><strong>Task:</strong> ${escapeHtml(asset.task)}</li>
            <li><strong>Stress:</strong> ${escapeHtml(asset.stress_notes)}</li>
          </ul>
        `
      ),
      renderDrawerSection(
        "District Links",
        districts.length
          ? districts.map((district) => entityButton("district", district.id, `${district.id} ${district.name}`, "map")).join(" ")
          : "No district links."
      ),
      renderDrawerSection(
        "Site Links",
        sites.length
          ? sites.map((site) => entityButton("site", site.id, `${site.id} ${site.name}`, "sites")).join(" ")
          : "No site links."
      )
    ],
    asset.source_path
  );
}

function renderPlayerDrawer(player) {
  const faction = app.indexes.factionsById[factionIdForPlayer(player.id)];
  return renderDrawerLayout(
    player.name,
    player.role,
    `Strong ${player.strong_districts.join(", ")} · Risky ${player.risky_districts.join(", ")}`,
    [
      renderDrawerSection(
        "Ground",
        `
          <ul class="detail-list">
            <li><strong>Strong:</strong> ${player.strong_districts.map((districtId) => entityButton("district", districtId, districtId, "map")).join(" ")}</li>
            <li><strong>Risky:</strong> ${player.risky_districts.map((districtId) => entityButton("district", districtId, districtId, "map")).join(" ")}</li>
          </ul>
        `
      ),
      renderDrawerSection(
        "NPC Trust Map",
        `
          <ul class="detail-list">
            <li><strong>Trust:</strong> ${player.trust_npcs.map((name) => entityButton("npc", name, name, "npcs")).join(" ")}</li>
            <li><strong>Suspect:</strong> ${player.suspect_npcs.map((name) => entityButton("npc", name, name, "npcs")).join(" ")}</li>
          </ul>
        `
      ),
      renderDrawerSection(
        "Inner Circle",
        `
          <p><strong>Style:</strong> ${escapeHtml(player.inner_circle_style || "No summary mirrored.")}</p>
          <p><strong>Faultline:</strong> ${escapeHtml(player.cabinet_faultline || "No cabinet faultline mirrored.")}</p>
          ${
            player.cabinet_members && player.cabinet_members.length
              ? `<ul class="detail-list">${player.cabinet_members
                  .map(
                    (member) =>
                      `<li><strong>${escapeHtml(member.name)}</strong> (${escapeHtml(member.seat)}) · ${escapeHtml(
                        member.core_agenda
                      )}</li>`
                  )
                  .join("")}</ul>`
              : "<p>No cabinet roster mirrored.</p>"
          }
          ${player.inner_circle_path ? sourceLink(player.inner_circle_path, "Open cabinet doc") : ""}
        `
      ),
      renderDrawerSection(
        "Opening Moves",
        `<ul class="detail-list">${player.opening_moves.map((move) => `<li>${escapeHtml(move)}</li>`).join("")}</ul>`
      ),
      renderDrawerSection(
        "Faction Lane",
        faction ? entityButton("faction", faction.id, faction.name, "factions") : "No faction summary linked."
      )
    ],
    player.source_path
  );
}

function renderFactionDrawer(faction) {
  return renderDrawerLayout(
    faction.id,
    faction.name,
    `Primary ${faction.primary_districts.join(", ")}`,
    [
      renderDrawerSection(
        "Operational Ground",
        faction.primary_districts.map((districtId) => entityButton("district", districtId, districtId, "map")).join(" ")
      ),
      renderDrawerSection(
        "Leadership Read",
        `
          <p><strong>Summary:</strong> ${escapeHtml(faction.leadership_summary || "No leadership summary mirrored.")}</p>
          <p><strong>Faultline:</strong> ${escapeHtml(faction.cabinet_faultline || "No leadership faultline mirrored.")}</p>
          <p><strong>Notable figures:</strong> ${escapeHtml((faction.notable_figures || []).join(", "))}</p>
          ${faction.leadership_path ? sourceLink(faction.leadership_path, "Open leadership doc") : ""}
        `
      ),
      renderDrawerSection(
        "Priority Sites",
        faction.priority_sites.map((siteId) => entityButton("site", siteId, siteId, "sites")).join(" ")
      ),
      renderDrawerSection(
        "Active Assets",
        faction.active_assets.map((assetId) => entityButton("asset", assetId, assetId, "assets")).join(" ")
      ),
      renderDrawerSection(
        "Active Operations",
        `<ul class="detail-list">${faction.active_operations.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
      ),
      renderDrawerSection(
        "Escalation Pressure",
        `<ul class="detail-list">${faction.escalation_pressures.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
      )
    ],
    faction.source_path
  );
}

function renderArchiveDrawer(component) {
  const siteMatches = app.data.sites.filter((site) =>
    `${component.custody} ${component.backup_paths.join(" ")}`.includes(site.id)
  );
  return renderDrawerLayout(
    component.id,
    component.name,
    `${component.authenticity} · ${component.controller}`,
    [
      renderDrawerSection(
        "Custody",
        `<p><strong>Current custody:</strong> ${escapeHtml(component.custody)}</p><p>${escapeHtml(component.notes)}</p>`
      ),
      renderDrawerSection(
        "Backup Paths",
        component.backup_paths.length
          ? `<ul class="detail-list">${component.backup_paths.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
          : "No listed backup path."
      ),
      renderDrawerSection(
        "Linked Sites",
        siteMatches.length
          ? siteMatches.map((site) => entityButton("site", site.id, `${site.id} ${site.name}`, "sites")).join(" ")
          : "No site links mirrored."
      )
    ],
    component.source_path
  );
}

function renderNpcDrawer(npc) {
  return renderDrawerLayout(
    npc.name,
    npc.role,
    `${npc.lane} · ${npc.district_ids.join(", ")}`,
    [
      renderDrawerSection(
        "Pressure Profile",
        `
          <ul class="detail-list">
            <li><strong>Public loyalty:</strong> ${escapeHtml(npc.public_loyalty)}</li>
            <li><strong>Hidden leverage:</strong> ${escapeHtml(npc.hidden_leverage)}</li>
            <li><strong>Known by:</strong> ${npc.known_by
              .map((name) => {
                const player = app.data.players.find((candidate) => candidate.name === name);
                return player ? entityButton("player", player.id, name, "players") : `<span class="chip">${escapeHtml(name)}</span>`;
              })
              .join(" ")}</li>
          </ul>
        `
      ),
      renderDrawerSection(
        "District Links",
        npc.district_ids.map((districtId) => entityButton("district", districtId, districtId, "map")).join(" ")
      )
    ],
    npc.source_path
  );
}

function renderDocDrawer(doc) {
  return renderDrawerLayout(
    doc.category,
    doc.title,
    doc.path,
    [
      renderDrawerSection("Summary", `<p>${escapeHtml(doc.summary)}</p>`),
      renderDrawerSection("Source", sourceLink(doc.path, "Open markdown source"))
    ],
    doc.path
  );
}

function renderDrawerLayout(eyebrow, title, subtitle, sections, sourcePath) {
  return `
    <div class="drawer-body">
      <div class="drawer-header">
        <div>
          <p class="drawer-eyebrow">${escapeHtml(eyebrow)}</p>
          <h2>${escapeHtml(title)}</h2>
          <p>${escapeHtml(subtitle)}</p>
        </div>
        <button class="ghost-button drawer-close" type="button" data-close-drawer>Close</button>
      </div>
      ${sections.join("")}
      <div class="drawer-section">
        <p class="mini-label">Source</p>
        ${sourceLink(sourcePath)}
      </div>
    </div>
  `;
}

function renderDrawerSection(title, content) {
  return `
    <section class="drawer-section">
      <p class="mini-label">${escapeHtml(title)}</p>
      <div class="card-meta">${content}</div>
    </section>
  `;
}

function renderPinnedCards() {
  if (!app.state.pinned.length) {
    return "";
  }

  const cards = app.state.pinned
    .map((pinKey) => resolvePinnedCard(pinKey))
    .filter(Boolean)
    .join("");

  if (!cards) {
    return "";
  }

  return renderPanel("dashboard-pins", "Pinned Cards", `<div class="entity-grid">${cards}</div>`);
}

function resolvePinnedCard(pinKey) {
  const [type, rawId] = pinKey.split(":");
  const entity = resolveEntity(type, rawId);
  if (!entity) {
    return "";
  }

  if (type === "district") {
    return renderDistrictCard(entity, true);
  }
  if (type === "player") {
    return renderPlayerCard(entity, true);
  }
  if (type === "faction") {
    return renderFactionCard(entity, true);
  }
  if (type === "site") {
    return renderSiteCard(entity);
  }
  if (type === "archive") {
    return renderArchiveCard(entity);
  }
  if (type === "doc") {
    return renderDocCard(entity);
  }
  if (type === "asset") {
    return `
      <article class="entity-card">
        <div class="card-title-row">
          <div>
            <p class="mini-label">${entity.id}</p>
            <h3 class="card-title">${escapeHtml(entity.name)}</h3>
            <p class="card-subtitle">${escapeHtml(entity.controller)} · ${escapeHtml(entity.location)}</p>
          </div>
          ${renderPinButton(`asset:${entity.id}`)}
        </div>
        <p class="card-meta">${escapeHtml(entity.task)}</p>
        <div class="card-footer">
          ${entityButton("asset", entity.id, "Open", "assets")}
          ${sourceLink(entity.source_path)}
        </div>
      </article>
    `;
  }
  if (type === "npc") {
    return `
      <article class="entity-card">
        <div class="card-title-row">
          <div>
            <p class="mini-label">${escapeHtml(entity.lane)}</p>
            <h3 class="card-title">${escapeHtml(entity.name)}</h3>
            <p class="card-subtitle">${escapeHtml(entity.role)}</p>
          </div>
          ${renderPinButton(`npc:${entity.name}`)}
        </div>
        <p class="card-meta">${escapeHtml(entity.hidden_leverage)}</p>
        <div class="card-footer">
          ${entityButton("npc", entity.name, "Open", "npcs")}
          ${sourceLink(entity.source_path)}
        </div>
      </article>
    `;
  }

  return "";
}

function renderMapHighlightOptions() {
  const mode = app.state.filters.mapMode;

  if (mode === "controller") {
    return [
      `<option value="all" ${selected(app.state.filters.mapValue === "all")}>All controllers</option>`,
      ...unique(app.data.assets.map((asset) => asset.controller)).map(
        (controller) =>
          `<option value="${escapeHtml(controller)}" ${selected(
            app.state.filters.mapValue === controller
          )}>${escapeHtml(controller)}</option>`
      )
    ].join("");
  }

  if (mode === "player") {
    return [
      `<option value="all" ${selected(app.state.filters.mapValue === "all")}>All player lanes</option>`,
      ...app.data.players.map(
        (player) =>
          `<option value="${player.id}" ${selected(app.state.filters.mapValue === player.id)}>${escapeHtml(
            player.name
          )} · ${escapeHtml(player.role)}</option>`
      )
    ].join("");
  }

  if (mode === "assetType") {
    return [
      `<option value="all" ${selected(app.state.filters.mapValue === "all")}>All asset classes</option>`,
      ...unique(app.data.assets.map((asset) => asset.type)).map(
        (type) =>
          `<option value="${escapeHtml(type)}" ${selected(app.state.filters.mapValue === type)}>${escapeHtml(
            type
          )}</option>`
      )
    ].join("");
  }

  return `<option value="all" ${selected(true)}>No highlight selected</option>`;
}

function renderMapHighlightSummary() {
  const { mode, summary } = deriveMapHighlight();
  if (!summary.length) {
    return `<div class="legend-item"><span>No active highlight.</span><span class="chip" data-tone="calm">Map idle</span></div>`;
  }

  return summary
    .map(
      (item) => `
        <div class="legend-item">
          <span>${escapeHtml(item.label)}</span>
          <span class="chip" data-tone="${escapeHtml(mode === "none" ? "calm" : "warn")}">${escapeHtml(item.value)}</span>
        </div>
      `
    )
    .join("");
}

async function hydrateMap() {
  const mapHost = document.getElementById("map-host");
  if (!mapHost) {
    return;
  }

  if (!app.mapSvgText) {
    const response = await fetch("assets/apsley-network.svg");
    if (!response.ok) {
      mapHost.innerHTML = `<div class="empty-state">Failed to load district network SVG.</div>`;
      return;
    }
    app.mapSvgText = await response.text();
  }

  mapHost.innerHTML = app.mapSvgText;
  decorateMap(mapHost);
}

function decorateMap(mapHost) {
  const { districts, sites } = deriveMapHighlight();

  mapHost.querySelectorAll(".district-node").forEach((node) => {
    const districtId = node.dataset.districtId;
    const district = app.indexes.districtsById[districtId];
    node.classList.add(`is-pressure-${district.pressure_rating}`);

    const dim = districts.size > 0 && !districts.has(districtId);
    node.classList.toggle("is-highlighted", districts.has(districtId));
    node.classList.toggle("is-dimmed", dim);

    node.addEventListener("click", () => openDrawer("district", districtId));
  });

  mapHost.querySelectorAll(".site-marker").forEach((marker) => {
    const siteId = marker.dataset.siteId;
    const dim = sites.size > 0 && !sites.has(siteId);
    marker.classList.toggle("is-highlighted", sites.has(siteId));
    marker.classList.toggle("is-dimmed", dim);
    marker.addEventListener("click", () => openDrawer("site", siteId));
  });
}

function deriveMapHighlight() {
  const mode = app.state.filters.mapMode;
  const value = app.state.filters.mapValue;
  const districts = new Set();
  const sites = new Set();
  const summary = [];

  if (mode === "controller" && value !== "all") {
    const assets = app.data.assets.filter((asset) => asset.controller === value);
    assets.forEach((asset) => {
      asset.district_ids.forEach((districtId) => districts.add(districtId));
      (asset.site_ids || []).forEach((siteId) => sites.add(siteId));
    });
    summary.push({ label: "Controller", value });
    summary.push({ label: "Linked assets", value: `${assets.length}` });
  }

  if (mode === "player" && value !== "all") {
    const player = app.indexes.playersById[value];
    if (player) {
      player.strong_districts.forEach((districtId) => districts.add(districtId));
      player.risky_districts.forEach((districtId) => districts.add(districtId));
      const faction = app.indexes.factionsById[factionIdForPlayer(player.id)];
      if (faction) {
        faction.priority_sites.forEach((siteId) => sites.add(siteId));
      }
      summary.push({ label: "Player lane", value: player.name });
      summary.push({ label: "Ground shown", value: `${districts.size} districts` });
    }
  }

  if (mode === "assetType" && value !== "all") {
    const assets = app.data.assets.filter((asset) => asset.type === value);
    assets.forEach((asset) => {
      asset.district_ids.forEach((districtId) => districts.add(districtId));
      (asset.site_ids || []).forEach((siteId) => sites.add(siteId));
    });
    summary.push({ label: "Asset class", value });
    summary.push({ label: "Linked assets", value: `${assets.length}` });
  }

  return { mode, districts, sites, summary };
}

function buildSearchGroups(query) {
  const needle = query.toLowerCase();
  const groups = {};

  const push = (group, item) => {
    if (!groups[group]) {
      groups[group] = [];
    }
    groups[group].push(item);
  };

  const includes = (value) => value.toLowerCase().includes(needle);

  app.data.districts.forEach((district) => {
    const haystack = [
      district.id,
      district.name,
      district.mood,
      district.controller,
      ...district.easy_actions,
      ...district.risky_actions,
      ...district.conspicuous_actions
    ].join(" ");
    if (includes(haystack)) {
      push("Districts", {
        group: "District",
        title: `${district.id} ${district.name}`,
        summary: `${district.mood} · ${district.controller}`,
        action: entityButton("district", district.id, "Open", "map")
      });
    }
  });

  app.data.sites.forEach((site) => {
    const haystack = [site.id, site.name, site.controller, site.operational_value].join(" ");
    if (includes(haystack)) {
      push("Sites", {
        group: "Site",
        title: `${site.id} ${site.name}`,
        summary: site.operational_value,
        action: entityButton("site", site.id, "Open", "sites")
      });
    }
  });

  app.data.assets.forEach((asset) => {
    const haystack = [
      asset.id,
      asset.name,
      asset.controller,
      asset.type,
      asset.location,
      asset.task,
      asset.stress_notes
    ].join(" ");
    if (includes(haystack)) {
      push("Assets", {
        group: "Asset",
        title: `${asset.id} ${asset.name}`,
        summary: `${asset.controller} · ${asset.location} · ${asset.task}`,
        action: entityButton("asset", asset.id, "Open", "assets")
      });
    }
  });

  app.data.archive.forEach((component) => {
    const haystack = [
      component.id,
      component.name,
      component.custody,
      component.controller,
      component.authenticity,
      component.notes,
      ...component.backup_paths
    ].join(" ");
    if (includes(haystack)) {
      push("Archive", {
        group: "Archive",
        title: `${component.id} ${component.name}`,
        summary: `${component.authenticity} · ${component.custody}`,
        action: entityButton("archive", component.id, "Open", "archive")
      });
    }
  });

  app.data.players.forEach((player) => {
    const haystack = [
      player.name,
      player.role,
      player.inner_circle_style || "",
      player.cabinet_faultline || "",
      ...player.strong_districts,
      ...player.risky_districts,
      ...player.trust_npcs,
      ...player.suspect_npcs,
      ...player.opening_moves,
      ...(player.notable_figures || []),
      ...((player.cabinet_members || []).flatMap((member) => [
        member.name,
        member.seat,
        member.public_role,
        member.core_agenda,
        member.faultline,
        ...(member.arenas || []),
        member.pressure_point
      ]))
    ].join(" ");
    if (includes(haystack)) {
      push("Players", {
        group: "Player",
        title: `${player.name} · ${player.role}`,
        summary: player.cabinet_faultline || player.opening_moves[0],
        action: entityButton("player", player.id, "Open", "players")
      });
    }
  });

  app.data.factions.forEach((faction) => {
    const haystack = [
      faction.name,
      faction.leadership_summary || "",
      faction.cabinet_faultline || "",
      ...(faction.notable_figures || []),
      ...faction.primary_districts,
      ...faction.priority_sites,
      ...faction.active_assets,
      ...faction.active_operations,
      ...faction.escalation_pressures
    ].join(" ");
    if (includes(haystack)) {
      push("Factions", {
        group: "Faction",
        title: faction.name,
        summary: faction.leadership_summary || faction.active_operations[0],
        action: entityButton("faction", faction.id, "Open", "factions")
      });
    }
  });

  app.data.npcs.forEach((npc) => {
    const haystack = [
      npc.name,
      npc.role,
      npc.lane,
      ...npc.district_ids,
      npc.public_loyalty,
      npc.hidden_leverage,
      ...npc.known_by
    ].join(" ");
    if (includes(haystack)) {
      push("NPCs", {
        group: "NPC",
        title: npc.name,
        summary: `${npc.role} · ${npc.hidden_leverage}`,
        action: entityButton("npc", npc.name, "Open", "npcs")
      });
    }
  });

  app.data.docs.forEach((doc) => {
    const haystack = [doc.title, doc.category, doc.summary, doc.path].join(" ");
    if (includes(haystack)) {
      push("Docs", {
        group: "Doc",
        title: doc.title,
        summary: doc.summary,
        action: entityButton("doc", doc.id, "Inspect", "docs")
      });
    }
  });

  return groups;
}

function filterAssets() {
  return app.data.assets.filter((asset) => {
    if (app.state.filters.assetController !== "all" && asset.controller !== app.state.filters.assetController) {
      return false;
    }
    if (
      app.state.filters.assetDistrict !== "all" &&
      !asset.district_ids.includes(app.state.filters.assetDistrict)
    ) {
      return false;
    }
    if (app.state.filters.assetVisibility !== "all" && asset.visibility !== app.state.filters.assetVisibility) {
      return false;
    }
    if (
      app.state.filters.assetSearch &&
      ![asset.id, asset.name, asset.type, asset.location, asset.task, asset.stress_notes]
        .join(" ")
        .toLowerCase()
        .includes(app.state.filters.assetSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });
}

function filterNpcs() {
  return app.data.npcs.filter((npc) => {
    if (app.state.filters.npcDistrict !== "all" && !npc.district_ids.includes(app.state.filters.npcDistrict)) {
      return false;
    }
    if (app.state.filters.npcLane !== "all" && npc.lane !== app.state.filters.npcLane) {
      return false;
    }
    return true;
  });
}

function setActiveView(view) {
  if (!VIEWS.includes(view)) {
    return;
  }
  app.state.activeView = view;
  persistState();
  render();
}

function openDrawer(type, id) {
  app.state.drawer = { type, id };
  persistState();
  renderDrawer();
}

function togglePinned(pinKey) {
  const current = new Set(app.state.pinned);
  if (current.has(pinKey)) {
    current.delete(pinKey);
  } else {
    current.add(pinKey);
  }
  app.state.pinned = Array.from(current);
  persistState();
}

function toggleCollapsed(sectionId) {
  app.state.collapsedSections[sectionId] = !app.state.collapsedSections[sectionId];
  persistState();
}

function resolveEntity(type, id) {
  switch (type) {
    case "district":
      return app.indexes.districtsById[id];
    case "site":
      return app.indexes.sitesById[id];
    case "asset":
      return app.indexes.assetsById[id];
    case "player":
      return app.indexes.playersById[id];
    case "faction":
      return app.indexes.factionsById[id];
    case "archive":
      return app.indexes.archiveById[id];
    case "npc":
      return app.data.npcs.find((npc) => npc.name === id);
    case "doc":
      return app.indexes.docsById[id];
    default:
      return null;
  }
}

function factionIdForPlayer(playerId) {
  const mapping = {
    "kristina-chh": "chh-government",
    "jamie-rebellion": "rebellion",
    "scott-iron-bash": "iron-bash",
    "tyler-beccin": "beccin-empire",
    "zavi-wtc": "wtc-wolgari"
  };
  return mapping[playerId];
}

function toneForValue(value, max) {
  const ratio = value / max;
  if (ratio >= 0.75) {
    return "critical";
  }
  if (ratio >= 0.45) {
    return "warn";
  }
  return "calm";
}

function toneForStatic(staticState) {
  if (staticState === "Shroud") {
    return "critical";
  }
  if (staticState === "Haze") {
    return "warn";
  }
  return "calm";
}

function visibilityTone(value) {
  if (value === "hidden") {
    return "calm";
  }
  if (value === "open" || value === "visible") {
    return "critical";
  }
  return "warn";
}

function trackerToneText(value, max) {
  const tone = toneForValue(value, max);
  if (tone === "critical") {
    return "High pressure";
  }
  if (tone === "warn") {
    return "Active pressure";
  }
  return "Controlled";
}

function renderChip(label, value, tone = "calm") {
  return `<span class="chip" data-tone="${escapeHtml(tone)}"><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</span>`;
}

function renderStatusChip(label, value, tone = "calm") {
  return `<span class="status-chip" data-tone="${escapeHtml(tone)}"><strong>${escapeHtml(label)}</strong> ${escapeHtml(value)}</span>`;
}

function entityButton(type, id, label, view = "") {
  return `<button class="entity-button" type="button" data-open-type="${escapeHtml(type)}" data-open-id="${escapeHtml(
    id
  )}" ${view ? `data-open-view="${escapeHtml(view)}"` : ""}>${escapeHtml(label)}</button>`;
}

function buttonLink(label, type, id, view = "") {
  return `<button class="link-button" type="button" data-open-type="${escapeHtml(type)}" data-open-id="${escapeHtml(
    id
  )}" ${view ? `data-open-view="${escapeHtml(view)}"` : ""}>${escapeHtml(label)}</button>`;
}

function renderPinButton(pinKey) {
  const pinned = app.state.pinned.includes(pinKey);
  return `<button class="pin-button ${pinned ? "is-pinned" : ""}" type="button" data-pin-key="${escapeHtml(
    pinKey
  )}">${pinned ? "Pinned" : "Pin"}</button>`;
}

function sourceLink(path, label = "Source") {
  return `<a class="detail-link source-link" href="${escapeHtml(path)}" target="_blank" rel="noreferrer">${escapeHtml(
    label
  )}</a>`;
}

function renderLoadingState(message) {
  dom.main.innerHTML = `<div class="loading-state">${escapeHtml(message)}</div>`;
}

function renderErrorState(error) {
  dom.main.innerHTML = `
    <div class="empty-state">
      <h2>Dashboard failed to load.</h2>
      <p>${escapeHtml(error.message)}</p>
    </div>
  `;
}

function loadPersistentState() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
    if (!stored) {
      return structuredClone(DEFAULT_STATE);
    }
    return {
      ...structuredClone(DEFAULT_STATE),
      ...stored,
      filters: {
        ...DEFAULT_STATE.filters,
        ...(stored.filters || {})
      },
      collapsedSections: {
        ...DEFAULT_STATE.collapsedSections,
        ...(stored.collapsedSections || {})
      }
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function persistState() {
  const toStore = {
    activeView: app.state.activeView,
    pinned: app.state.pinned,
    drawer: app.state.drawer,
    filters: app.state.filters,
    collapsedSections: app.state.collapsedSections
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
}

function unique(values) {
  return Array.from(new Set(values));
}

function selected(condition) {
  return condition ? "selected" : "";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
