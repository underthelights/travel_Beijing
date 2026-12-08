'use strict';

function initializePalaceMap(map) {
  if (!map) return;

  const stage = map.querySelector('[data-palace-stage]');
  const viewport = map.querySelector('[data-palace-viewport]');
  const mapBox = stage.querySelector('.palace-overlay').viewBox.baseVal;
  const detail = map.querySelector('[data-palace-detail]');
  const route = map.querySelector('[data-palace-route]');
  const toggle = map.querySelector('[data-palace-route-toggle]');
  const [previous, next] = map.querySelectorAll('[data-palace-step]');
  const [zoomOut, zoomReset, zoomIn] = map.querySelectorAll('[data-palace-zoom]');
  const zoomLevels = [1, 1.4, 2, 2.8];
  const markers = document.createElement('div');
  markers.className = 'palace-marker-layer';
  stage.append(markers);

  let selected;
  let routeIndex = 0;
  let zoomIndex = 0;

  function revealMarker(marker) {
    const markerRect = marker.getBoundingClientRect();
    const viewRect = viewport.getBoundingClientRect();
    const margin = 22;

    if (markerRect.left < viewRect.left + margin || markerRect.right > viewRect.right - margin) {
      viewport.scrollLeft += markerRect.left + markerRect.width / 2 - viewRect.left - viewport.clientWidth / 2;
    }
    if (markerRect.top < viewRect.top + margin || markerRect.bottom > viewRect.bottom - margin) {
      viewport.scrollTop += markerRect.top + markerRect.height / 2 - viewRect.top - viewport.clientHeight / 2;
    }
  }

  function select(stop, reveal) {
    if (selected) {
      selected.listButton.removeAttribute('aria-current');
      selected.marker.removeAttribute('aria-current');
    }
    selected = stop;
    if (stop.number) routeIndex = Number(stop.number) - 1;
    const current = stop.number ? 'step' : 'true';
    stop.marker.setAttribute('aria-current', current);
    stop.listButton.setAttribute('aria-current', current);

    const heading = document.createElement('h3');
    heading.textContent = stop.number ? `${stop.number}. ${stop.name}` : stop.name;
    detail.replaceChildren(heading, ...Array.from(stop.copy.children, element => element.cloneNode(true)));
    previous.setAttribute('aria-disabled', String(routeIndex === 0));
    next.setAttribute('aria-disabled', String(routeIndex === routeStops.length - 1));
    if (reveal) revealMarker(stop.marker);
  }

  const stops = Array.from(map.querySelectorAll('[data-palace-stop]'), item => {
    const label = item.querySelector('.palace-stop-name');
    const number = item.querySelector('.palace-number');
    const name = label.textContent;
    const copy = item.querySelector('.palace-stop-copy');

    const listButton = document.createElement('button');
    listButton.type = 'button';
    listButton.className = 'palace-stop-button';
    if (number) listButton.append(number);
    listButton.append(label);
    item.prepend(listButton);
    copy.hidden = true;

    const marker = document.createElement('button');
    marker.type = 'button';
    marker.className = number ? 'palace-marker' : 'palace-marker palace-marker--extra';
    marker.classList.toggle('palace-marker--gallery', item.hasAttribute('data-gallery-stop'));
    marker.style.setProperty('--x', `${Number(item.dataset.x) * 100 / mapBox.width}%`);
    marker.style.setProperty('--y', `${Number(item.dataset.y) * 100 / mapBox.height}%`);
    marker.dataset.side = item.dataset.side;
    marker.setAttribute('aria-label', number ? `${number.textContent}. ${name}` : name);
    marker.textContent = number?.textContent ?? '•';

    const markerLabel = document.createElement('span');
    markerLabel.className = 'palace-marker-name';
    markerLabel.textContent = name;
    markerLabel.setAttribute('aria-hidden', 'true');
    marker.append(markerLabel);
    markers.append(marker);

    const stop = { name, number: number?.textContent, copy, listButton, marker };
    listButton.addEventListener('click', () => select(stop, true));
    marker.addEventListener('click', () => select(stop, true));
    return stop;
  });
  const routeStops = stops.filter(stop => stop.number);

  function changeZoom(index) {
    if (index < 0 || index >= zoomLevels.length || index === zoomIndex) return;
    const view = viewport.getBoundingClientRect();
    const centerX = view.left + viewport.clientWidth / 2;
    const centerY = view.top + viewport.clientHeight / 2;
    const before = stage.getBoundingClientRect();
    const horizontalCenter = (centerX - before.left) / before.width;
    const verticalCenter = (centerY - before.top) / before.height;
    zoomIndex = index;
    stage.style.setProperty('--palace-scale', String(zoomLevels[index]));
    const after = stage.getBoundingClientRect();
    viewport.scrollLeft += after.left + horizontalCenter * after.width - centerX;
    viewport.scrollTop += after.top + verticalCenter * after.height - centerY;
    if (index === 0) revealMarker(selected.marker);
    zoomOut.setAttribute('aria-disabled', String(index === 0));
    zoomIn.setAttribute('aria-disabled', String(index === zoomLevels.length - 1));
  }

  previous.addEventListener('click', () => {
    if (routeIndex > 0) select(routeStops[routeIndex - 1], true);
  });
  next.addEventListener('click', () => {
    if (routeIndex < routeStops.length - 1) select(routeStops[routeIndex + 1], true);
  });
  toggle.addEventListener('click', () => {
    const visible = toggle.getAttribute('aria-pressed') === 'true';
    toggle.setAttribute('aria-pressed', String(!visible));
    route.style.display = visible ? 'none' : '';
  });
  zoomOut.addEventListener('click', () => changeZoom(zoomIndex - 1));
  zoomReset.addEventListener('click', () => changeZoom(0));
  zoomIn.addEventListener('click', () => changeZoom(zoomIndex + 1));

  select(routeStops[0], false);
  zoomOut.setAttribute('aria-disabled', 'true');
  map.querySelector('[data-palace-current]').hidden = false;
  map.querySelector('[data-palace-tools]').hidden = false;
}

initializePalaceMap(document.getElementById('palace-interior'));
