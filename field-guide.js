'use strict';

const topics = document.querySelector('.site-header--compact, .field-topics');
const topicRow = topics.querySelector('.compact-primary') || topics;
const placeControls = document.getElementById('place-controls');
const placeSearch = document.getElementById('place-search');
const savedToggle = document.getElementById('saved-toggle');
const savedCount = document.getElementById('saved-count');
const placeCount = document.getElementById('place-count');
const noPlaces = document.getElementById('no-places');
const areaButtons = [...placeControls.querySelectorAll('[data-area-filter]')];
const categoryButtons = [...placeControls.querySelectorAll('[data-category-filter]')];
const dishFilters = document.getElementById('dish-filters');
const dishButtons = dishFilters ? [...dishFilters.querySelectorAll('[data-dish-filter]')] : [];
const fixedCategory = placeControls.dataset.fixedCategory;
const places = [...document.querySelectorAll('[data-place]')];
const savedKey = 'beijing-trip-favorite-places';
const searchText = new Map(places.map((place) => [place, place.querySelector('details').textContent.toLocaleLowerCase()]));

function readSavedPlaces() {
  try {
    const value = JSON.parse(localStorage.getItem(savedKey));
    return new Set(Array.isArray(value) ? value : []);
  } catch {
    return new Set();
  }
}

let savedPlaces = readSavedPlaces();
let canStore = true;
let savedOnly = false;
let area = 'all';
let category = 'all';
let dish = 'all';

function applyUrlFilters() {
  const params = new URLSearchParams(location.search);
  const requestedArea = params.get('area');
  const requestedCategory = params.get('category');
  const requestedDish = params.get('dish');
  area = areaButtons.some((button) => button.dataset.areaFilter === requestedArea) ? requestedArea : 'all';
  category = fixedCategory || (categoryButtons.some((button) => button.dataset.categoryFilter === requestedCategory) ? requestedCategory : 'all');
  dish = category === 'food' && dishButtons.some((button) => button.dataset.dishFilter === requestedDish) ? requestedDish : 'all';
  savedOnly = params.get('saved') === '1';
}

function updateUrlFilters() {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries({ area, category: fixedCategory ? 'all' : category, dish, saved: savedOnly ? '1' : 'all' })) {
    if (value === 'all') url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  try {
    history.replaceState(null, '', url);
  } catch {
    // The controls remain usable when the browser restricts file URLs.
  }
}

function renderPlaces() {
  const tokens = placeSearch.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  let visible = 0;
  let totalSaved = 0;
  for (const place of places) {
    const isSaved = savedPlaces.has(place.id);
    place.hidden = (area !== 'all' && area !== place.dataset.area)
      || (category !== 'all' && category !== place.dataset.category)
      || (dish !== 'all' && dish !== place.dataset.dish)
      || (savedOnly && !isSaved)
      || !tokens.every((token) => searchText.get(place).includes(token));
    place.querySelector('[data-save]').setAttribute('aria-pressed', String(isSaved));
    if (isSaved) totalSaved += 1;
    if (!place.hidden) visible += 1;
  }
  for (const button of areaButtons) button.setAttribute('aria-pressed', String(button.dataset.areaFilter === area));
  for (const button of categoryButtons) button.setAttribute('aria-pressed', String(button.dataset.categoryFilter === category));
  for (const button of dishButtons) button.setAttribute('aria-pressed', String(button.dataset.dishFilter === dish));
  if (dishFilters) dishFilters.hidden = category !== 'food';
  savedToggle.setAttribute('aria-pressed', String(savedOnly));
  savedCount.textContent = totalSaved;
  placeCount.textContent = visible + '곳' + (canStore ? '' : ' · 이 탭에서만 장소 저장 가능');
  noPlaces.hidden = visible !== 0;
  noPlaces.textContent = savedOnly && !totalSaved ? '북마크 아이콘을 눌러 장소를 저장하세요.' : '조건에 맞는 장소가 없습니다. 지역이나 검색어를 바꿔 보세요.';
}

function updateTopic() {
  if (fixedCategory) return;
  const section = location.hash || '#route-map';
  const links = [...topics.querySelectorAll('a')].filter((link) => link.pathname === location.pathname);
  const selected = links.find((link) => link.hash === section)
    || topics.querySelector('a[href="attractions.html"]');
  for (const link of topics.querySelectorAll('a[aria-current]')) link.removeAttribute('aria-current');
  if (!selected) return;
  selected.setAttribute('aria-current', 'location');
  if (!topicRow.contains(selected)) return;
  const bar = topicRow.getBoundingClientRect();
  const link = selected.getBoundingClientRect();
  if (link.left < bar.left + 4) topicRow.scrollLeft += link.left - bar.left - 4;
  else if (link.right > bar.right - 4) topicRow.scrollLeft += link.right - bar.right + 4;
}

function filterUpdated() {
  renderPlaces();
  updateUrlFilters();
  updateTopic();
}

applyUrlFilters();
for (const place of places) {
  const bookmark = place.querySelector('[data-save]');
  bookmark.hidden = false;
  bookmark.addEventListener('click', () => {
    if (!savedPlaces.delete(place.id)) savedPlaces.add(place.id);
    try {
      localStorage.setItem(savedKey, JSON.stringify([...savedPlaces]));
    } catch {
      canStore = false;
    }
    renderPlaces();
    if (place.hidden) savedToggle.focus();
  });
}
for (const button of areaButtons) button.addEventListener('click', () => {
  area = button.dataset.areaFilter;
  filterUpdated();
});
for (const button of categoryButtons) button.addEventListener('click', () => {
  category = button.dataset.categoryFilter;
  dish = 'all';
  filterUpdated();
});
for (const button of dishButtons) button.addEventListener('click', () => {
  dish = button.dataset.dishFilter;
  filterUpdated();
});
savedToggle.addEventListener('click', () => {
  savedOnly = !savedOnly;
  if (savedOnly) {
    area = 'all';
    category = fixedCategory || 'all';
    dish = 'all';
    placeSearch.value = '';
  }
  filterUpdated();
});
placeSearch.addEventListener('input', renderPlaces);
topics.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a');
  if (!link || link.pathname !== location.pathname || link.origin !== location.origin) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;

  const destination = new URL(location.href);
  destination.hash = link.hash;
  if (link.search) destination.search = link.search;
  if (destination.href !== location.href) {
    try {
      history.pushState(null, '', destination);
    } catch {
      return;
    }
  }
  event.preventDefault();
  if (link.search) {
    placeSearch.value = '';
    applyUrlFilters();
    renderPlaces();
  }
  updateTopic();
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start' });
});
function revealPlace() {
  const place = places.find((entry) => '#' + entry.id === location.hash);
  if (!place) return;
  if (place.hidden) {
    area = 'all';
    category = fixedCategory || 'all';
    dish = 'all';
    savedOnly = false;
    placeSearch.value = '';
    filterUpdated();
  }
  place.querySelector('details').open = true;
  requestAnimationFrame(() => place.scrollIntoView({ block: 'start' }));
}

window.addEventListener('hashchange', () => {
  updateTopic();
  revealPlace();
});
window.addEventListener('popstate', () => {
  applyUrlFilters();
  renderPlaces();
  updateTopic();
});
window.addEventListener('storage', (event) => {
  if (event.key !== savedKey && event.key !== null) return;
  savedPlaces = readSavedPlaces();
  renderPlaces();
});
renderPlaces();
updateTopic();
placeControls.hidden = false;
revealPlace();
