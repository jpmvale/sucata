/**
 * Gera `app/public/og.png` (cartão do convite, 1200×630) e `icone.png` (512×512)
 * a partir de HTML, com o Playwright já instalado na máquina:
 *
 *   NODE_PATH=$(npm root -g) node scripts/gerar-marca.mjs
 *
 * Os PNGs vão para o git: são estáticos e quase nunca mudam.
 */

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const publico = fileURLToPath(new URL('../app/public/', import.meta.url));
const nucleo = readFileSync(`${publico}favicon.svg`, 'utf8');

const og = `<!doctype html><html><body style="margin:0">
<div style="width:1200px;height:630px;background:radial-gradient(ellipse at 74% 50%,#4a2410 0%,#1e120b 45%,#0c0a09 100%);font-family:Inter,system-ui,sans-serif;color:#f1ebe4;display:flex;align-items:center;padding:0 90px;box-sizing:border-box;gap:50px">
  <div style="flex:1">
    <div style="font-size:130px;font-weight:800;letter-spacing:-5px;line-height:1">Suca<span style="color:#ff7a33">ta</span></div>
    <div style="font-size:38px;color:#c9bcae;margin-top:26px;line-height:1.3">Um não vê, um não ouve,<br>um não fala. E o núcleo<br>vai explodir.</div>
  </div>
  <div style="width:400px;height:400px">${nucleo.replace('<svg ', '<svg width="400" height="400" ')}</div>
</div></body></html>`;

const icone = `<!doctype html><html><body style="margin:0;background:#0c0a09">${nucleo.replace('<svg ', '<svg width="512" height="512" ')}</body></html>`;

const navegador = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const pagina = await navegador.newPage();
for (const [nome, html, largura, altura] of [['og.png', og, 1200, 630], ['icone.png', icone, 512, 512]]) {
  await pagina.setViewportSize({ width: largura, height: altura });
  await pagina.setContent(html);
  await pagina.screenshot({ path: `${publico}${nome}` });
}
await navegador.close();
