'use strict';

const prepBoard = document.querySelector('[data-prep-board]');
if (prepBoard) {
  const storageKey = 'travel-beijing:prep:2026-12';
  const statusLanes = new Map([...prepBoard.querySelectorAll('[data-prep-lane]')].map(lane => [
    lane.dataset.prepLane,
    { list: lane.querySelector('ul'), count: lane.querySelector('[data-prep-lane-count]'), empty: lane.querySelector('.prep-board-empty'), label: lane.querySelector('h3').firstChild.textContent.trim() },
  ]));
  const tasks = [...prepBoard.querySelectorAll('[data-prep-task]')].map((card, index) => ({
    card, index, id: card.dataset.prepTask, phase: card.dataset.prepPhase, status: 'todo',
    opener: card.querySelector('[data-prep-open]'), guideId: card.dataset.prepFor, content: card.querySelector('template')?.content,
  }));
  const taskByCard = new Map(tasks.map(task => [task.card, task]));
  const firstBooking = tasks.find(task => task.id === 'square');
  const filters = [...prepBoard.querySelectorAll('[data-prep-filter]')];
  const progress = prepBoard.querySelector('#prep-progress');
  const count = prepBoard.querySelector('#prep-count');
  const inspector = prepBoard.querySelector('#prep-inspector');
  const inspectorTitle = inspector.querySelector('#prep-inspector-title');
  const inspectorBody = inspector.querySelector('.prep-inspector-body');
  const taskCopy = inspector.querySelector('.prep-task-copy');
  const guideLinks = inspector.querySelectorAll('.prep-inspector-nav a, .prep-inspector-references a');
  const guides = new Map([...inspector.querySelectorAll('[data-prep-guide]')].map(guide => [guide.id, guide]));
  const arrivalTabList = inspector.querySelector('.prep-arrival-tabs');
  const arrivalTabs = [...arrivalTabList.querySelectorAll('[role="tab"]')];
  let selectedTask;
  let draggedTask;
  let dropLane;
  let phase = 'all';

  function readStatuses() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      return Array.isArray(saved) ? Object.fromEntries(saved.map(id => [id, 'done'])) : saved ?? {};
    } catch {
      return {};
    }
  }

  function showProgress() {
    for (const lane of statusLanes.values()) {
      const visible = lane.list.querySelectorAll('.prep-task:not([hidden])').length;
      lane.count.textContent = String(visible);
      lane.empty.hidden = visible > 0;
    }
    const done = tasks.filter(task => task.status === 'done').length;
    progress.value = done;
    count.textContent = `${done} / ${tasks.length} 완료`;
  }

  function placeTask(task, status) {
    task.status = status;
    const lane = statusLanes.get(status);
    const next = [...lane.list.children].find(card => taskByCard.get(card).index > task.index);
    if (task.card.parentElement !== lane.list || task.card.nextElementSibling !== (next ?? null)) {
      lane.list.insertBefore(task.card, next ?? null);
    }
    for (const [destination, button] of task.moves) button.hidden = destination === status;
  }

  function restoreStatuses() {
    const saved = readStatuses();
    for (const task of tasks) {
      const status = saved[task.id];
      placeTask(task, statusLanes.has(status) ? status : 'todo');
    }
    showProgress();
  }

  function moveTask(task, status) {
    if (task.status === status) return;
    const saved = readStatuses();
    const statuses = Object.fromEntries(tasks.map(item => [item.id, item === task ? status : saved[item.id] ?? item.status]));
    try {
      localStorage.setItem(storageKey, JSON.stringify(statuses));
    } catch {
      // State is retained in the current document if browser storage is unavailable.
    }
    placeTask(task, status);
    showProgress();
  }

  function highlightLane(lane) {
    if (dropLane === lane) return;
    dropLane?.removeAttribute('data-prep-drop-target');
    dropLane = lane;
    dropLane?.setAttribute('data-prep-drop-target', '');
  }

  function finishDrag() {
    draggedTask?.card.removeAttribute('data-prep-dragging');
    draggedTask = undefined;
    highlightLane(null);
  }

  function filterPhase(next) {
    phase = next;
    for (const filter of filters) filter.setAttribute('aria-pressed', String(filter.dataset.prepFilter === phase));
    for (const task of tasks) task.card.hidden = phase !== 'all' && task.phase !== phase;
    showProgress();
  }

  function filterFromHash() {
    const filter = filters.find(item => item.id && location.hash === `#${item.id}`);
    if (filter) filterPhase(filter.dataset.prepFilter);
  }

  function showDetails(guide, task, target) {
    selectedTask?.opener.setAttribute('aria-pressed', 'false');
    selectedTask = task;
    selectedTask?.opener.setAttribute('aria-pressed', 'true');
    inspectorTitle.textContent = task?.opener.textContent ?? guide.dataset.prepGuide;
    for (const section of guides.values()) section.hidden = section !== guide;
    for (const link of guideLinks) {
      if (link.hash === `#${guide?.id}`) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    taskCopy.replaceChildren(...(task?.content ? [task.content.cloneNode(true)] : []));
    taskCopy.hidden = !task?.content;
    inspectorBody.scrollTop = 0;
    if (target && target !== guide) {
      inspectorBody.scrollTop = target.getBoundingClientRect().top - inspectorBody.getBoundingClientRect().top;
    }
  }

  function guideFromHash(hash) {
    const target = document.getElementById(hash.slice(1));
    const guide = target?.closest('[data-prep-guide]');
    return guide ? { guide, target } : null;
  }

  function showHash() {
    filterFromHash();
    const task = taskByCard.get(document.getElementById(location.hash.slice(1)));
    if (task && task.content && task.phase === 'booking') {
      filterPhase('booking');
      showDetails(undefined, task);
      return;
    }
    if (location.hash === '#reservations') showDetails(undefined, firstBooking);
    const match = guideFromHash(location.hash);
    if (match) {
      const task = tasks.find(item => item.guideId === match.guide.id);
      if (match.guide.id === 'prep-arrival-flow') filterPhase('trip');
      showDetails(match.guide, task, match.target);
    }
  }

  arrivalTabList.addEventListener('click', (event) => {
    const selected = event.target.closest('[role="tab"]');
    if (!selected) return;
    for (const tab of arrivalTabs) {
      const active = tab === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    }
  });

  arrivalTabList.addEventListener('keydown', (event) => {
    const index = arrivalTabs.indexOf(event.target);
    if (index < 0) return;
    const last = arrivalTabs.length - 1;
    const next = {
      ArrowLeft: index > 0 ? index - 1 : last,
      ArrowRight: index < last ? index + 1 : 0,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    arrivalTabs[next].click();
    arrivalTabs[next].focus();
  });

  prepBoard.addEventListener('dragstart', (event) => {
    const task = taskByCard.get(event.target);
    if (!task || !event.dataTransfer) return;
    draggedTask = task;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', task.id);
    task.card.setAttribute('data-prep-dragging', '');
  });
  prepBoard.addEventListener('dragover', (event) => {
    if (!draggedTask) return;
    const lane = event.target.closest('[data-prep-lane]');
    const destination = lane && lane.dataset.prepLane !== draggedTask.status ? lane : null;
    highlightLane(destination);
    if (!destination) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  });
  prepBoard.addEventListener('dragleave', (event) => {
    if (dropLane && !dropLane.contains(event.relatedTarget)) highlightLane(null);
  });
  prepBoard.addEventListener('drop', (event) => {
    const lane = event.target.closest('[data-prep-lane]');
    if (!draggedTask || !lane) return;
    event.preventDefault();
    moveTask(draggedTask, lane.dataset.prepLane);
    finishDrag();
  });
  prepBoard.addEventListener('dragend', finishDrag);
  prepBoard.addEventListener('click', (event) => {
    const filter = event.target.closest('[data-prep-filter]');
    if (filter) {
      filterPhase(filter.dataset.prepFilter);
      if (phase === 'booking' && selectedTask?.phase !== 'booking') showDetails(undefined, firstBooking);
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    const match = link && guideFromHash(link.hash);
    if (match) {
      event.preventDefault();
      showDetails(match.guide, undefined, match.target);
      return;
    }
    const task = taskByCard.get(event.target.closest('[data-prep-task]'));
    const move = event.target.closest('[data-prep-move]');
    if (task && move) {
      moveTask(task, move.dataset.prepMove);
      task.opener.focus({ preventScroll: true });
      return;
    }
    if (task && (task.opener.contains(event.target) || !event.target.closest('button, a, input'))) {
      showDetails(guides.get(task.guideId), task);
    }
  });
  window.addEventListener('storage', (event) => {
    if (event.key === storageKey) restoreStatuses();
  });
  window.addEventListener('hashchange', showHash);
  for (const task of tasks) {
    const actions = document.createElement('div');
    actions.className = 'prep-task-moves';
    task.moves = new Map();
    for (const [status, lane] of statusLanes) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.prepMove = status;
      button.textContent = lane.label;
      button.setAttribute('aria-label', `${task.opener.textContent}: ${lane.label}${status === 'doing' ? '으로' : '로'} 이동`);
      actions.append(button);
      task.moves.set(status, button);
    }
    task.card.append(actions);
    task.card.draggable = true;
  }
  restoreStatuses();
  showDetails(guides.get('prep-arrival-flow'));
  showHash();
}

const panels = [...document.querySelectorAll('[data-plan-day]')];
if (panels.length) {
  const initialMapDate = document.querySelector('.itinerary-atlas [data-map-day][aria-pressed="true"]');
  const firstDate = initialMapDate?.dataset.mapDay ?? panels[0].dataset.planDay;
  const overview = document.getElementById('trip-overview');
  const dayTitle = document.getElementById('day-overview-title');
  const dayLink = document.querySelector('[data-day-summary-link]');
  const summaries = document.querySelectorAll('[data-summary-day]');
  const references = document.querySelectorAll('[data-timetable-reference]');
  const timetableDates = document.querySelectorAll('[data-timetable-day]');
  const timetable = document.getElementById('trip-calendar');
  const timetableTitle = timetable?.querySelector('#schedule-title');
  const timetableColumns = timetable?.querySelectorAll('[data-timetable-column]') ?? [];
  const mealDays = timetable?.querySelectorAll('[data-meals-day]') ?? [];
  const timetableViews = timetable?.querySelectorAll('[data-timetable-select]') ?? [];
  const weeklyContent = document.querySelectorAll('[data-week-only]');
  const dailyContent = document.querySelectorAll('[data-day-only]');
  let active = firstDate;
  let previousView;

  function renderDate() {
    for (const panel of panels) panel.hidden = panel.dataset.planDay !== active;

    const fullTrip = active === '0';
    if (timetable) {
      timetable.dataset.timetableView = active;
      timetableTitle.textContent = fullTrip ? '5일 시간표' : `12월 ${active}일 시간표`;
      for (const column of timetableColumns) column.hidden = !fullTrip && column.dataset.timetableColumn !== active;
      for (const day of mealDays) day.hidden = !fullTrip && day.dataset.mealsDay !== active;
      for (const button of timetableViews) button.setAttribute('aria-pressed', String(button.dataset.timetableSelect === active));
    }
    for (const item of weeklyContent) item.hidden = !fullTrip;
    for (const item of dailyContent) item.hidden = fullTrip;
    for (const summary of summaries) {
      summary.hidden = !fullTrip && summary.dataset.summaryDay !== active;
      if (active !== previousView && summary.matches('details')) summary.open = !fullTrip && !summary.hidden;
    }
    for (const reference of references) {
      reference.hidden = reference.dataset.timetableReference !== active;
      if (reference.hidden) reference.open = false;
    }
    previousView = active;
    if (overview && dayTitle && dayLink) {
      overview.setAttribute('aria-labelledby', fullTrip ? 'trip-overview-title' : dayTitle.id);
      dayLink.hidden = fullTrip;
      if (!fullTrip) {
        dayLink.href = `#day-summary-${active}`;
      }
    }
    for (const button of document.querySelectorAll('.itinerary-atlas [data-map-day]')) {
      button.setAttribute('aria-pressed', String(button.dataset.mapDay === active));
    }
    for (const link of timetableDates) {
      if (link.dataset.timetableDay === active) link.setAttribute('aria-current', 'date');
      else link.removeAttribute('aria-current');
    }
  }

  function showDate() {
    let fragment = location.hash.slice(1);
    try {
      fragment = decodeURIComponent(fragment);
    } catch {
      fragment = '';
    }
    const target = document.getElementById(fragment);
    const queryDay = new URLSearchParams(location.search).get('day');
    const requested = target?.closest('[data-plan-day]')?.dataset.planDay
      ?? target?.dataset.summaryDay
      ?? target?.closest('[data-calendar-day]')?.dataset.calendarDay
      ?? queryDay;
    if (requested === '0' || panels.some(panel => panel.dataset.planDay === requested)) active = requested;
    else if (!fragment || fragment === 'route-map') active = firstDate;

    renderDate();
    document.dispatchEvent(new CustomEvent('itinerary:planner-date', { detail: Number(active) }));
  }

  document.addEventListener('itinerary:map-date', (event) => {
    active = String(event.detail);
    const destination = new URL(location.href);
    destination.searchParams.set('day', active);
    destination.hash = '';
    if (destination.href !== location.href) history.pushState(null, '', destination);
    renderDate();
    document.dispatchEvent(new CustomEvent('itinerary:planner-date', { detail: Number(active) }));
  });
  for (const button of timetableViews) {
    button.addEventListener('click', () => {
      if (button.dataset.timetableSelect === active) return;
      document.dispatchEvent(new CustomEvent('itinerary:map-date', { detail: Number(button.dataset.timetableSelect) }));
    });
  }
  window.addEventListener('hashchange', showDate);
  window.addEventListener('popstate', showDate);
  showDate();
}
