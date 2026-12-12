/**
 * scripts/revisar-movil.mjs — Mide la web en pantallas de teléfono.
 *   npm run revisar:movil
 * Comprueba desbordamiento horizontal y zonas táctiles pequeñas en 320, 390
 * y 393 px, y guarda capturas en capturas/.
 */
import { chromium, devices } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = process.env.BASE ?? "http://localhost:3000";
const ANCHOS = [320, 390, 393];
const RUTAS = ["/", "/postular", "/admin/login"];

const medir = {
  desborde: () => ({
    scroll: document.documentElement.scrollWidth,
    cliente: document.documentElement.clientWidth,
  }),
  culpables: () => {
    const limite = document.documentElement.clientWidth;
    return [...document.querySelectorAll("*")]
      .filter((el) => {
        if (el.ownerSVGElement) return false;
        for (let p = el.parentElement; p; p = p.parentElement) {
          const ov = getComputedStyle(p).overflowX;
          if (ov === "auto" || ov === "scroll") return false;
        }
        const r = el.getBoundingClientRect();
        return r.right > limite + 1 || r.left < -1;
      })
      .slice(0, 6)
      .map((el) => `${el.tagName}.${String(el.className).slice(0, 40)}`);
  },
  pequenos: () =>
    [...document.querySelectorAll('button, a, input, select, textarea, [role="button"]')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        if (r.height >= 40 && r.width >= 40) return false;
        // Un checkbox pequeño dentro de una etiqueta grande no es problema:
        // se toca la etiqueta entera. Se mide el área real de pulsación.
        const etiqueta = el.closest("label");
        if (etiqueta) {
          const re = etiqueta.getBoundingClientRect();
          if (re.height >= 40 && re.width >= 40) return false;
        }
        return true;
      })
      .slice(0, 8)
      .map((el) => `${el.tagName} "${(el.textContent || "").trim().slice(0, 24)}" ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`),
};

await mkdir("capturas", { recursive: true });
const navegador = await chromium.launch();
let avisos = 0;
for (const ancho of ANCHOS) {
  const ctx = await navegador.newContext({ ...devices["iPhone 13"], viewport: { width: ancho, height: 780 } });
  const pagina = await ctx.newPage();
  for (const ruta of RUTAS) {
    try {
      await pagina.goto(BASE + ruta, { waitUntil: "networkidle", timeout: 20000 });
    } catch { console.log(`  ${ancho}px ${ruta} — no cargó`); avisos++; continue; }
    const d = await pagina.evaluate(medir.desborde);
    const problemas = [];
    if (d.scroll > d.cliente + 1) {
      problemas.push(`se sale ${d.scroll - d.cliente}px → ${(await pagina.evaluate(medir.culpables)).join(" | ")}`);
    }
    const chicos = await pagina.evaluate(medir.pequenos);
    if (chicos.length) problemas.push(`táctil pequeño: ${chicos.join(" | ")}`);
    await pagina.screenshot({ path: `capturas/${ancho}${ruta.replace(/\//g, "_") || "_inicio"}.png`, fullPage: true });
    if (problemas.length) { avisos += problemas.length; console.log(`✗ ${ancho}px ${ruta}`); for (const p of problemas) console.log(`    ${p}`); }
    else console.log(`✓ ${ancho}px ${ruta}`);
  }
  await ctx.close();
}
await navegador.close();
console.log(avisos ? `\n${avisos} avisos.` : "\nSin avisos.");
process.exit(avisos ? 1 : 0);
