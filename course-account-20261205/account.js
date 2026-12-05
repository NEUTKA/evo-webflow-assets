(() => {
  'use strict';
  const script = document.currentScript;
  if (document.getElementById('evo-course-account')) return;
  const asset = filename => new URL(filename, script.src).href;
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = asset('account.css');
  document.head.append(style);

  const products = {
    a1: ['a1-foundations-v2', '/a1-course-preview', 'A1 Elementary'],
    a2: ['a2-everyday-v2', '/a2-course', 'A2 Pre-Intermediate'],
    b1: ['b1-intermediate-v1', '/b1-course', 'B1 Intermediate'],
    b1plus: ['b1-upper-v1', '/b1-upper-course', 'B1+ Upper-Intermediate'],
    b2: ['b2-pre-v1', '/b2-pre-advanced-course', 'B2 Pre-Advanced'],
  };
  const locales = {
    en: {
      title: 'My courses', cards: 'Flashcards', settings: 'Account settings', loading: 'Loading your account…',
      login: 'Log in', logOut: 'Log out', signedOut: 'Log in to see your courses, progress and flashcards.',
      confirm: 'Confirm your email to open your course account.', unavailable: 'Could not load your account.',
      reload: 'Try again', continue: 'Continue course', expires: 'Access until', voice: 'Speaking time left',
      paid: 'Amount paid', term: 'Access period', remaining: 'Days left',
      days: count => `${count} ${count === 1 ? 'day' : 'days'}`,
      speaking: (minutes, seconds) => `${minutes} min ${String(seconds).padStart(2, '0')} sec`,
      progress: (done, total) => `${done} of ${total} completed`, noCourses: 'You have no active course purchases.',
      browse: 'Explore courses', cardAccess: 'Flashcards are included with an active course.',
      cardError: 'Could not load your flashcards.', password: 'Change password',
      newPassword: 'New password', confirmPassword: 'Confirm password', savePassword: 'Save password',
      minLength: 'Use at least six characters.', mismatch: 'The passwords do not match.',
      saved: 'Password updated.', saveError: 'Could not update your password. Sign in again and retry.',
      saving: 'Saving…', billing: 'Billing and payments', selfStudy: 'Self-study account',
    },
    ru: {
      title: 'Мои курсы', cards: 'Карточки', settings: 'Настройки аккаунта', loading: 'Загружаем личный кабинет…',
      login: 'Войти', logOut: 'Выйти', signedOut: 'Войдите, чтобы открыть свои курсы, прогресс и карточки.',
      confirm: 'Подтвердите почту, чтобы открыть кабинет курсов.', unavailable: 'Не удалось загрузить кабинет.',
      reload: 'Попробовать снова', continue: 'Продолжить курс', expires: 'Доступ до', voice: 'Голосовое время с AI',
      paid: 'Оплачено', term: 'Срок доступа', remaining: 'Осталось дней',
      days: count => `${count} дн.`,
      speaking: (minutes, seconds) => `${minutes} мин ${String(seconds).padStart(2, '0')} сек`,
      progress: (done, total) => `Завершено ${done} из ${total}`, noCourses: 'У вас нет активных покупок курсов.',
      browse: 'Выбрать курс', cardAccess: 'Карточки доступны с активным курсом.',
      cardError: 'Не удалось загрузить карточки.', password: 'Сменить пароль',
      newPassword: 'Новый пароль', confirmPassword: 'Подтвердите пароль', savePassword: 'Сохранить пароль',
      minLength: 'Используйте не менее шести символов.', mismatch: 'Пароли не совпадают.',
      saved: 'Пароль обновлён.', saveError: 'Не удалось обновить пароль. Войдите заново и повторите попытку.',
      saving: 'Сохраняем…', billing: 'Платежи и доступ', selfStudy: 'Кабинет Self-study',
    },
    hy: {
      title: 'Իմ դասընթացները', cards: 'Քարտեր', settings: 'Հաշվի կարգավորումներ', loading: 'Անձնական էջը բեռնվում է…',
      login: 'Մուտք գործել', logOut: 'Դուրս գալ', signedOut: 'Մուտք գործեք՝ ձեր դասընթացները, առաջընթացը և քարտերը տեսնելու համար։',
      confirm: 'Հաստատեք էլ․ փոստի հասցեն՝ ձեր դասընթացները բացելու համար։', unavailable: 'Չհաջողվեց բեռնել անձնական էջը։',
      reload: 'Կրկին փորձել', continue: 'Շարունակել դասընթացը', expires: 'Հասանելի է մինչև', voice: 'Խոսելու մնացած ժամանակը',
      paid: 'Վճարված գումար', term: 'Հասանելիության ժամկետ', remaining: 'Մնացած օրեր',
      days: count => `${count} օր`,
      speaking: (minutes, seconds) => `${minutes} ր ${String(seconds).padStart(2, '0')} վ`,
      progress: (done, total) => `Ավարտված է ${done}-ը ${total}-ից`, noCourses: 'Դուք ակտիվ գնված դասընթացներ չունեք։',
      browse: 'Ընտրել դասընթաց', cardAccess: 'Քարտերը հասանելի են ակտիվ դասընթացի դեպքում։',
      cardError: 'Չհաջողվեց բեռնել քարտերը։', password: 'Փոխել գաղտնաբառը',
      newPassword: 'Նոր գաղտնաբառ', confirmPassword: 'Հաստատեք գաղտնաբառը', savePassword: 'Պահպանել գաղտնաբառը',
      minLength: 'Օգտագործեք առնվազն վեց նիշ։', mismatch: 'Գաղտնաբառերը չեն համընկնում։',
      saved: 'Գաղտնաբառը թարմացվել է։', saveError: 'Չհաջողվեց թարմացնել գաղտնաբառը։ Կրկին մուտք գործեք և փորձեք։',
      saving: 'Պահպանվում է…', billing: 'Վճարումներ և հասանելիություն', selfStudy: 'Self-study անձնական էջ',
    },
  };
  const language = (() => {
    try {
      const saved = localStorage.getItem('evo_lesson_language') || document.documentElement.lang;
      return Object.hasOwn(locales, saved) ? saved : 'en';
    } catch { return 'en'; }
  })();
  const t = locales[language];
  const root = document.createElement('section');
  root.id = 'evo-course-account';
  root.lang = language;
  script.before(root);

  const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const login = '/login?tab=login&next=' + encodeURIComponent('/courses-account');
  const courseIndex = Object.entries(products);
  const tabCopy = { courses: t.title, cards: t.cards, settings: t.settings };
  let client, user, courses = [], cardStudy, tab = 'courses', viewVersion = 0, cardLibrary, legacyAccess = false;

  function status(message, action = '') {
    root.innerHTML = `<h1>${t.title}</h1><div class="eca-status"><p role="status">${escape(message)}</p>${action}</div>`;
  }

  function clientReady() {
    return new Promise((resolve, reject) => {
      const started = Date.now();
      const poll = () => {
        const ready = [window.supabaseClient, window.evoSupabase, window.supabase, window.sb]
          .find(candidate => candidate?.auth?.getUser && candidate?.rpc);
        if (ready) resolve(ready);
        else if (Date.now() - started > 10000) reject(Error('Client not available'));
        else setTimeout(poll, 100);
      };
      poll();
    });
  }

  function completedLessons(state, saved, total) {
    const completed = saved?.payload?.course?.completed;
    const count = Array.isArray(completed)
      ? new Set(completed.filter(number => Number.isInteger(number) && number > 0 && number <= total)).size
      : Object.values(completed || {}).filter(record => record?.skillsVersion === 1 && !record.needsReview && !record.unresolved).length;
    if (saved) return Math.min(total, count);
    return state.first_complete ? 1 : 0;
  }

  function courseCard({ product, state, completed, total }) {
    const [, route, name] = products[product];
    const date = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'Asia/Yerevan' })
      .format(new Date(state.ends_at));
    const seconds = Math.max(0, Math.floor(Number(state.voice_remaining) || 0));
    const cost = new Intl.NumberFormat(language).format(state.amount_amd) + ' AMD';
    return `<article class="eca-course">
      <h2>${name}</h2>
      <label>${t.progress(completed, total)}<progress value="${completed}" max="${total}"></progress></label>
      <dl>
        <div><dt>${t.paid}</dt><dd>${cost}</dd></div>
        <div><dt>${t.term}</dt><dd>${t.days(state.access_days)}</dd></div>
        <div><dt>${t.expires}</dt><dd>${date}</dd></div>
        <div><dt>${t.remaining}</dt><dd>${new Intl.NumberFormat(language).format(state.days_left)}</dd></div>
        <div><dt>${t.voice}</dt><dd>${t.speaking(Math.floor(seconds / 60), seconds % 60)}</dd></div>
      </dl>
      <a class="eca-primary" href="${route}">${t.continue}</a>
    </article>`;
  }

  function stopCards() {
    viewVersion++;
    cardStudy?.suspend();
    cardStudy = null;
  }

  function loadCardLibrary() {
    if (!cardLibrary) {
      cardLibrary = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = asset('flashcards.js');
        script.onload = resolve;
        script.onerror = () => { script.remove(); reject(Error('Card library unavailable')); };
        document.head.append(script);
      }).catch(error => { cardLibrary = null; throw error; });
    }
    return cardLibrary;
  }

  async function showCards(panel, version) {
    if (!courses.length) {
      panel.textContent = t.cardAccess;
      return;
    }
    panel.innerHTML = `<p role="status">${t.loading}</p>`;
    try {
      await loadCardLibrary();
      if (version !== viewVersion) return;
      const { owner, cards } = await window.EvoA1Cards.list(client);
      if (version !== viewVersion) return;
      if (owner !== user.id) throw Error('Card owner changed');
      cardStudy = window.EvoFlashcardStudy.create({
        owner, locale: () => language,
        onStar: (card, starred) => window.EvoA1Cards.setStar(client, owner, card.id, starred),
      });
      const host = document.createElement('div');
      host.setAttribute('data-card-study', '');
      panel.replaceChildren(host);
      cardStudy.setDeck(cards);
      cardStudy.mount(host);
    } catch {
      if (version !== viewVersion) return;
      panel.innerHTML = `<p role="status">${t.cardError}</p><button type="button">${t.reload}</button>`;
      panel.querySelector('button').onclick = () => showCards(panel, version);
    }
  }

  function settings(panel) {
    panel.innerHTML = `<div class="eca-settings">
      <p class="eca-email">${escape(user.email)}</p>
      <h2>${t.password}</h2>
      <form>
        <label>${t.newPassword}<input type="password" name="password" autocomplete="new-password" required minlength="6"></label>
        <label>${t.confirmPassword}<input type="password" name="confirm" autocomplete="new-password" required minlength="6"></label>
        <button type="submit" class="eca-primary">${t.savePassword}</button>
        <p role="status"></p>
      </form>
      <a href="/billing">${t.billing}</a>
      ${legacyAccess ? `<p><a href="/personal-account?workspace=self-study">${t.selfStudy}</a></p>` : ''}
    </div>`;
    const form = panel.querySelector('form');
    form.onsubmit = async event => {
      event.preventDefault();
      const password = form.elements.password.value;
      const message = form.querySelector('[role="status"]');
      if (password.length < 6) { message.textContent = t.minLength; return; }
      if (password !== form.elements.confirm.value) { message.textContent = t.mismatch; return; }
      const submit = form.querySelector('button');
      const owner = user.id;
      submit.disabled = true;
      message.textContent = t.saving;
      try {
        const verified = await client.auth.getUser();
        if (verified.error || verified.data?.user?.id !== owner) throw Error('Account changed');
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        form.reset();
        message.textContent = t.saved;
      } catch {
        message.textContent = t.saveError;
      } finally {
        submit.disabled = false;
      }
    };
  }

  function render() {
    root.innerHTML = `<header class="eca-heading"><h1>${t.title}</h1>
      <button type="button" data-eca-sign-out>${t.logOut}</button></header>
      <nav class="eca-nav" aria-label="${t.title}">${Object.entries(tabCopy).map(([key, label]) =>
        `<button type="button" data-eca-tab="${key}" aria-pressed="${tab === key}">${label}</button>`).join('')}</nav>
      <div class="eca-panel"></div>`;
    root.querySelectorAll('[data-eca-tab]').forEach(button => {
      button.onclick = () => {
        if (tab === button.dataset.ecaTab) return;
        tab = button.dataset.ecaTab;
        stopCards();
        render();
        root.querySelector('[aria-pressed="true"]').focus();
      };
    });
    root.querySelector('[data-eca-sign-out]').onclick = async event => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        const { error } = await client.auth.signOut();
        if (error) throw error;
        signedOut();
      } catch { button.disabled = false; }
    };
    const panel = root.querySelector('.eca-panel');
    if (tab === 'cards') return showCards(panel, viewVersion);
    if (tab === 'settings') return settings(panel);
    panel.innerHTML = courses.length ? `<div class="eca-courses">${courses.map(courseCard).join('')}</div>`
      : `<div class="eca-status"><p>${t.noCourses}</p><a class="eca-primary" href="/find-your-level">${t.browse}</a></div>`;
  }

  function signedOut(message = t.signedOut) {
    stopCards();
    user = null;
    courses = [];
    status(message, `<a class="eca-primary" href="${login}">${t.login}</a>`);
  }

  async function load() {
    status(t.loading);
    client = await clientReady();
    const { data, error } = await client.auth.getUser();
    const account = data?.user;
    if (error && error.name !== 'AuthSessionMissingError') throw error;
    if (!account?.id || account.is_anonymous) return signedOut();
    if (!account.email_confirmed_at) return signedOut(t.confirm);
    user = account;
    const version = ++viewVersion;
    client.auth.onAuthStateChange?.((event, session) => {
      if (event === 'SIGNED_OUT' || (session?.user?.id && session.user.id !== user?.id)) signedOut();
    });
    const [access, progress, catalog] = await Promise.all([
      client.rpc('evo_get_access_status'),
      client.from('user_course_state').select('course_id,payload').eq('user_id', user.id)
        .in('course_id', courseIndex.map(([, [id]]) => id)),
      fetch(asset('../course-launch-20261204/catalog.json'), { credentials: 'omit' }).then(response => {
        if (!response.ok) throw Error('Course catalog unavailable');
        return response.json();
      }),
    ]);
    if (version !== viewVersion) return;
    if (access.error || !Array.isArray(access.data?.purchased_courses)) throw Error('Course access unavailable');
    if (progress.error) throw progress.error;
    legacyAccess = access.data.has_access === true;
    const byId = new Map((progress.data || []).map(row => [row.course_id, row]));
    courses = access.data.purchased_courses.filter(state => Object.hasOwn(products, state.product)).map(state => {
      const product = state.product;
      const total = catalog[product].topics.length;
      return { product, state, total, completed: completedLessons(state, byId.get(products[product][0]), total) };
    });
    render();
  }

  load().catch(() => status(t.unavailable,
    `<a class="eca-primary" href="${escape(location.pathname)}">${t.reload}</a>`));
})();
