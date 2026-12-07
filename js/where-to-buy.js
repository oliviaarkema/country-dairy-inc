// Where to Buy: map and list of stores that carry Country Dairy.
// Adapted from countrydairyfarmstore.com/where-to-buy. Store data lives in js/retailers.js.
// Map: Leaflet + OpenStreetMap tiles. Address search: OpenStreetMap Nominatim, only on submit
// (its usage policy does not allow search-as-you-type).

const PRODUCT_LABELS = {
  dairy:           'Dairy & Milk',
  sells_icecream:  'Sells Ice Cream',
  serves_icecream: 'Serves Ice Cream',
  uses_products:   'Uses Our Milk',
};
const FARM_STORE = { name: 'Country Dairy Farm Store', address: '3724 S 80th Ave', city: 'New Era', state: 'MI', zip: '49446', lat: 43.5499, lng: -86.3486 };
const GREEN = '#0b6722', ACTIVE = '#3dae2b';

const listEl   = document.getElementById('wtbList');
const emptyEl  = document.getElementById('wtbEmpty');
const countEl  = document.getElementById('wtbCount');
const titleEl  = document.getElementById('wtbTitle');
const noteEl   = document.getElementById('wtbNote');
const form     = document.getElementById('wtbSearch');
const input    = document.getElementById('wtbInput');
const searchBtn = document.getElementById('wtbSearchBtn');
const locateBtn = document.getElementById('wtbLocate');
const statusEl = document.getElementById('wtbStatus');
const chips    = document.querySelectorAll('.wtb-chip');

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const addressLine = r => `${r.address}, ${r.city}, ${r.state} ${r.zip}`.trim();
const directionsUrl = r => 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(`${r.name}, ${addressLine(r)}`);
const tagsHtml = products => products.filter(p => PRODUCT_LABELS[p])
  .map(p => `<span class="wtb-tag wtb-tag--${p}">${PRODUCT_LABELS[p]}</span>`).join('');

function miles(lat1, lng1, lat2, lng2) {
  const R = 3958.8, rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad, dLng = (lng2 - lng1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function popupHtml(r) {
  return `<div class="wtb-popup-name">${esc(r.name)}</div>
    <div class="wtb-popup-addr">${esc(r.address)}<br>${esc(r.city)}, ${esc(r.state)} ${esc(r.zip)}</div>
    ${r.products ? `<div class="wtb-tags">${tagsHtml(r.products)}</div>` : ''}
    <a class="wtb-popup-dir" href="${directionsUrl(r)}" target="_blank" rel="noopener">Directions</a>`;
}

// ── Map ──
// Store dots are drawn on one canvas, which stays fast on phones with 1,300+ stores.
const map = L.map('wtbMap', { preferCanvas: true, scrollWheelZoom: false }).setView([43.2, -85.6], 7);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 18,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);
map.on('focus click', () => map.scrollWheelZoom.enable());   // wheel zoom only after the map is used, so the page still scrolls

const farmIcon = L.divIcon({ className: 'wtb-farm-pin', html: '<span></span>', iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -34] });
L.marker([FARM_STORE.lat, FARM_STORE.lng], { icon: farmIcon, zIndexOffset: 1000, title: FARM_STORE.name })
  .addTo(map).bindPopup(popupHtml(FARM_STORE));

const dotStyle = active => ({ radius: active ? 9 : 6, color: '#fff', weight: 2, fillColor: active ? ACTIVE : GREEN, fillOpacity: 1 });
const dots = L.layerGroup().addTo(map);

// ── State ──
let filter = 'all';
let origin = null;          // { lat, lng } after a search or "use my location"
let shown = [];             // stores currently listed, in order
let activeIdx = null;
let markers = [];

function render() {
  shown = RETAILERS.filter(r => filter === 'all' || r.products.includes(filter));
  if (origin) {
    shown = shown.map(r => ({ ...r, dist: miles(origin.lat, origin.lng, r.lat, r.lng) }))
                 .sort((a, b) => a.dist - b.dist);
  }
  activeIdx = null;

  dots.clearLayers();
  markers = shown.map((r, i) => L.circleMarker([r.lat, r.lng], dotStyle(false))
    .bindPopup(popupHtml(r))
    .on('click', () => activate(i, false))
    .addTo(dots));

  countEl.textContent = `${shown.length.toLocaleString()} store${shown.length === 1 ? '' : 's'}`;
  titleEl.textContent = origin ? 'Closest first' : 'All locations';
  emptyEl.hidden = shown.length > 0;

  listEl.innerHTML = shown.map((r, i) => `
    <li class="wtb-store" data-idx="${i}">
      <button type="button" class="wtb-store-main">
        <span class="wtb-store-name">${esc(r.name)}</span>
        <span class="wtb-store-addr">${esc(addressLine(r))}</span>
        ${r.dist !== undefined ? `<span class="wtb-store-dist">${r.dist.toFixed(1)} miles away</span>` : ''}
        <span class="wtb-tags">${tagsHtml(r.products)}</span>
      </button>
      <a class="wtb-store-dir" href="${directionsUrl(r)}" target="_blank" rel="noopener" aria-label="Directions to ${esc(r.name)}">Directions</a>
    </li>`).join('');
  listEl.scrollTop = 0;
}

function activate(i, fromList) {
  if (activeIdx !== null && markers[activeIdx]) markers[activeIdx].setStyle(dotStyle(false));
  listEl.querySelector('.wtb-store.active')?.classList.remove('active');
  activeIdx = i;
  const m = markers[i];
  if (!m) return;
  m.setStyle(dotStyle(true)).bringToFront();
  if (fromList) {
    map.setView(m.getLatLng(), Math.max(map.getZoom(), 12));
    m.openPopup();
    if (window.matchMedia('(max-width: 900px)').matches) {
      document.getElementById('wtbMap').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
  const card = listEl.querySelector(`.wtb-store[data-idx="${i}"]`);
  if (card) {
    card.classList.add('active');
    if (!fromList) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

listEl.addEventListener('click', e => {
  const btn = e.target.closest('.wtb-store-main');
  if (btn) activate(Number(btn.parentElement.dataset.idx), true);
});

// ── Filters ──
function setFilter(value) {
  filter = PRODUCT_LABELS[value] ? value : 'all';
  chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.filter === filter));
  noteEl.textContent = filter === 'uses_products'
    ? 'These places use Country Dairy milk in what they make, but don’t sell it by the bottle.' : '';
  render();
}
chips.forEach(c => c.addEventListener('click', () => setFilter(c.dataset.filter)));

// ── Search ──
function showNear(lat, lng, label) {
  origin = { lat, lng };
  statusEl.textContent = label ? `Showing stores near ${label}` : '';
  map.setView([lat, lng], 10);
  render();
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const q = input.value.trim();
  if (!q) return;
  searchBtn.disabled = true;
  statusEl.textContent = 'Searching…';
  try {
    const url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q=' +
      encodeURIComponent(/^\d{5}$/.test(q) ? q : q + ', Michigan');
    const results = await (await fetch(url, { headers: { 'Accept-Language': 'en' } })).json();
    if (results.length) {
      showNear(parseFloat(results[0].lat), parseFloat(results[0].lon), q);
    } else {
      statusEl.textContent = 'We couldn’t find that place. Try a city name or zip code.';
    }
  } catch {
    statusEl.textContent = 'Search isn’t working right now. Check your connection and try again.';
  } finally {
    searchBtn.disabled = false;
  }
});

if ('geolocation' in navigator) {
  locateBtn.addEventListener('click', () => {
    statusEl.textContent = 'Finding your location…';
    navigator.geolocation.getCurrentPosition(
      pos => { input.value = ''; showNear(pos.coords.latitude, pos.coords.longitude, 'you'); },
      () => { statusEl.textContent = 'We couldn’t get your location. Type a city or zip code instead.'; },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    );
  });
} else {
  locateBtn.hidden = true;
}

// ── Start ──
// Links can preselect a filter, e.g. where-to-buy.html?filter=serves_icecream
setFilter(new URLSearchParams(location.search).get('filter') || 'all');
window.addEventListener('load', () => map.invalidateSize());
