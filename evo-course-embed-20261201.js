(() => {
  'use strict';
  const loader = document.currentScript;
  const release = {
  "a1": {
    "title": "A1 Foundations",
    "id": "evo-a1-course-preview-frame",
    "file": "evo-course-a1-20261201.json",
    "version": "evo-a1-guide-20261128-r11"
  },
  "a2": {
    "title": "A2 Everyday English",
    "id": "evo-a2-course-preview-frame",
    "file": "evo-course-a2-20261201.json",
    "version": "evo-a2-adaptive-20261128-r1"
  },
  "b1": {
    "title": "B1 Intermediate",
    "id": "evo-b1-course-preview-frame",
    "file": "evo-course-b1-20261201.json",
    "version": "evo-b1-parity-20261130-r1"
  },
  "b1plus": {
    "title": "B1+ Upper-Intermediate",
    "id": "evo-b1-upper-course-frame",
    "file": "evo-course-b1plus-20261201.json",
    "version": "evo-b1plus-parity-20261130-r1"
  },
  "b2": {
    "title": "B2 Pre-Advanced",
    "id": "evo-b2-pre-course-frame",
    "file": "evo-course-b2-20261201.json",
    "version": "evo-b2-parity-20261201-r1"
  }
};
  const level = loader.dataset.evoCourse;
  if (!Object.hasOwn(release, level)) {
    console.error('Invalid Evo-English course level.');
    return;
  }
  const { title, id, file, version } = release[level];
  if (document.getElementById(id)) {
    console.error('To load this Evo-English course, replace its previous Embed Code.');
    return;
  }
  const useWelcome = level === 'a1' && location.hostname === 'evoenglish.webflow.io' &&
    new URLSearchParams(location.search).get('welcome') === '1';
  const frame = document.createElement('iframe');
  frame.id = id;
  frame.title = useWelcome ? 'Evo-English Course Welcome' : 'Evo-English ' + title;
  frame.allow = 'autoplay; microphone; fullscreen';
  frame.allowFullscreen = true;
  frame.loading = 'eager';
  frame.srcdoc = '<p style="font:18px Arial;padding:30px" role="status">Loading Evo-English…</p>';
  const style = document.createElement('style');
  style.textContent = 'html,body{margin:0!important;height:100%!important;overflow:hidden!important}' +
    '#' + id + '{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;border:0;z-index:9000;background:#f3f6fd}' +
    'body:has(#' + id + ') #ee-fab{display:none!important}';
  document.head.append(style);
  loader.before(frame);

  const base = new URL('.', loader.src);
  async function fetchAsset(name, timeout, format) {
    const response = await fetch(new URL(name, base), { credentials: 'omit', signal: AbortSignal.timeout(timeout) });
    if (!response.ok) throw Error('Course asset unavailable');
    return response[format]();
  }
  async function load() {
    const bundleTask = fetchAsset(file, 25000, 'json');
    const editorTask = useWelcome ? '' : fetchAsset('evo-course-card-editor-20261201-r2.js', 10000, 'text');
    const [bundle, cardEditor] = await Promise.all([bundleTask, editorTask]);
    const content = useWelcome ? bundle.welcome : bundle.course;
    if (bundle.version !== version || typeof content !== 'string') throw Error('Unexpected course version');
    let html = content.replaceAll('https://evoenglish.webflow.io/', location.origin + '/');
    if (!useWelcome) {
      if (!cardEditor.startsWith('/* evo-course-card-editor-20261201-r2 */')) throw Error('Unexpected card editor version');
      const escaped = cardEditor.replace(/<\/script/gi, match => '<' + String.fromCharCode(92) + match.slice(1));
      html = html.replace(/<\/body\s*>/i, closing => '<script id="evo-course-editor-stage">' + escaped + '<' + '/script>' + closing);
    }
    frame.srcdoc = html;
  }
  load().catch(error => {
    console.error('Could not load the Evo-English course.', error);
    frame.srcdoc = '<div style="font:18px Arial;padding:30px" role="alert"><p>The course could not load. Check your connection and try again.</p>' +
      '<button style="padding:12px 20px" onclick="parent.location.reload()">Try again</button></div>';
  });
})();
