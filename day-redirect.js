'use strict';

(() => {
  const day = document.documentElement.dataset.scheduleDay;
  const destination = new URL('itinerary.html', location.href);
  destination.search = location.search;
  destination.searchParams.set('day', day);

  const fragment = location.hash.slice(1);
  const atlasAnchors = ['dayMap', 'daily-map-title', 'dTitle', 'review-board-title', 'main-content'];
  if (atlasAnchors.includes(fragment)) destination.hash = 'route-map';
  else if (fragment === 'palace-interior') destination.hash = fragment;
  else if (fragment) destination.hash = `day-${day}-${fragment}`;

  location.replace(destination);
})();
