// Optional local smoke test. Use an existing Playwright installation, not a CDN.
const { chromium } = require(process.env.CHROME_PATH?"playwright-core":"playwright");
const fs=require("node:fs"),path=require("node:path");
const output=process.env.QA_OUT;
const save=(name,bytes)=>{if(output)fs.writeFileSync(path.join(output,name),bytes)};
const assert = require("node:assert/strict");
const origin = "http://127.0.0.1:" + (process.env.PORT || 34173);

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.clock.setFixedTime(new Date("2027-01-02T18:00:00Z"));
    const bad = [];
    page.on("pageerror", e => bad.push(e.message));
    await page.route("**/*", route => {
      const r = route.request();
      if (new URL(r.url()).origin !== origin || r.method() !== "GET" || r.url().includes("?")) {
        bad.push(r.method() + " unexpected request");
        return route.abort();
      }
      return route.continue();
    });
    const layout = async () => {
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    };
    for (const width of [320,390,768,1280]) {
      await page.setViewportSize({width,height:800});
      await page.goto("about:blank");
      await page.goto(origin + "/");
      await page.getByRole("heading",{name:"Local help",exact:true}).waitFor();
      await layout();
      await page.context().setOffline(true);
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(()=>document.activeElement.value),"All");
      await page.keyboard.type("Burbank");
      await page.getByLabel("Site ZIP").selectOption("91502");
      await page.getByRole("combobox",{name:"Service",exact:true}).selectOption("Accessibility");
      assert.match(await page.locator("article").innerText(),/ADA-accessible/);
      await page.getByText("No phone: walk-ins").click();
      assert.equal(await page.locator("article").count(),0);
      await page.getByText("Clear filters").click();
      await page.getByLabel("Site ZIP").selectOption("91506");
      await page.getByRole("combobox",{name:"Service",exact:true}).selectOption("Food");
      assert.equal(await page.locator("article").count(),2);
      await page.locator("summary").first().focus();
      await page.keyboard.press("Enter");
      assert.equal(await page.locator("details[open] dt").count(),4);
      await layout();
      await page.getByText("No phone: walk-ins").click();
      assert.equal(await page.locator("article").count(),0);
      await page.getByText("Clear filters").click();
      await page.getByRole("combobox",{name:"City",exact:true}).selectOption("Glendale");
      await page.getByRole("combobox",{name:"Evidence",exact:true}).selectOption("Held");
      assert.match(await page.locator("article").innerText(),/appointment-only/);
      await page.locator("summary").focus();
      await page.keyboard.press("Enter");
      assert.match(await page.locator("details").innerText(),/ascenciaca.org/);
      await layout();
      await page.context().setOffline(false);
      await page.goto("about:blank");
      await page.goto(origin + "/#/find");
      await page.getByText("No bed confirmed tonight.").waitFor();
      await layout();
      const cards = page.locator("article");
      assert.equal(await cards.count(),2);
      assert.doesNotMatch((await cards.allInnerTexts()).join(" "),/Hollywood Hub|548-6047/);
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      assert.equal(await page.evaluate(()=>document.activeElement.id),"main");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(()=>document.activeElement.value),"shelter");
      await page.keyboard.type("Weekday");
      assert.equal(await page.evaluate(()=>document.activeElement.value),"housing_navigation");
      await page.getByText("Hollywood Hub",{exact:true}).waitFor({timeout:2500});
      await layout();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.type("Routine");
      assert.match(await cards.first().innerText(),/Saban/);
      assert.doesNotMatch((await cards.allInnerTexts()).join(" "),/988/);
      await page.locator("nav a[href=\"#/card\"]").click();
      await page.locator(".card").waitFor();
      await page.context().setOffline(true);
      const [download]=await Promise.all([page.waitForEvent("download"),page.getByText("Save offline card (.txt)").click()]);
      const bytes=fs.readFileSync(await download.path());
      assert.deepEqual(bytes,fs.readFileSync("shared/help-card.txt"));
      save("offline.txt",bytes);
      await page.context().setOffline(false);
      await layout();
      await page.emulateMedia({media:"print"});
      assert.equal(await page.locator(".card").evaluate(el=>getComputedStyle(el).color),"rgb(0, 0, 0)");
      assert.equal(await page.locator("header:visible,aside:visible,button:visible,.actions:visible").count(),0);
      assert.match(await page.locator(".card").innerText(),/No bed guaranteed/);
      const pdf = await page.pdf({format:"Letter"});
      save("card.pdf",pdf);
      assert.equal(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length,1);
      await page.emulateMedia({media:"screen"});
      console.log(width,"px: navigation, keyboard, layout and single-page print passed");
    }
    await page.clock.setFixedTime(new Date("2027-01-15T23:59:59.999Z"));
    await page.evaluate(()=>window.dispatchEvent(new Event("focus")));
    assert.equal(await page.locator(".card").count(),1);
    await page.clock.setFixedTime(new Date("2027-01-16T00:00:00Z"));
    // No reload or button: Chromium fires beforeprint on the still-open tab.
    await page.emulateMedia({media:"print"});
    const expired=await page.pdf({format:"Letter"});
    save("expired.pdf",expired);
    await page.emulateMedia({media:"screen"});
    await page.getByRole("alert").waitFor();
    assert.equal(await page.locator(".card").count(),0);
    assert.doesNotMatch(await page.locator("body").innerText(),/1304|Van Ness|818-/);
    assert.equal(await page.locator(".actions").count(),0);
    await page.locator("nav a[href='#/local']").click();
    await page.locator(".guidance").waitFor();
    assert.equal(await page.locator("article").count(),0);
    for(const pageName of ["find","network","coordinator","card"]){
      await page.locator("nav a[href='#/"+pageName+"']").click();
      await page.locator("nav a[aria-current=page][href='#/"+pageName+"']").waitFor();
      assert.equal(await page.locator("article,.card,.actions").count(),0);
    }
    console.log("Offline TXT equality, native expiry and stale-tab checks passed");
    const timed=await browser.newPage({timezoneId:"America/Los_Angeles"});
    timed.setDefaultTimeout(5000);
    await timed.clock.install({time:new Date("2027-01-15T23:59:55Z")});
    await timed.clock.pauseAt(new Date("2027-01-15T23:59:59Z"));
    await timed.goto(origin+"/#/card");
    await timed.locator(".actions").waitFor();
    await timed.context().setOffline(true);
    await timed.clock.runFor(999);
    assert.equal(await timed.locator(".card").count(),1);
    await timed.clock.runFor(1);
    await timed.getByRole("alert").waitFor();
    assert.equal(await timed.locator(".actions,.card").count(),0);
    console.log("Offline live timer: valid at -1 ms, blocked at 16:00:00 PT");
    assert.deepEqual(bad,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
