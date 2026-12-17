// Construit le site dans dist/ :
//  1. copie site/ (l'app WOOB compilée + le site vitrine) ;
//  2. retire de l'app les mentions « version de démonstration » ;
//  3. compile src/firebaseApi.js à la place de l'ancienne API locale de démo ;
//  4. ajoute la pop-up d'installation et le service worker (PWA) ;
//  5. remplace l'ancienne adresse woob.pages.dev par celle de GitHub Pages.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, readFile, writeFile, rm, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const dist = join(root, 'dist');
const SITE_URL = (process.env.SITE_URL || 'https://mart123z.github.io/Woob').replace(/\/$/, '');

await rm(dist, { recursive: true, force: true });
await cp(join(root, 'site'), dist, { recursive: true });

// --- 2. Patches de l'app compilée -------------------------------------------------------
// Logo « W ruban » en dégradé (voir brand/), à la place de l'ancien haltère « OO ».
const OLD_MARK = '<svg viewBox="0 0 64 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><rect x="22" y="13" width="20" height="6" rx="3" fill="#2F7BFF"/><circle cx="14" cy="16" r="10" fill="none" stroke="#FF375F" stroke-width="6"/><circle cx="50" cy="16" r="10" fill="none" stroke="#2FCB6B" stroke-width="6"/></svg>';
const NEW_MARK =
  '<svg viewBox="13 24 74 53" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs><linearGradient id="woob-ribbon" gradientUnits="userSpaceOnUse" x1="19" y1="0" x2="81" y2="0"><stop offset="0.12" stop-color="#FF375F"/><stop offset="0.5" stop-color="#2FCB6B"/><stop offset="0.88" stop-color="#2F7BFF"/></linearGradient></defs><path d="M19 30 L33 71 L50 40 L67 71 L81 30" fill="none" stroke="url(#woob-ribbon)" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// Dans l'app, le logo apparaît à plusieurs endroits dont certains sont masqués : le dégradé est
// donc défini une seule fois dans app.html (GRADIENT_DEFS), sinon Chrome n'affiche rien.
const GRADIENT_DEFS =
  '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><linearGradient id="woob-ribbon" gradientUnits="userSpaceOnUse" x1="19" y1="0" x2="81" y2="0"><stop offset="0.12" stop-color="#FF375F"/><stop offset="0.5" stop-color="#2FCB6B"/><stop offset="0.88" stop-color="#2F7BFF"/></linearGradient></defs></svg>';
const NEW_MARK_APP = NEW_MARK.replace(/<defs>.*<\/defs>/, '');
const OLD_WORDMARK_HTML = `<span aria-hidden="true">W</span><span class="wordmark__mark" aria-hidden="true">${OLD_MARK}</span><span aria-hidden="true">B</span>`;
const NEW_WORDMARK_HTML = `<span class="wordmark__mark" aria-hidden="true">${NEW_MARK}</span><span aria-hidden="true">WOOB</span>`;
const MARK_CSS =
  '\n.wordmark{gap:.3em}.wordmark__mark svg,.wordmark svg{width:1.4em;height:1em}.logo-mark svg{width:31px;height:22px}\n';

const APP = join(dist, 'assets/app-D0WIu3F6.js');
const patches = [
  ['logo (dessin)', `const cd='${OLD_MARK}'`, `const cd='${NEW_MARK_APP}'`],
  [
    'logo (texte)',
    'children:[n.jsx("span",{"aria-hidden":"true",children:"W"}),n.jsx("span",{"aria-hidden":"true",className:"wordmark__mark",dangerouslySetInnerHTML:{__html:cd}}),n.jsx("span",{"aria-hidden":"true",children:"B"})]',
    'children:[n.jsx("span",{"aria-hidden":"true",className:"wordmark__mark",dangerouslySetInnerHTML:{__html:cd}}),n.jsx("span",{"aria-hidden":"true",children:"WOOB"})]'
  ],
  ['case données d’exemple', 'n.jsx(kr,{checked:f,onChange:S,label:s("demo.sampleData")}),', ''],
  ['données d’exemple à l’inscription', 'withSampleData:Qp.demo&&f', 'withSampleData:!1'],
  [
    'bandeau « Démo »',
    'function ry(){const{t:s}=J();return n.jsxs("p",{className:"demo-banner",role:"note",children:[n.jsx("strong",{children:s("demo.badge")})," ",s("demo.banner")]})}',
    'function ry(){return null}'
  ],
  ['avertissement démo sur la connexion', 'n.jsx(Te,{tone:"amber",icon:"info",children:u("demo.authNotice")}),', ''],
  [
    'bouton admin de démo',
    ',n.jsxs("div",{className:"auth__demo",children:[n.jsx("p",{className:"muted",children:s("demo.adminHint")}),n.jsx(Z,{icon:"shield",onClick:async()=>{Le("/login?next=/admin",{replace:!0}),await o.signInDemoAdmin(l)},children:s("demo.adminButton")})]})',
    ''
  ],
  ['texte données d’exemple (fr)', 'sampleNotice:"Ce compte de démonstration contient', 'sampleNotice:"Ce compte contient'],
  ['texte données d’exemple (en)', 'sampleNotice:"This demo account contains', 'sampleNotice:"This account contains']
];
let app = await readFile(APP, 'utf8');
for (const [name, from, to] of patches) {
  const count = app.split(from).length - 1;
  if (count !== 1) throw new Error(`Patch « ${name} » : trouvé ${count} fois au lieu d'une.`);
  app = app.replace(from, () => to);
}
await writeFile(APP, app);
for (const css of ['assets/app-DrPZ9_qJ.css', 'assets/main-BVwJoy1V.css']) {
  await writeFile(join(dist, css), (await readFile(join(dist, css), 'utf8')) + MARK_CSS);
}

// --- 3 et 4. Compilation ---------------------------------------------------------------
const keepAppChunksExternal = {
  name: 'woob-external',
  setup(b) {
    b.onResolve({ filter: /^\.\/(app|analytics)-[\w-]+\.js$/ }, (args) => ({ path: args.path, external: true }));
  }
};
await build({
  entryPoints: [join(root, 'src/firebaseApi.js')],
  outfile: join(dist, 'assets/localApi-DR4RTrga.js'),
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2020',
  legalComments: 'none',
  define: { __WOOB_EMULATOR__: process.env.WOOB_EMULATOR ? 'true' : 'false' },
  plugins: [keepAppChunksExternal]
});
await build({
  entryPoints: [join(root, 'src/install-prompt.js')],
  outfile: join(dist, 'install-prompt.js'),
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2020'
});

// --- 5. Pages HTML et adresses ---------------------------------------------------------
async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}
const INSTALL_TAG = '<script type="module" src="./install-prompt.js"></script>';
const withPrompt = new Set(['app.html', 'index.html', 'en.html']);
for (const file of await walk(dist)) {
  if (!/\.(html|xml|txt|webmanifest)$/.test(file)) continue;
  let text = await readFile(file, 'utf8');
  text = text.replaceAll('https://woob.pages.dev', SITE_URL);
  const name = relative(dist, file);
  if (name.endsWith('.html')) text = text.replaceAll(OLD_WORDMARK_HTML, NEW_WORDMARK_HTML);
  if (name === 'app.html') text = text.replace('<body>', `<body>\n    ${GRADIENT_DEFS}`);
  if (withPrompt.has(name)) {
    if (!text.includes('</body>')) throw new Error(`${name} : pas de </body>`);
    text = text.replace('</body>', `${INSTALL_TAG}\n</body>`);
  }
  await writeFile(file, text);
}

// --- Service worker -------------------------------------------------------------------
const files = (await walk(dist))
  .map((f) => relative(dist, f))
  .filter((f) => !f.endsWith('.map') && f !== 'sw.js')
  .sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(await readFile(join(dist, f)));
const version = hash.digest('hex').slice(0, 12);
const sw = (await readFile(join(root, 'src/sw.js'), 'utf8'))
  .replace("'__VERSION__'", JSON.stringify(version))
  .replace('= __FILES__;', () => '= ' + JSON.stringify(['./', ...files.map((f) => `./${f}`)]) + ';');
await writeFile(join(dist, 'sw.js'), sw);

console.log(`WOOB construit dans dist/ (version ${version}, ${files.length} fichiers, ${SITE_URL})`);
