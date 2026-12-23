// Controlla che ogni testo dell'interfaccia abbia la traduzione inglese, con gli stessi segnaposto.
// Uso: node tests/i18n.test.js
const node = typeof require === 'function';
const load = f => node ? require('fs').readFileSync(require('path').join(__dirname, '..', f), 'utf8') : readFile(f);
if (node) require('../i18n.js');
const EN = globalThis.I18N_EN;
const html = load('index.html'), gen = load('gen.js');
const [page, script] = [html.slice(html.indexOf('<body>'), html.indexOf('<script src="i18n.js">')), html.slice(html.lastIndexOf('<script>'))];

const used = new Set();
const add = (text, re, group = 1) => { for (const m of text.matchAll(re)) used.add(m[group].trim().replace(/\\'/g, "'").replace(/&quot;/g, '"')); };
const STR = "'((?:[^'\\\\]|\\\\.)*)'";
add(page.replace(/<svg[^]*?<\/svg>/g, ''), />([^<]*[a-z]{2}[^<]*)</gi);
add(page, /(?:aria-label|title)="([^"]+)"/g);
add(script, new RegExp(`\\bt\\(${STR}`, 'g'));
add(script, new RegExp(`\\be\\.push\\(${STR}`, 'g'));
add(script, /\be\.push\("([^"]+)"/g);
add(gen, new RegExp(`errs\\.push\\((?:p\\.head === 'csk' \\? '(?:[^'\\\\]|\\\\.)*' : )?${STR}`, 'g'));

const same = new Set(['nut-mate', 'Standard', 'Torx', 'STL', '3MF', 'STEP', 'M8 × 30', '']); // uguali nelle due lingue
const trimmed = new Set(Object.keys(EN).map(k => k.trim()));
const holes = s => [...new Set(s.match(/\{\d\}/g))].sort().join();
const errors = [...used].filter(k => !same.has(k) && !trimmed.has(k)).map(k => 'manca la traduzione di: ' + k);
for (const [it, en] of Object.entries(EN)) if (holes(it) !== holes(en)) errors.push('segnaposto diversi: ' + it);

(node ? console.log : print)(`${used.size} testi controllati, ${errors.length} problemi`);
if (errors.length) throw new Error(errors.join('\n'));
