// Pop-up « Ajoute WOOB à ton écran d'accueil », affiché quand l'app est ouverte
// dans le navigateur d'un téléphone (et pas depuis l'icône de l'écran d'accueil).
// Même logique que dans Foatch : instructions Safari sur iPhone, bouton « Installer » sur Android.
// Chargé par app.html, index.html et en.html ; enregistre aussi le service worker.

const NEVER_KEY = 'woob-install-never';
const LATER_KEY = 'woob-install-later'; // valable jusqu'à la fermeture de l'onglet

let deferredPrompt = null;
let installedNow = false;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); // on garde l'invite pour l'afficher depuis notre pop-up
  deferredPrompt = e;
  document.querySelector('#woob-install [data-install]')?.removeAttribute('hidden');
});
window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  installedNow = true;
  close();
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('sw.js', document.baseURI)).catch(() => {});
  });
}

function isStandalone() {
  return (
    installedNow ||
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true
  );
}

function getPlatform() {
  const ua = navigator.userAgent || '';
  const iPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/i.test(ua) || iPadOS) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return null; // ordinateur : pas de pop-up
}

function getIosBrowser() {
  const ua = navigator.userAgent || '';
  if (/FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok|LinkedInApp|GSA\//i.test(ua)) return 'inapp';
  if (/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua)) return 'other';
  return 'safari';
}

function shouldShow() {
  if (isStandalone() || !getPlatform()) return false;
  try {
    if (localStorage.getItem(NEVER_KEY) || sessionStorage.getItem(LATER_KEY)) return false;
  } catch {
    /* stockage bloqué : on affiche quand même */
  }
  return true;
}

const SHARE_ICON =
  '<svg class="wi-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const DOTS_ICON =
  '<svg class="wi-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="19" r="1.8" fill="currentColor"/></svg>';

const T = {
  fr: {
    title: 'Installe WOOB',
    body: "Ajoute l'app à ton écran d'accueil : elle s'ouvre en plein écran, comme une vraie app, et tu restes connecté.",
    iosSafari: [
      `Touche le bouton <b>Partager</b> ${SHARE_ICON} en bas de Safari.`,
      'Fais défiler et choisis <b>Sur l’écran d’accueil</b>.',
      'Touche <b>Ajouter</b> : l’icône WOOB apparaît sur ton écran d’accueil.'
    ],
    iosOther: [
      'Copie l’adresse de cette page et ouvre-la dans <b>Safari</b>.',
      `Touche <b>Partager</b> ${SHARE_ICON}, puis <b>Sur l’écran d’accueil</b>.`
    ],
    iosInApp: [
      `Ouvre ce lien dans <b>Safari</b> : menu <b>•••</b> ou ${SHARE_ICON}, puis <b>Ouvrir dans Safari</b>.`,
      `Touche <b>Partager</b> ${SHARE_ICON}, puis <b>Sur l’écran d’accueil</b>.`
    ],
    android: [
      `Ouvre le menu ${DOTS_ICON} de Chrome.`,
      'Choisis <b>Ajouter à l’écran d’accueil</b> (ou <b>Installer l’application</b>).'
    ],
    install: 'Installer l’app',
    later: 'Plus tard',
    never: 'Ne plus me le proposer',
    close: 'Fermer'
  },
  en: {
    title: 'Install WOOB',
    body: 'Add the app to your Home Screen: it opens full screen, like a real app, and you stay signed in.',
    iosSafari: [
      `Tap the <b>Share</b> button ${SHARE_ICON} at the bottom of Safari.`,
      'Scroll down and choose <b>Add to Home Screen</b>.',
      'Tap <b>Add</b>: the WOOB icon appears on your Home Screen.'
    ],
    iosOther: [
      'Copy this page’s address and open it in <b>Safari</b>.',
      `Tap <b>Share</b> ${SHARE_ICON}, then <b>Add to Home Screen</b>.`
    ],
    iosInApp: [
      `Open this link in <b>Safari</b>: menu <b>•••</b> or ${SHARE_ICON}, then <b>Open in Safari</b>.`,
      `Tap <b>Share</b> ${SHARE_ICON}, then <b>Add to Home Screen</b>.`
    ],
    android: [`Open Chrome’s ${DOTS_ICON} menu.`, 'Choose <b>Add to Home screen</b> (or <b>Install app</b>).'],
    install: 'Install the app',
    later: 'Later',
    never: 'Don’t ask again',
    close: 'Close'
  }
};

const CSS = `
#woob-install{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;
  background:rgba(8,9,12,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);
  font-family:"Archivo",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;animation:wi-fade .2s ease-out}
#woob-install .wi-sheet{position:relative;width:100%;max-width:440px;box-sizing:border-box;margin:0 auto;
  padding:22px 20px calc(18px + env(safe-area-inset-bottom,0px));border-radius:24px 24px 0 0;
  background:#fff;color:#08090c;box-shadow:0 -10px 40px rgba(0,0,0,.25);animation:wi-up .28s cubic-bezier(.2,.8,.2,1)}
@media (prefers-color-scheme:dark){#woob-install .wi-sheet{background:#15171c;color:#f3f4f7}
  #woob-install .wi-steps li{background:#1f2229}#woob-install .wi-muted{color:#a4a8b3}
  #woob-install .wi-btn.primary{background:#f3f4f7;color:#08090c}#woob-install .wi-btn.ghost{border-color:#2c3039;color:#f3f4f7}}
#woob-install .wi-head{display:flex;gap:14px;align-items:center;margin-bottom:16px;padding-right:28px}
#woob-install .wi-logo{flex:none;width:56px;height:56px;border-radius:14px;box-shadow:0 2px 8px rgba(0,0,0,.18)}
#woob-install h2{margin:0 0 4px;font-size:19px;font-weight:800;letter-spacing:-.01em}
#woob-install .wi-muted{margin:0;font-size:14px;line-height:1.4;color:#5b606b}
#woob-install .wi-close{position:absolute;top:14px;right:14px;width:32px;height:32px;border:0;border-radius:50%;
  background:rgba(127,127,127,.15);color:inherit;font-size:20px;line-height:1;cursor:pointer}
#woob-install .wi-steps{list-style:none;counter-reset:wi;margin:0 0 16px;padding:0;display:grid;gap:8px}
#woob-install .wi-steps li{counter-increment:wi;display:flex;gap:10px;align-items:flex-start;padding:10px 12px;
  border-radius:12px;background:#f3f4f7;font-size:14px;line-height:1.45}
#woob-install .wi-steps li::before{content:counter(wi);flex:none;width:22px;height:22px;border-radius:50%;
  background:#08090c;color:#fff;font-size:12px;font-weight:700;display:grid;place-items:center;margin-top:1px}
@media (prefers-color-scheme:dark){#woob-install .wi-steps li::before{background:#f3f4f7;color:#08090c}}
#woob-install .wi-ico{width:18px;height:18px;vertical-align:-4px;display:inline-block}
#woob-install .wi-actions{display:grid;gap:8px}
#woob-install .wi-btn{appearance:none;border:0;border-radius:14px;padding:14px;font:inherit;font-size:15px;font-weight:700;cursor:pointer}
#woob-install .wi-btn.primary{background:#08090c;color:#fff}
#woob-install .wi-btn.ghost{background:transparent;border:1px solid #d9dbe1;color:#08090c}
#woob-install .wi-link{background:none;border:0;font:inherit;font-size:13px;color:inherit;opacity:.65;text-decoration:underline;padding:6px;cursor:pointer}
@keyframes wi-fade{from{opacity:0}}@keyframes wi-up{from{transform:translateY(40px);opacity:.4}}
@media (prefers-reduced-motion:reduce){#woob-install,#woob-install .wi-sheet{animation:none}}
`;

function close() {
  document.getElementById('woob-install')?.remove();
}

function show() {
  if (!shouldShow() || document.getElementById('woob-install')) return;
  const t = T[document.documentElement.lang === 'en' ? 'en' : 'fr'];
  const platform = getPlatform();
  let steps = t.android;
  if (platform === 'ios') {
    const b = getIosBrowser();
    steps = b === 'inapp' ? t.iosInApp : b === 'other' ? t.iosOther : t.iosSafari;
  }

  if (!document.getElementById('woob-install-css')) {
    const style = document.createElement('style');
    style.id = 'woob-install-css';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  const root = document.createElement('div');
  root.id = 'woob-install';
  root.innerHTML = `
    <div class="wi-sheet" role="dialog" aria-modal="true" aria-labelledby="wi-title">
      <button class="wi-close" type="button" data-later aria-label="${t.close}">×</button>
      <div class="wi-head">
        <img class="wi-logo" src="${new URL('apple-touch-icon.png', document.baseURI)}" alt="">
        <div>
          <h2 id="wi-title">${t.title}</h2>
          <p class="wi-muted">${t.body}</p>
        </div>
      </div>
      <ol class="wi-steps">${steps.map((s) => `<li><span>${s}</span></li>`).join('')}</ol>
      <div class="wi-actions">
        <button class="wi-btn primary" type="button" data-install ${platform === 'android' && deferredPrompt ? '' : 'hidden'}>${t.install}</button>
        <button class="wi-btn ghost" type="button" data-later>${t.later}</button>
        <button class="wi-link" type="button" data-never>${t.never}</button>
      </div>
    </div>`;

  root.addEventListener('click', async (e) => {
    const target = e.target.closest('button');
    if (e.target === root || target?.hasAttribute('data-later')) {
      try {
        sessionStorage.setItem(LATER_KEY, '1');
      } catch {
        /* rien */
      }
      close();
    } else if (target?.hasAttribute('data-never')) {
      try {
        localStorage.setItem(NEVER_KEY, '1');
      } catch {
        /* rien */
      }
      close();
    } else if (target?.hasAttribute('data-install') && deferredPrompt) {
      const prompt = deferredPrompt;
      deferredPrompt = null;
      prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === 'accepted') close();
    }
  });
  root.addEventListener('keydown', (e) => e.key === 'Escape' && close());
  document.body.appendChild(root);
  root.querySelector('.wi-btn.ghost')?.focus({ preventScroll: true });
}

// Laisse l'app s'afficher d'abord.
const start = () => setTimeout(show, 1200);
if (document.readyState === 'complete') start();
else window.addEventListener('load', start);
