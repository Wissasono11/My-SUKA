import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVICES } from "../src/constants/services";
import {
  buildLaunchTimeoutToast,
  buildUnavailableToast,
  isPlainPrimaryClick,
} from "../src/hooks/useServiceLaunch";

test("layanan yang sudah terintegrasi berstatus enabled dan PaaS tetap nonaktif", () => {
  const enabledIds = SERVICES.filter((s) => s.enabled).map((s) => s.id).sort();
  assert.deepEqual(enabledIds, ["archive", "campusfix", "siska", "sukaketemu", "terassc"]);
});

test("isPlainPrimaryClick hanya bernilai true untuk klik kiri tanpa modifier", () => {
  assert.equal(
    isPlainPrimaryClick({ button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false }),
    true,
  );
  assert.equal(
    isPlainPrimaryClick({ button: 1, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false }),
    false,
  );
  assert.equal(
    isPlainPrimaryClick({ button: 0, metaKey: false, ctrlKey: true, shiftKey: false, altKey: false }),
    false,
  );
  assert.equal(
    isPlainPrimaryClick({ button: 0, metaKey: true, ctrlKey: false, shiftKey: false, altKey: false }),
    false,
  );
  assert.equal(
    isPlainPrimaryClick({ button: 0, metaKey: false, ctrlKey: false, shiftKey: true, altKey: false }),
    false,
  );
});

test("copy toast bebas em-dash dan menyertakan nama layanan serta tindakan", () => {
  const unavailable = buildUnavailableToast("CampusFix");
  assert.equal(unavailable.tone, "info");
  assert.match(unavailable.title, /belum tersedia/i);
  assert.match(unavailable.description, /CampusFix/);
  assert.ok(!unavailable.description.includes("\u2014"));

  const timeout = buildLaunchTimeoutToast("SISKA");
  assert.equal(timeout.tone, "danger");
  assert.match(timeout.title, /SISKA/);
  assert.match(timeout.description, /coba lagi/i);
  assert.ok(!timeout.description.includes("\u2014"));
});
