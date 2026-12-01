// Diseño adaptable: recorre 20 anchos (320–1440 px) × 6 pestañas, con texto normal y al 200 %,
// y redimensiona la ventana en vivo. Falla si algo se sale de la pantalla, hay scroll
// horizontal o un texto queda cortado. Requiere `npx vite preview --port 4173`.
// Uso: node scripts/evidence/check-responsive.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { mockBackend } = require('./mock-backend.cjs');

const BASE = process.env.BASE_URL || 'http://localhost:4173';
const TABS = ['jardin', 'metas', 'grupos', 'movimientos', 'asistente', 'preferencias'];
const WIDTHS = [320, 360, 390, 430, 480, 540, 600, 680, 767, 768, 820, 900, 1000, 1023, 1024, 1100, 1180, 1280, 1366, 1440];
const check = async (name, fn) => { await fn(); console.log('✓', name); };

function audit() {
  const out = [], vw = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > vw + 1) out.push(`scroll horizontal de ${document.documentElement.scrollWidth - vw}px`);
  for (const el of document.querySelectorAll('#av-main *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || el.closest('[class*="sr-only"]')) continue;
    const rc = el.getBoundingClientRect();
    if (!rc.width || !rc.height) continue;
    const name = `${el.tagName.toLowerCase()}.${String(el.className || '').split(' ')[0]}`;
    if (rc.right > vw + 1 && !el.closest('dialog')) out.push(`${name} se sale (${Math.round(rc.right)}px)`);
    if (['BUTTON', 'A', 'H1', 'H2', 'H3', 'STRONG', 'SPAN', 'P', 'LABEL'].includes(el.tagName) && el.scrollWidth > el.clientWidth + 2 && cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis') out.push(`${name} con texto cortado`);
  }
  return [...new Set(out)].slice(0, 5);
}

(async () => {
  const browser = await chromium.launch();
  for (const [label, preferences] of [['texto normal', {}], ['texto al 200 %', { largeText: true }]]) {
    await check(`sin desbordes en 20 anchos × 6 pestañas (${label})`, async () => {
      const problems = [];
      for (const width of WIDTHS) {
        const context = await browser.newContext({ viewport: { width, height: 850 } });
        const page = await context.newPage();
        await mockBackend(page, { preferences: { ...preferences, plantKinds: { g1: 'arbol', g3: 'girasol' } } });
        for (const tab of TABS) {
          await page.goto(`${BASE}/?tab=${tab}`, { waitUntil: 'networkidle' });
          await page.waitForTimeout(400);
          if (tab === 'grupos') await page.locator('.av-group-card').first().click().catch(() => {});
          const found = await page.evaluate(audit);
          if (found.length) problems.push(`${width}px ${tab}: ${found.join(' · ')}`);
        }
        await context.close();
      }
      assert.deepEqual(problems, []);
    });
  }
  await check('al reducir y ampliar la ventana en vivo, nada se desborda', async () => {
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 860 } })).newPage();
    await mockBackend(page, { preferences: { plantKinds: { g1: 'arbol' } } });
    const problems = [];
    for (const tab of ['jardin', 'metas', 'movimientos', 'grupos']) {
      await page.setViewportSize({ width: 1440, height: 860 });
      await page.goto(`${BASE}/?tab=${tab}`, { waitUntil: 'networkidle' });
      for (const width of [...Array.from({ length: 29 }, (_, i) => 1440 - i * 40), ...Array.from({ length: 15 }, (_, i) => 320 + i * 80)]) {
        await page.setViewportSize({ width, height: 860 });
        await page.waitForTimeout(50);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (overflow > 0) problems.push(`${tab} ${width}px: ${overflow}px`);
      }
    }
    assert.deepEqual(problems, []);
  });
  await browser.close();
})().catch((error) => { console.error('✗', error); process.exit(1); });
