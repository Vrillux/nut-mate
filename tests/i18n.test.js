// Controlla che ogni testo dell'interfaccia sia tradotto in tutte le lingue, con gli stessi segnaposto.
// Uso: node tests/i18n.test.js
const node = typeof require === 'function';
const load = f => node ? require('fs').readFileSync(require('path').join(__dirname, '..', f), 'utf8') : readFile(f);
const LANGS = ['en', 'fr', 'es', 'de'];
if (node) for (const l of LANGS) require(l === 'en' ? '../i18n.js' : `../i18n.${l}.js`);
const I18N = globalThis.I18N;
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

const same = new Set(['nut-mate', 'Standard', 'Torx', 'Robertson', 'STL', '3MF', 'STEP', 'M8 × 30', 'English', 'Italiano', 'Français', 'Español', 'Deutsch', '']); // uguali in tutte le lingue
const holes = s => [...new Set(s.match(/\{\d\}/g))].sort().join();
// sigle e misure che devono restare in ogni traduzione: M8, STEP, Torx, 1,75…
const fixed = s => [...new Set(s.replace(/(\d),(\d)/g, '$1.$2').match(/\b(?:STEP|STL|3MF|UNC|UNF|Torx|Robertson|T30|M\d+|\d+\.\d+|\d{2,})\b/g))].sort().join();
const errors = [];
for (const lang of LANGS) {
  const T = I18N[lang], keys = new Set(Object.keys(T).map(k => k.trim()));
  for (const k of used) if (!same.has(k) && !keys.has(k)) errors.push(`${lang}: manca la traduzione di: ${k}`);
  for (const [it, x] of Object.entries(T)) {
    if (!x.trim()) errors.push(`${lang}: traduzione vuota: ${it}`);
    if (holes(it) !== holes(x)) errors.push(`${lang}: segnaposto diversi: ${it}`);
    if (fixed(it) !== fixed(x)) errors.push(`${lang}: sigle o numeri diversi: ${it} → ${x}`);
    if (/^\s/.test(it) !== /^\s/.test(x)) errors.push(`${lang}: spazio iniziale diverso: ${it}`);
  }
  for (const it of Object.keys(I18N.en)) if (!(it in T)) errors.push(`${lang}: testo assente: ${it}`);
}
// i nomi delle opzioni citati tra virgolette nelle spiegazioni devono esistere nella stessa lingua
for (const lang of LANGS) for (const x of Object.values(I18N[lang])) for (const m of x.matchAll(/[«“„]\s*([^{}»”“]+?)\s*[»”“]/g))
  if (!Object.values(I18N[lang]).includes(m[1])) errors.push(`${lang}: opzione citata che non esiste: ${m[1]}`);

(node ? console.log : print)(`${used.size} testi controllati in ${LANGS.length} lingue, ${errors.length} problemi`);
if (errors.length) throw new Error(errors.join('\n'));
