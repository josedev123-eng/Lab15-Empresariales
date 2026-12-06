// Capturas del catalogo con fotos (Lab 15). Uso: node tools/capture15.mjs <carpetaSalida>
// Variables: STAFF_USER STAFF_PW USER1 PW1 (usuarios de prueba creados en el admin; no se guardan)
import { chromium } from 'playwright'
const out = process.argv[2]
const WEB = 'http://localhost:5173'
const { STAFF_USER, STAFF_PW, USER1, PW1, CHROME } = process.env
const browser = await chromium.launch({ executablePath: CHROME || undefined, headless: true })
const page = await (await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: 'es-PE' })).newPage()
async function settle() {
  await page.waitForLoadState('networkidle')
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 20000 }).catch(() => console.log('aviso: alguna imagen no cargo'))
  await page.waitForTimeout(600)
}
async function shot(name) { await settle(); await page.screenshot({ path: `${out}/${name}.png` }); console.log('ok', name) }
async function login(u, p) {
  await page.goto(`${WEB}/ingresar`)
  await page.fill('input[name=username]', u); await page.fill('input[name=password]', p)
  await page.click('button[type=submit]'); await page.waitForURL((x) => !x.pathname.startsWith('/ingresar'))
}
async function logout() { await page.getByRole('button', { name: 'Salir' }).click(); await page.waitForTimeout(800) }

await page.goto(WEB); await page.evaluate(() => window.scrollTo(0, 330)); await shot('17_catalogo_anonimo_sin_botones')

await login(USER1, PW1)
await page.goto(WEB); await page.evaluate(() => window.scrollTo(0, 330)); await shot('18_catalogo_cliente_sin_botones')
// a real order so "Mis pedidos" has content
await page.locator('.product-card button:has-text("Agregar al carrito")').first().click()
await page.locator('.product-card button:has-text("Agregar al carrito")').nth(1).click()
await page.goto(`${WEB}/carrito`); await settle()
await page.getByRole('button', { name: /Confirmar pedido/ }).click(); await page.waitForTimeout(1500)
await page.goto(`${WEB}/mis-pedidos`); await shot('19_mis_pedidos_cliente')
await logout()

await login(STAFF_USER, STAFF_PW)
await page.goto(WEB); await page.evaluate(() => window.scrollTo(0, 330)); await shot('20_catalogo_personal_con_botones')
await page.goto(`${WEB}/productos/nuevo`); await shot('21_personal_nuevo_producto')
await browser.close()
