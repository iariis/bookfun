#!/usr/bin/env node
/**
 * BOOKFUN · Build de archivo único
 *
 * Toma index.html y reemplaza cada <link rel="stylesheet" href="src/..."> y
 * cada <script src="src/..."> por su contenido, generando dist/index.html:
 * un único archivo HTML autocontenido, útil para enviar por mail, subir a
 * un pendrive o abrir en cualquier equipo sin la carpeta src/.
 *
 * Uso: node scripts/build.js
 */
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const sourceHtml = path.join(rootDir, 'index.html');
const outDir = path.join(rootDir, 'dist');
const outFile = path.join(outDir, 'index.html');

const read = (relative) => fs.readFileSync(path.join(rootDir, relative), 'utf8');

let html = fs.readFileSync(sourceHtml, 'utf8');

// Hojas de estilo locales → <style>
html = html.replace(/<link rel="stylesheet" href="(src\/[^"]+)" \/>/g, (_, href) => {
  return `<style>\n/* ${href} */\n${read(href)}\n</style>`;
});

// Scripts locales → <script> inline
html = html.replace(/<script src="(src\/[^"]+)"><\/script>/g, (_, src) => {
  return `<script>\n/* ${src} */\n${read(src)}\n</script>`;
});

// Video de la intro → data URI, para que dist/index.html sea realmente un único archivo.
const videoPath = path.join(rootDir, 'assets', 'video', 'intro.mp4');
if (fs.existsSync(videoPath)) {
  const b64 = fs.readFileSync(videoPath).toString('base64');
  html = html.replace("const VIDEO_SRC = 'assets/video/intro.mp4';", `const VIDEO_SRC = 'data:video/mp4;base64,${b64}';`);
}

html = html.replace('<title>BOOKFUN</title>', '<title>BOOKFUN</title>\n  <!-- Archivo generado por scripts/build.js a partir de index.html + src/ -->');

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outFile, html);

// Recursos binarios (video de la intro, audios propios) se copian tal cual junto al HTML.
const assetsDir = path.join(rootDir, 'assets');
if (fs.existsSync(assetsDir)) fs.cpSync(assetsDir, path.join(outDir, 'assets'), { recursive: true });

const kb = (fs.statSync(outFile).size / 1024).toFixed(1);
console.log(`✔ dist/index.html generado (${kb} KB) + dist/assets/`);
