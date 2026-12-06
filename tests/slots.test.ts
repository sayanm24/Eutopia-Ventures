import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, computeSlots, defaultAvailability, istDateKey, istToUtc, isOfferedSlot, weekdayOf } from "@/lib/slots";

// Monday 2026-12-07, 09:00 IST
const now = istToUtc("2026-12-07", "09:00");

test("IST conversion is UTC+05:30", () => {
  assert.equal(istToUtc("2026-12-07", "11:00").toISOString(), "2026-12-07T05:30:00.000Z");
  assert.equal(istDateKey(new Date("2026-12-07T19:00:00Z")), "2026-12-08"); // 00:30 IST next day
  assert.equal(weekdayOf("2026-12-07"), 1);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("respects minimum notice and weekly hours", () => {
  const av = defaultAvailability(); // Mon–Fri 11–13, 15–18 IST; 12 h notice; 30 min
  const slots = computeSlots(av, "sayan", now);
  // 09:00 + 12 h = 21:00 IST Monday → first slot is Tuesday 11:00 IST
  assert.equal(slots[0].start, istToUtc("2026-12-08", "11:00").toISOString());
  // 10 slots per weekday (4 + 6)
  const tue = slots.filter((s) => istDateKey(new Date(s.start)) === "2026-12-08");
  assert.equal(tue.length, 10);
  assert.ok(slots.every((s) => ![0, 6].includes(weekdayOf(istDateKey(new Date(s.start))))), "no weekend slots");
  assert.ok(slots.every((s) => Date.parse(s.end) - Date.parse(s.start) === 30 * 60_000));
});

test("skips booked slots and blocked dates", () => {
  const av = defaultAvailability();
  av.founders.sayan.blockedDates = ["2026-12-09"];
  const booked = new Set([istToUtc("2026-12-08", "11:00").toISOString()]);
  const slots = computeSlots(av, "sayan", now, booked);
  assert.ok(!slots.some((s) => booked.has(s.start)));
  assert.ok(!slots.some((s) => istDateKey(new Date(s.start)) === "2026-12-09"));
  assert.equal(computeSlots(av, "debanjan", now).some((s) => istDateKey(new Date(s.start)) === "2026-12-09"), true, "other founder unaffected");
});

test("stays within the horizon and ignores invalid ranges", () => {
  const av = defaultAvailability();
  av.horizonDays = 3;
  av.founders.debanjan.weekly["2"] = [{ start: "18:00", end: "17:00" }, { start: "16:00", end: "17:00" }];
  const slots = computeSlots(av, "debanjan", now);
  assert.ok(slots.every((s) => s.start < istToUtc("2026-12-11", "00:00").toISOString()));
  const tue = slots.filter((s) => istDateKey(new Date(s.start)) === "2026-12-08");
  assert.deepEqual(tue.map((s) => s.start), [istToUtc("2026-12-08", "16:00").toISOString(), istToUtc("2026-12-08", "16:30").toISOString()]);
});

test("isOfferedSlot rejects made-up and off-grid times", () => {
  const av = defaultAvailability();
  assert.equal(isOfferedSlot(av, "sayan", istToUtc("2026-12-08", "11:30").toISOString(), now), true);
  assert.equal(isOfferedSlot(av, "sayan", istToUtc("2026-12-08", "11:10").toISOString(), now), false);
  assert.equal(isOfferedSlot(av, "sayan", istToUtc("2026-12-08", "20:00").toISOString(), now), false);
  assert.equal(isOfferedSlot(av, "sayan", istToUtc("2026-12-07", "15:00").toISOString(), now), false, "inside notice window");
});
