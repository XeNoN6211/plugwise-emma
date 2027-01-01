'use strict';

// This file is the same for both Emma widgets (each widget only serves its own public folder).
// Change one, then copy it to the other.

/* global document, window */

const POLL_MS = 60 * 1000;
const SEND_DELAY_MS = 700;

const CLOUD = '<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 11.1 3.5 3.5 0 0 0 7 18Z"/>';
const HIGH_CLOUD = '<path d="M7 14h10a3.6 3.6 0 0 0 .5-7.15A5.5 5.5 0 0 0 6.9 7.6 3.2 3.2 0 0 0 7 14Z"/>';
const SUN = '<circle cx="12" cy="12" r="4"/>'
  + '<path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>';
const MOON = '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>';
const SUN_CLOUD = '<path d="M9 4v1.5M3.5 9.5H5M5.1 5.6l1 1M12.9 5.6l-1 1M6 10.5a3 3 0 0 1 5.3-2.6"/>'
  + '<path d="M9 19h8a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 8 13a3 3 0 0 0 1 6Z"/>';
const MOON_CLOUD = '<path d="M10.5 8.6A4.5 4.5 0 0 1 7.5 3.5 4.5 4.5 0 0 0 5 11.5"/>'
  + '<path d="M9 19h8a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 8 13a3 3 0 0 0 1 6Z"/>';
const RAIN = `${HIGH_CLOUD}<path d="M8 17l-1 3M12.5 17l-1 3M17 17l-1 3"/>`;

// Keys: WEATHER_ICONS in lib/PlugwiseThermostatCluster.js
const WEATHER = {
  clear_day: SUN,
  clear_night: MOON,
  broken_clouds: CLOUD,
  cloudy_night: MOON_CLOUD,
  rain_night: RAIN,
  mist: '<path d="M4 8h16M6 12h12M4 16h16"/>',
  thunderstorm: `${HIGH_CLOUD}<path d="M13 15l-3 3.5h4L11 22"/>`,
  scattered_clouds: SUN_CLOUD,
  cloudy_day: SUN_CLOUD,
  rain_day: RAIN,
  shower_rain: RAIN,
  snow: `${HIGH_CLOUD}<path d="M8 18v.01M12 17.5v.01M16 18v.01M10 21v.01M14 21v.01"/>`,
};

// The place where the Emma itself shows its system status.
const DEMAND = {
  heat: '<path d="M12 21c-4.2 0-6.5-2.9-6.5-6.2 0-4 3.4-6 3.6-11.3 2.8 1.6 4.3 3.8 4.5 6.3.9-.6 1.4-1.4 1.6-2.4'
    + ' 2 1.9 3.3 4.4 3.3 7.2C18.5 18.1 16.2 21 12 21Z"/>',
  cool: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
};

function onHomeyReady(Homey) {
  const el = (id) => document.getElementById(id);
  const deviceId = Homey.getDeviceIds()[0] || '';

  let state = null;
  let pendingTarget = null;
  let sendTimer = null;
  let busy = 0;
  let noticeTimer = null;
  let notice = '';

  const degrees = (value, digits = 1) => (typeof value === 'number'
    ? `${value.toFixed(digits).replace('.', Homey.__('widget.decimal'))}°`
    : '–');

  function render() {
    const ok = Boolean(state && state.found && state.available);
    let message = notice;
    if (state && !state.found) message = Homey.__('widget.select');
    else if (state && !state.available) message = Homey.__('widget.offline');

    el('name').textContent = (state && state.name) || 'Emma';
    el('message').textContent = message;
    el('message').hidden = !message;
    el('modes').hidden = Boolean(message);

    const target = pendingTarget === null ? state && state.target : pendingTarget;
    el('target').textContent = degrees(target);
    el('now').textContent = degrees(state && state.temperature);

    // The element keeps its space, so nothing moves when the icon appears.
    const demand = ok && DEMAND[state.demand] ? state.demand : '';
    el('demand').innerHTML = DEMAND[demand] || '';
    el('demand').dataset.demand = demand;
    el('demand').setAttribute('aria-label', demand ? Homey.__(`widget.demand_${demand}`) : '');

    const hasHumidity = Boolean(state) && typeof state.humidity === 'number';
    el('humidity').hidden = !hasHumidity;
    if (hasHumidity) el('humidity-value').textContent = `${state.humidity}%`;

    const outdoor = state && state.outdoor;
    el('outdoor').hidden = !outdoor;
    if (outdoor) {
      el('outdoor-icon').innerHTML = WEATHER[outdoor.icon] || '';
      el('outdoor-value').textContent = degrees(outdoor.temperature, 0);
    }

    const canStep = ok && typeof target === 'number';
    el('down').disabled = !canStep || target <= state.min;
    el('up').disabled = !canStep || target >= state.max;

    document.querySelectorAll('[data-mode]').forEach((button) => {
      const selected = ok && button.dataset.mode === state.mode;
      button.disabled = !ok;
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  function showFailed() {
    notice = Homey.__('widget.failed');
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      notice = '';
      render();
    }, 4000);
  }

  async function refresh() {
    // Do not overwrite a change that is still being sent.
    if (busy > 0) return;
    try {
      const result = await Homey.api('GET', `/state?deviceId=${encodeURIComponent(deviceId)}`);
      if (busy === 0) state = result;
    } catch {
      if (!state) showFailed();
    }
    render();
  }

  async function send(path, body) {
    busy += 1;
    try {
      state = await Homey.api('PUT', path, { deviceId, ...body });
    } catch {
      showFailed();
    } finally {
      busy -= 1;
    }
  }

  async function sendTarget() {
    const value = pendingTarget;
    await send('/target', { value });
    // Keep the value on screen when the user tapped again in the meantime.
    if (pendingTarget === value) pendingTarget = null;
    render();
    refresh();
  }

  function step(direction) {
    const current = pendingTarget === null ? state.target : pendingTarget;
    const next = Math.round((current + direction * state.step) / state.step) * state.step;
    pendingTarget = Math.min(state.max, Math.max(state.min, next));
    Homey.hapticFeedback();
    render();
    // Wait until the user stops tapping, so the Emma gets one command.
    clearTimeout(sendTimer);
    sendTimer = setTimeout(sendTarget, SEND_DELAY_MS);
  }

  async function setMode(mode) {
    if (mode === state.mode) return;
    // A temperature that is not sent yet belongs to the old mode.
    clearTimeout(sendTimer);
    pendingTarget = null;
    Homey.hapticFeedback();
    state = { ...state, mode };
    render();
    await send('/mode', { mode });
    await refresh();
  }

  el('up').addEventListener('click', () => step(1));
  el('down').addEventListener('click', () => step(-1));
  el('up').setAttribute('aria-label', Homey.__('widget.up'));
  el('down').setAttribute('aria-label', Homey.__('widget.down'));
  document.querySelectorAll('[data-mode]').forEach((button) => {
    button.textContent = Homey.__(`widget.${button.dataset.mode}`);
    button.addEventListener('click', () => setMode(button.dataset.mode));
  });
  document.querySelectorAll('[data-label]').forEach((label) => {
    label.textContent = Homey.__(`widget.${label.dataset.label}`);
  });

  Homey.on('emma_changed', refresh);
  setInterval(refresh, POLL_MS);

  render();
  refresh().then(() => Homey.ready());
}

window.onHomeyReady = onHomeyReady;
