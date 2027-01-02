'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'ca-pr-citizenship.language';
const dataStorageKey = 'ca-pr-citizenship.data';
const SCHEMA_VERSION = 1;
const LAW_META = Object.freeze({
  region: CaCalc.LAW_META.region,
  taxYear: CaCalc.LAW_META.taxYear,
  effectiveFrom: CaCalc.LAW_META.effectiveFrom,
  effectiveTo: CaCalc.LAW_META.effectiveTo,
  reviewDue: CaCalc.LAW_META.reviewDue,
  authority: CaCalc.LAW_META.authority,
  officialUrl: CaCalc.LAW_META.officialUrl,
  timeZone: CaCalc.LAW_META.timeZone
});
let readOnlyFutureSchema = false;

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastMsg = el('toastMsg');
const toastAction = el('toastAction');
let toastTimer = 0;
let undoSnapshot = null;

function currentLang() {
  return document.documentElement.lang === 'fr' ? 'fr' : 'en';
}

function showToast(message, durationMs = 1800, action = null) {
  if (!toast || !toastMsg) return;
  clearTimeout(toastTimer);
  toastMsg.textContent = String(message ?? '');
  if (toastAction) {
    if (action && typeof action.onClick === 'function') {
      toastAction.textContent = action.label;
      toastAction.hidden = false;
      toastAction.onclick = () => {
        hideToast();
        action.onClick();
      };
    } else {
      toastAction.hidden = true;
      toastAction.onclick = null;
    }
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, durationMs);
}

function hideToast() {
  clearTimeout(toastTimer);
  if (!toast) return;
  toast.classList.remove('show');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
  if (toastAction) {
    toastAction.hidden = true;
    toastAction.onclick = null;
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
el('version').textContent = RELEASE + ' · Beta by TaiOne';
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  const t = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  document.title = t.appTitle;
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) {
    if (t[node.dataset.text]) node.textContent = t[node.dataset.text];
  }
  const noteInput = el('tripNote');
  if (noteInput && t.notePlaceholder) noteInput.placeholder = t.notePlaceholder;
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'ca-pr-citizenship', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
  renderAll();
};
window.addEventListener('languagechange', () => {
  if (!choice) {
    translate();
    renderAll();
  }
});
el('help').onclick = () => {
  hideToast();
  dialog.showModal();
};
translate();

// Escape-hatch for unexpected runtime issues so the user never faces a dead screen.
window.addEventListener('error', () => {
  showToast(currentLang() === 'fr' ? 'Erreur inattendue détectée.' : 'Unexpected error handled safely.', 3200);
});
window.addEventListener('unhandledrejection', () => {
  showToast(currentLang() === 'fr' ? 'Opération interrompue.' : 'Operation interrupted safely.', 3200);
});

function defaultState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    prDate: '',
    prePrDate: '',
    asOfDate: CaCalc.todayIsoDate(),
    trips: []
  };
}

function sanitizeTrip(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const depart = typeof raw.depart === 'string' && CaCalc.parseIsoDate(raw.depart) !== null ? raw.depart : '';
  if (!depart) return null;
  const ongoing = Boolean(raw.ongoing);
  const ret = !ongoing && typeof raw.return === 'string' && CaCalc.parseIsoDate(raw.return) !== null ? raw.return : '';
  if (!ongoing && (!ret || ret < depart)) return null;
  const note = typeof raw.note === 'string' ? raw.note.trim().slice(0, 60) : '';
  const id = typeof raw.id === 'string' && raw.id ? raw.id : ('t_' + Math.random().toString(36).slice(2, 9));
  return { id, depart, return: ret, ongoing, note };
}

function loadState() {
  const fallback = defaultState();
  let raw = null;
  try {
    raw = localStorage.getItem(dataStorageKey);
  } catch {
    return fallback;
  }
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    if (typeof parsed.schemaVersion === 'number' && parsed.schemaVersion > SCHEMA_VERSION) {
      readOnlyFutureSchema = true;
      return fallback;
    }
    const prDate = typeof parsed.prDate === 'string' && CaCalc.parseIsoDate(parsed.prDate) !== null ? parsed.prDate : '';
    const prePrDate = typeof parsed.prePrDate === 'string' && CaCalc.parseIsoDate(parsed.prePrDate) !== null ? parsed.prePrDate : '';
    const asOfDate = typeof parsed.asOfDate === 'string' && CaCalc.parseIsoDate(parsed.asOfDate) !== null
      ? parsed.asOfDate
      : fallback.asOfDate;
    const trips = Array.isArray(parsed.trips) ? parsed.trips.map(sanitizeTrip).filter(Boolean) : [];
    return { schemaVersion: SCHEMA_VERSION, prDate, prePrDate, asOfDate, trips };
  } catch {
    return fallback;
  }
}

let state = loadState();

function saveState() {
  if (readOnlyFutureSchema) {
    showToast(currentLang() === 'fr' ? 'Format plus récent conservé sans écrasement.' : 'Newer saved data preserved without overwriting.', 2800);
    return;
  }
  try {
    localStorage.setItem(dataStorageKey, JSON.stringify(state));
  } catch {
    showToast(currentLang() === 'fr' ? 'Stockage local plein ou bloqué.' : 'Browser storage unavailable.', 2500);
  }
}

function isTripDraftDirty() {
  return Boolean(el('tripDepart').value || el('tripReturn').value || el('tripNote').value.trim());
}
window.isTripDraftDirty = isTripDraftDirty;

function fmtNum(n) {
  const locale = currentLang() === 'fr' ? 'fr-CA' : 'en-CA';
  return Number(n).toLocaleString(locale, { maximumFractionDigits: 1 });
}

function renderPrCard(res, fr) {
  const pill = el('prStatus');
  const out = el('prDays');
  const bar = el('prBar');
  const d1 = el('prDetail1');
  const d2 = el('prDetail2');
  const t = messages[currentLang()];

  if (res.status === 'needs-pr-date') {
    pill.textContent = t.statusNeedsPr;
    pill.dataset.state = 'neutral';
    out.textContent = '—';
    bar.style.width = '0%';
    bar.dataset.state = 'ok';
    d1.textContent = fr ? 'Saisissez votre date d’établissement (RP) ci-dessous.' : 'Enter your PR landing date below.';
    d2.textContent = fr ? 'Objectif : 730 jours sur toute période de 5 ans.' : 'Target: 730 days in any rolling 5-year window.';
    return;
  }

  if (res.status === 'not-pr-yet') {
    pill.textContent = t.statusNotPrYet;
    pill.dataset.state = 'warn';
    out.textContent = '0';
    bar.style.width = '0%';
    bar.dataset.state = 'warn';
    d1.textContent = fr
      ? `Date RP (${res.prDate}) postérieure à la date de référence (${res.asOfDate}).`
      : `PR date (${res.prDate}) is after as-of date (${res.asOfDate}).`;
    d2.textContent = '';
    return;
  }

  if (res.status === 'before-rule-window') {
    pill.textContent = t.statusBeforeRuleWindow;
    pill.dataset.state = 'warn';
    out.textContent = '—';
    bar.style.width = '0%';
    bar.dataset.state = 'warn';
    d1.textContent = fr
      ? `La date de référence (${res.asOfDate}) est antérieure à la règle en vigueur (${res.effectiveFrom}).`
      : `As-of date (${res.asOfDate}) is before the active rule window (${res.effectiveFrom}).`;
    d2.textContent = fr
      ? 'Sélectionnez une date à compter du 2017-10-11.'
      : 'Choose a date on or after 2017-10-11.';
    return;
  }

  out.textContent = fmtNum(res.daysInCanada);
  const pct = Math.min(100, Math.round((res.daysInCanada / res.targetDays) * 100));
  bar.style.width = pct + '%';

  if (res.status === 'met') {
    pill.textContent = t.statusMet;
    pill.dataset.state = 'ok';
    bar.dataset.state = 'ok';
  } else if (res.status === 'on-track') {
    pill.textContent = t.statusOnTrack;
    pill.dataset.state = 'ok';
    bar.dataset.state = 'ok';
  } else if (res.status === 'at-risk') {
    pill.textContent = t.statusAtRisk;
    pill.dataset.state = 'warn';
    bar.dataset.state = 'warn';
  } else {
    pill.textContent = t.statusBelow;
    pill.dataset.state = 'bad';
    bar.dataset.state = 'bad';
  }

  if (res.mode === 'rolling') {
    d1.textContent = fr
      ? `Fenêtre 5 ans : ${res.windowStart} → ${res.windowEnd} (${fmtNum(res.windowDays)} j)`
      : `5-yr window: ${res.windowStart} → ${res.windowEnd} (${fmtNum(res.windowDays)} d)`;
    d2.textContent = res.bufferDays >= 0
      ? (fr
        ? `Absences : ${fmtNum(res.absentDays)} j · Marge restante : ${fmtNum(res.bufferDays)} j`
        : `Absent: ${fmtNum(res.absentDays)} d · Buffer above 730: ${fmtNum(res.bufferDays)} d`)
      : (fr
        ? `Absences : ${fmtNum(res.absentDays)} j · Déficit : ${fmtNum(res.deficitDays)} j`
        : `Absent: ${fmtNum(res.absentDays)} d · Shortfall: ${fmtNum(res.deficitDays)} d`);
  } else {
    d1.textContent = fr
      ? `RP < 5 ans : ${fmtNum(res.daysInCanada)} j cumulés · max possible ${fmtNum(res.maxAchievableIfStay)} j`
      : `PR < 5 yrs: ${fmtNum(res.daysInCanada)} d so far · up to ${fmtNum(res.maxAchievableIfStay)} d possible`;
    d2.textContent = res.daysNeeded === 0
      ? (fr
        ? `730 j atteints pour la période initiale (jusqu’au ${res.fiveYearMark}).`
        : `730 d secured for initial 5-yr period (ends ${res.fiveYearMark}).`)
      : (fr
        ? `Encore ${fmtNum(res.daysNeeded)} j requis avant le ${res.fiveYearMark} · marge d’absence : ${fmtNum(res.remainingAbsenceAllowance)} j`
        : `Need ${fmtNum(res.daysNeeded)} more d by ${res.fiveYearMark} · ${fmtNum(res.remainingAbsenceAllowance)} d absence allowance left`);
  }
}

function renderCitizenshipCard(res, fr, prePrIgnored) {
  const pill = el('citStatus');
  const out = el('citDays');
  const bar = el('citBar');
  const d1 = el('citDetail1');
  const d2 = el('citDetail2');
  const t = messages[currentLang()];

  if (res.status === 'needs-pr-date') {
    pill.textContent = t.statusNeedsPr;
    pill.dataset.state = 'neutral';
    out.textContent = '—';
    bar.style.width = '0%';
    bar.dataset.state = 'ok';
    d1.textContent = fr ? 'Indiquez la date RP (et pré-RP si applicable).' : 'Set PR landing date (and optional pre-PR start).';
    d2.textContent = fr ? 'Crédit pré-RP à 0,5× jusqu’à 365 j max.' : 'Pre-PR days count at 0.5× up to 365 days max.';
    return;
  }

  if (res.status === 'not-pr-yet') {
    pill.textContent = t.statusNotPrYet;
    pill.dataset.state = 'warn';
    out.textContent = '0';
    bar.style.width = '0%';
    bar.dataset.state = 'warn';
    d1.textContent = fr ? 'Vous devez être RP à la date de demande.' : 'Must hold PR status on the application date.';
    d2.textContent = '';
    return;
  }

  if (res.status === 'before-rule-window') {
    pill.textContent = t.statusBeforeRuleWindow;
    pill.dataset.state = 'warn';
    out.textContent = '—';
    bar.style.width = '0%';
    bar.dataset.state = 'warn';
    d1.textContent = fr
      ? `Règle des 1 095 jours (projet de loi C-6) en vigueur à partir du ${res.effectiveFrom}.`
      : `1,095-day rule (Bill C-6) applies from ${res.effectiveFrom} onward.`;
    d2.textContent = '';
    return;
  }

  out.textContent = fmtNum(res.totalDays);
  const pct = Math.min(100, Math.round((res.totalDays / res.targetDays) * 100));
  bar.style.width = pct + '%';

  if (res.status === 'eligible') {
    pill.textContent = t.statusEligible;
    pill.dataset.state = 'ok';
    bar.dataset.state = 'ok';
  } else {
    pill.textContent = t.statusInProgress;
    pill.dataset.state = 'neutral';
    bar.dataset.state = 'ok';
  }

  const preNote = prePrIgnored
    ? (fr ? ' (date pré-RP ≥ RP ignorée)' : ' (pre-PR ≥ PR date ignored)')
    : '';
  d1.textContent = fr
    ? `Post-RP : ${fmtNum(res.postPrDays)} j + Pré-RP : ${fmtNum(res.prePrCredit)} j (sur ${fmtNum(res.prePrPhysicalDays)} j × 0,5)${preNote}`
    : `Post-PR: ${fmtNum(res.postPrDays)} d + Pre-PR credit: ${fmtNum(res.prePrCredit)} d (from ${fmtNum(res.prePrPhysicalDays)} d × 0.5)${preNote}`;

  if (res.status === 'eligible') {
    d2.textContent = fr
      ? `Admissible à la date de référence (${res.windowStart} → ${res.windowEnd}).`
      : `Eligible on as-of date (${res.windowStart} → ${res.windowEnd}).`;
  } else if (res.earliestEligibleDate) {
    d2.textContent = fr
      ? `Première date admissible estimée : ${res.earliestEligibleDate} (dans ${fmtNum(res.daysUntilEligible)} j)`
      : `Earliest eligible date (staying in Canada): ${res.earliestEligibleDate} (${fmtNum(res.daysUntilEligible)} d away)`;
  } else {
    d2.textContent = fr
      ? `Encore ${fmtNum(res.daysRemaining)} j requis (au-delà de 6 ans).`
      : `${fmtNum(res.daysRemaining)} more days needed (beyond 6-year horizon).`;
  }
}

function renderTrips(asOfDate, fr) {
  const list = el('tripList');
  const empty = el('emptyTrips');
  const badge = el('tripCount');
  const clearBtn = el('clearAll');
  const csvBtn = el('exportCsv');
  const t = messages[currentLang()];

  const sorted = [...state.trips].sort((a, b) => b.depart.localeCompare(a.depart) || b.id.localeCompare(a.id));
  badge.textContent = String(sorted.length);
  empty.hidden = sorted.length > 0;
  clearBtn.disabled = sorted.length === 0;
  csvBtn.disabled = sorted.length === 0;

  list.replaceChildren();
  for (const trip of sorted) {
    const li = document.createElement('li');
    li.className = 'trip-row';

    const meta = document.createElement('div');
    meta.className = 'trip-meta';

    const dates = document.createElement('span');
    dates.className = 'trip-dates';
    dates.dir = 'ltr';
    const endLabel = trip.ongoing ? (fr ? 'En cours' : 'Ongoing') : trip.return;
    dates.textContent = `${trip.depart} → ${endLabel}`;
    meta.append(dates);

    if (trip.note) {
      const note = document.createElement('span');
      note.className = 'trip-note';
      note.textContent = trip.note;
      meta.append(note);
    }

    const right = document.createElement('div');
    right.className = 'trip-right';

    const days = CaCalc.tripAbsentDays(trip, asOfDate);
    const daysEl = document.createElement('span');
    daysEl.className = 'trip-days';
    daysEl.dir = 'ltr';
    daysEl.textContent = fr ? `${fmtNum(days)} j abs.` : `${fmtNum(days)} d absent`;

    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'btn-secondary btn-compact';
    rm.textContent = t.removeTrip;
    rm.setAttribute('aria-label', `${t.removeTrip} ${trip.depart}`);
    rm.onclick = () => removeTrip(trip.id);

    right.append(daysEl, rm);
    li.append(meta, right);
    list.append(li);
  }
}

function renderLawReviewBanner() {
  const banner = el('lawReviewBanner');
  if (!banner) return;
  const review = CaCalc.checkReviewDue(new Date());
  if (!review || !review.due) {
    banner.hidden = true;
    banner.textContent = '';
    return;
  }
  const t = messages[currentLang()];
  banner.textContent = (t.lawReviewWarning || '')
    .replace('{date}', LAW_META.reviewDue)
    .replace('{authority}', LAW_META.authority);
  banner.hidden = false;
}

function renderAll() {
  const fr = currentLang() === 'fr';
  el('prDate').value = state.prDate;
  el('prePrDate').value = state.prePrDate;
  el('asOfDate').value = state.asOfDate;
  el('resetToday').disabled = state.asOfDate === CaCalc.todayIsoDate();
  renderLawReviewBanner();

  const summary = CaCalc.calculateSummary(state);
  renderPrCard(summary.pr, fr);
  renderCitizenshipCard(summary.citizenship, fr, summary.prePrIgnoredBecauseAfterPr);
  renderTrips(summary.asOfDate, fr);
}

function showTripError(msg) {
  const node = el('tripError');
  if (!msg) {
    node.hidden = true;
    node.textContent = '';
    return;
  }
  node.textContent = msg;
  node.hidden = false;
}

function removeTrip(id) {
  const idx = state.trips.findIndex(t => t.id === id);
  if (idx === -1) return;
  undoSnapshot = JSON.parse(JSON.stringify(state.trips));
  state.trips.splice(idx, 1);
  saveState();
  renderAll();
  const fr = currentLang() === 'fr';
  showToast(fr ? 'Séjour supprimé' : 'Trip removed', 4000, {
    label: messages[currentLang()].undo,
    onClick: () => {
      if (!undoSnapshot) return;
      state.trips = undoSnapshot;
      undoSnapshot = null;
      saveState();
      renderAll();
    }
  });
}

el('prDate').onchange = e => {
  state.prDate = CaCalc.parseIsoDate(e.target.value) !== null ? e.target.value : '';
  saveState();
  renderAll();
};

el('prePrDate').onchange = e => {
  state.prePrDate = CaCalc.parseIsoDate(e.target.value) !== null ? e.target.value : '';
  saveState();
  renderAll();
};

el('asOfDate').onchange = e => {
  state.asOfDate = CaCalc.parseIsoDate(e.target.value) !== null ? e.target.value : CaCalc.todayIsoDate();
  saveState();
  renderAll();
};

el('resetToday').onclick = () => {
  state.asOfDate = CaCalc.todayIsoDate();
  saveState();
  renderAll();
  showToast(currentLang() === 'fr' ? 'Date remise à aujourd’hui' : 'As-of date set to today');
};

el('tripOngoing').onchange = e => {
  const ret = el('tripReturn');
  ret.disabled = e.target.checked;
  if (e.target.checked) ret.value = '';
  showTripError('');
};

el('tripForm').onsubmit = e => {
  e.preventDefault();
  const fr = currentLang() === 'fr';
  const depart = el('tripDepart').value;
  const ongoing = el('tripOngoing').checked;
  const ret = el('tripReturn').value;
  const note = el('tripNote').value.trim().slice(0, 60);

  if (CaCalc.parseIsoDate(depart) === null) {
    showTripError(fr ? 'Veuillez choisir une date de départ valide.' : 'Please enter a valid departure date.');
    el('tripDepart').focus();
    return;
  }
  if (!ongoing) {
    if (CaCalc.parseIsoDate(ret) === null) {
      showTripError(fr ? 'Veuillez choisir une date de retour ou cocher « Toujours à l’étranger ».' : 'Please enter a return date or check “Still abroad”.');
      el('tripReturn').focus();
      return;
    }
    if (ret < depart) {
      showTripError(fr ? 'La date de retour doit être égale ou postérieure au départ.' : 'Return date must be on or after the departure date.');
      el('tripReturn').focus();
      return;
    }
  }

  showTripError('');
  const newTrip = {
    id: 't_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
    depart,
    return: ongoing ? '' : ret,
    ongoing,
    note
  };
  const overlap = CaCalc.tripOverlapReport(state.trips, newTrip, state.asOfDate);
  state.trips.push(newTrip);
  saveState();
  el('tripDepart').value = '';
  el('tripReturn').value = '';
  el('tripReturn').disabled = false;
  el('tripOngoing').checked = false;
  el('tripNote').value = '';
  renderAll();
  if (overlap.exactDuplicate || (overlap.rawAbsentDays > 0 && overlap.addedAbsentDays === 0)) {
    showToast(fr
      ? `Séjour déjà couvert (${fmtNum(overlap.overlapDays)} j fusionnés) · 0 jour supplémentaire déduit`
      : `Trip added · ${fmtNum(overlap.overlapDays)} d overlap merged · 0 additional days deducted`, 3200);
  } else if (overlap.overlapDays > 0) {
    showToast(fr
      ? `Séjour ajouté · ${fmtNum(overlap.overlapDays)} j déjà comptés fusionnés · +${fmtNum(overlap.addedAbsentDays)} j abs.`
      : `Trip added · ${fmtNum(overlap.overlapDays)} overlap d merged · +${fmtNum(overlap.addedAbsentDays)} absent d`, 3200);
  } else {
    showToast(fr ? 'Séjour ajouté' : 'Trip added');
  }
};

el('loadSample').onclick = () => {
  const today = CaCalc.todayIsoDate();
  const todayDay = CaCalc.parseIsoDate(today);
  const prDay = CaCalc.addYearsDay(todayDay, -2) - 180;
  const prePrDay = prDay - 400;
  const trip1Start = prDay - 200;
  const trip2Start = prDay + 90;
  const trip3Start = todayDay - 75;

  undoSnapshot = JSON.parse(JSON.stringify(state));
  state = {
    schemaVersion: SCHEMA_VERSION,
    prDate: CaCalc.formatIsoDate(prDay),
    prePrDate: CaCalc.formatIsoDate(prePrDay),
    asOfDate: today,
    trips: [
      { id: 'ex1', depart: CaCalc.formatIsoDate(trip1Start), return: CaCalc.formatIsoDate(trip1Start + 16), ongoing: false, note: 'Winter break visit' },
      { id: 'ex2', depart: CaCalc.formatIsoDate(trip2Start), return: CaCalc.formatIsoDate(trip2Start + 25), ongoing: false, note: 'Overseas conference & family' },
      { id: 'ex3', depart: CaCalc.formatIsoDate(trip3Start), return: CaCalc.formatIsoDate(trip3Start + 3), ongoing: false, note: 'Seattle weekend (2 absent days)' }
    ]
  };
  saveState();
  renderAll();
  const fr = currentLang() === 'fr';
  showToast(fr ? 'Exemple chargé' : 'Example scenario loaded');
};

el('clearAll').onclick = () => {
  if (!state.trips.length) return;
  undoSnapshot = JSON.parse(JSON.stringify(state.trips));
  state.trips = [];
  saveState();
  renderAll();
  const fr = currentLang() === 'fr';
  showToast(fr ? 'Tous les séjours effacés' : 'All trips cleared', 4200, {
    label: messages[currentLang()].undo,
    onClick: () => {
      if (!Array.isArray(undoSnapshot)) return;
      state.trips = undoSnapshot;
      undoSnapshot = null;
      saveState();
      renderAll();
    }
  });
};

function triggerTextDownload(filename, text, mime) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('download', filename);
  a.setAttribute('href', url);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

el('exportCsv').onclick = () => {
  if (!state.trips.length) return;
  const csvContent = CaCalc.formatCsv(state.trips, state.asOfDate);
  triggerTextDownload('canada-trips-' + state.asOfDate + '.csv', csvContent, 'text/csv;charset=utf-8');
  showToast(currentLang() === 'fr' ? 'CSV exporté' : 'CSV exported');
};

el('backupJson').onclick = () => {
  const payload = JSON.stringify(state, null, 2) + '\n';
  triggerTextDownload('canada-pr-citizenship-backup-' + CaCalc.todayIsoDate() + '.json', payload, 'application/json');
  showToast(currentLang() === 'fr' ? 'Sauvegarde JSON téléchargée' : 'JSON backup downloaded');
};

el('restoreJson').onclick = () => el('restoreFile').click();

el('restoreFile').onchange = async e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  const fr = currentLang() === 'fr';
  try {
    const parsed = JSON.parse(await file.text());
    if (!parsed || typeof parsed !== 'object') throw Error('Invalid');
    const prDate = typeof parsed.prDate === 'string' && CaCalc.parseIsoDate(parsed.prDate) !== null ? parsed.prDate : '';
    const prePrDate = typeof parsed.prePrDate === 'string' && CaCalc.parseIsoDate(parsed.prePrDate) !== null ? parsed.prePrDate : '';
    const asOfDate = typeof parsed.asOfDate === 'string' && CaCalc.parseIsoDate(parsed.asOfDate) !== null
      ? parsed.asOfDate
      : CaCalc.todayIsoDate();
    const trips = Array.isArray(parsed.trips) ? parsed.trips.map(sanitizeTrip).filter(Boolean) : [];
    state = { schemaVersion: SCHEMA_VERSION, prDate, prePrDate, asOfDate, trips };
    saveState();
    renderAll();
    showToast(fr ? 'Sauvegarde restaurée' : 'Backup restored');
  } catch {
    showToast(fr ? 'Fichier JSON invalide.' : 'Invalid JSON backup file.', 2500);
  }
};

el('shareTool').onclick = async () => {
  const fr = currentLang() === 'fr';
  const shareUrl = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/ca-pr-citizenship/'
    : location.origin + location.pathname;
  const shareText = fr
    ? 'Calculatrice hors ligne des jours RP (730 j) et citoyenneté (1 095 j) au Canada — sans téléversement.'
    : 'Offline Canada PR (730d) & Citizenship (1,095d) physical presence calculator — 100% on-device.';
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: messages[currentLang()].appTitle, text: shareText, url: shareUrl });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  if (navigator.clipboard?.writeText || typeof document.execCommand === 'function') {
    try {
      await copyTextWithFallback(shareUrl);
      showToast(fr ? 'Lien copié' : 'Tool link copied');
      return;
    } catch {}
  }
  showToast(shareUrl, 3200);
};

renderAll();

async function copyTextWithFallback(text) {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch (error) {
    const focus = document.activeElement;
    const field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    try {
      (document.querySelector('dialog:modal') || document.body).append(field);
      field.select();
      if (!document.execCommand('copy')) throw error;
    } finally {
      field.remove();
      focus?.focus({ preventScroll: true });
    }
  }
}

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof document.getElementById !== 'function') return;
  function getFields() {
    var form = (document.querySelector && (document.querySelector('main form') || document.querySelector('form') || document.querySelector('main'))) || document.body;
    if (!form || typeof form.querySelectorAll !== 'function') return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || !el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    if (typeof location === 'undefined') return;
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = typeof v.closest === 'function' ? v.closest('.kpi, .kpi-card, .metric, div') : null;
      var lblEl = card && typeof card.querySelector === 'function' ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1 && typeof document.querySelectorAll === 'function') {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = typeof location !== 'undefined' && /^https?:$/.test(location.protocol || '');
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = (document.documentElement && document.documentElement.lang) || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn || typeof btn.addEventListener !== 'function') return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      try {
        btn.disabled = !!copyBtn.disabled;
        new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
          .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
      } catch (_) {}
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      if (typeof area.focus === 'function') area.focus();
      if (typeof area.select === 'function') area.select();
    }
  }
  try {
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', initShareResult);
    } else {
      initShareResult();
    }
  } catch (_) {}
})();
