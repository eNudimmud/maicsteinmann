import test from "node:test";
import assert from "node:assert/strict";
import { renderIcs } from "../lib/booking.mjs";
import { formatZurich, isoWeekday, zurichLocalToUtc } from "../lib/zurich-time.mjs";

test("Europe/Zurich offsets change on the 2026 spring and autumn transitions", () => {
  const winter = zurichLocalToUtc(2026, 3, 22, 9, 0);
  const summer = zurichLocalToUtc(2026, 3, 29, 9, 0);
  const beforeFall = zurichLocalToUtc(2026, 10, 18, 9, 0);
  const afterFall = zurichLocalToUtc(2026, 10, 25, 9, 0);
  assert.equal(winter.ok, true);
  assert.equal(summer.ok, true);
  assert.equal(beforeFall.ok, true);
  assert.equal(afterFall.ok, true);
  assert.equal(winter.utc.toISOString(), "2026-03-22T08:00:00.000Z");
  assert.equal(summer.utc.toISOString(), "2026-03-29T07:00:00.000Z");
  assert.equal(beforeFall.utc.toISOString(), "2026-10-18T07:00:00.000Z");
  assert.equal(afterFall.utc.toISOString(), "2026-10-25T08:00:00.000Z");
  assert.equal(isoWeekday(2026, 3, 29), 7);
  assert.equal(isoWeekday(2026, 3, 22), 7);
  assert.equal(formatZurich(summer.utc).time, "09:00");
  assert.equal(formatZurich(new Date("2026-12-03T08:00:00Z")).spoken, "jeudi 3 décembre 2026 à 9 h 00");
});

test("the calendar file keeps the UTC instant and writes the Zurich date", () => {
  const ics = renderIcs({
    id: "00000000-0000-4000-8000-000000000099",
    starts_at: "2026-12-03T08:00:00Z",
    ends_at: "2026-12-03T09:00:00Z",
    service_name: "Séance de Shiatsu",
  }, "En Condémine 17, 1315 La Sarraz");
  assert.match(ics, /DTSTART:20261203T080000Z/);
  assert.match(ics, /DESCRIPTION:jeudi 3 décembre 2026 à 9 h 00/);
});

test("the missing hour in March and the repeated hour in October are not bookable instants", () => {
  const gap = zurichLocalToUtc(2026, 3, 29, 2, 30);
  const repeated = zurichLocalToUtc(2026, 10, 25, 2, 30);
  assert.deepEqual(gap, { ok: false, reason: "gap" });
  assert.deepEqual(repeated, { ok: false, reason: "ambiguous" });
  const beforeGap = zurichLocalToUtc(2026, 3, 29, 1, 30);
  const afterGap = zurichLocalToUtc(2026, 3, 29, 3, 0);
  assert.equal(beforeGap.utc.toISOString(), "2026-03-29T00:30:00.000Z");
  assert.equal(afterGap.utc.toISOString(), "2026-03-29T01:00:00.000Z");
});
