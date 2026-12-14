const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || '/usr/bin/chromium', args:['--no-sandbox']});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'});
    page.setDefaultTimeout(5500);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', e => { if(e.type() === 'error') errors.push(e.text()); });
    const url = process.env.DEMO || pathToFileURL(path.resolve('index.html')).href;
    const get = id => page.locator('#'+id);
    const click = id => get(id).click();
    const fill = (id,value) => get(id).fill(value);
    const content = id => get(id).innerText();
    await page.goto(url);
    for (const width of [1440, 820, 390, 320]) {
      await page.setViewportSize({width,height:900});
      for (const mode of ['light','dark']) {
        await click('theme');
        assert.equal(await page.locator('html').getAttribute('data-theme'),mode);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow at '+width);
      }
    }
    await page.setViewportSize({width:1320,height:880});
    await page.locator('img[src]').evaluateAll(images => Promise.all(images.map(img => {
      img.loading = 'eager';
      return img.decode();
    })));
    if (process.env.CAPTURE) {
      fs.mkdirSync('screenshots',{recursive:true});
      await page.screenshot({path:'screenshots/desktop.png',fullPage:true});
      await page.setViewportSize({width:390,height:844});
      await page.screenshot({path:'screenshots/mobile.png',fullPage:true});
      await page.setViewportSize({width:1320,height:880});
    }
    const sample = await page.screenshot();
    await get('file').setInputFiles({name:'test.png',mimeType:'image/png',buffer:sample});
    await get('compare').waitFor({state:'visible'});
    await page.waitForFunction(() => !document.getElementById('save').disabled);
    await fill('width','640');
    await get('format').selectOption('jpeg');
    await page.waitForFunction(() => !document.getElementById('save').disabled &&
      document.getElementById('status').textContent.startsWith('640 × '));
    assert.match(await content('status'), /^640 × \d+ px/);
    const dimensions = await Promise.all(['before', 'after'].map(id => get(id).evaluate(async img => {
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    })));
    const [[originalWidth, originalHeight], [outputWidth, outputHeight]] = dimensions;
    assert.ok(originalWidth > outputWidth);
    assert.equal(outputWidth, 640);
    assert.equal(outputHeight, Math.round(originalHeight * outputWidth / originalWidth));

    const downloaded = page.waitForEvent('download');
    await click('save');
    const download = await downloaded;
    assert.equal(download.suggestedFilename(), 'compressed.jpeg');
    const jpeg = fs.readFileSync(await download.path());
    assert.deepEqual([...jpeg.subarray(0,3)], [0xff,0xd8,0xff]);

    await get('file').setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('bad')});
    await page.getByText(/Image unreadable/).waitFor();
    assert.equal(await get('save').isEnabled(), false);
    assert.deepEqual(errors, []);
    console.log('Passed layout, theme, image and interaction checks');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
