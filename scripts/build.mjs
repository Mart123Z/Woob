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
// --- 3D : machines et bonhomme (src/woob3d) ----------------------------------------------
// Les nouvelles poses 2D servent d'image de secours (avant le chargement de la 3D, ou sans WebGL).
const posesBundle = await build({
  stdin: { contents: "export { NEW_POSES_2D } from './src/woob3d/poses.js';", resolveDir: root, loader: 'js' },
  bundle: true,
  format: 'esm',
  write: false,
  platform: 'neutral',
  external: ['three'],
  loader: { '.json': 'json' }
});
const { NEW_POSES_2D } = await import('data:text/javascript;base64,' + Buffer.from(posesBundle.outputFiles[0].text).toString('base64'));
const W3D_COMPONENTS =
  'function Wd3({kind:s,item:l,fallback:o}){const u=k.useRef(null),[d,p]=k.useState(!1);k.useEffect(()=>{let y=!0,g=null;const e=u.current;if(!e||!l)return;p(!1);import("./woob3d.js").then(m=>{y&&(g=m.mount(e,s,l,()=>y&&p(!0)))}).catch(()=>{});return()=>{y=!1,g&&g()}},[s,l?.id]);return n.jsxs("div",{className:`w3d w3d--${s}${d?" w3d--ready":""}`,children:[n.jsx("div",{className:"w3d__stage",ref:u}),o&&n.jsx("div",{className:"w3d__fallback","aria-hidden":d?"true":void 0,children:o})]})}' +
  'function Wd3T({kind:s="equipment",item:l}){const[o,u]=k.useState(null);k.useEffect(()=>{let d=!0;l&&import("./woob3d.js").then(p=>p.thumbnail(s,l)).then(p=>{d&&u(p)}).catch(()=>{});return()=>{d=!1}},[s,l?.id]);return n.jsx("span",{className:"w3d-thumb","aria-hidden":"true",children:o&&n.jsx("img",{src:o,alt:"",width:56,height:56,decoding:"async"})})}';
patches.push(
  ['3D : composants', 'function Sf(', W3D_COMPONENTS + 'function Sf('],
  [
    '3D : page exercice',
    'n.jsx("div",{className:"exercise-figure__art",children:n.jsx(ms,{pose:h.pose,label:l("library.movementIllustration",{name:o(h.name)})})})',
    'n.jsx(Wd3,{kind:"exercise",item:h,fallback:n.jsx("div",{className:"exercise-figure__art",children:n.jsx(ms,{pose:h.pose,label:l("library.movementIllustration",{name:o(h.name)})})})})'
  ],
  [
    '3D : légende (fr)',
    'provisionalArt:"Schéma provisoire généré par WOOB, en attendant des illustrations définitives."',
    'provisionalArt:"Fais tourner le bonhomme du doigt. Vert foncé : muscles principaux ; vert clair : muscles secondaires."'
  ],
  [
    '3D : légende (en)',
    'provisionalArt:"Provisional diagram generated by WOOB, until final illustrations are ready."',
    'provisionalArt:"Drag to turn the figure around. Dark green: main muscles; light green: secondary muscles."'
  ],
  [
    '3D : page machine',
    'n.jsx(De,{backTo:"/library?tab=equipment",eyebrow:l(`equipmentTypes.${g.type}`),title:o(g.name),subtitle:o(g.description)}),',
    'n.jsx(De,{backTo:"/library?tab=equipment",eyebrow:l(`equipmentTypes.${g.type}`),title:o(g.name),subtitle:o(g.description)}),n.jsx(xe,{className:"w3d-card",children:n.jsx(Wd3,{kind:"equipment",item:g})}),'
  ],
  [
    '3D : vignettes de la salle',
    'children:[n.jsx("span",{className:"eq-item__name",children:o(w.eq.name)})',
    'children:[n.jsx(Wd3T,{item:w.eq}),n.jsx("span",{className:"eq-item__name",children:o(w.eq.name)})'
  ],
  ['3D : vignettes à l’ajout', 'children:[n.jsx("strong",{children:p(I.name)})', 'children:[n.jsx(Wd3T,{item:I}),n.jsx("strong",{children:p(I.name)})'],
  ['3D : nouvelles poses 2D', 'qd={stand:Ld,', `qd={...${JSON.stringify(NEW_POSES_2D)},stand:Ld,`]
);
const W3D_CSS = `
.w3d{position:relative;aspect-ratio:4/3;border-radius:var(--radius-md);overflow:hidden;background:var(--surface-2)}
.w3d__stage{position:absolute;inset:0}
.w3d__canvas{display:block;width:100%;height:100%;cursor:grab}
.w3d__canvas:active{cursor:grabbing}
.w3d__fallback{position:absolute;inset:0;transition:opacity .35s ease}
.w3d__fallback>.exercise-figure__art{height:100%;aspect-ratio:auto}
.w3d--ready .w3d__fallback{opacity:0;pointer-events:none}
.w3d__ui{position:absolute;left:8px;right:8px;bottom:8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;pointer-events:none;font-size:12px;color:var(--fg-muted,var(--fg))}
.w3d__ui>*{pointer-events:auto;background:color-mix(in srgb,var(--surface,#fff) 82%,transparent);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border-radius:999px;padding:4px 10px;line-height:1.3}
.w3d__legend i{display:inline-block;width:9px;height:9px;border-radius:50%;margin:0 4px 0 2px;vertical-align:-1px}
.w3d__play{margin-left:auto;border:0;font:inherit;color:var(--fg);min-width:36px;min-height:28px;cursor:pointer}
.w3d-card{padding:0;overflow:hidden}
.w3d-card .w3d{border-radius:0;aspect-ratio:16/10}
.w3d-thumb{flex:none;display:inline-flex;width:56px;height:56px;border-radius:12px;background:var(--surface-2);overflow:hidden}
.w3d-thumb img{width:100%;height:100%;object-fit:contain}
.eq-item__link{display:grid;grid-template-columns:auto 1fr;column-gap:var(--sp-3);align-items:center}
.eq-item__link>.w3d-thumb{grid-row:span 2}
.eq-pick .w3d-thumb{width:44px;height:44px;border-radius:10px;vertical-align:middle;margin-right:8px}
`;
// --- Thème épuré (src/theme.css) : barre du bas et titres -------------------------------
// Onglets courts : Aujourd’hui · Séances · Salle · Profil ; titres de page assortis.
const THEME_CSS = await readFile(join(root, 'src/theme.css'), 'utf8');
patches.push(
  ['thème : icône Séances', '{to:"/templates",icon:"layers",', '{to:"/templates",icon:"list",'],
  ['thème : onglets (fr)', 'nav:{home:"Accueil",templates:"Templates",library:"Machines et exercices",', 'nav:{home:"Aujourd’hui",templates:"Séances",library:"Salle",'],
  ['thème : onglets (en)', 'nav:{home:"Home",templates:"Templates",library:"Machines & exercises",', 'nav:{home:"Today",templates:"Workouts",library:"Gym",'],
  ['thème : titre Séances (fr)', 'templates:{title:"Templates",subtitle:"Des séances', 'templates:{title:"Séances",subtitle:"Des séances'],
  ['thème : titre Séances (en)', 'templates:{title:"Templates",subtitle:"Model', 'templates:{title:"Workouts",subtitle:"Model'],
  ['thème : titre Salle (fr)', 'library:{title:"Machines et exercices",', 'library:{title:"Salle",'],
  ['thème : titre Salle (en)', 'library:{title:"Machines & exercises",', 'library:{title:"Gym",'],
  ['thème : couleur de la barre d’état', 'u?"#08090c":"#f3f4f7"', 'u?"#0c0e13":"#f4f5f8"'],
  ['thème : accent par défaut', 'accentColor:"#2563EB"', 'accentColor:"#2F7BFF"'],
  ['thème : pastille d’accent par défaut', 'const Bf=["#2563EB",', 'const Bf=["#2F7BFF",']
);
let app = await readFile(APP, 'utf8');
for (const [name, from, to] of patches) {
  const count = app.split(from).length - 1;
  if (count !== 1) throw new Error(`Patch « ${name} » : trouvé ${count} fois au lieu d'une.`);
  app = app.replace(from, () => to);
}
await writeFile(APP, app);
for (const css of ['assets/app-DrPZ9_qJ.css', 'assets/main-BVwJoy1V.css']) {
  await writeFile(join(dist, css), (await readFile(join(dist, css), 'utf8')) + MARK_CSS + (css.startsWith('assets/app-') ? W3D_CSS + THEME_CSS : ''));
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
  entryPoints: [join(root, 'src/woob3d/index.js')],
  outfile: join(dist, 'assets/woob3d.js'),
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2020',
  legalComments: 'none',
  loader: { '.json': 'json' }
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
