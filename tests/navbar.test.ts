import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

function mount(attrs = 'active-app="sukaketemu" theme="light" user-name="Radinka Rafie" user-role="MAHASISWA"') {
  const dom = new JSDOM(`<!doctype html><body><superapp-navbar ${attrs}></superapp-navbar></body>`, {
    runScripts: "outside-only",
    url: "https://mysuka.web.id/sukaketemu/",
  });
  dom.window.eval(readFileSync("public/assets/superapp-navbar.js", "utf8").replace(/^export\s*\{[^}]*\};?/m, ""));
  const host = dom.window.document.querySelector("superapp-navbar") as HTMLElement;
  return { dom, host, root: host.shadowRoot! };
}

test("navbar merender merek, nama layanan aktif, dan identitas pengguna", () => {
  const { root } = mount();
  assert.equal(root.querySelector(".brand")?.textContent, "MySuka");
  assert.equal(root.querySelector(".current")?.textContent, "SukaKetemu");
  assert.match(root.querySelector(".user")!.textContent!, /Radinka Rafie/);
});

test("menu memuat 6 layanan termasuk TERAS-SC dan menandai aplikasi aktif", () => {
  const { root } = mount();
  const items = [...root.querySelectorAll<HTMLAnchorElement>(".item")];
  assert.equal(items.length, 6);
  assert.ok(items.some((a) => a.textContent === "TERAS-SC"));
  assert.ok(items.some((a) => a.textContent === "Box Archive"));
  assert.ok(items.every((a) => a.getAttribute("href")!.startsWith("https://mysuka.web.id/api/sso/launch?app=")));
  assert.equal(root.querySelector('.item[aria-current="page"]')?.textContent, "SukaKetemu");
});

test("auth-source=mysuka menampilkan Kembali ke My-SUKA tanpa tombol logout", () => {
  const { root } = mount('active-app="campusfix" auth-source="mysuka" user-name="Radinka Rafie" user-role="MAHASISWA"');
  const back = root.querySelector(".back") as HTMLAnchorElement | null;
  assert.ok(back);
  assert.equal(back.textContent, "Kembali ke My-SUKA");
  assert.equal(back.getAttribute("href"), "https://mysuka.web.id/dashboard");
  assert.equal(root.querySelector(".out"), null);
});

test("auth-source=local menampilkan tombol Logout lokal tanpa launcher SSO", () => {
  const { root } = mount('active-app="terassc" auth-source="local" local-logout-url="/terassc/api/logout" user-name="Petugas" user-role="ADMIN"');
  assert.equal(root.querySelectorAll(".item").length, 0);
  assert.equal(root.querySelector(".back"), null);
  const out = root.querySelector(".out") as HTMLButtonElement | null;
  assert.ok(out);
  assert.equal(out.textContent, "Logout");
});

test("tombol 9 titik: aria-expanded berubah dan Escape menutup menu", () => {
  const { dom, root } = mount();
  const toggle = root.querySelector("button.btn") as HTMLButtonElement;
  const menu = root.querySelector(".menu") as HTMLElement;
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(menu.hidden, true);
  toggle.click();
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  assert.equal(menu.hidden, false);
  menu.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  assert.equal(menu.hidden, true);
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
});

test("anggaran ukuran: kurang dari 6 KB gzip", async () => {
  const { gzipSync } = await import("node:zlib");
  assert.ok(gzipSync(readFileSync("public/assets/superapp-navbar.js")).length < 6144);
});
