'use strict';

(() => {
  const section = document.querySelector('.food-routes');
  if (!section || !window.L) return;

  const frame = section.querySelector('[data-food-map-frame]');
  const tabs = section.querySelector('.food-route-tabs');
  const groups = [...section.querySelectorAll('[data-food-group]')];
  const buttons = [...tabs.querySelectorAll('[data-food-route]')];
  const status = section.querySelector('#food-map-route');
  frame.hidden = false;
  tabs.hidden = false;

  const map = L.map('food-route-map', { scrollWheelZoom: false });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  const layer = L.layerGroup().addTo(map);
  let group;
  let active;
  let activeMarker;

  function coords(text) {
    return text.split(',').map(Number);
  }

  function markerLabel(text, className) {
    const label = document.createElement('span');
    label.className = className;
    label.textContent = text;
    return label;
  }

  function showOption(option, focusMap = false) {
    if (active && active !== option) {
      active.classList.remove('is-selected');
      active.querySelector('[data-food-show]').setAttribute('aria-pressed', 'false');
    }
    active = option;
    layer.clearLayers();
    const source = coords(option.dataset.source);
    const destination = coords(option.dataset.destination);
    const origin = option.dataset.origin;
    const restaurant = option.querySelector('.food-restaurant').textContent;
    const visible = group.querySelectorAll('[data-food-option]');

    for (const item of visible) {
      const selected = item === option;
      const name = item.querySelector('.food-restaurant').textContent;
      item.classList.toggle('is-selected', selected);
      item.querySelector('[data-food-show]').setAttribute('aria-pressed', String(selected));
      const pin = L.marker(coords(item.dataset.destination), {
        title: name,
        icon: L.divIcon({
          className: 'food-map-marker',
          html: markerLabel(selected ? '식당' : '후보', selected ? 'food-pin is-active' : 'food-pin'),
          iconSize: [44, 26],
          popupAnchor: [0, -13],
        }),
      }).addTo(layer);
      if (selected) {
        const detail = document.createElement('div');
        detail.append(markerLabel(name, 'food-popup-title'), option.querySelector('.food-option-links a').cloneNode(true));
        pin.bindPopup(detail);
        activeMarker = pin;
      } else {
        pin.on('click', () => showOption(item));
      }
    }

    L.polyline([source, destination], { color: '#913f2d', dashArray: '6 7', weight: 3, interactive: false }).addTo(layer);
    L.marker(source, {
      title: origin,
      icon: L.divIcon({ className: 'food-map-marker', html: markerLabel('출발', 'food-pin food-pin-origin'), iconSize: [44, 26] }),
    }).bindTooltip(markerLabel(origin, 'food-origin-label')).addTo(layer);
    map.fitBounds([source, destination], { padding: [42, 44], maxZoom: 16, animate: false });
    status.textContent = `${origin} → ${restaurant}`;

    if (focusMap) {
      frame.scrollIntoView({ block: 'nearest' });
      activeMarker.openPopup();
    }
  }

  function selectRoute(button, option) {
    group = groups.find(section => section.dataset.foodGroup === button.dataset.foodRoute);
    for (const item of groups) item.hidden = item !== group;
    for (const tab of buttons) tab.setAttribute('aria-pressed', String(tab === button));
    showOption(option ?? group.querySelector('[data-food-option]'));
  }

  for (const button of buttons) button.addEventListener('click', () => selectRoute(button));
  for (const option of section.querySelectorAll('[data-food-option]')) {
    const button = option.querySelector('[data-food-show]');
    button.hidden = false;
    button.addEventListener('click', () => showOption(option, true));
  }

  const directOption = [...section.querySelectorAll('[data-food-option]')].find(option => '#' + option.id === location.hash);
  const directGroup = directOption?.closest('[data-food-group]')?.dataset.foodGroup;
  selectRoute(buttons.find(button => directGroup ? button.dataset.foodRoute === directGroup : button.getAttribute('aria-pressed') === 'true'), directOption);
  new ResizeObserver(() => {
    map.invalidateSize({ pan: false });
    map.fitBounds([coords(active.dataset.source), coords(active.dataset.destination)], {
      padding: [42, 44], maxZoom: 16, animate: false,
    });
  }).observe(map.getContainer());
})();
