// Avtomatski test celotne aplikacije v pravem brskalniku (Playwright).
// Zagon: npm run build && npm start (v drugem terminalu), nato: node tests/e2e.cjs
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const email = `test+${Date.now()}@leadpilot.test`;
const password = "VarnoGeslo123!";
const only = process.argv[2]; // npr. "auth"

async function step(name, fn) {
  process.stdout.write(`• ${name} … `);
  await fn();
  console.log("OK");
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("\n[napaka v brskalniku]", e.message));

  // ---------- 3. PRIJAVA ----------
  await step("zaščitena stran brez prijave preusmeri na /login", async () => {
    await page.goto(`${BASE}/dashboard`);
    await page.waitForURL("**/login");
  });
  await step("registracija novega uporabnika", async () => {
    await page.goto(`${BASE}/register`);
    await page.fill("#name", "Ana Novak");
    await page.fill("#email", email);
    await page.fill("#password", password);
    await page.fill("#businessName", "Avtoservis Novak");
    await page.selectOption("#industry", "car_service");
    await page.check("input[name=consent]");
    await page.click("button[type=submit]");
    await page.waitForURL("**/dashboard");
    await page.getByText("Pozdravljeni, Ana Novak!").waitFor();
  });
  await step("piškotek seje je httpOnly", async () => {
    const cookie = (await page.context().cookies()).find((c) => c.name === "lp_session");
    assert.ok(cookie && cookie.httpOnly);
  });
  await step("podvojena registracija je zavrnjena", async () => {
    const p2 = await browser.newPage();
    await p2.goto(`${BASE}/register`);
    await p2.fill("#name", "Ana Novak");
    await p2.fill("#email", email);
    await p2.fill("#password", password);
    await p2.fill("#businessName", "X");
    await p2.fill("#businessName", "Xyz");
    await p2.check("input[name=consent]");
    await p2.click("button[type=submit]");
    await p2.getByText("Račun s to e-pošto že obstaja.").waitFor();
    await p2.close();
  });
  await step("odjava", async () => {
    await page.getByRole("button", { name: "Odjava" }).first().click();
    await page.waitForURL("**/login");
  });
  await step("napačno geslo je zavrnjeno", async () => {
    await page.fill("#email", email);
    await page.fill("#password", "napacno-geslo-123");
    await page.click("button[type=submit]");
    await page.getByText("Napačna e-pošta ali geslo.").waitFor();
  });
  await step("prijava s pravilnim geslom", async () => {
    await page.fill("#email", email);
    await page.fill("#password", password);
    await page.click("button[type=submit]");
    await page.waitForURL("**/dashboard");
  });
  if (only === "auth") return finish();

  // ---------- 4. PODATKI PODJETJA ----------
  await step("shranjevanje podatkov podjetja", async () => {
    await page.goto(`${BASE}/settings`);
    await page.fill("#description", "Družinski avtoservis v Ljubljani z 20 leti izkušenj. Servis vseh znamk.");
    await page.fill("#phone", "01 234 56 78");
    await page.fill("#address", "Celovška cesta 100, 1000 Ljubljana");
    await page.fill("#openingHours", "pon–pet 7:00–17:00, sob 8:00–12:00");
    await page.fill("#signature", "Lep pozdrav,\nAna Novak\nAvtoservis Novak");
    await page.fill("#extraInfo", "Termine potrdimo v 24 urah. Nadomestno vozilo 25 EUR/dan.");
    await page.click("text=Shrani podatke");
    await page.getByText("Podatki podjetja shranjeni.").waitFor();
    await page.reload();
    assert.equal(await page.inputValue("#phone"), "01 234 56 78");
  });
  await step("neveljavna e-pošta podjetja je zavrnjena", async () => {
    await page.fill("#email", "ni-email");
    await page.evaluate(() => document.querySelector("#email").setAttribute("type", "text"));
    await page.click("text=Shrani podatke");
    await page.getByText("Neveljaven e-naslov.").waitFor();
    await page.reload();
  });
  if (only === "settings") return finish();

  // ---------- 5. CENIK ----------
  const services = [
    ["Mali servis", "Menjava olja, oljnega in zračnega filtra, pregled vozila.", "129", "kos", "od"],
    ["Menjava zavornih ploščic", "Sprednje ali zadnje zavorne ploščice, vključno z delom.", "89,90", "os", ""],
    ["Menjava pnevmatik", "Montaža, centriranje in hramba.", "40", "komplet", ""],
    ["Diagnostika vozila", "Računalniška diagnostika napak.", "35", "kos", ""],
  ];
  await step("dodajanje storitev v cenik", async () => {
    await page.goto(`${BASE}/services`);
    for (const [name, desc, price, unit, note] of services) {
      await page.fill("#new-name", name);
      await page.fill("#new-description", desc);
      await page.fill("#new-price", price);
      await page.fill("#new-priceUnit", unit);
      await page.fill("#new-priceNote", note);
      await page.click("text=Dodaj storitev >> nth=-1");
      await page.getByTestId("service-row").filter({ hasText: name }).waitFor();
    }
    assert.equal(await page.getByTestId("service-row").count(), 4);
    await page.getByText("89,90").waitFor();
  });
  await step("neveljavna cena je zavrnjena", async () => {
    await page.fill("#new-name", "Test");
    await page.fill("#new-price", "abc");
    await page.click("text=Dodaj storitev >> nth=-1");
    await page.getByText("Neveljavna cena.").waitFor();
    await page.fill("#new-name", "");
    await page.fill("#new-price", "");
  });
  await step("urejanje in brisanje storitve", async () => {
    const row = page.getByTestId("service-row").filter({ hasText: "Diagnostika vozila" });
    await row.locator("summary").click();
    await row.locator("input[name=price]").fill("39");
    await row.getByRole("button", { name: "Shrani" }).click();
    await page.getByText("Storitev posodobljena.").waitFor();
    await page.getByText("39,00").first().waitFor();
    page.once("dialog", (d) => d.accept());
    await row.getByRole("button", { name: "Izbriši" }).click();
    await page.waitForFunction(() => document.querySelectorAll("[data-testid=service-row]").length === 3);
  });
  if (only === "services") return finish();

  // ---------- 6. POVPRAŠEVANJA ----------
  let inquiryUrl;
  await step("vnos novega povpraševanja (brez AI)", async () => {
    await page.goto(`${BASE}/inquiries/new`);
    await page.fill("#customerName", "Marko Kovač");
    await page.fill("#customerEmail", "marko@example.com");
    await page.fill("#subject", "Servis in zavore");
    await page.fill("#message", "Pozdravljeni, potreboval bi mali servis za Golf 7 in menjavo zavornih ploščic. Kdaj imate prost termin?");
    await page.click("text=Shrani povpraševanje");
    await page.waitForURL(/\/inquiries\/c[a-z0-9]+$/);
    inquiryUrl = page.url();
    await page.getByTestId("customer-message").getByText("Golf 7").waitFor();
    await page.getByText("Povpraševanje še ni analizirano.").waitFor();
  });
  await step("povpraševanje je v evidenci, iskanje in filter delujeta", async () => {
    await page.goto(`${BASE}/inquiries`);
    await page.getByTestId("inquiry-row").filter({ hasText: "Marko Kovač" }).waitFor();
    await page.goto(`${BASE}/inquiries?q=golf`);
    assert.equal(await page.getByTestId("inquiry-row").count(), 1);
    await page.goto(`${BASE}/inquiries?q=neobstaja`);
    await page.getByText("Ni povpraševanj za izbrani filter.").waitFor();
    await page.goto(`${BASE}/inquiries?status=APPROVED`);
    assert.equal(await page.getByTestId("inquiry-row").count(), 0);
  });
  await step("drug uporabnik NE vidi tujega povpraševanja", async () => {
    const ctx = await browser.newContext();
    const p2 = await ctx.newPage();
    await p2.goto(`${BASE}/register`);
    await p2.fill("#name", "Tretja Oseba");
    await p2.fill("#email", `tujec+${Date.now()}@leadpilot.test`);
    await p2.fill("#password", password);
    await p2.fill("#businessName", "Čistilni servis Blesk");
    await p2.selectOption("#industry", "cleaning");
    await p2.check("input[name=consent]");
    await p2.click("button[type=submit]");
    await p2.waitForURL("**/dashboard");
    const res = await p2.goto(inquiryUrl);
    assert.equal(res.status(), 404);
    await p2.goto(`${BASE}/inquiries`);
    assert.equal(await p2.getByTestId("inquiry-row").count(), 0);
    await ctx.close();
  });
  if (only === "inquiries") return finish();

  // NADALJNJI KORAKI_PLACEHOLDER

  return finish();

  async function finish() {
    await browser.close();
    console.log("\nVsi testi uspešni ✅");
  }
})().catch((e) => {
  console.error("\n❌ TEST NI USPEL:", e.message);
  process.exit(1);
});
