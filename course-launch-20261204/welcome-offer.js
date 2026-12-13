(() => {
  'use strict';

  const script = document.currentScript;
  if (!script) return;

  const FX_URL = 'https://mwcvjqelccqgmvvydixi.supabase.co/functions/v1/evo-fx-rates';
  const FX_CACHE_KEY = 'evo_fx_rates_cache_v1';
  const FX_PREF_KEY = 'evo_fx_currency_pref_v1';
  const PAY_CACHE_KEY = 'evo.welcome.checkout.v1';
  const FX_CACHE_MS = 30 * 60 * 1000;
  const REGULAR_COURSE_AMD = 10000;
  const REGULAR_SELFSTUDY_AMD = 10900;
  const REGULAR_BUNDLE_AMD = REGULAR_COURSE_AMD + REGULAR_SELFSTUDY_AMD;
  const DEFAULT_OFFER_AMD = 6500;

  const FALLBACK_FX = {
    ok: true,
    country: 'US',
    defaultCurrency: 'USD',
    amdPerUnit: { AMD: 1, USD: 360, EUR: 390, KZT: 0.72, BRL: 62, TRY: 7.0, MXN: 18.1, RUB: 4.3, GBP: 465 },
    rateDate: '2026-12-13',
    source: 'Official FX',
  };

  const CURRENCY_ORDER = ['USD', 'AMD', 'KZT', 'EUR', 'RUB', 'BRL', 'TRY', 'MXN', 'GBP'];
  const FORMATTERS = {
    AMD: (v) => `${Math.round(v).toLocaleString('en-US')} AMD`,
    USD: (v) => `≈ $${Math.round(v).toLocaleString('en-US')} USD`,
    KZT: (v) => `≈ ${Math.round(v).toLocaleString('en-US')} ₸`,
    EUR: (v) => `≈ €${Math.round(v).toLocaleString('en-US')} EUR`,
    BRL: (v) => `≈ R$${Math.round(v).toLocaleString('en-US')} BRL`,
    TRY: (v) => `≈ ₺${Math.round(v).toLocaleString('en-US')} TRY`,
    MXN: (v) => `≈ MX$${Math.round(v).toLocaleString('en-US')} MXN`,
    RUB: (v) => `≈ ${Math.round(v).toLocaleString('en-US')} ₽`,
    GBP: (v) => `≈ £${Math.round(v).toLocaleString('en-US')} GBP`,
  };

  const COURSES = [
    { key: 'a1', code: 'A1', name: 'A1 Elementary', path: '/a1-course-preview' },
    { key: 'a2', code: 'A2', name: 'A2 Pre-Intermediate', path: '/a2-course' },
    { key: 'b1', code: 'B1', name: 'B1 Intermediate', path: '/b1-course' },
    { key: 'b1plus', code: 'B1+', name: 'B1+ Upper-Intermediate', path: '/b1-upper-course' },
    { key: 'b2', code: 'B2', name: 'B2 Pre-Advanced', path: '/b2-pre-advanced-course' },
  ];
  const COURSE_BY_KEY = Object.fromEntries(COURSES.map((c) => [c.key, c]));

  const SUPPORTED_LANGS = ['en', 'ru', 'hy', 'pt', 'es', 'tr'];
  const LANG_LABELS = { en: 'EN', ru: 'RU', hy: 'HY', pt: 'PT', es: 'ES', tr: 'TR' };

  const I18N = {
    en: {
      badge: 'NEW-LEARNER 72-HOUR WELCOME OFFER · SAVE 69%',
      title: 'Welcome Starter Bundle: Any Course + Full Self-Study FREE for 3 Months',
      subtitle: 'During your first 72 hours, unlock any structured course (A1–B2) + our entire 668+ Self-Study library (10,900 AMD value) FREE + 60 minutes of live AI Voice practice — one-time payment.',
      timerLabel: 'Your 72-hour Welcome Offer ends in',
      days: 'DAYS', hrs: 'HRS', min: 'MIN', sec: 'SEC',
      regularLabel: 'Regular bundle value',
      breakdownFormula: 'Course ({course}) −35% + Self-Study ({ss}) FREE',
      saveChipTop: 'SAVE 69% TOTAL',
      saveChipSub: '−35% course + FREE Self-Study',
      chargedOnce: 'charged once · 90 days of full access · No auto-renewal',
      rateNote: 'Official rate ({date}) · Charged in AMD · Add extra AI minutes anytime',
      highlightsTitle: 'Everything unlocked for 90 full days',
      highlights: [
        ['🎓', 'Any 1 Full Course (A1–B2)', 'Step-by-step Grammar, Speaking, Listening, Reading & Writing lessons tailored to your level.'],
        ['🎁', '668+ Self-Study Lessons FREE', 'Regularly 10,900 AMD — included at 0 AMD. Extra grammar, vocabulary, listening & 362 adapted book chapters.'],
        ['🎙️', '60 Min Live AI Voice Coach', 'Practise real speaking 24/7 with gentle corrections. Need more later? Top up +60 or +120 min anytime in your account.'],
        ['⚡', 'Instant Translator & Flashcards', 'Highlight any word in a lesson for instant translation into 100+ languages and 1-click personal flashcards.'],
      ],
      pickCourseTitle: '1. Choose your course (A1–B2)',
      recommended: 'Recommended',
      giftTitle: 'FREE WELCOME GIFT INCLUDED (10,900 AMD VALUE)',
      giftText: 'Entire Self-Study Library (668+ interactive lessons & 362 adapted book chapters) + 60 min AI Voice Coach + instant translator & flashcards for 90 days.',
      courseDesc: {
        a1: 'Everyday basics, introductions & first conversations.',
        a2: 'Daily routines, travel, people & clear plans.',
        b1: 'Connected speech, stories & confident opinions.',
        b1plus: 'Fluency, work discussions & natural phrasing.',
        b2: 'Nuance, persuasive speaking & advanced comprehension.',
      },
      compareTitle: 'Why learners start with this 3-month Welcome Bundle',
      tutorColTitle: 'Private English Tutor',
      tutorPrice: '$20–$40 / hour',
      tutorSub: '$240–$480 for 3 months (just 1 lesson/week)',
      tutorItems: [
        'Fixed schedule — hard to reschedule',
        'Only 1 hour per week, no 24/7 speaking practice',
        'You still have to search for materials & flashcards yourself',
      ],
      evoColTitle: 'Evo-English Welcome Bundle',
      evoSub: 'For 3 FULL months · One-time payment · 69% total savings',
      evoItems: [
        'Any 1 complete structured course (A1–B2) for 90 full days',
        '668+ Self-Study lessons unlocked completely FREE (10,900 AMD value)',
        '60 min of live AI Voice practice + optional top-up packs anytime',
      ],
      payTitle: '2. Complete your one-time payment',
      payMain: 'Pay with ArCa, Visa or Mastercard',
      payMir: 'Pay with MIR',
      openingCheckout: 'Opening secure bank checkout…',
      levelGuarantee: 'Wrong level? We will switch you to an adjacent level for free within 3 days of payment.',
      trust: [
        ['One-time payment', ' — no hidden subscriptions or automatic renewals.'],
        ['14-day money-back guarantee', ' — full refund under our policy if it does not fit.'],
        ['Secure bank payment', ' — processed via official FastBank / VTB gateway.'],
      ],
      support: 'Support',
      refund: 'Refund and cancellation',
      loading: 'Checking your Welcome Offer…',
      loginBannerNote: 'Free signup, no card required · Try Lesson 1 & AI Voice first — your 69% Welcome Offer stays locked for 3 days',
      loginBtnHero: 'Sign in or create free account to unlock −69% →',
      loginPanelTitle: 'Ready to claim your 72-hour Welcome Bundle?',
      loginPanelText: 'Sign in with Google or your Evo-English email in 5 seconds to reveal your personal 72-hour countdown timer, pick your level (A1–B2), and activate your bundle.',
      loginBtn: 'Sign in & unlock Welcome Offer',
      expiredTitle: 'Your 72-hour Welcome Offer has ended',
      expiredText: 'Your new-learner discount window has closed. All courses and Self-study options remain available on our regular pricing page.',
      noOfferTitle: 'This Welcome Offer is for new accounts (first 72h)',
      noOfferText: 'Your account does not currently have an active 72-hour Welcome Offer. Explore our courses, free level test, or standard pricing below.',
      goPricing: 'View regular pricing',
      goTest: 'Take free level test',
      redeemedTitle: 'Your 3-Month Welcome Bundle is active!',
      redeemedText: 'Your chosen course, the full 668+ Self-Study library, and 60 minutes of AI Voice practice are unlocked for 90 days.',
      openCourse: 'Open {course}',
      openLibrary: 'Open Self-Study Library',
      openAccount: 'Go to My Courses',
      paymentChecking: 'Confirming your payment with the bank…',
      paymentPending: 'Waiting for bank confirmation. This usually takes a few seconds.',
      paymentFailed: 'Payment was not completed. No worries — your 72-hour Welcome Offer is still open while time remains.',
      checkStatus: 'Check payment status',
      continuePay: 'Continue payment',
      tryAgain: 'Try again',
      errUnavailable: 'This 72-hour Welcome Offer is no longer active for your account.',
      errGeneric: 'Could not open checkout right now. Please try again in a moment.',
    },
    ru: {
      badge: 'WELCOME-ОФФЕР ДЛЯ НОВИЧКОВ НА 72 ЧАСА · ВЫГОДА 69%',
      title: 'Стартовый пакет: любой курс + вся библиотека Self-Study в подарок на 3 месяца',
      subtitle: 'В первые 72 часа после регистрации заберите любой полный курс (A1–B2) + всю библиотеку Self-Study (668+ уроков за 10,900 AMD) бесплатно + 60 минут живого AI-голоса разовым платежом.',
      timerLabel: 'Ваш 72-часовой Welcome-оффер действует ещё',
      days: 'ДНИ', hrs: 'ЧАСЫ', min: 'МИН', sec: 'СЕК',
      regularLabel: 'Обычная стоимость комплекта',
      breakdownFormula: 'Курс ({course}) −35% + Self-Study ({ss}) В ПОДАРОК',
      saveChipTop: 'ВЫГОДА 69%',
      saveChipSub: '−35% на курс + Self-Study бесплатно',
      chargedOnce: 'разовый платёж · 90 дней полного доступа · без автосписаний',
      rateNote: 'Официальный курс ({date}) · Списание в AMD · Минуты AI можно докупить в любой момент',
      highlightsTitle: 'Что откроется сразу на 90 полных дней',
      highlights: [
        ['🎓', 'Любой 1 полный курс (A1–B2)', 'Пошаговая программа: грамматика, разговорная речь, аудирование, чтение и письмо под ваш уровень.'],
        ['🎁', '668+ уроков Self-Study В ПОДАРОК', 'Обычно стоит 10,900 AMD — для вас 0 AMD. Вся база уроков, словаря, аудио и 362 главы адаптированных книг.'],
        ['🎙️', '60 минут живого AI-голоса', 'Практикуйте речь 24/7 с мягкими подсказками. Нужны ещё минуты позже? Докупите +60 или +120 мин в кабинете.'],
        ['⚡', 'Мгновенный переводчик и карточки', 'Выделите любое слово в уроке — перевод на 100+ языков и сохранение в личные карточки в 1 клик.'],
      ],
      pickCourseTitle: '1. Выберите ваш курс (A1–B2)',
      recommended: 'Рекомендуем',
      giftTitle: 'В ПОДАРОК НОВИЧКАМ (ОБЫЧНАЯ ЦЕНА 10,900 AMD)',
      giftText: 'Вся библиотека Self-Study (668+ интерактивных уроков и 362 главы книг) + 60 минут AI-голоса + мгновенный переводчик и карточки на 90 дней.',
      courseDesc: {
        a1: 'База с нуля, знакомство и первые живые диалоги.',
        a2: 'Повседневные темы, путешествия и уверенные планы.',
        b1: 'Связная речь, истории и выражение своего мнения.',
        b1plus: 'Свободное общение, работа и естественные фразы.',
        b2: 'Тонкие оттенки речи, аргументация и сложные темы.',
      },
      compareTitle: 'Почему новички выбирают этот 3-месячный стартовый пакет',
      tutorColTitle: 'Частный репетитор',
      tutorPrice: '$20–$40 / час',
      tutorSub: '$240–$480 за 3 месяца (всего 1 урок в неделю)',
      tutorItems: [
        'Жёсткое расписание — сложно переносить занятия',
        'Только 1 час в неделю, нет разговорной практики 24/7',
        'Материалы и карточки слов приходится собирать вручную',
      ],
      evoColTitle: 'Стартовый пакет Evo-English',
      evoSub: 'За 3 ПОЛНЫХ месяца · Разовый платёж · Общая выгода 69%',
      evoItems: [
        'Любой 1 полный пошаговый курс (A1–B2) на 90 полных дней',
        'Вся библиотека Self-Study (668+ уроков за 10,900 AMD) — в подарок',
        '60 минут AI-голоса + удобная докупка дополнительных минут в любой момент',
      ],
      payTitle: '2. Оплатите разово и начните сразу',
      payMain: 'Оплатить картой ArCa, Visa или Mastercard',
      payMir: 'Оплатить картой МИР',
      openingCheckout: 'Открываем защищённую страницу банка…',
      levelGuarantee: 'Не подошёл уровень? Бесплатно переключим на соседний в течение 3 дней после оплаты.',
      trust: [
        ['Разовый платёж', ' — никаких скрытых подписок и автосписаний.'],
        ['14 дней гарантии возврата', ' — вернём деньги по политике возврата, если курс не подойдёт.'],
        ['Безопасная оплата картой', ' — официальный защищённый шлюз FastBank / VTB.'],
      ],
      support: 'Поддержка',
      refund: 'Возврат и отмена',
      loading: 'Проверяем ваш Welcome-оффер…',
      loginBannerNote: 'Регистрация бесплатна и без карты · Сначала попробуйте Урок 1 и AI-голос — скидка −69% сохранится за вами на 3 дня',
      loginBtnHero: 'Войти или создать аккаунт и открыть −69% →',
      loginPanelTitle: 'Готовы забрать стартовый пакет со скидкой 69%?',
      loginPanelText: 'Войдите через Google или Email за 5 секунд — сразу откроется ваш личный 72-часовой таймер, выбор курса (A1–B2) и оплата 6 500 AMD.',
      loginBtn: 'Войти и активировать Welcome-оффер',
      expiredTitle: 'Срок 72-часового Welcome-оффера истёк',
      expiredText: 'Стартовое окно для новичков закрылось, но все курсы и библиотека Self-Study доступны на основной странице тарифов.',
      noOfferTitle: 'Этот Welcome-оффер действует для новых аккаунтов (первые 72ч)',
      noOfferText: 'На вашем аккаунте сейчас нет активного 72-часового Welcome-оффера. Посмотрите доступные курсы или пройдите бесплатный тест уровня.',
      goPricing: 'Перейти к тарифам',
      goTest: 'Пройти бесплатный тест',
      redeemedTitle: 'Ваш стартовый пакет на 3 месяца активирован!',
      redeemedText: 'Выбранный курс, вся библиотека Self-Study (668+ уроков) и 60 минут практики с AI-голосом открыты на 90 дней.',
      openCourse: 'Открыть {course}',
      openLibrary: 'Открыть библиотеку Self-Study',
      openAccount: 'В «Мои курсы»',
      paymentChecking: 'Подтверждаем платёж в банке…',
      paymentPending: 'Ожидаем подтверждение от банка. Обычно это занимает несколько секунд.',
      paymentFailed: 'Платёж не был завершён. Ваш 72-часовой Welcome-оффер ещё действует, пока не вышло время.',
      checkStatus: 'Проверить статус оплаты',
      continuePay: 'Продолжить оплату',
      tryAgain: 'Попробовать снова',
      errUnavailable: '72-часовой Welcome-оффер уже недоступен для этого аккаунта.',
      errGeneric: 'Не удалось открыть оплату. Попробуйте ещё раз через несколько секунд.',
    },
    hy: {
      badge: 'ՆՈՐ ՍՈՎՈՐՈՂՆԵՐԻ 72-ԺԱՄՅԱ WELCOME ԱՌԱՋԱՐԿ · ԽՆԱՅԵՔ 69%',
      title: 'Մեկնարկային փաթեթ՝ ցանկացած դասընթաց + ողջ Self-Study գրադարանը ՆՎԵՐ 3 ամսով',
      subtitle: 'Գրանցումից հետո առաջին 72 ժամում ստացեք ցանկացած դասընթաց (A1–B2) + 668+ Self-Study դասերի գրադարանը (10,900 AMD արժողությամբ) անվճար + 60 րոպե AI ձայն։',
      timerLabel: 'Ձեր 72-ժամյա Welcome առաջարկի ավարտին մնացել է',
      days: 'ՕՐ', hrs: 'ԺԱՄ', min: 'ՐՈՊԵ', sec: 'ՎՐԿ',
      regularLabel: 'Փաթեթի սովորական արժեքը',
      breakdownFormula: 'Դասընթաց ({course}) −35% + Self-Study ({ss}) ՆՎԵՐ',
      saveChipTop: 'ԽՆԱՅՈՂՈՒԹՅՈՒՆ 69%',
      saveChipSub: '−35% դասընթաց + Self-Study անվճար',
      chargedOnce: 'մեկանգամյա վճարում · 90 օր ամբողջական հասանելիություն · առանց ավտոմատ երկարաձգման',
      rateNote: 'Պաշտոնական փոխարժեք ({date}) · Վճարումը AMD-ով · Լրացուցիչ AI րոպեներ՝ ցանկացած պահի',
      highlightsTitle: 'Ամեն ինչ բացվում է 90 ամբողջ օրով',
      highlights: [
        ['🎓', 'Ցանկացած 1 դասընթաց (A1–B2)', 'Քայլ առ քայլ քերականություն, խոսակցական, լսողական, ընթերցանություն և գրավոր։'],
        ['🎁', '668+ Self-Study դաս ՆՎԵՐ', 'Սովորական գինը՝ 10,900 AMD, ձեզ համար՝ 0 AMD։ Ամբողջ գրադարանը և 362 գրքի գլուխներ։'],
        ['🎙️', '60 րոպե կենդանի AI ձայն', 'Խոսեք անգլերեն 24/7։ Հետագայում ցանկացած պահի կարող եք ավելացնել +60 կամ +120 րոպե։'],
        ['⚡', 'Թարգմանիչ և բառաքարտեր', 'Ընտրեք ցանկացած բառ դասի մեջ՝ ակնթարթային թարգմանություն և պահպանում 1 սեղմումով։'],
      ],
      pickCourseTitle: '1. Ընտրեք ձեր դասընթացը (A1–B2)',
      recommended: 'Առաջարկվող',
      giftTitle: 'ՆՎԵՐ ՆՈՐ ՍՈՎՈՐՈՂՆԵՐԻՆ (10,900 AMD ԱՐԺՈՂՈՒԹՅԱՄԲ)',
      giftText: 'Ամբողջ Self-Study գրադարանը (668+ դաս) + 60 րոպե AI ձայն + ակնթարթային թարգմանիչ և քարտեր 90 օրով։',
      courseDesc: {
        a1: 'Հիմնական անգլերեն և առաջին առօրյա երկխոսություններ։',
        a2: 'Առօրյա թեմաներ, ճամփորդություն և պլաններ։',
        b1: 'Կապակցված խոսք, պատմություններ և կարծիքի արտահայտում։',
        b1plus: 'Ազատ հաղորդակցություն, աշխատանք և բնական արտահայտություններ։',
        b2: 'Խորացված խոսք, փաստարկներ և վստահ հաղորդակցություն։',
      },
      compareTitle: 'Ինչու է 3-ամսյա Welcome փաթեթն ավելի շահավետ',
      tutorColTitle: 'Մասնավոր ուսուցիչ',
      tutorPrice: '$20–$40 / ժամ',
      tutorSub: '$240–$480 3 ամսվա համար (շաբաթը ընդամենը 1 դաս)',
      tutorItems: [
        'Ֆիքսված գրաֆիկ՝ դժվար է տեղափոխել դասերը',
        'Շաբաթը 1 ժամ՝ առանց 24/7 խոսակցական պրակտիկայի',
        'Նյութերն ու բառաքարտերը ստիպված եք ինքներդ հավաքել',
      ],
      evoColTitle: 'Evo-English Welcome փաթեթ',
      evoSub: '3 ԱՄԲՈՂՋ ամսվա համար · Մեկանգամյա վճարում · 69% խնայողություն',
      evoItems: [
        'Ցանկացած 1 ամբողջական դասընթաց (A1–B2) 90 օրով',
        '668+ Self-Study դասերի գրադարանն՝ ամբողջությամբ ՆՎԵՐ',
        '60 րոպե AI ձայն + լրացուցիչ րոպեների հնարավորություն',
      ],
      payTitle: '2. Կատարեք մեկանգամյա վճարումը',
      payMain: 'Վճարել ArCa, Visa կամ Mastercard քարտով',
      payMir: 'Վճարել MIR քարտով',
      openingCheckout: 'Բացում ենք բանկի պաշտպանված էջը…',
      levelGuarantee: 'Մակարդակը չհամապատասխանե՞ց։ Վճարումից հետո 3 օրվա ընթացքում անվճար կփոխենք հարևան մակարդակի։',
      trust: [
        ['Մեկանգամյա վճարում', ' — առանց թաքնված բաժանորդագրությունների և ավտոմատ գանձումների։'],
        ['14 օրվա վերադարձի երաշխիք', ' — գումարի վերադարձ՝ եթե դասընթացը չհամապատասխանի։'],
        ['Անվտանգ քարտային վճարում', ' — FastBank / VTB պաշտոնական վճարային համակարգով։'],
      ],
      support: 'Աջակցություն',
      refund: 'Վերադարձ և չեղարկում',
      loading: 'Ստուգում ենք ձեր Welcome առաջարկը…',
      loginBannerNote: 'Գրանցումն անվճար է՝ առանց քարտի · Նախ փորձեք 1-ին դասը և AI ձայնը, իսկ −69% զեղչը կմնա 3 օր',
      loginBtnHero: 'Մուտք գործել և բացել −69% առաջարկը →',
      loginPanelTitle: 'Պատրա՞ստ եք վերցնել 69% Welcome փաթեթը',
      loginPanelText: 'Մուտք գործեք ձեր Evo-English հաշիվ՝ ձեր 72-ժամյա հաշվիչը, մակարդակի ընտրությունը և 6 500 AMD գինը բացելու համար։',
      loginBtn: 'Մուտք գործել և ակտիվացնել',
      expiredTitle: 'Ձեր 72-ժամյա Welcome առաջարկի ժամկետն ավարտվել է',
      expiredText: 'Նոր սովորողների զեղչի պատուհանը փակվել է, սակայն բոլոր դասընթացները հասանելի են սովորական սակագների էջում։',
      noOfferTitle: 'Այս Welcome առաջարկը նոր հաշիվների համար է (առաջին 72 ժամ)',
      noOfferText: 'Ձեր հաշվում ներկայումս ակտիվ 72-ժամյա Welcome առաջարկ չկա։ Դիտեք մեր դասընթացները կամ անցեք անվճար թեստը։',
      goPricing: 'Տեսնել սակագները',
      goTest: 'Անցնել անվճար թեստ',
      redeemedTitle: 'Ձեր 3-ամսյա Welcome փաթեթն ակտիվացված է։',
      redeemedText: 'Ընտրված դասընթացը, Self-Study գրադարանը (668+ դաս) և 60 րոպե AI ձայնը բացված են 90 օրով։',
      openCourse: 'Բացել {course}',
      openLibrary: 'Բացել Self-Study գրադարանը',
      openAccount: 'Իմ դասընթացները',
      paymentChecking: 'Հաստատում ենք վճարումը բանկի հետ…',
      paymentPending: 'Սպասում ենք բանկի հաստատմանը։ Սովորաբար տևում է մի քանի վայրկյան։',
      paymentFailed: 'Վճարումը չավարտվեց։ Կարող եք փորձել կրկին, քանի դեռ 72 ժամը չի լրացել։',
      checkStatus: 'Ստուգել վճարման կարգավիճակը',
      continuePay: 'Շարունակել վճարումը',
      tryAgain: 'Փորձել կրկին',
      errUnavailable: 'Այս 72-ժամյա Welcome առաջարկն այլևս հասանելի չէ ձեր հաշվի համար։',
      errGeneric: 'Չհաջողվեց բացել վճարումը։ Փորձեք մի փոքր ուշ։',
    },
    pt: {
      badge: 'OFERTA DE BOAS-VINDAS 72H · ECONOMIZE 69%',
      title: 'Pacote Inicial: Qualquer Curso + Biblioteca Self-Study GRÁTIS por 3 Meses',
      subtitle: 'Nas suas primeiras 72 horas, libere qualquer curso completo (A1–B2) + toda a biblioteca Self-Study (668+ aulas, valor 10,900 AMD) GRÁTIS + 60 min de Voz IA.',
      timerLabel: 'Sua oferta de boas-vindas termina em',
      days: 'DIAS', hrs: 'HRS', min: 'MIN', sec: 'SEG',
      regularLabel: 'Valor normal do pacote',
      breakdownFormula: 'Curso ({course}) −35% + Self-Study ({ss}) GRÁTIS',
      saveChipTop: 'ECONOMIZE 69%',
      saveChipSub: '−35% no curso + Self-Study grátis',
      chargedOnce: 'pagamento único · 90 dias de acesso total · sem renovação automática',
      rateNote: 'Taxa oficial ({date}) · Cobrado em AMD · Adicione minutos IA quando quiser',
      highlightsTitle: 'Tudo liberado por 90 dias completos',
      highlights: [
        ['🎓', '1 Curso Completo (A1–B2)', 'Gramática, Fala, Listening, Leitura e Escrita passo a passo no seu nível.'],
        ['🎁', '668+ Aulas Self-Study GRÁTIS', 'Normalmente 10,900 AMD — incluído por 0 AMD. Biblioteca completa + 362 capítulos de livros.'],
        ['🎙️', '60 Min de Voz IA ao Vivo', 'Pratique conversação 24/7. Precisa de mais? Adicione +60 ou +120 min quando quiser na sua conta.'],
        ['⚡', 'Tradutor Instantâneo e Flashcards', 'Selecione qualquer palavra na aula para traduzir na hora e salvar em flashcards em 1 clique.'],
      ],
      pickCourseTitle: '1. Escolha seu curso (A1–B2)',
      recommended: 'Recomendado',
      giftTitle: 'PRESENTE DE BOAS-VINDAS INCLUSO (VALOR 10,900 AMD)',
      giftText: 'Biblioteca completa Self-Study (668+ aulas) + 60 min de Voz IA + tradutor instantâneo e flashcards por 90 dias.',
      courseDesc: {
        a1: 'Base do inglês e primeiras conversas do dia a dia.',
        a2: 'Rotinas, viagens, pessoas e planos claros.',
        b1: 'Fala conectada, histórias e opiniões com confiança.',
        b1plus: 'Fluência, trabalho e expressões naturais.',
        b2: 'Nuances, argumentação e conversas avançadas.',
      },
      compareTitle: 'Por que novos alunos escolhem este pacote de 3 meses',
      tutorColTitle: 'Professor particular',
      tutorPrice: '$20–$40 / hora',
      tutorSub: '$240–$480 em 3 meses (apenas 1 aula/semana)',
      tutorItems: [
        'Horário fixo — difícil remarcar',
        'Só 1 hora por semana, sem prática de fala 24/7',
        'Você ainda precisa montar materiais e flashcards sozinho',
      ],
      evoColTitle: 'Pacote Welcome Evo-English',
      evoSub: 'Por 3 MESES completos · Pagamento único · Economia total de 69%',
      evoItems: [
        'Qualquer 1 curso completo estruturado (A1–B2) por 90 dias',
        '668+ aulas Self-Study liberadas totalmente GRÁTIS',
        '60 min de Voz IA + pacotes extras disponíveis quando quiser',
      ],
      payTitle: '2. Finalize seu pagamento único',
      payMain: 'Pagar com ArCa, Visa ou Mastercard',
      payMir: 'Pagar com MIR',
      openingCheckout: 'Abrindo pagamento seguro do banco…',
      levelGuarantee: 'Nível errado? Trocamos você para um nível vizinho grátis em até 3 dias após o pagamento.',
      trust: [
        ['Pagamento único', ' — sem assinaturas ocultas nem cobranças automáticas.'],
        ['Garantia de 14 dias', ' — reembolso conforme nossa política se não for para você.'],
        ['Pagamento seguro', ' — processado pelo gateway oficial FastBank / VTB.'],
      ],
      support: 'Suporte',
      refund: 'Reembolso e cancelamento',
      loading: 'Verificando sua oferta de boas-vindas…',
      loginBannerNote: 'Cadastro grátis e sem cartão · Teste a Aula 1 e a Voz IA primeiro — seu desconto de 69% fica garantido por 3 dias',
      loginBtnHero: 'Entrar ou criar conta grátis e liberar −69% →',
      loginPanelTitle: 'Pronto para garantir 69% de economia?',
      loginPanelText: 'Entre com Google ou seu e-mail Evo-English em 5 segundos para ver seu cronômetro de 72 horas, escolher seu nível (A1–B2) e ativar o pacote.',
      loginBtn: 'Entrar e liberar oferta Welcome',
      expiredTitle: 'Sua oferta de boas-vindas de 72 horas terminou',
      expiredText: 'A janela promocional inicial foi encerrada. Você ainda pode ver todos os cursos na nossa página normal de preços.',
      noOfferTitle: 'Esta oferta é para novas contas (primeiras 72h)',
      noOfferText: 'Sua conta não possui uma oferta de boas-vindas ativa no momento. Veja nossos planos ou faça o teste de nível gratuito.',
      goPricing: 'Ver preços normais',
      goTest: 'Fazer teste de nível grátis',
      redeemedTitle: 'Seu pacote Welcome de 3 meses está ativo!',
      redeemedText: 'Seu curso escolhido, toda a biblioteca Self-Study (668+ aulas) e 60 minutos de Voz IA estão liberados por 90 dias.',
      openCourse: 'Abrir {course}',
      openLibrary: 'Abrir biblioteca Self-Study',
      openAccount: 'Ir para Meus Cursos',
      paymentChecking: 'Confirmando pagamento com o banco…',
      paymentPending: 'Aguardando confirmação do banco. Normalmente leva alguns segundos.',
      paymentFailed: 'O pagamento não foi concluído. Você pode tentar novamente enquanto houver tempo.',
      checkStatus: 'Verificar status do pagamento',
      continuePay: 'Continuar pagamento',
      tryAgain: 'Tentar novamente',
      errUnavailable: 'Esta oferta de boas-vindas não está mais ativa para sua conta.',
      errGeneric: 'Não foi possível abrir o checkout agora. Tente novamente em instantes.',
    },
    es: {
      badge: 'OFERTA DE BIENVENIDA 72H · AHORRA 69%',
      title: 'Paquete Inicial: Cualquier Curso + Biblioteca Self-Study GRATIS por 3 Meses',
      subtitle: 'Durante tus primeras 72 horas, desbloquea cualquier curso (A1–B2) + toda la biblioteca Self-Study (668+ lecciones, valor 10,900 AMD) GRATIS + 60 min de Voz IA.',
      timerLabel: 'Tu oferta de bienvenida vence en',
      days: 'DÍAS', hrs: 'HRS', min: 'MIN', sec: 'SEG',
      regularLabel: 'Valor habitual del paquete',
      breakdownFormula: 'Curso ({course}) −35% + Self-Study ({ss}) GRATIS',
      saveChipTop: 'AHORRA 69% TOTAL',
      saveChipSub: '−35% curso + Self-Study gratis',
      chargedOnce: 'pago único · 90 días de acceso total · sin renovación automática',
      rateNote: 'Tipo de cambio oficial ({date}) · Cobro en AMD · Añade minutos IA cuando quieras',
      highlightsTitle: 'Todo desbloqueado por 90 días completos',
      highlights: [
        ['🎓', '1 Curso Completo (A1–B2)', 'Gramática, Conversación, Listening, Lectura y Escritura paso a paso en tu nivel.'],
        ['🎁', '668+ Lecciones Self-Study GRATIS', 'Habitualmente 10,900 AMD — incluido por 0 AMD. Biblioteca completa + 362 capítulos de libros.'],
        ['🎙️', '60 Min de Voz IA en Vivo', 'Practica inglés hablado 24/7. ¿Quieres más luego? Añade +60 o +120 min en tu cuenta.'],
        ['⚡', 'Traductor Instantáneo y Flashcards', 'Resalta cualquier palabra en la lección para traducirla al momento y guardarla en 1 clic.'],
      ],
      pickCourseTitle: '1. Elige tu curso (A1–B2)',
      recommended: 'Recomendado',
      giftTitle: 'REGALO DE BIENVENIDA INCLUIDO (VALOR 10,900 AMD)',
      giftText: 'Toda la biblioteca Self-Study (668+ lecciones) + 60 min de Voz IA + traductor instantáneo y flashcards por 90 días.',
      courseDesc: {
        a1: 'Bases cotidianas y primeras conversaciones reales.',
        a2: 'Rutinas, viajes, personas y planes claros.',
        b1: 'Habla conectada, historias y opiniones con seguridad.',
        b1plus: 'Fluidez, trabajo y expresiones naturales.',
        b2: 'Matices, argumentación y conversaciones avanzadas.',
      },
      compareTitle: 'Por qué los nuevos estudiantes eligen este paquete de 3 meses',
      tutorColTitle: 'Profesor particular',
      tutorPrice: '$20–$40 / hora',
      tutorSub: '$240–$480 por 3 meses (solo 1 clase/semana)',
      tutorItems: [
        'Horario fijo — difícil cambiar una clase',
        'Solo 1 hora a la semana, sin práctica oral 24/7',
        'Tienes que buscar materiales y tarjetas por tu cuenta',
      ],
      evoColTitle: 'Paquete Welcome Evo-English',
      evoSub: 'Por 3 MESES completos · Pago único · Ahorro total del 69%',
      evoItems: [
        'Cualquier 1 curso completo estructurado (A1–B2) por 90 días',
        '668+ lecciones Self-Study desbloqueadas totalmente GRATIS',
        '60 min de Voz IA + recargas opcionales en cualquier momento',
      ],
      payTitle: '2. Completa tu pago único',
      payMain: 'Pagar con ArCa, Visa o Mastercard',
      payMir: 'Pagar con MIR',
      openingCheckout: 'Abriendo pasarela bancaria segura…',
      levelGuarantee: '¿Nivel incorrecto? Te cambiamos a un nivel vecino gratis dentro de los 3 días posteriores al pago.',
      trust: [
        ['Pago único', ' — sin suscripciones ocultas ni cobros automáticos.'],
        ['Garantía de 14 días', ' — reembolso según nuestra política si no te encaja.'],
        ['Pago seguro con tarjeta', ' — pasarela oficial FastBank / VTB.'],
      ],
      support: 'Soporte',
      refund: 'Reembolso y cancelación',
      loading: 'Comprobando tu oferta de bienvenida…',
      loginBannerNote: 'Registro gratis y sin tarjeta · Prueba la Lección 1 y Voz IA primero — tu 69% OFF queda reservado por 3 días',
      loginBtnHero: 'Iniciar sesión o crear cuenta y abrir −69% →',
      loginPanelTitle: '¿Listo para aprovechar un 69% de ahorro total?',
      loginPanelText: 'Inicia sesión con Google o tu cuenta Evo-English en 5 segundos para ver tu temporizador de 72 horas, elegir tu nivel (A1–B2) y activar el paquete.',
      loginBtn: 'Iniciar sesión y activar oferta',
      expiredTitle: 'Tu oferta de bienvenida de 72 horas ha terminado',
      expiredText: 'La ventana promocional inicial ha cerrado. Aún puedes ver todos los cursos en nuestra página habitual de precios.',
      noOfferTitle: 'Esta oferta es para cuentas nuevas (primeras 72h)',
      noOfferText: 'Tu cuenta no tiene actualmente una oferta de bienvenida activa. Explora nuestros cursos o haz el test de nivel gratis.',
      goPricing: 'Ver precios habituales',
      goTest: 'Hacer test de nivel gratis',
      redeemedTitle: '¡Tu paquete Welcome de 3 meses está activo!',
      redeemedText: 'Tu curso elegido, toda la biblioteca Self-Study (668+ lecciones) y 60 minutos de Voz IA están desbloqueados por 90 días.',
      openCourse: 'Abrir {course}',
      openLibrary: 'Abrir biblioteca Self-Study',
      openAccount: 'Ir a Mis Cursos',
      paymentChecking: 'Confirmando tu pago con el banco…',
      paymentPending: 'Esperando confirmación bancaria. Normalmente tarda unos segundos.',
      paymentFailed: 'El pago no se completó. Puedes volver a intentarlo mientras siga activa tu oferta.',
      checkStatus: 'Comprobar estado del pago',
      continuePay: 'Continuar pago',
      tryAgain: 'Intentar de nuevo',
      errUnavailable: 'Esta oferta de bienvenida ya no está activa para tu cuenta.',
      errGeneric: 'No pudimos abrir el pago ahora. Inténtalo de nuevo en un momento.',
    },
    tr: {
      badge: 'YENİ ÜYE 72 SAATLİK HOŞ GELDİN TEKLİFİ · %69 TASARRUF',
      title: 'Başlangıç Paketi: İstediğin Kurs + Tüm Self-Study Kütüphanesi 3 Ay HEDİYE',
      subtitle: 'İlk 72 saat içinde seçtiğin tam kursu (A1–B2) + 668+ derslik Self-Study kütüphanesini (10,900 AMD değerinde) ücretsiz al — üstelik 60 dk canlı AI Ses.',
      timerLabel: '72 saatlik Hoş Geldin teklifinin bitmesine kalan süre',
      days: 'GÜN', hrs: 'SAAT', min: 'DK', sec: 'SN',
      regularLabel: 'Paketin normal değeri',
      breakdownFormula: 'Kurs ({course}) %35 indirim + Self-Study ({ss}) HEDİYE',
      saveChipTop: 'TOPLAM %69 TASARRUF',
      saveChipSub: 'Kursta %35 + Self-Study ücretsiz',
      chargedOnce: 'tek seferlik ödeme · 90 gün tam erişim · otomatik yenileme yok',
      rateNote: 'Resmi kur ({date}) · Ödeme AMD üzerinden alınır · İstediğin zaman ekstra AI dk ekle',
      highlightsTitle: '90 tam gün boyunca açılan her şey',
      highlights: [
        ['🎓', '1 Tam Kurs (A1–B2)', 'Seviyene uygun adım adım Gramer, Konuşma, Dinleme, Okuma ve Yazma.'],
        ['🎁', '668+ Self-Study Dersi HEDİYE', 'Normalde 10,900 AMD — sana 0 AMD. Tüm kütüphane + 362 uyarlanmış kitap bölümü.'],
        ['🎙️', '60 Dk Canlı AI Sesli Koç', '7/24 konuşma pratiği yap. Daha fazlası mı lazım? Hesabından +60 veya +120 dk ekle.'],
        ['⚡', 'Anlık Çevirmen ve Kelime Kartları', 'Ders içinde istediğin kelimeyi seç, anında Türkçe çevirisini gör ve tek tıkla karta kaydet.'],
      ],
      pickCourseTitle: '1. Kursunu seç (A1–B2)',
      recommended: 'Önerilen',
      giftTitle: 'HOŞ GELDİN HEDİYESİ DAHİL (10,900 AMD DEĞERİNDE)',
      giftText: 'Tüm Self-Study kütüphanesi (668+ etkileşimli ders) + 60 dk AI Sesli Koç + anlık çevirmen ve kelime kartları 90 gün boyunca.',
      courseDesc: {
        a1: 'Temel İngilizce ve ilk günlük konuşmalar.',
        a2: 'Günlük rutinler, seyahat ve net planlar.',
        b1: 'Akıcı konuşma, hikâyeler ve fikir ifade etme.',
        b1plus: 'İş İngilizcesi, akıcılık ve doğal ifadeler.',
        b2: 'İnce anlamlar, ikna edici konuşma ve ileri anlama.',
      },
      compareTitle: 'Yeni öğrenciler neden bu 3 aylık Hoş Geldin paketini seçiyor?',
      tutorColTitle: 'Özel İngilizce Öğretmeni',
      tutorPrice: '$20–$40 / saat',
      tutorSub: '3 ay için $240–$480 (haftada sadece 1 ders)',
      tutorItems: [
        'Sabit saatler — dersi ertelemek zor',
        'Haftada 1 saat, 7/24 konuşma pratiği yok',
        'Materyal ve kelime kartlarını kendin toplaman gerekir',
      ],
      evoColTitle: 'Evo-English Hoş Geldin Paketi',
      evoSub: '3 TAM ay boyunca · Tek seferlik ödeme · Toplam %69 tasarruf',
      evoItems: [
        'Seçtiğin 1 tam yapılandırılmış kurs (A1–B2) 90 gün',
        '668+ Self-Study dersi tamamen ÜCRETSİZ hediye',
        '60 dk AI Sesli konuşma pratiği + istediğin zaman ek dakika paketleri',
      ],
      payTitle: '2. Tek seferlik ödemeni tamamla',
      payMain: 'ArCa, Visa veya Mastercard ile öde',
      payMir: 'MIR ile öde',
      openingCheckout: 'Güvenli banka ödemesi açılıyor…',
      levelGuarantee: 'Seviye uymadı mı? Ödemeden sonraki 3 gün içinde komşu seviyeye ücretsiz geçiriyoruz.',
      trust: [
        ['Tek seferlik ödeme', ' — gizli abonelik veya otomatik çekim yok.'],
        ['14 gün iade garantisi', ' — memnun kalmazsan iade politikamız kapsamında güvence.'],
        ['Güvenli kart ödemesi', ' — resmi FastBank / VTB altyapısı ile.'],
      ],
      support: 'Destek',
      refund: 'İade ve iptal',
      loading: 'Hoş Geldin teklifin kontrol ediliyor…',
      loginBannerNote: 'Ücretsiz kayıt, kart gerekmez · Önce 1. Dersi ve AI Ses’i dene — %69 indirimin 3 gün boyunca saklı kalır',
      loginBtnHero: 'Giriş yap veya ücretsiz hesap aç ve −%69’u aç →',
      loginPanelTitle: 'Toplam %69 tasarrufunu almaya hazır mısın?',
      loginPanelText: 'Kişisel 72 saatlik sayacını görmek, seviyeni (A1–B2) seçmek ve paketi açmak için Google veya Evo-English hesabınla 5 saniyede giriş yap.',
      loginBtn: 'Giriş yap ve teklifi aç',
      expiredTitle: '72 saatlik Hoş Geldin teklifinin süresi doldu',
      expiredText: 'Yeni üye indirim penceresi kapandı. Tüm kurslarımızı standart fiyatlandırma sayfamızda görebilirsin.',
      noOfferTitle: 'Bu Hoş Geldin teklifi yeni hesaplar içindir (ilk 72 saat)',
      noOfferText: 'Hesabında şu an aktif bir 72 saatlik Hoş Geldin teklifi yok. Kurslarımızı inceleyebilir veya ücretsiz seviye testine girebilirsin.',
      goPricing: 'Standart fiyatları gör',
      goTest: 'Ücretsiz seviye testi',
      redeemedTitle: '3 Aylık Hoş Geldin Paketin aktif!',
      redeemedText: 'Seçtiğin kurs, tüm Self-Study kütüphanesi (668+ ders) ve 60 dakika AI Sesli konuşma 90 gün boyunca açıldı.',
      openCourse: '{course} kursunu aç',
      openLibrary: 'Self-Study kütüphanesini aç',
      openAccount: 'Kurslarıma git',
      paymentChecking: 'Ödemen banka ile doğrulanıyor…',
      paymentPending: 'Banka onayı bekleniyor. Genellikle birkaç saniye sürer.',
      paymentFailed: 'Ödeme tamamlanmadı. Teklifin aktif olduğu sürece tekrar deneyebilirsin.',
      checkStatus: 'Ödeme durumunu kontrol et',
      continuePay: 'Ödemeye devam et',
      tryAgain: 'Tekrar dene',
      errUnavailable: 'Bu 72 saatlik Hoş Geldin teklifi artık hesabın için aktif değil.',
      errGeneric: 'Ödeme sayfası şu an açılamadı. Biraz sonra tekrar dene.',
    },
  };

  const escape = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const readJson = (key, scope = sessionStorage) => { try { return JSON.parse(scope.getItem(key) || 'null'); } catch { return null; } };
  const writeJson = (key, val, scope = sessionStorage) => { try { scope.setItem(key, JSON.stringify(val)); } catch {} };
  const qp = new URLSearchParams(location.search);

  let fxData = FALLBACK_FX;
  let currentCurrency = 'USD';
  let currentLang = 'en';
  let offerState = null;
  let selectedCourse = 'b1';
  let timerInterval = null;
  let clockSkewMs = 0;

  function detectLang(serverLang) {
    const fromUrl = (qp.get('lang') || '').toLowerCase().slice(0, 2);
    if (SUPPORTED_LANGS.includes(fromUrl)) return fromUrl;
    const fromServer = String(serverLang || '').toLowerCase().slice(0, 2);
    if (SUPPORTED_LANGS.includes(fromServer)) return fromServer;
    try {
      const saved = (localStorage.getItem('evo_lesson_language') || '').toLowerCase().slice(0, 2);
      if (SUPPORTED_LANGS.includes(saved)) return saved;
    } catch {}
    const nav = String(navigator.language || '').toLowerCase().slice(0, 2);
    if (SUPPORTED_LANGS.includes(nav)) return nav;
    return 'en';
  }

  async function loadFx() {
    const testCountry = (qp.get('country') || '').trim().toUpperCase();
    const cached = !testCountry ? readJson(FX_CACHE_KEY) : null;
    if (cached && cached.fetchedAt && Date.now() - cached.fetchedAt < FX_CACHE_MS && cached.data?.amdPerUnit) {
      fxData = cached.data;
    } else {
      try {
        const endpoint = testCountry ? `${FX_URL}?country=${encodeURIComponent(testCountry)}` : FX_URL;
        const res = await fetch(endpoint, { method: 'GET', cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json?.amdPerUnit?.USD) {
            fxData = json;
            if (!testCountry) writeJson(FX_CACHE_KEY, { fetchedAt: Date.now(), data: fxData });
          }
        }
      } catch {}
    }

    const urlCur = (qp.get('currency') || '').trim().toUpperCase();
    const savedCur = readJson(FX_PREF_KEY);
    const valid = (c) => c && Object.prototype.hasOwnProperty.call(FORMATTERS, c);
    if (valid(urlCur)) currentCurrency = urlCur;
    else if (valid(savedCur)) currentCurrency = savedCur;
    else if (valid(fxData?.defaultCurrency)) currentCurrency = fxData.defaultCurrency;
    else currentCurrency = 'USD';
  }

  function formatAmd(amd, cur = currentCurrency) {
    const code = Object.prototype.hasOwnProperty.call(FORMATTERS, cur) ? cur : 'USD';
    const rate = fxData?.amdPerUnit?.[code] || FALLBACK_FX.amdPerUnit[code] || 1;
    const val = code === 'AMD' ? amd : amd / rate;
    return FORMATTERS[code](val);
  }

  async function waitClient() {
    for (let i = 0; i < 80; i++) {
      const c = [window.supabaseClient, window.evoSupabase, window.sb, window.supabase]
        .find((x) => x?.auth?.getSession && x?.functions?.invoke && x?.rpc);
      if (c) return c;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error('account_service_unavailable');
  }

  async function invokeFn(client, name, body) {
    const res = await client.functions.invoke(name, { body });
    if (res.error) {
      const details = await res.error.context?.json?.().catch(() => null);
      const err = new Error(details?.error || 'request_failed');
      err.paymentId = details?.payment_id || null;
      throw err;
    }
    return res.data;
  }

  function validateBankUrl(value) {
    try {
      const u = new URL(value);
      return u.protocol === 'https:' &&
        ['epg.arca.am', 'payment.vtb.am', 'gatepaysecure.com'].includes(u.hostname) &&
        !u.username && !u.password && !u.port ? u.href : null;
    } catch { return null; }
  }

  function injectStyles() {
    if (document.getElementById('evo-welcome-offer-style')) return;
    const style = document.createElement('style');
    style.id = 'evo-welcome-offer-style';
    style.textContent = `
      .evwo {
        --evwo-ink: #0f1c3f;
        --evwo-muted: #4b5b7a;
        --evwo-border: #d5e7df;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
        color: var(--evwo-ink);
        max-width: 1020px;
        margin: 28px auto 64px;
        padding: 0 16px;
        box-sizing: border-box;
      }
      .evwo *, .evwo *::before, .evwo *::after { box-sizing: border-box; }
      .evwo-topbar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
        gap: 10px 16px; margin-bottom: 18px;
      }
      .evwo-pills { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .evwo-pill {
        appearance: none; border: 1px solid #cbd9e8; background: #fff; color: #2b3d63;
        border-radius: 999px; padding: 6px 12px; font-size: 12px; font-weight: 700;
        cursor: pointer; transition: all .15s ease;
      }
      .evwo-pill:hover { border-color: #34d399; background: #ecfdf5; }
      .evwo-pill.is-active { background: #047857; color: #fff; border-color: #047857; }
      .evwo-card {
        background: #fff; border: 1px solid var(--evwo-border); border-radius: 22px;
        box-shadow: 0 18px 46px rgba(15, 28, 63, 0.08); overflow: hidden;
      }
      .evwo-hero {
        background: radial-gradient(circle at 85% 15%, rgba(52, 211, 153, 0.34), transparent 46%),
                    linear-gradient(135deg, #0b1936 0%, #065f46 100%);
        color: #fff; padding: 36px 32px 32px; text-align: center;
      }
      .evwo-badge {
        display: inline-flex; align-items: center; gap: 8px;
        background: rgba(255,255,255,0.16); border: 1px solid rgba(167,243,208,0.5);
        color: #a7f3d0; padding: 7px 15px; border-radius: 999px;
        font-size: 12px; font-weight: 800; letter-spacing: 0.04em; margin-bottom: 14px;
      }
      .evwo-hero h1 {
        margin: 0 auto 12px; max-width: 780px; font-size: clamp(26px, 3.6vw, 38px);
        line-height: 1.15; font-weight: 800; color: #fff;
      }
      .evwo-hero p {
        margin: 0 auto 22px; max-width: 700px; font-size: 16px; line-height: 1.6;
        color: #d1fae5;
      }
      .evwo-hero-cta { display: inline-flex; flex-direction: column; align-items: center; gap: 10px; }
      .evwo-hero-note { font-size: 12.5px; font-weight: 600; color: #a7f3d0; }
      .evwo-btn-gold {
        background: linear-gradient(135deg, #facc15 0%, #f59e0b 100%);
        color: #0f172a; box-shadow: 0 12px 28px rgba(245, 158, 11, 0.36);
        padding: 16px 28px; font-size: 17px; border-radius: 14px;
      }
      .evwo-btn-gold:hover { filter: brightness(1.04); transform: translateY(-1px); }
      .evwo-timer-wrap {
        display: inline-flex; flex-direction: column; align-items: center; gap: 10px;
        background: rgba(15, 23, 42, 0.4); border: 1px solid rgba(167,243,208,0.28);
        border-radius: 16px; padding: 14px 22px;
      }
      .evwo-timer-label { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #a7f3d0; }
      .evwo-timer-grid { display: flex; align-items: center; gap: 8px; }
      .evwo-timer-box {
        min-width: 66px; background: #0f172a; border: 1px solid rgba(110,231,183,0.4);
        border-radius: 12px; padding: 8px 10px; text-align: center;
      }
      .evwo-timer-num { display: block; font-size: 26px; font-weight: 800; line-height: 1.05; color: #fff; font-variant-numeric: tabular-nums; }
      .evwo-timer-unit { display: block; font-size: 10px; font-weight: 700; color: #6ee7b7; margin-top: 3px; letter-spacing: 0.06em; }
      .evwo-timer-sep { font-size: 22px; font-weight: 800; color: #6ee7b7; }
      .evwo-body { padding: 30px 32px 34px; display: grid; gap: 26px; }
      .evwo-price-strip {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 18px;
        background: linear-gradient(180deg, #f2fdf7 0%, #ecfdf5 100%);
        border: 1.5px solid #a7f3d0; border-radius: 18px; padding: 22px 24px;
      }
      .evwo-price-old { font-size: 14px; color: #64748b; margin-bottom: 4px; }
      .evwo-price-old s { color: #dc2626; font-weight: 800; font-size: 17px; }
      .evwo-price-formula {
        display: inline-block; margin-bottom: 8px; padding: 4px 10px; border-radius: 8px;
        background: #d1fae5; color: #065f46; font-size: 12.5px; font-weight: 700;
      }
      .evwo-price-main { font-size: clamp(32px, 4.5vw, 44px); font-weight: 900; color: #047857; line-height: 1.08; }
      .evwo-price-sub { font-size: 14px; color: #1e293b; font-weight: 600; margin-top: 6px; }
      .evwo-price-rate { font-size: 12px; color: #64748b; margin-top: 4px; }
      .evwo-save-chip {
        background: linear-gradient(135deg, #059669 0%, #047857 100%);
        color: #fff; border-radius: 16px; padding: 14px 20px; text-align: center;
        box-shadow: 0 10px 24px rgba(5, 150, 105, 0.24);
      }
      .evwo-save-chip-top { font-size: 18px; font-weight: 900; letter-spacing: 0.02em; }
      .evwo-save-chip-sub { font-size: 12.5px; font-weight: 700; color: #d1fae5; margin-top: 3px; }
      .evwo-section-title { margin: 0 0 12px; font-size: 19px; font-weight: 800; color: var(--evwo-ink); }
      .evwo-highlights { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
      .evwo-hl-card {
        display: flex; gap: 14px; align-items: flex-start;
        background: #f8fbff; border: 1px solid #dce7fb; border-radius: 16px; padding: 16px 18px;
      }
      .evwo-hl-ico {
        flex: 0 0 auto; width: 42px; height: 42px; border-radius: 12px;
        background: linear-gradient(135deg, #d1fae5 0%, #ecfdf5 100%); border: 1px solid #a7f3d0;
        display: flex; align-items: center; justify-content: center; font-size: 20px;
      }
      .evwo-hl-title { font-size: 15px; font-weight: 800; color: var(--evwo-ink); margin: 0 0 4px; }
      .evwo-hl-desc { font-size: 13.5px; line-height: 1.5; color: var(--evwo-muted); margin: 0; }
      .evwo-courses { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
      .evwo-course-btn {
        appearance: none; text-align: left; background: #f8fbff; border: 2px solid #dbe7fa;
        border-radius: 14px; padding: 14px 13px 13px; cursor: pointer; position: relative;
        transition: all .15s ease; display: flex; flex-direction: column; gap: 6px;
      }
      .evwo-course-btn:hover { border-color: #34d399; background: #ecfdf5; }
      .evwo-course-btn.is-selected {
        border-color: #059669; background: #ecfdf5;
        box-shadow: 0 0 0 4px rgba(5, 150, 105, 0.16);
      }
      .evwo-course-rec {
        align-self: flex-start;
        font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em;
        background: #d1fae5; color: #065f46; padding: 3px 8px; border-radius: 999px;
      }
      .evwo-course-name { font-size: 14.5px; font-weight: 800; color: var(--evwo-ink); line-height: 1.25; }
      .evwo-course-desc { font-size: 12.5px; line-height: 1.45; color: var(--evwo-muted); }
      .evwo-gift {
        display: flex; align-items: flex-start; gap: 14px;
        background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 16px; padding: 16px 18px;
      }
      .evwo-gift-ico {
        flex: 0 0 auto; width: 38px; height: 38px; border-radius: 12px;
        background: #059669; color: #fff; display: flex; align-items: center; justify-content: center;
        font-size: 18px; font-weight: 800;
      }
      .evwo-gift-title { font-size: 12px; font-weight: 800; letter-spacing: 0.05em; color: #065f46; margin-bottom: 4px; }
      .evwo-gift-text { font-size: 14px; line-height: 1.5; color: #064e3b; }
      .evwo-compare { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
      .evwo-cmp-col {
        border-radius: 16px; padding: 20px; border: 1px solid #dce6f9; background: #f8fafc;
      }
      .evwo-cmp-col.is-evo {
        background: linear-gradient(180deg, #ecfdf5 0%, #f8fbff 100%);
        border: 2px solid #059669;
      }
      .evwo-cmp-title { font-size: 16px; font-weight: 800; margin: 0 0 6px; }
      .evwo-cmp-price { font-size: 24px; font-weight: 900; color: #475569; margin-bottom: 4px; }
      .evwo-cmp-col.is-evo .evwo-cmp-price { color: #047857; }
      .evwo-cmp-sub { font-size: 13px; color: var(--evwo-muted); margin-bottom: 12px; }
      .evwo-cmp-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; font-size: 13.5px; line-height: 1.45; }
      .evwo-cmp-list li { display: flex; gap: 8px; align-items: flex-start; }
      .evwo-pay-panel {
        background: #f8fbff; border: 1px solid #d5e4fb; border-radius: 18px; padding: 24px;
      }
      .evwo-pay-panel.is-login {
        background: linear-gradient(135deg, #ecfdf5 0%, #eff6ff 100%);
        border: 2px solid #6ee7b7; text-align: center;
      }
      .evwo-pay-panel.is-login p {
        margin: 0 auto 18px; max-width: 600px; font-size: 15px; line-height: 1.6; color: var(--evwo-muted);
      }
      .evwo-pay-panel.is-login .evwo-trust-grid { text-align: left; max-width: 620px; margin: 18px auto 14px; }
      .evwo-pay-panel.is-login .evwo-brands { justify-content: center; }
      .evwo-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 14px; }
      .evwo-btn {
        appearance: none; border: none; border-radius: 12px; padding: 15px 22px;
        font-size: 16px; font-weight: 800; cursor: pointer; text-decoration: none;
        display: inline-flex; align-items: center; justify-content: center; gap: 8px;
        transition: transform .12s ease, background .15s ease, filter .15s ease;
      }
      .evwo-btn:disabled { opacity: 0.6; cursor: wait; }
      .evwo-btn-primary {
        background: #059669; color: #fff; box-shadow: 0 10px 24px rgba(5, 150, 105, 0.26);
        flex: 1 1 260px;
      }
      .evwo-btn-primary:hover:not(:disabled) { background: #047857; transform: translateY(-1px); }
      .evwo-btn-secondary {
        background: #fff; color: #0f1c3f; border: 1px solid #cbd5e1; flex: 1 1 180px;
      }
      .evwo-btn-secondary:hover:not(:disabled) { background: #f1f5f9; }
      .evwo-guarantee {
        display: flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 600;
        color: #065f46; background: #ecfdf5; border: 1px solid #a7f3d0;
        border-radius: 12px; padding: 10px 14px; margin-bottom: 14px;
      }
      .evwo-trust-grid { display: grid; gap: 8px; margin-bottom: 14px; }
      .evwo-trust-item { display: flex; gap: 8px; align-items: flex-start; font-size: 13.5px; color: #334155; }
      .evwo-trust-ico { color: #059669; font-weight: 900; }
      .evwo-brands { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .evwo-brand-chip {
        display: inline-flex; align-items: center; gap: 5px; background: #fff;
        border: 1px solid #dbe4f3; border-radius: 8px; padding: 5px 10px;
        font-size: 12px; font-weight: 700; color: #1e293b;
      }
      .evwo-brand-chip svg { height: 15px; width: auto; display: block; }
      .evwo-status { margin: 10px 0 0; font-size: 14px; font-weight: 600; color: #b91c1c; }
      .evwo-status.is-info { color: #047857; }
      .evwo-foot { text-align: center; font-size: 13px; color: #64748b; }
      .evwo-foot a { color: #047857; text-decoration: underline; }
      .evwo-state-card {
        background: #fff; border: 1px solid var(--evwo-border); border-radius: 22px;
        box-shadow: 0 16px 40px rgba(15, 28, 63, 0.08); padding: 40px 28px; text-align: center;
      }
      .evwo-state-card h1 { margin: 0 0 12px; font-size: clamp(24px, 3.2vw, 32px); font-weight: 800; }
      .evwo-state-card p { margin: 0 auto 22px; max-width: 560px; font-size: 16px; line-height: 1.6; color: var(--evwo-muted); }
      .evwo-state-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
      @media (max-width: 880px) { .evwo-courses { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      @media (max-width: 720px) {
        .evwo-hero { padding: 26px 18px 24px; }
        .evwo-body { padding: 20px 18px 26px; }
        .evwo-highlights, .evwo-compare { grid-template-columns: 1fr; }
        .evwo-timer-box { min-width: 56px; padding: 7px 8px; }
        .evwo-timer-num { font-size: 22px; }
      }
      @media (max-width: 480px) { .evwo-courses { grid-template-columns: 1fr; } }
    `;
    document.head.appendChild(style);
  }

  const root = document.createElement('section');
  root.className = 'evwo';
  root.setAttribute('aria-label', 'Evo-English Welcome Offer');
  script.before(root);

  function t() { return I18N[currentLang] || I18N.en; }

  function renderTopBar(showCurrencies = true) {
    const langPills = SUPPORTED_LANGS.map((code) =>
      `<button type="button" class="evwo-pill ${code === currentLang ? 'is-active' : ''}" data-evwo-lang="${code}">${LANG_LABELS[code]}</button>`
    ).join('');
    const curPills = showCurrencies ? CURRENCY_ORDER.map((cur) =>
      `<button type="button" class="evwo-pill ${cur === currentCurrency ? 'is-active' : ''}" data-evwo-cur="${cur}">${cur}</button>`
    ).join('') : '';
    return `<div class="evwo-topbar">
      <div class="evwo-pills" aria-label="Language">${langPills}</div>
      ${showCurrencies ? `<div class="evwo-pills" aria-label="Currency">${curPills}</div>` : ''}
    </div>`;
  }

  function renderBrands() {
    return `<div class="evwo-brands" aria-label="Accepted payment cards">
      <span class="evwo-brand-chip"><svg viewBox="0 0 60 20" aria-hidden="true"><text x="0" y="16" fill="#1434CB" font-family="system-ui,Arial,sans-serif" font-weight="900" font-style="italic" font-size="18">VISA</text></svg></span>
      <span class="evwo-brand-chip"><svg viewBox="0 0 32 20" aria-hidden="true"><circle cx="11" cy="10" r="8" fill="#EB001B"/><circle cx="21" cy="10" r="8" fill="#F79E1B" fill-opacity=".92"/></svg>Mastercard</span>
      <span class="evwo-brand-chip"><svg viewBox="0 0 54 20" aria-hidden="true"><text x="0" y="16" fill="#0F57AB" font-family="system-ui,Arial,sans-serif" font-weight="900" font-style="italic" font-size="17">ArCa</text></svg></span>
      <span class="evwo-brand-chip"><svg viewBox="0 0 44 20" aria-hidden="true"><text x="0" y="16" fill="#0F754E" font-family="system-ui,Arial,sans-serif" font-weight="900" font-size="17">MIR</text></svg></span>
    </div>`;
  }

  function renderPriceStripHtml(offerAmd) {
    const L = t();
    const offerFormatted = formatAmd(offerAmd);
    const perMonthFormatted = formatAmd(offerAmd / 3);
    const regularFormatted = formatAmd(REGULAR_BUNDLE_AMD);
    const courseFormatted = formatAmd(REGULAR_COURSE_AMD);
    const ssFormatted = formatAmd(REGULAR_SELFSTUDY_AMD);
    const formulaLine = L.breakdownFormula.replace('{course}', courseFormatted).replace('{ss}', ssFormatted);
    const rateLine = L.rateNote.replace('{date}', fxData?.rateDate || FALLBACK_FX.rateDate);
    const moUnit = ({ ru: '/ мес', hy: '/ ամիս', pt: '/ mês', es: '/ mes', tr: '/ ay' })[currentLang] || '/ mo';

    return `<div class="evwo-price-strip">
      <div>
        <div class="evwo-price-old">${escape(L.regularLabel)}: <s>${escape(regularFormatted)}</s></div>
        <div class="evwo-price-formula">${escape(formulaLine)}</div>
        <div class="evwo-price-main">${escape(offerFormatted)} <span style="font-size:0.46em;font-weight:800;color:#065f46;vertical-align:middle;">(${escape(perMonthFormatted)} ${escape(moUnit)})</span></div>
        <div class="evwo-price-sub"><strong>${offerAmd.toLocaleString('en-US')} AMD</strong> · ${escape(L.chargedOnce)}</div>
        <div class="evwo-price-rate">${escape(rateLine)}</div>
      </div>
      <div class="evwo-save-chip">
        <div class="evwo-save-chip-top">${escape(L.saveChipTop)}</div>
        <div class="evwo-save-chip-sub">${escape(L.saveChipSub)}</div>
      </div>
    </div>`;
  }

  function renderCompareHtml(offerAmd) {
    const L = t();
    const offerFormatted = formatAmd(offerAmd);
    return `<div>
      <h2 class="evwo-section-title">${escape(L.compareTitle)}</h2>
      <div class="evwo-compare">
        <div class="evwo-cmp-col">
          <h3 class="evwo-cmp-title">${escape(L.tutorColTitle)}</h3>
          <div class="evwo-cmp-price">${escape(L.tutorPrice)}</div>
          <div class="evwo-cmp-sub">${escape(L.tutorSub)}</div>
          <ul class="evwo-cmp-list">
            ${L.tutorItems.map((it) => `<li><span>✕</span><span>${escape(it)}</span></li>`).join('')}
          </ul>
        </div>
        <div class="evwo-cmp-col is-evo">
          <h3 class="evwo-cmp-title">${escape(L.evoColTitle)}</h3>
          <div class="evwo-cmp-price">${escape(offerFormatted)}</div>
          <div class="evwo-cmp-sub">${escape(L.evoSub)}</div>
          <ul class="evwo-cmp-list">
            ${L.evoItems.map((it) => `<li><span style="color:#059669;font-weight:900;">✓</span><span>${escape(it)}</span></li>`).join('')}
          </ul>
        </div>
      </div>
    </div>`;
  }

  function renderTrustItemsHtml() {
    const L = t();
    return L.trust.map((row, idx) =>
      `<div class="evwo-trust-item"><span class="evwo-trust-ico">${idx === 2 ? '🔒' : '✓'}</span><span><strong>${escape(row[0])}</strong>${escape(row[1])}</span></div>`
    ).join('');
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function startTimer(expiresAtIso) {
    stopTimer();
    const expMs = Date.parse(expiresAtIso || '');
    if (!Number.isFinite(expMs)) return;

    const tick = () => {
      const remaining = expMs - (Date.now() + clockSkewMs);
      if (remaining <= 0) {
        stopTimer();
        if (offerState) {
          offerState.active = false;
          offerState.expired = true;
          render();
        }
        return;
      }
      const totalSec = Math.floor(remaining / 1000);
      const d = Math.floor(totalSec / 86400);
      const h = Math.floor((totalSec % 86400) / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      const setVal = (sel, val) => {
        const el = root.querySelector(sel);
        if (el) el.textContent = String(val).padStart(2, '0');
      };
      setVal('[data-evwo-d]', d);
      setVal('[data-evwo-h]', h);
      setVal('[data-evwo-m]', m);
      setVal('[data-evwo-s]', s);
    };
    tick();
    timerInterval = setInterval(tick, 1000);
  }

  function renderStateCard(title, text, buttonsHtml) {
    stopTimer();
    root.innerHTML = `${renderTopBar(false)}
      <div class="evwo-state-card">
        <h1>${escape(title)}</h1>
        <p>${escape(text)}</p>
        <div class="evwo-state-actions">${buttonsHtml}</div>
      </div>`;
  }

  function renderLoggedOutSalesPage() {
    stopTimer();
    const L = t();
    const loginUrl = `/login?tab=signup&next=${encodeURIComponent(location.pathname + location.search)}`;
    const hlCards = L.highlights.map((h) =>
      `<div class="evwo-hl-card">
        <div class="evwo-hl-ico">${h[0]}</div>
        <div><h3 class="evwo-hl-title">${escape(h[1])}</h3><p class="evwo-hl-desc">${escape(h[2])}</p></div>
      </div>`
    ).join('');

    root.innerHTML = `${renderTopBar(true)}
      <div class="evwo-card">
        <div class="evwo-hero">
          <div class="evwo-badge">🎁 ${escape(L.badge)}</div>
          <h1>${escape(L.title)}</h1>
          <p>${escape(L.subtitle)}</p>
          <div class="evwo-hero-cta">
            <a class="evwo-btn evwo-btn-gold" href="${escape(loginUrl)}">${escape(L.loginBtnHero)}</a>
            <span class="evwo-hero-note">${escape(L.loginBannerNote)}</span>
          </div>
        </div>

        <div class="evwo-body">
          ${renderPriceStripHtml(DEFAULT_OFFER_AMD)}

          <div>
            <h2 class="evwo-section-title">${escape(L.highlightsTitle)}</h2>
            <div class="evwo-highlights">${hlCards}</div>
          </div>

          ${renderCompareHtml(DEFAULT_OFFER_AMD)}

          <div class="evwo-pay-panel is-login">
            <h2 class="evwo-section-title">${escape(L.loginPanelTitle)}</h2>
            <p>${escape(L.loginPanelText)}</p>
            <div style="margin-bottom:14px;">
              <a class="evwo-btn evwo-btn-primary" style="min-width:280px;" href="${escape(loginUrl)}">${escape(L.loginBtn)}</a>
            </div>
            <div class="evwo-guarantee" style="justify-content:center;"><span>🔄</span><span>${escape(L.levelGuarantee)}</span></div>
            <div class="evwo-trust-grid">${renderTrustItemsHtml()}</div>
            ${renderBrands()}
          </div>

          <div class="evwo-foot">
            <a href="/contact-and-merchant-information">${escape(L.support)}</a> ·
            <a href="/refund-cancellation-and-service-delivery">${escape(L.refund)}</a>
          </div>
        </div>
      </div>`;
  }

  function renderActiveOffer(statusMessage = '', isInfo = false) {
    const L = t();
    const offerAmd = Number(offerState?.price_amd) || DEFAULT_OFFER_AMD;
    const recKey = COURSE_BY_KEY[offerState?.recommended_product] ? offerState.recommended_product : null;

    const courseCards = COURSES.map((c) => {
      const sel = c.key === selectedCourse;
      const recBadge = recKey === c.key ? `<span class="evwo-course-rec">${escape(L.recommended)}</span>` : '';
      return `<button type="button" class="evwo-course-btn ${sel ? 'is-selected' : ''}" data-evwo-course="${c.key}" aria-pressed="${sel ? 'true' : 'false'}">
        ${recBadge}
        <span class="evwo-course-name">${escape(c.name)}</span>
        <span class="evwo-course-desc">${escape(L.courseDesc[c.key] || '')}</span>
      </button>`;
    }).join('');

    root.innerHTML = `${renderTopBar(true)}
      <div class="evwo-card">
        <div class="evwo-hero">
          <div class="evwo-badge">🎁 ${escape(L.badge)}</div>
          <h1>${escape(L.title)}</h1>
          <p>${escape(L.subtitle)}</p>
          <div class="evwo-timer-wrap" aria-live="off">
            <div class="evwo-timer-label">${escape(L.timerLabel)}</div>
            <div class="evwo-timer-grid">
              <div class="evwo-timer-box"><span class="evwo-timer-num" data-evwo-d>--</span><span class="evwo-timer-unit">${escape(L.days)}</span></div>
              <span class="evwo-timer-sep">:</span>
              <div class="evwo-timer-box"><span class="evwo-timer-num" data-evwo-h>--</span><span class="evwo-timer-unit">${escape(L.hrs)}</span></div>
              <span class="evwo-timer-sep">:</span>
              <div class="evwo-timer-box"><span class="evwo-timer-num" data-evwo-m>--</span><span class="evwo-timer-unit">${escape(L.min)}</span></div>
              <span class="evwo-timer-sep">:</span>
              <div class="evwo-timer-box"><span class="evwo-timer-num" data-evwo-s>--</span><span class="evwo-timer-unit">${escape(L.sec)}</span></div>
            </div>
          </div>
        </div>

        <div class="evwo-body">
          ${renderPriceStripHtml(offerAmd)}

          <div>
            <h2 class="evwo-section-title">${escape(L.pickCourseTitle)}</h2>
            <div class="evwo-courses">${courseCards}</div>
          </div>

          <div class="evwo-gift">
            <div class="evwo-gift-ico">🎁</div>
            <div>
              <div class="evwo-gift-title">${escape(L.giftTitle)}</div>
              <div class="evwo-gift-text">${escape(L.giftText)}</div>
            </div>
          </div>

          ${renderCompareHtml(offerAmd)}

          <div class="evwo-pay-panel">
            <h2 class="evwo-section-title">${escape(L.payTitle)} — <span style="color:#047857;">${escape(COURSE_BY_KEY[selectedCourse]?.name || 'B1 Intermediate')}</span></h2>
            <div class="evwo-actions">
              <button type="button" class="evwo-btn evwo-btn-primary" data-evwo-pay="fastbank">${escape(L.payMain)}</button>
              <button type="button" class="evwo-btn evwo-btn-secondary" data-evwo-pay="vtb">${escape(L.payMir)}</button>
            </div>
            <div class="evwo-guarantee"><span>🔄</span><span>${escape(L.levelGuarantee)}</span></div>
            <div class="evwo-trust-grid">${renderTrustItemsHtml()}</div>
            ${renderBrands()}
            ${statusMessage ? `<p class="evwo-status ${isInfo ? 'is-info' : ''}" role="status">${escape(statusMessage)}</p>` : ''}
          </div>

          <div class="evwo-foot">
            <a href="/contact-and-merchant-information">${escape(L.support)}</a> ·
            <a href="/refund-cancellation-and-service-delivery">${escape(L.refund)}</a>
          </div>
        </div>
      </div>`;

    startTimer(offerState.expires_at);
  }

  function render() {
    const L = t();
    if (!offerState) {
      renderStateCard(L.loading, '', '');
      return;
    }
    if (!offerState.signed_in) {
      renderLoggedOutSalesPage();
      return;
    }
    if (offerState.redeemed) {
      const course = COURSE_BY_KEY[offerState.chosen_product] || COURSE_BY_KEY.b1;
      renderStateCard(
        L.redeemedTitle,
        L.redeemedText,
        `<a class="evwo-btn evwo-btn-primary" href="${escape(course.path)}">${escape(L.openCourse.replace('{course}', course.name))}</a>
         <a class="evwo-btn evwo-btn-secondary" href="/self-study-access">${escape(L.openLibrary)}</a>
         <a class="evwo-btn evwo-btn-secondary" href="/courses-account">${escape(L.openAccount)}</a>`
      );
      return;
    }
    if (offerState.active) {
      renderActiveOffer();
      return;
    }
    if (offerState.expired) {
      renderStateCard(
        L.expiredTitle,
        L.expiredText,
        `<a class="evwo-btn evwo-btn-primary" href="/pricing">${escape(L.goPricing)}</a>
         <a class="evwo-btn evwo-btn-secondary" href="/find-your-level">${escape(L.goTest)}</a>`
      );
      return;
    }
    renderStateCard(
      L.noOfferTitle,
      L.noOfferText,
      `<a class="evwo-btn evwo-btn-primary" href="/pricing">${escape(L.goPricing)}</a>
       <a class="evwo-btn evwo-btn-secondary" href="/find-your-level">${escape(L.goTest)}</a>`
    );
  }

  let sbClient = null;

  async function verifyPayment(paymentId) {
    const L = t();
    renderStateCard(L.paymentChecking, '', '');
    try {
      const result = await invokeFn(sbClient, 'evo-one-time-payment-status', { payment_id: paymentId });
      if (result?.paid && result?.processed) {
        const saved = readJson(PAY_CACHE_KEY);
        sessionStorage.removeItem(PAY_CACHE_KEY);
        const refreshed = await sbClient.rpc('evo_welcome_offer_status');
        if (!refreshed.error && refreshed.data) {
          offerState = refreshed.data;
        }
        const prodKey = offerState?.chosen_product || saved?.product || selectedCourse;
        offerState = { ...(offerState || {}), signed_in: true, redeemed: true, chosen_product: prodKey };
        history.replaceState({}, document.title, location.pathname);
        render();
        return;
      }
      const resumeUrl = result?.can_resume && result?.checkout_url ? validateBankUrl(result.checkout_url) : null;
      if (result?.status === 'failed') {
        sessionStorage.removeItem(PAY_CACHE_KEY);
        renderStateCard(
          L.paymentFailed,
          '',
          `<a class="evwo-btn evwo-btn-primary" href="/welcome-offer">${escape(L.tryAgain)}</a>`
        );
        return;
      }
      renderStateCard(
        L.paymentPending,
        '',
        `${resumeUrl ? `<a class="evwo-btn evwo-btn-primary" href="${escape(resumeUrl)}">${escape(L.continuePay)}</a>` : ''}
         <button type="button" class="evwo-btn evwo-btn-secondary" data-evwo-verify="${escape(paymentId)}">${escape(L.checkStatus)}</button>`
      );
    } catch {
      renderStateCard(
        L.paymentPending,
        '',
        `<button type="button" class="evwo-btn evwo-btn-secondary" data-evwo-verify="${escape(paymentId)}">${escape(L.checkStatus)}</button>`
      );
    }
  }

  async function startCheckout(provider) {
    const L = t();
    const btns = [...root.querySelectorAll('[data-evwo-pay]')];
    btns.forEach((b) => { b.disabled = true; });
    renderActiveOffer(L.openingCheckout, true);
    root.querySelectorAll('[data-evwo-pay]').forEach((b) => { b.disabled = true; });

    try {
      await invokeFn(sbClient, 'evo-course-launch', {
        product: selectedCourse,
        action: 'onboard',
        language: currentLang,
      }).catch(() => null);

      const data = await invokeFn(sbClient, 'evo-create-one-time-checkout', {
        provider,
        plan_key: 'evo_launch_' + selectedCourse,
        welcome_offer: true,
      });

      const safeUrl = data?.checkout_url ? validateBankUrl(data.checkout_url) : null;
      if (!data?.payment_id || !safeUrl) throw new Error('checkout_unavailable');
      writeJson(PAY_CACHE_KEY, { id: data.payment_id, product: selectedCourse });
      location.assign(safeUrl);
    } catch (err) {
      if (err?.paymentId) {
        writeJson(PAY_CACHE_KEY, { id: err.paymentId, product: selectedCourse });
        await verifyPayment(err.paymentId);
        return;
      }
      const msg = err?.message === 'welcome_offer_unavailable' ? L.errUnavailable : L.errGeneric;
      renderActiveOffer(msg, false);
    }
  }

  root.addEventListener('click', (ev) => {
    const langBtn = ev.target.closest?.('[data-evwo-lang]');
    if (langBtn) {
      const next = langBtn.getAttribute('data-evwo-lang');
      if (SUPPORTED_LANGS.includes(next)) {
        currentLang = next;
        try { localStorage.setItem('evo_lesson_language', next); } catch {}
        render();
      }
      return;
    }

    const curBtn = ev.target.closest?.('[data-evwo-cur]');
    if (curBtn) {
      const next = curBtn.getAttribute('data-evwo-cur');
      if (Object.prototype.hasOwnProperty.call(FORMATTERS, next)) {
        currentCurrency = next;
        writeJson(FX_PREF_KEY, next);
        render();
      }
      return;
    }

    const courseBtn = ev.target.closest?.('[data-evwo-course]');
    if (courseBtn) {
      const next = courseBtn.getAttribute('data-evwo-course');
      if (COURSE_BY_KEY[next]) {
        selectedCourse = next;
        renderActiveOffer();
      }
      return;
    }

    const payBtn = ev.target.closest?.('[data-evwo-pay]');
    if (payBtn && !payBtn.disabled) {
      void startCheckout(payBtn.getAttribute('data-evwo-pay'));
      return;
    }

    const verifyBtn = ev.target.closest?.('[data-evwo-verify]');
    if (verifyBtn) {
      void verifyPayment(verifyBtn.getAttribute('data-evwo-verify'));
    }
  });

  async function init() {
    injectStyles();
    currentLang = detectLang(null);
    render();

    await loadFx();
    sbClient = await waitClient();

    const { data, error } = await sbClient.rpc('evo_welcome_offer_status');
    if (error) throw error;
    offerState = data || { signed_in: false, has_offer: false, active: false };

    if (offerState.server_now) {
      const srvMs = Date.parse(offerState.server_now);
      if (Number.isFinite(srvMs)) clockSkewMs = srvMs - Date.now();
    }

    currentLang = detectLang(offerState.lang);
    const urlProduct = (qp.get('product') || qp.get('evo_product') || '').toLowerCase();
    if (COURSE_BY_KEY[urlProduct]) {
      selectedCourse = urlProduct;
    } else if (COURSE_BY_KEY[offerState.recommended_product]) {
      selectedCourse = offerState.recommended_product;
    } else if (COURSE_BY_KEY[offerState.chosen_product]) {
      selectedCourse = offerState.chosen_product;
    }

    const returnPaymentId = qp.get('payment_id');
    if (returnPaymentId && offerState.signed_in) {
      await verifyPayment(returnPaymentId);
      return;
    }

    render();
  }

  init().catch(() => {
    renderLoggedOutSalesPage();
  });
})();
