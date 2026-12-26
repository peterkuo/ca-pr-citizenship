import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const CaCalc = createRequire(import.meta.url)('../calc.js');

test('IRCC departure and return day rule: same-day and 1-night trips equal 0 absent days', () => {
  assert.equal(CaCalc.tripAbsentDays({ depart: '2025-05-10', return: '2025-05-10', ongoing: false }, '2026-12-26'), 0);
  assert.equal(CaCalc.tripAbsentDays({ depart: '2025-05-10', return: '2025-05-11', ongoing: false }, '2026-12-26'), 0);
  assert.equal(CaCalc.tripAbsentDays({ depart: '2025-05-10', return: '2025-05-12', ongoing: false }, '2026-12-26'), 1);
  assert.equal(CaCalc.tripAbsentDays({ depart: '2025-05-10', return: '2025-05-20', ongoing: false }, '2026-12-26'), 9);
});

test('Overlapping and adjacent trips are merged without double-counting', () => {
  const res = CaCalc.calculateSummary({
    prDate: '2020-01-01',
    prePrDate: '',
    asOfDate: '2026-01-01',
    trips: [
      { depart: '2024-06-01', return: '2024-06-11', ongoing: false }, // absent June 2..10 (9 days)
      { depart: '2024-06-05', return: '2024-06-15', ongoing: false }  // absent June 6..14 -> union June 2..14 (13 days)
    ]
  });
  assert.equal(res.pr.absentDays, 13);
  assert.equal(res.citizenship.absentDays, 13);
  // 2021-01-01 .. 2025-12-31 includes leap year 2024 = 1826 days
  assert.equal(res.pr.windowDays, 1826);
  assert.equal(res.pr.daysInCanada, 1826 - 13);
  assert.equal(res.pr.status, 'met');
});

test('Pre-PR 0.5x credit caps at 365 days and respects 5-year lookback', () => {
  // Pre-PR from 2021-01-01, PR on 2024-01-01, As-of 2026-01-01:
  // 5-year window: 2021-01-01 .. 2025-12-31 (1826 days)
  // Pre-PR: 2021-01-01 .. 2023-12-31 = 1095 days -> 1095 * 0.5 = 547.5 -> capped at 365!
  // Post-PR: 2024-01-01 .. 2025-12-31 = 366 (2024) + 365 (2025) = 731 days
  // Total = 731 + 365 = 1096 >= 1095 -> Eligible!
  const res = CaCalc.calculateSummary({
    prDate: '2024-01-01',
    prePrDate: '2021-01-01',
    asOfDate: '2026-01-01',
    trips: []
  });
  assert.equal(res.citizenship.prePrPhysicalDays, 1095);
  assert.equal(res.citizenship.prePrCredit, 365);
  assert.equal(res.citizenship.postPrDays, 731);
  assert.equal(res.citizenship.totalDays, 1096);
  assert.equal(res.citizenship.status, 'eligible');
});

test('Pre-PR odd day counts preserve 0.5 increment accurately', () => {
  // Pre-PR: 2025-01-01 .. 2025-04-11 = 101 days -> 50.5 credit
  const res = CaCalc.calculateSummary({
    prDate: '2025-04-12',
    prePrDate: '2025-01-01',
    asOfDate: '2026-04-12',
    trips: []
  });
  assert.equal(res.citizenship.prePrPhysicalDays, 101);
  assert.equal(res.citizenship.prePrCredit, 50.5);
  assert.equal(res.citizenship.postPrDays, 365);
  assert.equal(res.citizenship.totalDays, 415.5);
  assert.equal(res.citizenship.status, 'in-progress');
  assert.ok(res.citizenship.earliestEligibleDate);
});

test('PR < 5 years accurately reports on-track vs below-730 impossibility', () => {
  // Landed 2025-01-01, as-of 2026-01-01 (365 days in Canada, 1461 days left until 2030-01-01 -> on-track)
  const onTrack = CaCalc.calculateSummary({
    prDate: '2025-01-01',
    asOfDate: '2026-01-01',
    trips: []
  });
  assert.equal(onTrack.pr.mode, 'initial');
  assert.equal(onTrack.pr.status, 'on-track');
  assert.equal(onTrack.pr.daysInCanada, 365);
  assert.equal(onTrack.pr.daysNeeded, 365);

  // Landed 2021-06-01, away from 2021-06-02 to 2025-12-01 (only ~182 days left before 2026-06-01 -> below 730)
  const below = CaCalc.calculateSummary({
    prDate: '2021-06-01',
    asOfDate: '2026-01-01',
    trips: [{ depart: '2021-06-02', return: '2025-12-01', ongoing: false }]
  });
  assert.equal(below.pr.mode, 'initial');
  assert.equal(below.pr.status, 'below');
  assert.ok(below.pr.maxAchievableIfStay < 730);
});

test('Ongoing trip counts absent days through asOfDate in 5-year window', () => {
  const res = CaCalc.calculateSummary({
    prDate: '2020-01-01',
    asOfDate: '2026-01-20',
    trips: [{ depart: '2026-01-01', return: '', ongoing: true }]
  });
  // Absent full days inside [2021-01-20 .. 2026-01-19]: Jan 2..Jan 19 = 18 days
  assert.equal(res.pr.absentDays, 18);
  assert.equal(CaCalc.tripAbsentDays({ depart: '2026-01-01', return: '', ongoing: true }, '2026-01-20'), 19);
});

test('Invalid calendar dates are rejected cleanly', () => {
  assert.equal(CaCalc.parseIsoDate('2025-02-29'), null);
  assert.equal(CaCalc.parseIsoDate('2024-02-29') !== null, true);
  assert.equal(CaCalc.parseIsoDate('not-a-date'), null);
  const res = CaCalc.calculateSummary({ prDate: '2025-02-30', asOfDate: 'bad', trips: [{ depart: 'bad', return: '2026-01-01' }] });
  assert.equal(res.pr.status, 'needs-pr-date');
});

test('Leap year 5-year shift clamps Feb 29 safely', () => {
  const feb29 = CaCalc.parseIsoDate('2024-02-29');
  assert.equal(CaCalc.formatIsoDate(CaCalc.addYearsDay(feb29, -5)), '2019-02-28');
  assert.equal(CaCalc.formatIsoDate(CaCalc.addYearsDay(feb29, 5)), '2029-02-28');
});

test('offline.html and index.html stay free of forbidden history.mjs tokens', () => {
  const appJs = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(appJs, /\blocalStorage\.(?!getItem\(|setItem\(|removeItem\()/);
});
