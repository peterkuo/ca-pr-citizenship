// Pure IRCC PR Residency Obligation (IRPA s. 28) & Citizenship Physical Presence (s. 5(1)(c)) engine.
// Works identically in browser (global CaCalc) and Node tests (CommonJS / vm).
(function (root) {
  'use strict';

  const MS_PER_DAY = 86400000;
  const PR_TARGET_DAYS = 730;
  const CITIZENSHIP_TARGET_DAYS = 1095;
  const PRE_PR_MAX_CREDIT = 365;
  const PRE_PR_WEIGHT = 0.5;
  const MAX_SIMULATION_DAYS = 2200; // ~6 years forward projection

  function daysInMonth(year, month) {
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  }

  /** Parse YYYY-MM-DD strictly into integer UTC day index, or null if invalid. */
  function parseIsoDate(str) {
    if (typeof str !== 'string') return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
    return Math.floor(Date.UTC(y, mo - 1, d) / MS_PER_DAY);
  }

  /** Convert integer UTC day index back to YYYY-MM-DD. */
  function formatIsoDate(dayNum) {
    if (!Number.isInteger(dayNum)) return '';
    const dt = new Date(dayNum * MS_PER_DAY);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /** Get local calendar date today as YYYY-MM-DD. */
  function todayIsoDate(now = new Date()) {
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /** Shift integer day index by calendar years, clamping Feb 29 -> Feb 28 on non-leap years. */
  function addYearsDay(dayNum, deltaYears) {
    const dt = new Date(dayNum * MS_PER_DAY);
    const y = dt.getUTCFullYear() + deltaYears;
    const mo = dt.getUTCMonth() + 1;
    const d = Math.min(dt.getUTCDate(), daysInMonth(y, mo));
    return Math.floor(Date.UTC(y, mo - 1, d) / MS_PER_DAY);
  }

  /**
   * Compute full absent calendar days [start, end] (inclusive) for one trip.
   * IRCC rule: both departure day and return day count as days IN Canada.
   */
  function tripAbsenceInterval(trip, asOfDay) {
    const departDay = parseIsoDate(trip?.depart);
    if (departDay === null) return null;
    if (trip.ongoing) {
      if (asOfDay === null || departDay >= asOfDay) return null;
      return { start: departDay + 1, end: asOfDay };
    }
    const returnDay = parseIsoDate(trip?.return);
    if (returnDay === null || returnDay < departDay) return null;
    if (returnDay - departDay <= 1) return null; // same-day or 1-night -> 0 full days outside Canada
    return { start: departDay + 1, end: returnDay - 1 };
  }

  /** Merge overlapping or adjacent absent day intervals so absent days are never double-counted. */
  function mergeAbsenceIntervals(trips, asOfDay) {
    const raw = [];
    for (const trip of Array.isArray(trips) ? trips : []) {
      const iv = tripAbsenceInterval(trip, asOfDay);
      if (iv) raw.push(iv);
    }
    raw.sort((a, b) => a.start - b.start || a.end - b.end);
    const merged = [];
    for (const iv of raw) {
      const last = merged[merged.length - 1];
      if (!last || iv.start > last.end + 1) merged.push({ start: iv.start, end: iv.end });
      else if (iv.end > last.end) last.end = iv.end;
    }
    return merged;
  }

  /** Count absent days overlapping [rangeStart, rangeEnd] inclusive. */
  function countAbsentInRange(merged, rangeStart, rangeEnd) {
    if (rangeStart > rangeEnd) return 0;
    let total = 0;
    for (const iv of merged) {
      if (iv.end < rangeStart) continue;
      if (iv.start > rangeEnd) break;
      total += Math.min(iv.end, rangeEnd) - Math.max(iv.start, rangeStart) + 1;
    }
    return total;
  }

  /** Calculate full absent days for display on a single trip entry. */
  function tripAbsentDays(trip, asOfIso) {
    const asOfDay = parseIsoDate(asOfIso);
    const iv = tripAbsenceInterval(trip, asOfDay);
    return iv ? iv.end - iv.start + 1 : 0;
  }

  /** Compute PR residency obligation (730 days in 5-year rolling or initial 5-year window). */
  function computePrStatus(prDay, asOfDay, mergedAbsences) {
    if (prDay === null) return { status: 'needs-pr-date' };
    if (asOfDay < prDay) {
      return { status: 'not-pr-yet', prDate: formatIsoDate(prDay), asOfDate: formatIsoDate(asOfDay) };
    }

    const fiveYearMark = addYearsDay(prDay, 5);
    const isFivePlus = asOfDay >= fiveYearMark;

    if (isFivePlus) {
      const winStart = addYearsDay(asOfDay, -5);
      const winEnd = asOfDay - 1;
      const windowDays = winEnd - winStart + 1;
      const absentDays = countAbsentInRange(mergedAbsences, winStart, winEnd);
      const daysInCanada = windowDays - absentDays;
      const bufferDays = daysInCanada - PR_TARGET_DAYS;
      const status = daysInCanada >= PR_TARGET_DAYS ? 'met' : 'below';
      return {
        status,
        mode: 'rolling',
        daysInCanada,
        targetDays: PR_TARGET_DAYS,
        windowStart: formatIsoDate(winStart),
        windowEnd: formatIsoDate(winEnd),
        windowDays,
        absentDays,
        bufferDays,
        deficitDays: Math.max(0, PR_TARGET_DAYS - daysInCanada)
      };
    }

    const elapsedDays = Math.max(0, asOfDay - prDay);
    const absentSoFar = countAbsentInRange(mergedAbsences, prDay, asOfDay - 1);
    const daysInCanada = elapsedDays - absentSoFar;
    const remainingDays = Math.max(0, fiveYearMark - asOfDay);
    const futureBookedAbsences = countAbsentInRange(mergedAbsences, asOfDay, fiveYearMark - 1);
    const maxAchievableIfStay = daysInCanada + remainingDays;
    const maxAchievablePlanned = maxAchievableIfStay - futureBookedAbsences;
    const remainingAbsenceAllowance = Math.max(0, maxAchievableIfStay - PR_TARGET_DAYS);
    const daysNeeded = Math.max(0, PR_TARGET_DAYS - daysInCanada);

    let status;
    if (daysInCanada >= PR_TARGET_DAYS) status = 'met';
    else if (maxAchievableIfStay < PR_TARGET_DAYS) status = 'below';
    else if (remainingAbsenceAllowance < 30 || maxAchievablePlanned < PR_TARGET_DAYS) status = 'at-risk';
    else status = 'on-track';

    return {
      status,
      mode: 'initial',
      daysInCanada,
      targetDays: PR_TARGET_DAYS,
      windowStart: formatIsoDate(prDay),
      windowEnd: formatIsoDate(fiveYearMark - 1),
      fiveYearMark: formatIsoDate(fiveYearMark),
      elapsedDays,
      remainingDays,
      absentDays: absentSoFar,
      maxAchievableIfStay,
      remainingAbsenceAllowance,
      daysNeeded
    };
  }

  /** Compute citizenship physical presence (1,095 days in 5-year lookback prior to asOfDay). */
  function computeCitizenshipAt(prDay, prePrDay, asOfDay, mergedAbsences) {
    const winStart = addYearsDay(asOfDay, -5);
    const winEnd = asOfDay - 1;
    const windowDays = winEnd - winStart + 1;

    const postStart = Math.max(winStart, prDay);
    const postTotal = postStart <= winEnd ? winEnd - postStart + 1 : 0;
    const postAbsent = postStart <= winEnd ? countAbsentInRange(mergedAbsences, postStart, winEnd) : 0;
    const postPrDays = postTotal - postAbsent;

    let prePrPhysicalDays = 0;
    let prePrAbsent = 0;
    let prePrCredit = 0;
    if (prePrDay !== null && prePrDay < prDay) {
      const preStart = Math.max(winStart, prePrDay);
      const preEnd = Math.min(winEnd, prDay - 1);
      if (preStart <= preEnd) {
        const preTotal = preEnd - preStart + 1;
        prePrAbsent = countAbsentInRange(mergedAbsences, preStart, preEnd);
        prePrPhysicalDays = preTotal - prePrAbsent;
        prePrCredit = Math.min(PRE_PR_MAX_CREDIT, prePrPhysicalDays * PRE_PR_WEIGHT);
      }
    }

    const totalDays = postPrDays + prePrCredit;
    return {
      totalDays,
      postPrDays,
      prePrPhysicalDays,
      prePrCredit,
      absentDays: postAbsent + prePrAbsent,
      windowStart: formatIsoDate(winStart),
      windowEnd: formatIsoDate(winEnd),
      windowDays
    };
  }

  function computeCitizenshipStatus(prDay, prePrDay, asOfDay, trips) {
    if (prDay === null) return { status: 'needs-pr-date' };
    if (asOfDay < prDay) {
      return { status: 'not-pr-yet', prDate: formatIsoDate(prDay), asOfDate: formatIsoDate(asOfDay) };
    }

    const mergedAtAsOf = mergeAbsenceIntervals(trips, asOfDay);
    const current = computeCitizenshipAt(prDay, prePrDay, asOfDay, mergedAtAsOf);
    const eligible = current.totalDays >= CITIZENSHIP_TARGET_DAYS;

    let earliestEligibleDate = null;
    let daysUntilEligible = 0;
    if (eligible) {
      earliestEligibleDate = formatIsoDate(asOfDay);
    } else {
      // Ongoing trips shouldn't block future projection once user returns today, or assume return on asOfDay if ongoing?
      // If a trip is marked ongoing, project assuming continuous presence starting from asOfDay + 1.
      const projectionTrips = (Array.isArray(trips) ? trips : []).map(t =>
        t?.ongoing ? { depart: t.depart, return: formatIsoDate(asOfDay + 1), ongoing: false } : t
      );
      const mergedFuture = mergeAbsenceIntervals(projectionTrips, asOfDay + MAX_SIMULATION_DAYS);
      for (let d = asOfDay + 1; d <= asOfDay + MAX_SIMULATION_DAYS; d++) {
        const res = computeCitizenshipAt(prDay, prePrDay, d, mergedFuture);
        if (res.totalDays >= CITIZENSHIP_TARGET_DAYS) {
          earliestEligibleDate = formatIsoDate(d);
          daysUntilEligible = d - asOfDay;
          break;
        }
      }
    }

    return {
      status: eligible ? 'eligible' : 'in-progress',
      targetDays: CITIZENSHIP_TARGET_DAYS,
      ...current,
      daysRemaining: Math.max(0, CITIZENSHIP_TARGET_DAYS - current.totalDays),
      earliestEligibleDate,
      daysUntilEligible
    };
  }

  /** Full calculation summary given normalized user state. */
  function calculateSummary(input) {
    const asOfIso = parseIsoDate(input?.asOfDate) !== null ? input.asOfDate : todayIsoDate();
    const asOfDay = parseIsoDate(asOfIso);
    const prDay = parseIsoDate(input?.prDate);
    const rawPrePrDay = parseIsoDate(input?.prePrDate);
    const prePrDay = prDay !== null && rawPrePrDay !== null && rawPrePrDay < prDay ? rawPrePrDay : null;
    const trips = Array.isArray(input?.trips) ? input.trips : [];
    const mergedAbsences = mergeAbsenceIntervals(trips, asOfDay);

    return {
      asOfDate: asOfIso,
      prDate: prDay !== null ? formatIsoDate(prDay) : '',
      prePrDate: rawPrePrDay !== null ? formatIsoDate(rawPrePrDay) : '',
      prePrIgnoredBecauseAfterPr: prDay !== null && rawPrePrDay !== null && rawPrePrDay >= prDay,
      pr: computePrStatus(prDay, asOfDay, mergedAbsences),
      citizenship: computeCitizenshipStatus(prDay, prePrDay, asOfDay, trips),
      tripCount: trips.length
    };
  }

  const api = {
    PR_TARGET_DAYS,
    CITIZENSHIP_TARGET_DAYS,
    PRE_PR_MAX_CREDIT,
    parseIsoDate,
    formatIsoDate,
    todayIsoDate,
    addYearsDay,
    tripAbsentDays,
    mergeAbsenceIntervals,
    countAbsentInRange,
    calculateSummary
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.CaCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
