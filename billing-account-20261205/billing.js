(() => {
  const script = document.currentScript;
  const root = document.getElementById('evo-billing-account');
  if (!root || root.dataset.mounted) return;
  root.dataset.mounted = 'true';

  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = new URL('./billing.css', script.src);
  document.head.append(style);

  const messages = {
    en: {
      title: 'Payments and receipts', lead: 'See what you paid for, how long you have access and where to find your receipts.',
      current: 'Current purchases', history: 'Payment history', progress: 'Payment in progress',
      paid: 'Paid', pending: 'Awaiting confirmation', activating: 'Access is being activated', refunded: 'Refunded',
      failed: 'Payment incomplete', active: 'Access active', scheduled: 'Access scheduled', expired: 'Access ended',
      amount: 'Amount', paidOn: 'Paid on', startedOn: 'Started on', until: 'Access through', from: 'Access from',
      oneTime: 'One-time payment · No automatic renewal', receipt: 'Open receipt', noReceipt: 'Receipt unavailable',
      check: 'Check payment status', resume: 'Continue payment', checking: 'Checking the payment…',
      checkingFailed: 'We couldn’t confirm the payment status. Try again or contact support if you were charged.',
      unmatched: 'We couldn’t match this payment to your account. Contact support if you were charged.',
      failedHelp: 'Contact support if you see a charge for this payment.',
      loading: 'Loading your payments…', error: 'We couldn’t load your payments. Please try again.',
      retry: 'Try again', guest: 'Log in to see your payments and receipts.', login: 'Log in',
      empty: 'No payments yet', emptyHelp: 'Your purchases and receipts will appear here after you pay.',
      plans: 'View courses and plans', help: 'Help with a payment', terms: 'Purchase terms', refunds: 'Refunds and cancellation',
      coursesBack: 'Back to My Courses', accountBack: 'Back to your account',
      selfStudy: 'Self-study', englishCourse: 'English course', purchase: 'Purchase',
      renewal: 'Automatic renewal', renewalTitle: 'MIR monthly payments', renewalPrice: 'Monthly payment',
      renewalDate: 'Next payment', turnOff: 'Turn off automatic renewal', turningOff: 'Turning off automatic renewal…',
      confirmOff: 'Turn off monthly payments? Your current access remains available until its end date.',
      off: 'Automatic renewal is off. Your current access remains available.',
      inflight: 'A payment already submitted to the bank may still complete.',
      offError: 'We couldn’t confirm cancellation. Try again or contact support.',
      language: 'Language', legal: 'Payment help and terms'
    },
    ru: {
      title: 'Платежи и чеки', lead: 'Здесь видно, что вы оплатили, до какого числа действует доступ и где открыть чек.',
      current: 'Текущие покупки', history: 'История платежей', progress: 'Платёж в обработке',
      paid: 'Оплачено', pending: 'Ожидает подтверждения', activating: 'Доступ активируется', refunded: 'Возврат',
      failed: 'Платёж не завершён', active: 'Доступ активен', scheduled: 'Доступ начнётся позже', expired: 'Доступ закончился',
      amount: 'Сумма', paidOn: 'Дата оплаты', startedOn: 'Дата начала оплаты', until: 'Доступ до', from: 'Доступ с',
      oneTime: 'Разовый платёж · Без автопродления', receipt: 'Открыть чек', noReceipt: 'Чек недоступен',
      check: 'Проверить статус платежа', resume: 'Продолжить оплату', checking: 'Проверяем платёж…',
      checkingFailed: 'Не удалось подтвердить статус платежа. Попробуйте ещё раз или обратитесь в поддержку, если деньги списались.',
      unmatched: 'Не удалось найти этот платёж в вашем аккаунте. Если деньги списались, обратитесь в поддержку.',
      failedHelp: 'Если видите списание по этому платежу, обратитесь в поддержку.',
      loading: 'Загружаем платежи…', error: 'Не удалось загрузить платежи. Попробуйте ещё раз.',
      retry: 'Повторить', guest: 'Войдите, чтобы посмотреть свои платежи и чеки.', login: 'Войти',
      empty: 'Платежей пока нет', emptyHelp: 'Покупки и чеки появятся здесь после оплаты.',
      plans: 'Посмотреть курсы и тарифы', help: 'Помощь с платежом', terms: 'Условия покупки', refunds: 'Возвраты и отмена',
      coursesBack: 'Мои курсы', accountBack: 'Личный кабинет',
      selfStudy: 'Self-study', englishCourse: 'Курс английского', purchase: 'Покупка',
      renewal: 'Автопродление', renewalTitle: 'Ежемесячные платежи через «Мир»', renewalPrice: 'Платёж в месяц',
      renewalDate: 'Следующее списание', turnOff: 'Отключить автопродление', turningOff: 'Отключаем автопродление…',
      confirmOff: 'Отключить ежемесячные платежи? Доступ сохранится до конца оплаченного периода.',
      off: 'Автопродление отключено. Текущий доступ сохраняется.',
      inflight: 'Банк ещё может завершить платёж, если он уже был отправлен.',
      offError: 'Не удалось подтвердить отключение. Попробуйте ещё раз или обратитесь в поддержку.',
      language: 'Язык', legal: 'Помощь и условия оплаты'
    },
    hy: {
      title: 'Վճարումներ և կտրոններ', lead: 'Տեսեք, թե ինչի համար եք վճարել, մինչև երբ է գործում հասանելիությունը և որտեղ բացել կտրոնը։',
      current: 'Ընթացիկ գնումներ', history: 'Վճարումների պատմություն', progress: 'Ընթացիկ վճարում',
      paid: 'Վճարված է', pending: 'Սպասում է հաստատման', activating: 'Հասանելիությունն ակտիվանում է', refunded: 'Վերադարձված է',
      failed: 'Վճարումը չի ավարտվել', active: 'Հասանելիությունն ակտիվ է', scheduled: 'Հասանելիությունը կսկսվի ավելի ուշ', expired: 'Հասանելիությունն ավարտվել է',
      amount: 'Գումար', paidOn: 'Վճարման ամսաթիվ', startedOn: 'Վճարման մեկնարկը', until: 'Հասանելի է մինչև', from: 'Հասանելի է սկսած',
      oneTime: 'Միանվագ վճարում · Առանց ավտոմատ երկարաձգման', receipt: 'Բացել կտրոնը', noReceipt: 'Կտրոնը հասանելի չէ',
      check: 'Ստուգել վճարման կարգավիճակը', resume: 'Շարունակել վճարումը', checking: 'Ստուգում ենք վճարումը…',
      checkingFailed: 'Չհաջողվեց հաստատել վճարման կարգավիճակը։ Կրկին փորձեք կամ դիմեք աջակցությանը, եթե գումարը գանձվել է։',
      unmatched: 'Ձեր հաշվում այս վճարումը չգտնվեց։ Եթե գումարը գանձվել է, դիմեք աջակցությանը։',
      failedHelp: 'Եթե գումարը գանձվել է այս վճարման համար, դիմեք աջակցությանը։',
      loading: 'Բեռնում ենք վճարումները…', error: 'Չհաջողվեց բեռնել վճարումները։ Կրկին փորձեք։',
      retry: 'Կրկին փորձել', guest: 'Մուտք գործեք՝ ձեր վճարումներն ու կտրոնները տեսնելու համար։', login: 'Մուտք գործել',
      empty: 'Դեռ վճարումներ չկան', emptyHelp: 'Վճարումից հետո ձեր գնումներն ու կտրոնները կհայտնվեն այստեղ։',
      plans: 'Դիտել դասընթացներն ու սակագները', help: 'Օգնություն վճարման հարցում', terms: 'Գնման պայմանները', refunds: 'Վերադարձ և չեղարկում',
      coursesBack: 'Իմ դասընթացները', accountBack: 'Անձնական էջ',
      selfStudy: 'Ինքնուրույն ուսուցում', englishCourse: 'Անգլերենի դասընթաց', purchase: 'Գնում',
      renewal: 'Ավտոմատ երկարաձգում', renewalTitle: 'Ամսական վճարումներ MIR-ով', renewalPrice: 'Ամսական վճար',
      renewalDate: 'Հաջորդ վճարումը', turnOff: 'Անջատել ավտոմատ երկարաձգումը', turningOff: 'Անջատում ենք ավտոմատ երկարաձգումը…',
      confirmOff: 'Անջատե՞լ ամսական վճարումները։ Հասանելիությունը կպահպանվի մինչև վճարված ժամկետի ավարտը։',
      off: 'Ավտոմատ երկարաձգումն անջատված է։ Ընթացիկ հասանելիությունը պահպանվում է։',
      inflight: 'Բանկը դեռ կարող է ավարտել արդեն ուղարկված վճարումը։',
      offError: 'Չհաջողվեց հաստատել անջատումը։ Կրկին փորձեք կամ դիմեք աջակցությանը։',
      language: 'Լեզու', legal: 'Օգնություն և վճարման պայմաններ'
    }
  };

  const languageKey = 'evo_public_language';
  const params = new URL(location.href).searchParams;
  const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
  const courseCodes = new Set(['a1', 'a2', 'b1', 'b1plus', 'b2']);
  const paymentKey = 'evo.pending-payment.v1';
  const coursePaymentKey = 'evo.launch.checkout.v1';
  const locale = { en: 'en-GB', ru: 'ru-AM', hy: 'hy-AM' };
  const checkoutHosts = { vtb: ['payment.vtb.am', 'gatepaysecure.com'], fastbank: ['epg.arca.am'] };
  const stored = (storage, key) => {
    try { return window[storage].getItem(key); } catch { return null; }
  };
  const object = (storage, key) => {
    try { return JSON.parse(stored(storage, key)); } catch { return null; }
  };
  const returnId = uuid.test(params.get('payment_id') || '') ? params.get('payment_id').toLowerCase() : null;
  let language = stored('localStorage', languageKey) || navigator.language.slice(0, 2);
  if (!Object.hasOwn(messages, language)) language = 'en';

  let client, user, originalUser, enrolled = false, accountRole, renewalStatus, renewalMessage;
  let listeningForAuth = false;
  let payments = [], state = 'loading', paymentHint = returnId, busyPayment, renewalBusy = false;
  const notices = new Map();
  const resumeLinks = new Map();

  function node(tag, options = {}, children = []) {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(options)) {
      if (name === 'text') element.textContent = value;
      else element.setAttribute(name, value);
    }
    element.append(...children.filter(Boolean));
    return element;
  }

  const t = key => messages[language][key];
  const panel = (...children) => node('div', { class: 'ebp-panel' }, children);
  const button = (text, handler, variant = 'secondary') => {
    const element = node('button', { type: 'button', class: 'ebp-button ebp-' + variant, text });
    element.addEventListener('click', handler);
    return element;
  };
  const link = (text, href, variant) => node('a', { href, text, ...(variant && { class: 'ebp-button ebp-' + variant }) });
  const message = (text, cue = '') => node('p', { class: 'ebp-message ' + cue, role: 'status', text });
  const badge = (text, tone) => node('span', { class: 'ebp-badge ebp-status-' + tone, text });
  const date = (value, timed = false) => {
    if (!value || !Number.isFinite(Date.parse(value))) return '';
    return new Intl.DateTimeFormat(locale[language], {
      dateStyle: 'medium', timeZone: 'Asia/Yerevan', ...(timed && { timeStyle: 'short' })
    }).format(new Date(value));
  };
  const money = (amount, currency) => amount != null && Number.isFinite(Number(amount)) && currency
    ? new Intl.NumberFormat(locale[language], { maximumFractionDigits: 2 }).format(amount) + '\u00a0' + currency : '';
  const isFailed = item => ['failed', 'canceled'].includes(item.status);
  const isPaid = item => item.status === 'paid' && !!item.paid_at;
  const isChecking = item => !isFailed(item) && item.status !== 'refunded' && (!isPaid(item) || !item.processed);
  const isCurrent = item => isPaid(item) && item.processed && Date.parse(item.ends_at) > Date.now();
  const accountPath = () => accountRole === 'teacher' ? '/teacher-dashboard'
    : enrolled || payments.some(item => isPaid(item) && item.processed && courseCodes.has(item.product)) ? '/courses-account'
    : accountRole === 'student' ? '/student-dashboard' : '/personal-account';

  function urlFor(value, hosts) {
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && hosts.includes(url.hostname) && !url.port && !url.username && !url.password) return url;
    } catch {}
    return null;
  }

  function facts(entries) {
    return node('dl', { class: 'ebp-facts' }, entries.filter(([, value]) => value).map(([label, value]) =>
      node('div', {}, [node('dt', { text: label }), node('dd', { text: value })])
    ));
  }

  function receiptAction(item) {
    if (!isPaid(item) && item.status !== 'refunded') return null;
    const url = urlFor(item.receipt_url, ['vcr.am']);
    if (!url) return node('span', { class: 'ebp-unavailable', text: t('noReceipt') });
    const receipt = link(t('receipt'), url.href, 'secondary');
    receipt.target = '_blank';
    receipt.rel = 'noopener noreferrer';
    return receipt;
  }

  function row(item, highlight = false) {
    const englishCourse = courseCodes.has(item.product);
    const selfStudy = item.product === 'self-study' || item.plan_key === 'self_study_monthly';
    const title = selfStudy ? t('selfStudy') : item.name || t('purchase');
    const transaction = isFailed(item) ? badge(t('failed'), 'error')
      : item.status === 'refunded' ? badge(t('refunded'), 'neutral')
      : isPaid(item) ? badge(t('paid'), 'success') : badge(t('pending'), 'warning');
    const future = Date.parse(item.starts_at) > Date.now();
    const access = isPaid(item) && (item.processed
      ? date(item.ends_at) && badge(t(isCurrent(item) ? future ? 'scheduled' : 'active' : 'expired'), isCurrent(item) ? 'info' : 'neutral')
      : badge(t('activating'), 'warning'));
    const caption = item.access_days ? t('oneTime') : englishCourse ? t('englishCourse') : null;
    const check = isChecking(item) ? button(t('check'), () => checkPayment(item), 'primary') : null;
    if (check) {
      check.dataset.checkPayment = item.id;
      check.disabled = !!busyPayment;
    }
    const resumeUrl = resumeLinks.get(item.id);
    const resume = resumeUrl && isChecking(item) ? link(t('resume'), resumeUrl, 'secondary') : null;
    const receipt = receiptAction(item);
    const notice = notices.get(item.id);
    return node('article', { class: 'ebp-row' + (highlight ? ' ebp-highlight' : '') }, [
      node('div', { class: 'ebp-row-top' }, [
        node('div', {}, [node('h3', { text: title }), caption && node('p', { class: 'ebp-caption', text: caption })]),
        node('div', { class: 'ebp-badges' }, [transaction, access])
      ]),
      facts([
        [t('amount'), money(item.amount, item.currency)],
        [item.paid_at ? t('paidOn') : t('startedOn'), date(item.paid_at || item.created_at)],
        [t('from'), future && date(item.starts_at)],
        [t('until'), isPaid(item) && date(item.ends_at)]
      ]),
      (check || resume || receipt) && node('div', { class: 'ebp-actions' }, [check, resume, receipt]),
      notice && message(t(notice), notice === 'checkingFailed' ? 'ebp-notice' : ''),
      isFailed(item) && message(t('failedHelp'))
    ]);
  }

  function group(title, entries, highlight) {
    if (!entries.length) return null;
    return node('section', { class: 'ebp-group' }, [
      node('h2', { text: title }), panel(...entries.map(item => row(item, highlight)))
    ]);
  }

  function renewalPanel() {
    const autoRenews = renewalStatus?.auto_renews && renewalStatus.provider === 'vtb';
    if (!autoRenews && !renewalMessage) return null;
    const cancel = autoRenews && button(t('turnOff'), cancelRenewal, 'danger');
    if (cancel) cancel.disabled = renewalBusy;
    return node('section', { class: 'ebp-group' }, [
      node('h2', { text: t('renewal') }),
      panel(node('article', { class: 'ebp-row' }, [
        autoRenews && node('h3', { text: t('renewalTitle') }),
        autoRenews && facts([
          [t('renewalPrice'), money(renewalStatus.renewal_amount_amd, 'AMD')],
          [t('renewalDate'), date(renewalStatus.next_billing_at, true)]
        ]),
        cancel && node('div', { class: 'ebp-actions' }, [cancel]),
        renewalMessage && message(t(renewalMessage.key) + (renewalMessage.inflight ? ' ' + t('inflight') : ''))
      ]))
    ]);
  }

  function render() {
    root.lang = language;
    const active = document.activeElement;
    const focusedPayment = active?.dataset.checkPayment;
    const select = node('select', { 'aria-label': t('language'), id: 'ebp-language' },
      [['en', 'English'], ['ru', 'Русский'], ['hy', 'Հայերեն']].map(([value, text]) => node('option', { value, text })));
    select.value = language;
    select.addEventListener('change', () => {
      language = select.value;
      try { localStorage.setItem(languageKey, language); } catch {}
      render();
      root.querySelector('#ebp-language').focus();
    });

    const path = user && accountPath();
    const back = path && link('←  ' + t(path === '/courses-account' ? 'coursesBack' : 'accountBack'), path);
    const header = node('header', { class: 'ebp-header' }, [
      node('div', { class: 'ebp-header-top' }, [back, select]),
      node('h1', { text: t('title') }), node('p', { class: 'ebp-lead', text: t('lead') })
    ]);
    const help = node('nav', { class: 'ebp-help', 'aria-label': t('legal') }, [
      link(t('help'), 'mailto:evoenglish@outlook.com'),
      link(t('terms'), '/terms-of-service'), link(t('refunds'), '/refund-cancellation-and-service-delivery')
    ]);

    let primary;
    if (state === 'loading') primary = panel(node('div', { class: 'ebp-empty' }, [message(t('loading'))]));
    if (state === 'error') primary = panel(node('div', { class: 'ebp-empty' }, [message(t('error')), button(t('retry'), load, 'primary')]));
    if (state === 'guest') primary = panel(node('div', { class: 'ebp-empty' }, [
      message(t('guest')), link(t('login'), '/login?returnTo=' + encodeURIComponent(location.pathname + location.search), 'primary')
    ]));
    if (state === 'ready') {
      const activePurchases = payments.filter(isCurrent);
      const processing = payments.filter(item => isChecking(item) || isFailed(item));
      const history = payments.filter(item => !isCurrent(item) && !isChecking(item) && !isFailed(item));
      primary = node('div', { class: 'ebp-sections' }, [
        returnId && !payments.some(item => item.id === returnId) && message(t('unmatched'), 'ebp-notice'),
        group(t('progress'), processing, true), group(t('current'), activePurchases),
        group(t('history'), history), renewalPanel(),
        !payments.length && panel(node('div', { class: 'ebp-empty' }, [
          node('h2', { text: t('empty') }), node('p', { text: t('emptyHelp') }), link(t('plans'), '/pricing', 'secondary')
        ]))
      ]);
    }
    root.replaceChildren(node('div', { class: 'ebp-wrap' }, [header, primary, help]));
    if (focusedPayment && !busyPayment) root.querySelector('[data-check-payment="' + focusedPayment + '"]')?.focus();
  }

  async function waitForClient() {
    for (let tries = 0; tries < 120; tries++) {
      const candidate = [window.supabaseClient, window.supabase, window.sb]
        .find(value => value?.auth?.getUser && value.rpc && value.functions?.invoke);
      if (candidate) return candidate;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error('client_unavailable');
  }

  async function loadPayments() {
    const { data, error } = await client.rpc('evo_billing_activity', { p_payment_id: paymentHint });
    if (error || !Array.isArray(data)) throw new Error('payments_unavailable');
    payments = data;
  }

  async function loadRenewal() {
    const { data, error } = await client.rpc('evo_get_billing_status');
    if (!error && data?.ok) {
      renewalStatus = data;
      accountRole = accountRole || data.role;
      root.dataset.ownsRenewal = 'true';
    }
  }

  async function load() {
    state = 'loading';
    render();
    try {
      client ||= await waitForClient();
      const session = await client.auth.getUser();
      if (session.error && session.error.name !== 'AuthSessionMissingError') throw session.error;
      user = session.data?.user || null;
      if (!user) {
        payments = [];
        originalUser = null;
        root.removeAttribute('data-owns-renewal');
        observeAuth();
        state = 'guest';
        return;
      }
      if (originalUser !== user.id) {
        originalUser = user.id;
        accountRole = null;
        enrolled = false;
        renewalStatus = null;
        renewalMessage = null;
        root.removeAttribute('data-owns-renewal');
        notices.clear();
        resumeLinks.clear();
      }
      const pending = object('localStorage', 'evo.checkout.v2:' + user.id);
      const course = object('sessionStorage', coursePaymentKey);
      paymentHint = [returnId, pending?.id, course?.id].find(id => uuid.test(id || '')) || null;
      await Promise.all([
        loadPayments(),
        loadRenewal().catch(() => {}),
        client.rpc('evo_get_access_status').then(({ data }) => {
          if (data?.role) accountRole = data.role;
          enrolled = Array.isArray(data?.purchased_courses) && data.purchased_courses.length > 0;
        }).catch(() => {})
      ]);
      state = 'ready';
      observeAuth();
      const returnedPayment = payments.find(item => item.id === returnId);
      if (returnedPayment && isChecking(returnedPayment) && !notices.has(returnId)) void checkPayment(returnedPayment);
    } catch {
      state = 'error';
    } finally {
      render();
    }
  }

  function observeAuth() {
    if (listeningForAuth || !client.auth.onAuthStateChange) return;
    listeningForAuth = true;
    client.auth.onAuthStateChange((event, session) => {
      if (!['SIGNED_IN', 'SIGNED_OUT'].includes(event) || (session?.user?.id || null) === originalUser) return;
      // Run outside the auth callback, which holds the client's session lock.
      location.reload();
    });
  }

  async function checkPayment(item) {
    if (busyPayment) return;
    busyPayment = item.id;
    notices.set(item.id, 'checking');
    render();
    try {
      const verify = async () => {
        const endpoint = item.mode === 'mir' ? 'evo-vtb-subscription-status' : 'evo-one-time-payment-status';
        const { data, error } = await client.functions.invoke(endpoint, { body: { payment_id: item.id } });
        if (error || !data || data.error) throw new Error('status_unavailable');
        const url = data.can_resume && urlFor(data.checkout_url, checkoutHosts[item.provider] || []);
        if (url && (url.searchParams.get('mdOrder') || url.searchParams.get('orderId'))) resumeLinks.set(item.id, url.href);
        else resumeLinks.delete(item.id);
        paymentHint = item.id;
        await loadPayments();
        if (data.paid && data.processed || ['failed', 'canceled'].includes(data.status)) {
          await loadRenewal().catch(() => {});
          clearPending(item.id);
        }
        notices.set(item.id, null);
      };
      if (navigator.locks?.request) {
        await navigator.locks.request('evo-checkout:' + user.id, { ifAvailable: true }, async lock => {
          if (!lock) throw new Error('payment_check_busy');
          await verify();
        });
      } else await verify();
    } catch {
      notices.set(item.id, 'checkingFailed');
    } finally {
      busyPayment = null;
      render();
    }
  }

  function clearPending(id) {
    const legacyKey = 'evo.checkout.v2:' + user.id;
    try {
      if (object('localStorage', legacyKey)?.id === id) {
        localStorage.removeItem(legacyKey);
        sessionStorage.removeItem(legacyKey + ':uncertain');
      }
      if (object('sessionStorage', paymentKey)?.id === id) sessionStorage.removeItem(paymentKey);
      if (object('sessionStorage', coursePaymentKey)?.id === id) sessionStorage.removeItem(coursePaymentKey);
      if (returnId === id && !payments.some(item => item.id === id && isFailed(item))) {
        const url = new URL(location.href);
        url.searchParams.delete('payment_id');
        url.searchParams.delete('payment');
        window.history.replaceState(window.history.state, '', url);
      }
    } catch {}
  }

  async function cancelRenewal() {
    if (renewalBusy || !renewalStatus?.auto_renews || !window.confirm(t('confirmOff'))) return;
    renewalBusy = true;
    renewalMessage = { key: 'turningOff' };
    render();
    try {
      const { data, error } = await client.functions.invoke('cancel-subscription', {
        body: { subscription_kind: renewalStatus.subscription_kind, reason: 'User canceled in account' }
      });
      if (error || !data?.ok) throw new Error('cancel_failed');
      renewalStatus = { ...renewalStatus, auto_renews: false };
      renewalMessage = { key: 'off', inflight: data.inflight_payments > 0 };
      await loadRenewal().catch(() => {});
    } catch {
      renewalMessage = { key: 'offError' };
    } finally {
      renewalBusy = false;
      render();
    }
  }

  void load();
})();
