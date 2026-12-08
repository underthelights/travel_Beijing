'use strict';

const transportSwitch = document.querySelector('[data-transport-tabs]');
const transportTablist = transportSwitch.querySelector('.transport-tablist');
const transportTabs = [...transportTablist.querySelectorAll('a')];
const transportPanels = [...transportSwitch.querySelectorAll('[data-transport-panel]')];
const transportIndex = new Map(transportPanels.map((panel, index) => ['#' + panel.id, index]));

transportTablist.setAttribute('role', 'tablist');
transportTabs.forEach((tab, index) => {
  const panel = transportPanels[index];
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panel.id);
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tab.id);
  panel.tabIndex = 0;
});

function showTransportPanel(index) {
  transportTabs.forEach((tab, i) => {
    const selected = i === index;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    transportPanels[i].hidden = !selected;
  });
}

function syncTransportPanel() {
  const index = transportIndex.get(location.hash);
  if (index !== undefined || !location.hash) showTransportPanel(index ?? 0);
}

function selectTransportTab(index) {
  showTransportPanel(index);
  transportTabs[index].focus({ preventScroll: true });
  const hash = transportTabs[index].hash;
  if (hash !== location.hash) {
    try {
      history.pushState(null, '', hash);
    } catch {
      // The panel still changes if the browser restricts file URL history.
    }
  }
}

transportSwitch.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href^="#"]');
  const index = transportIndex.get(link?.hash);
  if (index === undefined) return;
  event.preventDefault();
  selectTransportTab(index);
});

transportTablist.addEventListener('keydown', (event) => {
  const current = transportTabs.indexOf(event.target);
  if (current === -1) return;
  const last = transportTabs.length - 1;
  const next = {
    ArrowLeft: (current + last) % transportTabs.length,
    ArrowRight: (current + 1) % transportTabs.length,
    Home: 0,
    End: last,
  };
  if (!Object.hasOwn(next, event.key)) return;
  event.preventDefault();
  selectTransportTab(next[event.key]);
});

window.addEventListener('popstate', syncTransportPanel);
window.addEventListener('hashchange', syncTransportPanel);
showTransportPanel(transportIndex.get(location.hash) ?? 0);
