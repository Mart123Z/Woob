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
const APP = join(dist, 'assets/app-D0WIu3F6.js');
const patches = [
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
