import { test } from "node:test";
import assert from "node:assert/strict";

import { buildVersionShifts } from "../lib/report.js";

const site = (...runs) => ({ history: runs.map(([lh, performance], t) => ({ t, lh, performance })) });

test("pairs the last run on the previous version with the first on the newest", () => {
	const [shift] = buildVersionShifts([
		site(["13.4.1", 70], ["13.4.1", 85], ["13.6.0", 92], ["13.6.0", 40]),
		site(["13.4.1", 95], ["13.4.1", 95], ["13.6.0", 95]),
		site(["13.4.1", 60]),
	]);

	assert.equal(shift.from, "13.4.1");
	assert.equal(shift.to, "13.6.0");
	assert.equal(shift.count, 2);
	assert.equal(shift.improved, 1);
	assert.equal(shift.worsened, 0);
	assert.deepEqual([shift.up, shift.down, shift.same], [1, 0, 1]);
	assert.equal(shift.steady, 50);
	assert.deepEqual(shift.rows.find((r) => r.band === "average").cells.map((c) => c.count), [0, 0, 1]);
});

test("orders versions numerically and skips pairs across older versions", () => {
	const shifts = buildVersionShifts([
		site(["13.10.0", 50], ["13.9.0", 50]),
		site(["13.9.0", 50], ["13.10.0", 60]),
		site(["13.4.1", 50], ["13.10.0", 60]),
	]);

	assert.equal(shifts, null);
});

test("returns null with a single version", () => {
	assert.equal(buildVersionShifts([site(["13.4.1", 80], ["13.4.1", 82])]), null);
});

test("keeps every upgrade, newest first", () => {
	const shifts = buildVersionShifts([
		site(["13.5.0", 80], ["13.6.0", 82], ["13.7.0", 90]),
		site(["13.5.0", 60], ["13.6.0", 50], ["13.7.0", 55]),
	]);

	assert.deepEqual(shifts.map((s) => [s.from, s.to]), [["13.6.0", "13.7.0"], ["13.5.0", "13.6.0"]]);
});

test("pairs a version with the one most sites upgraded from", () => {
	const shifts = buildVersionShifts([
		site(["13.6.0", 80], ["13.7.0", 90]),
		site(["13.6.0", 70], ["13.7.0", 75]),
		site(["13.6.0", 70], ["13.6.1", 72], ["13.7.0", 75]),
	]);

	assert.deepEqual(shifts.map((s) => [s.from, s.to, s.count]), [["13.6.0", "13.7.0", 2]]);
});
