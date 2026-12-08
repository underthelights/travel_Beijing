'use strict';

const more = document.querySelector('.site-more');
document.addEventListener('click', (event) => {
  if (more?.open && !more.contains(event.target)) more.open = false;
});
more?.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !more.open) return;
  more.open = false;
  more.querySelector('summary').focus();
});

function revealCalendar(hash) {
  if (hash !== '#day-calendar' && hash !== '#trip-calendar') return;
  const calendar = document.querySelector(hash);
  if (calendar) calendar.open = true;
}
for (const link of document.querySelectorAll('a[href="#day-calendar"], a[href="#trip-calendar"]')) {
  link.addEventListener('click', () => revealCalendar(link.hash));
}
window.addEventListener('hashchange', () => revealCalendar(location.hash));
revealCalendar(location.hash);
