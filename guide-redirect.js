'use strict';

(() => {
  const current = new URL(location.href);
  const topic = current.searchParams.get('category');
  const movedPlaces = { food: 'food.html', shop: 'shopping.html' };
  const movedSections = { '#route-map': 'attractions.html', '#video-places': 'attractions.html', '#weather': 'weather.html', '#drinks': 'food.html', '#tax-refund': 'shopping.html' };
  const destination = movedSections[current.hash] || (
    (!current.hash || current.hash === '#places') && Object.hasOwn(movedPlaces, topic) ? movedPlaces[topic] : !current.hash ? 'attractions.html' : ''
  );
  if (!destination) return;

  const next = new URL(destination, current);
  current.searchParams.delete('category');
  next.search = current.search;
  next.hash = current.hash;
  location.replace(next.href);
})();
