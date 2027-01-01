import { rate, portFor, statuses } from "../server/protocol.mjs";
import assert from "node:assert/strict";
assert.equal(rate({ rate: 2000, hourly: { 12: 1000 } }, true, 12), 900);
assert.equal(rate({ rate: 2000 }, false, 1), 2000);
assert.throws(() => rate({ rate: -1 }));
assert.throws(() => portFor({ ports: { 1: "plug" } }, 2));
assert.equal(portFor({ ports: { 1: "plug" } }, 1), "plug");
assert.equal(statuses.SuspendedEVSE, "suspended_evse");
assert.equal(statuses.OUTOFORDER, "faulted");
