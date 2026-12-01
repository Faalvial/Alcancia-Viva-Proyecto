// Personalización emocional (PC4): emoción inferida, declarada y persistida en el perfil,
// tono adaptado y estado enviado al asistente. Requiere `npx vite preview --port 4173`.
// Uso: node scripts/evidence/check-emotion.cjs [carpeta-de-capturas]
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { mockBackend } = require('./mock-backend.cjs');

const BASE = process.env.BASE_URL || 'http://localhost:4173';
const out = process.argv[2];
if (out) fs.mkdirSync(out, { recursive: true });
const check = async (name, fn) => { await fn(); console.log('✓', name); };

(async () => {
  const browser = await chromium.launch();
  async function open(options = {}, width = 1280) {
    const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
    const saved = [], asked = [];
    page.on('request', (r) => {
      if (r.url().includes('/rest/v1/profiles') && r.method() !== 'GET') saved.push(JSON.parse(r.postData() || '{}'));
      if (r.url().includes('/functions/v1/financial-assistant')) asked.push(JSON.parse(r.postData() || '{}'));
    });
    await mockBackend(page, options);
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#av-main');
    return { page, saved, asked };
  }

  await check('sin declarar: se infiere de la semana y se presenta como suposición', async () => {
    const { page } = await open();
    const card = page.getByRole('region', { name: '¿Cómo te sientes hoy con tu dinero?' });
    await card.getByText('Por lo que veo (esta semana sumaste ahorro a tus metas)').waitFor();
    await card.getByText('Es una suposición a partir de tus registros: motivado.').waitFor();
    assert.equal(await card.locator('[aria-pressed="true"]').count(), 0);
    await page.context().close();
  });

  await check('declarar «Preocupado»: se guarda en el perfil, el tono se calma y el jardín simplifica sus mensajes', async () => {
    const { page, saved } = await open();
    const card = page.getByRole('region', { name: '¿Cómo te sientes hoy con tu dinero?' });
    await card.getByRole('button', { name: /Preocupado/ }).click();
    await card.getByText('Entiendo que algo te preocupe. Vamos paso a paso').waitFor();
    assert.equal(await card.getByRole('button', { name: /Preocupado/ }).getAttribute('aria-pressed'), 'true');
    const moods = saved.at(-1).preferences.moods;
    assert.equal(moods.at(-1).mood, 'preocupado');
    assert.match(moods.at(-1).day, /^\d{4}-\d{2}-\d{2}$/);
    await page.getByText('58 % de tu meta. Cada aporte cuenta.').waitFor();
    if (out) await card.screenshot({ path: path.join(out, 'EV-39-emocion-declarada.png') });
    await page.context().close();
  });

  await check('el historial persiste y muestra el patrón reciente', async () => {
    const d = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
    const { page } = await open({ preferences: { moods: [{ day: d(3), mood: 'abrumado' }, { day: d(2), mood: 'abrumado' }, { day: d(1), mood: 'abrumado' }] } });
    await page.getByText('En tus últimos registros elegiste «Abrumado» 3 veces.').waitFor();
    await page.context().close();
  });

  await check('el asistente recibe el estado emocional para ajustar el tono', async () => {
    const { page, asked } = await open({ preferences: {}, assistantAnswer: 'Vamos paso a paso.' });
    await page.getByRole('region', { name: '¿Cómo te sientes hoy con tu dinero?' }).getByRole('button', { name: /Abrumado/ }).click();
    await page.locator('.av-nav-item[data-tab="assistant"]').first().click();
    await page.getByLabel(/¿Qué quieres comprender\?/).fill('¿Por dónde empiezo?');
    await page.getByRole('button', { name: 'Consultar al asistente' }).click();
    await page.getByText('Vamos paso a paso.').waitFor();
    assert.deepEqual(asked.at(-1).mood, { estado: 'abrumado', origen: 'declarado' });
    await page.context().close();
  });

  await check('móvil 320 px: opciones de 44 px y sin desborde', async () => {
    const { page } = await open({}, 320);
    const heights = await page.locator('.av-mood-option').evaluateAll((list) => list.map((b) => b.getBoundingClientRect().height));
    assert.ok(heights.every((h) => h >= 44), heights.join(','));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
    await page.context().close();
  });
  await browser.close();
})().catch((error) => { console.error('✗', error); process.exit(1); });
