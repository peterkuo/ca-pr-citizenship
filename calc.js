// Pure IRCC PR Residency Obligation (IRPA s. 28) & Citizenship Physical Presence (s. 5(1)(c)) engine.
// Delegates statutory day-threshold & pre-PR credit calculation to the single authoritative
// calculator-kit engine (calc-kit.js + calc-descriptor.js), while preserving full calendar
// trip interval merging, leap-year clamping, rolling 5-year windows, and forward eligibility projection.
(function (root) {
  'use strict';

  const CK = (typeof module !== 'undefined' && module.exports)
    ? require('./calc-kit.js')
    : root.CalculatorKit;
  const DESC = (typeof module !== 'undefined' && module.exports)
    ? require('./calc-descriptor.js')
    : root.CalculatorDescriptor;

  if (!CK || !DESC) {
    throw new Error('ca-pr-citizenship: calc-kit.js and calc-descriptor.js must be loaded before calc.js');
  }

  const engine = CK.createCalculatorEngine(DESC);
  const LAW_META = Object.freeze({ ...DESC.LAW_META });

  const MS_PER_DAY = 86400000;
  const PR_TARGET_DAYS = Number(DESC.params.caIrcc2017.prTargetDays);
  const CITIZENSHIP_TARGET_DAYS = Number(DESC.params.caIrcc2017.citizenshipTargetTenths) / 10;
  const PRE_PR_MAX_CREDIT = Number(DESC.params.caIrcc2017.prePrCreditCapTenths) / 10;
  const PRE_PR_WEIGHT_TENTHS = Number(DESC.params.caIrcc2017.prePrWeightTenths);
  const PRE_PR_CAP_TENTHS = Number(DESC.params.caIrcc2017.prePrCreditCapTenths);
  const CITIZENSHIP_TARGET_TENTHS = Number(DESC.params.caIrcc2017.citizenshipTargetTenths);
  const MAX_SIMULATION_DAYS = 2200; // ~6 years forward projection

  function daysInMonth(year, month) {
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  }

  /** Parse YYYY-MM-DD strictly into integer UTC day index (1900..9999), or null if invalid. */
  function parseIsoDate(str) {
    const parsed = CK.parseStrictIsoDate(str);
    return parsed.status === 'ok' ? parsed.value.dayIndex : null;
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

  /** Check whether LAW_META.reviewDue has passed (stays open for calculation with low-key banner). */
  function checkReviewDue(now = new Date()) {
    return CK.checkLawReviewDue(LAW_META, now);
  }

  /** Direct gateway to the deterministic calculator-kit statutory engine. */
  function evaluateStatutoryCounts(prPhysicalDaysIn5y, prePrTempDaysIn5y, evaluationDate) {
    const evalDate = parseIsoDate(evaluationDate) !== null ? evaluationDate : todayIsoDate();
    const res = engine.evaluate(
      {
        prPhysicalDaysIn5y: String(prPhysicalDaysIn5y),
        prePrTempDaysIn5y: String(prePrTempDaysIn5y)
      },
      { evaluationDate: evalDate }
    );
    if (!res.actionsAllowed) {
      return { ok: false, status: res.status, reason: res.reason, errorField: res.errorField };
    }
    const o = res.snapshot.outputs;
    return {
      ok: true,
      ruleSetId: res.snapshot.ruleSetId,
      evaluationDate: res.snapshot.evaluationDate,
      prPhysicalDaysIn5y: Number(o.prPhysicalDaysIn5y),
      prePrTempDaysIn5y: Number(o.prePrTempDaysIn5y),
      prePrCreditTenths: Number(o.prePrCreditTenths),
      prePrCredit: Number(o.prePrCreditTenths) / 10,
      prePrCreditCapped: Boolean(o.prePrCreditCapped),
      prePrDaysLostToCap: Number(o.prePrDaysLostToCap),
      totalCitizenshipTenths: Number(o.totalCitizenshipTenths),
      totalCitizenshipDays: Number(o.totalCitizenshipTenths) / 10,
      citizenshipEligible: Boolean(o.citizenshipEligible),
      citizenshipDaysRemainingTenths: Number(o.citizenshipDaysRemainingTenths),
      citizenshipDaysRemaining: Number(o.citizenshipDaysRemainingTenths) / 10,
      prObligationMet: Boolean(o.prObligationMet),
      prBufferDays: Number(o.prBufferDays),
      prDaysRemaining: Number(o.prDaysRemaining)
    };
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

  function totalMergedDays(merged) {
    let total = 0;
    for (const iv of merged) total += iv.end - iv.start + 1;
    return total;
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

  /** Compute exact incremental absent days and merged overlap when adding a trip (CA-PR-CITIZENSHIP-P2-001). */
  function tripOverlapReport(existingTrips, newTrip, asOfIso) {
    const asOfDay = parseIsoDate(asOfIso);
    const rawAbsentDays = tripAbsentDays(newTrip, asOfIso);
    if (rawAbsentDays === 0) {
      return { rawAbsentDays: 0, addedAbsentDays: 0, overlapDays: 0, exactDuplicate: false };
    }
    const baseTrips = Array.isArray(existingTrips) ? existingTrips : [];
    const exactDuplicate = baseTrips.some(t =>
      t?.depart === newTrip?.depart &&
      Boolean(t?.ongoing) === Boolean(newTrip?.ongoing) &&
      (Boolean(newTrip?.ongoing) || t?.return === newTrip?.return)
    );
    const beforeDays = totalMergedDays(mergeAbsenceIntervals(baseTrips, asOfDay));
    const afterDays = totalMergedDays(mergeAbsenceIntervals([...baseTrips, newTrip], asOfDay));
    const addedAbsentDays = Math.max(0, afterDays - beforeDays);
    const overlapDays = Math.max(0, rawAbsentDays - addedAbsentDays);
    return { rawAbsentDays, addedAbsentDays, overlapDays, exactDuplicate };
  }

  /** Serialize trips as RFC 4180 CSV with UTF-8 BOM and formula-injection escaping (R190). */
  function formatCsv(trips, asOfIso) {
    const rows = [['depart_date', 'return_date', 'ongoing', 'absent_days', 'note']];
    const sorted = [...(Array.isArray(trips) ? trips : [])].sort((a, b) => a.depart.localeCompare(b.depart));
    for (const trip of sorted) {
      const days = tripAbsentDays(trip, asOfIso);
      rows.push([
        { kind: 'text', value: trip.depart },
        { kind: 'text', value: trip.ongoing ? '' : trip.return },
        { kind: 'text', value: trip.ongoing ? 'yes' : 'no' },
        { kind: 'validated-number', minor: BigInt(days), digits: 0 },
        { kind: 'text', value: trip.note || '' }
      ]);
    }
    return CK.serializeCsvWithBom(rows) + '\n';
  }

  /** Compute PR residency obligation (730 days in 5-year rolling or initial 5-year window). */
  function computePrStatus(prDay, asOfDay, mergedAbsences) {
    if (prDay === null) return { status: 'needs-pr-date' };
    const asOfIso = formatIsoDate(asOfDay);
    if (asOfDay < prDay) {
      return { status: 'not-pr-yet', prDate: formatIsoDate(prDay), asOfDate: asOfIso };
    }
    const minRuleDay = parseIsoDate(LAW_META.effectiveFrom);
    if (minRuleDay !== null && asOfDay < minRuleDay) {
      return { status: 'before-rule-window', effectiveFrom: LAW_META.effectiveFrom, asOfDate: asOfIso };
    }

    const fiveYearMark = addYearsDay(prDay, 5);
    const isFivePlus = asOfDay >= fiveYearMark;

    if (isFivePlus) {
      const winStart = addYearsDay(asOfDay, -5);
      const winEnd = asOfDay - 1;
      const windowDays = winEnd - winStart + 1;
      const absentDays = countAbsentInRange(mergedAbsences, winStart, winEnd);
      const daysInCanada = windowDays - absentDays;
      const kit = evaluateStatutoryCounts(daysInCanada, 0, asOfIso);
      if (!kit.ok) return { status: 'before-rule-window', effectiveFrom: LAW_META.effectiveFrom, asOfDate: asOfIso };
      return {
        status: kit.prObligationMet ? 'met' : 'below',
        mode: 'rolling',
        daysInCanada: kit.prPhysicalDaysIn5y,
        targetDays: PR_TARGET_DAYS,
        windowStart: formatIsoDate(winStart),
        windowEnd: formatIsoDate(winEnd),
        windowDays,
        absentDays,
        bufferDays: kit.prBufferDays,
        deficitDays: kit.prDaysRemaining
      };
    }

    const elapsedDays = Math.max(0, asOfDay - prDay);
    const absentSoFar = countAbsentInRange(mergedAbsences, prDay, asOfDay - 1);
    const daysInCanada = elapsedDays - absentSoFar;
    const kit = evaluateStatutoryCounts(daysInCanada, 0, asOfIso);
    if (!kit.ok) return { status: 'before-rule-window', effectiveFrom: LAW_META.effectiveFrom, asOfDate: asOfIso };
    const remainingDays = Math.max(0, fiveYearMark - asOfDay);
    const futureBookedAbsences = countAbsentInRange(mergedAbsences, asOfDay, fiveYearMark - 1);
    const maxAchievableIfStay = daysInCanada + remainingDays;
    const maxAchievablePlanned = maxAchievableIfStay - futureBookedAbsences;
    const remainingAbsenceAllowance = Math.max(0, maxAchievableIfStay - PR_TARGET_DAYS);
    const daysNeeded = kit.prDaysRemaining;

    let status;
    if (kit.prObligationMet) status = 'met';
    else if (maxAchievableIfStay < PR_TARGET_DAYS) status = 'below';
    else if (remainingAbsenceAllowance < 30 || maxAchievablePlanned < PR_TARGET_DAYS) status = 'at-risk';
    else status = 'on-track';

    return {
      status,
      mode: 'initial',
      daysInCanada: kit.prPhysicalDaysIn5y,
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

  /** Fast exact integer-tenth pre-computation for forward daily projection (verified with engine.evaluate at boundary). */
  function rawCitizenshipCountsAt(prDay, prePrDay, asOfDay, mergedAbsences) {
    const winStart = addYearsDay(asOfDay, -5);
    const winEnd = asOfDay - 1;
    const windowDays = winEnd - winStart + 1;

    const postStart = Math.max(winStart, prDay);
    const postTotal = postStart <= winEnd ? winEnd - postStart + 1 : 0;
    const postAbsent = postStart <= winEnd ? countAbsentInRange(mergedAbsences, postStart, winEnd) : 0;
    const postPrDays = postTotal - postAbsent;

    let prePrPhysicalDays = 0;
    let prePrAbsent = 0;
    if (prePrDay !== null && prePrDay < prDay) {
      const preStart = Math.max(winStart, prePrDay);
      const preEnd = Math.min(winEnd, prDay - 1);
      if (preStart <= preEnd) {
        const preTotal = preEnd - preStart + 1;
        prePrAbsent = countAbsentInRange(mergedAbsences, preStart, preEnd);
        prePrPhysicalDays = preTotal - prePrAbsent;
      }
    }

    const totalTenths = postPrDays * 10 + Math.min(PRE_PR_CAP_TENTHS, prePrPhysicalDays * PRE_PR_WEIGHT_TENTHS);
    return {
      winStart,
      winEnd,
      windowDays,
      postPrDays,
      prePrPhysicalDays,
      absentDays: postAbsent + prePrAbsent,
      totalTenths
    };
  }

  /** Compute citizenship physical presence (1,095 days in 5-year lookback prior to asOfDay) via calculator-kit. */
  function computeCitizenshipAt(prDay, prePrDay, asOfDay, mergedAbsences) {
    const raw = rawCitizenshipCountsAt(prDay, prePrDay, asOfDay, mergedAbsences);
    const kit = evaluateStatutoryCounts(raw.postPrDays, raw.prePrPhysicalDays, formatIsoDate(asOfDay));
    if (!kit.ok) return null;
    return {
      totalDays: kit.totalCitizenshipDays,
      postPrDays: kit.prPhysicalDaysIn5y,
      prePrPhysicalDays: kit.prePrTempDaysIn5y,
      prePrCredit: kit.prePrCredit,
      prePrCreditCapped: kit.prePrCreditCapped,
      eligible: kit.citizenshipEligible,
      daysRemaining: kit.citizenshipDaysRemaining,
      absentDays: raw.absentDays,
      windowStart: formatIsoDate(raw.winStart),
      windowEnd: formatIsoDate(raw.winEnd),
      windowDays: raw.windowDays
    };
  }

  function computeCitizenshipStatus(prDay, prePrDay, asOfDay, trips) {
    if (prDay === null) return { status: 'needs-pr-date' };
    const asOfIso = formatIsoDate(asOfDay);
    if (asOfDay < prDay) {
      return { status: 'not-pr-yet', prDate: formatIsoDate(prDay), asOfDate: asOfIso };
    }
    const minRuleDay = parseIsoDate(LAW_META.effectiveFrom);
    if (minRuleDay !== null && asOfDay < minRuleDay) {
      return { status: 'before-rule-window', effectiveFrom: LAW_META.effectiveFrom, asOfDate: asOfIso };
    }

    const mergedAtAsOf = mergeAbsenceIntervals(trips, asOfDay);
    const current = computeCitizenshipAt(prDay, prePrDay, asOfDay, mergedAtAsOf);
    if (!current) {
      return { status: 'before-rule-window', effectiveFrom: LAW_META.effectiveFrom, asOfDate: asOfIso };
    }
    const { eligible, daysRemaining, ...currentFields } = current;

    let earliestEligibleDate = null;
    let daysUntilEligible = 0;
    if (eligible) {
      earliestEligibleDate = asOfIso;
    } else {
      // If a trip is marked ongoing, project assuming continuous presence starting from asOfDay + 1.
      const projectionTrips = (Array.isArray(trips) ? trips : []).map(t =>
        t?.ongoing ? { depart: t.depart, return: formatIsoDate(asOfDay + 1), ongoing: false } : t
      );
      const mergedFuture = mergeAbsenceIntervals(projectionTrips, asOfDay + MAX_SIMULATION_DAYS);
      for (let d = asOfDay + 1; d <= asOfDay + MAX_SIMULATION_DAYS; d++) {
        const probe = rawCitizenshipCountsAt(prDay, prePrDay, d, mergedFuture);
        if (probe.totalTenths >= CITIZENSHIP_TARGET_TENTHS) {
          // Confirm candidate day through authoritative calculator-kit engine
          const verified = evaluateStatutoryCounts(probe.postPrDays, probe.prePrPhysicalDays, formatIsoDate(d));
          if (verified.ok && verified.citizenshipEligible) {
            earliestEligibleDate = formatIsoDate(d);
            daysUntilEligible = d - asOfDay;
            break;
          }
        }
      }
    }

    return {
      status: eligible ? 'eligible' : 'in-progress',
      targetDays: CITIZENSHIP_TARGET_DAYS,
      ...currentFields,
      daysRemaining,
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
    LAW_META,
    PR_TARGET_DAYS,
    CITIZENSHIP_TARGET_DAYS,
    PRE_PR_MAX_CREDIT,
    checkReviewDue,
    evaluateStatutoryCounts,
    parseIsoDate,
    formatIsoDate,
    todayIsoDate,
    addYearsDay,
    tripAbsentDays,
    tripOverlapReport,
    formatCsv,
    mergeAbsenceIntervals,
    countAbsentInRange,
    calculateSummary
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.CaCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
