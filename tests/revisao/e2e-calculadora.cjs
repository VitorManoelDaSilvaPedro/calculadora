// Uso: node tests/revisao/e2e-calculadora.cjs <baseUrl> <screenshot.png>
// Abre a página servida pelo backend, clica em Calcular e verifica que o resultado aparece sem erros de console.
const { chromium } = require('playwright');
(async () => {
  const [base, shot] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  const resp = await page.goto(base, { waitUntil: 'networkidle' }).catch(e => ({ status: () => 'ERR ' + e.message }));
  const title = await page.title();
  const btn = page.getByRole('button', { name: /calcular/i }).last();
  await btn.click();
  await page.waitForTimeout(1500);
  const body = await page.locator('body').innerText();
  const temResultado = /R\$\s?[\d.]+/.test(body);
  if (shot) await page.screenshot({ path: shot, fullPage: true });
  console.log(JSON.stringify({ status: resp.status(), title, temResultado, errors, chars: body.length }));
  await browser.close();
  process.exit(errors.length || !temResultado ? 1 : 0);
})();
