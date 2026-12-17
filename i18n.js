// Tradução: textos do jogo ficam em português no código; Tr('texto') / Tr`texto ${x}` procura a tradução no idioma escolhido.
// Chave de modelos: partes fixas com {0}, {1}… no lugar dos valores (a tradução pode reordenar).
import { settings } from './settings.js';

export const LANG = ['pt', 'en', 'es'].includes(settings.lang) ? settings.lang : 'pt';
export const LOC = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[LANG];
let dict = {};
if (LANG !== 'pt') { try { dict = (await import(`./lang/${LANG}.js`)).default; } catch { dict = {}; } }

export function Tr(a, ...v) {
  if (typeof a === 'string') return dict[a] ?? a;
  const key = a.reduce((s, x, i) => s + x + (i < v.length ? `{${i}}` : ''), '');
  const tr = dict[key];
  if (tr === undefined) return a.reduce((s, x, i) => s + x + (i < v.length ? v[i] : ''), '');
  return tr.replace(/\{(\d+)\}/g, (_, i) => v[i]);
}
// traduz o texto de um nó/elemento do HTML estático (chaves = texto sem espaços extras)
export function translateDOM(root = document.body) {
  if (LANG === 'pt') return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const raw = n.nodeValue, key = raw.replace(/\s+/g, ' ').trim(); if (!key) continue;
    const tr = dict[key]; if (tr !== undefined) n.nodeValue = raw.replace(key, tr).replace(/\s+/g, m => m);
  }
  root.querySelectorAll('[title],[placeholder]').forEach(el => {
    for (const a of ['title', 'placeholder']) { const k = el.getAttribute(a)?.trim(); if (k && dict[k] !== undefined) el.setAttribute(a, dict[k]); }
  });
}
