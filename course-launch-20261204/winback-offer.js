(() => {
  'use strict';

  const script = document.currentScript;
  if (!script) return;

  const FX_URL = 'https://mwcvjqelccqgmvvydixi.supabase.co/functions/v1/evo-fx-rates';
  const FX_CACHE_KEY = 'evo_fx_rates_cache_v1';
  const FX_PREF_KEY = 'evo_fx_currency_pref_v1';
  const PAY_CACHE_KEY = 'evo.winback.checkout.v1';
  const FX_CACHE_MS = 30 * 60 * 1000;
  const REGULAR_BUNDLE_AMD = 20900;
  const DEFAULT_OFFER_AMD = 5000;

  const FALLBACK_FX = {
    ok: true,
    country: 'US',
    defaultCurrency: 'USD',
    amdPerUnit: { AMD: 1, USD: 360, EUR: 390, BRL: 62, TRY: 7.0, MXN: 18.1, RUB: 4.3, GBP: 465 },
    rateDate: '2026-12-12',
    source: 'Official FX',
  };

  const CURRENCY_ORDER = ['USD', 'AMD', 'EUR', 'BRL', 'TRY', 'MXN', 'RUB', 'GBP'];
  const FORMATTERS = {
    AMD: (v) => `${Math.round(v).toLocaleString('en-US')} AMD`,
    USD: (v) => `≈ $${Math.round(v).toLocaleString('en-US')} USD`,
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
      badge: 'PERSONAL 50% OFFER · 72 HOURS ONLY',
      title: '1 Full Course + Entire Self-Study Library for 3 Months',
      subtitle: 'Pick any English course (A1–B2) and get our full 668+ Self-Study library included free — plus 60 minutes of live AI Voice practice.',
      timerLabel: 'Your personal offer expires in',
      days: 'DAYS', hrs: 'HRS', min: 'MIN', sec: 'SEC',
      regularLabel: 'Regular bundle price',
      yourPriceLabel: 'Your personal one-time price',
      chargedOnce: 'charged once · 90 days of full access · No auto-renewal',
      rateNote: 'Official rate ({date}) · Charged in AMD',
      pickCourseTitle: '1. Choose your course (A1–B2)',
      recommended: 'Recommended',
      giftTitle: 'INCLUDED FREE WITH YOUR COURSE',
      giftText: 'Full Self-Study Library (668+ interactive Grammar, Vocabulary, Listening, Reading & Books lessons) + 60 min AI Voice Coach + instant translator & flashcards for 90 days.',
      courseDesc: {
        a1: 'Everyday basics, introductions & first conversations.',
        a2: 'Daily routines, travel, people & clear plans.',
        b1: 'Connected speech, stories & confident opinions.',
        b1plus: 'Fluency, work discussions & natural phrasing.',
        b2: 'Nuance, persuasive speaking & advanced comprehension.',
      },
      compareTitle: 'Why learners choose this 3-month bundle',
      tutorColTitle: 'Private English Tutor',
      tutorPrice: '$20–$40 / hour',
      tutorSub: '$240–$480 for 3 months (just 1 lesson/week)',
      tutorItems: [
        'Fixed schedule — hard to reschedule',
        '1 hour per week, no 24/7 speaking practice',
        'You still have to search for materials & flashcards yourself',
      ],
      evoColTitle: 'Evo-English 50% Bundle',
      evoSub: 'For 3 FULL months · One-time payment',
      evoItems: [
        'Any 1 complete structured course (A1–B2) for 90 days',
        '668+ Self-Study lessons unlocked free (Grammar, Reading, Listening, Books)',
        '60 min of live AI Voice practice + instant 100+ language translator & flashcards',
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
      loading: 'Checking your personal offer…',
      loginTitle: 'Sign in to view your personal 50% offer',
      loginText: 'This private 72-hour bundle (1 course A1–B2 + full 668+ Self-Study library + 60 min AI Voice for 90 days) is tied to your Evo-English account.',
      loginBtn: 'Log in to unlock offer',
      expiredTitle: 'This personal 72-hour offer has ended',
      expiredText: 'Your 50% win-back window has closed. You can still view all courses and Self-study options on our regular pricing page.',
      noOfferTitle: 'This page is for invited personal offers',
      noOfferText: 'Your account does not currently have an active 50% win-back invitation. Explore our courses, free level test, and standard plans below.',
      goPricing: 'View regular pricing',
      goTest: 'Take free level test',
      redeemedTitle: 'Your 50% 3-Month Bundle is active!',
      redeemedText: 'Your chosen course, the full 668+ Self-Study library, and 60 minutes of AI Voice practice are unlocked for 90 days.',
      openCourse: 'Open {course}',
      openLibrary: 'Open Self-Study Library',
      openAccount: 'Go to Personal Account',
      paymentChecking: 'Confirming your payment with the bank…',
      paymentPending: 'Waiting for bank confirmation. This usually takes a few seconds.',
      paymentFailed: 'Payment was not completed. No worries — your 72-hour offer is still open if time remains.',
      checkStatus: 'Check payment status',
      continuePay: 'Continue payment',
      tryAgain: 'Try again',
      errUnavailable: 'This personal offer is no longer active for your account.',
      errGeneric: 'Could not open checkout right now. Please try again in a moment.',
    },
    ru: {
      badge: 'ЛИЧНОЕ ПРЕДЛОЖЕНИЕ −50% · ТОЛЬКО 72 ЧАСА',
      title: '1 полный курс + вся библиотека Self-Study на 3 месяца',
      subtitle: 'Выберите любой курс (A1–B2) и получите всю библиотеку Self-Study (668+ уроков) в подарок — плюс 60 минут живой практики с AI-голосом.',
      timerLabel: 'Ваша личная скидка действует ещё',
      days: 'ДНИ', hrs: 'ЧАСЫ', min: 'МИН', sec: 'СЕК',
      regularLabel: 'Обычная цена комплекта',
      yourPriceLabel: 'Ваша личная разовая цена',
      chargedOnce: 'разовый платёж · 90 дней полного доступа · без автосписаний',
      rateNote: 'Официальный курс ({date}) · Списание в AMD',
      pickCourseTitle: '1. Выберите ваш курс (A1–B2)',
      recommended: 'Рекомендуем',
      giftTitle: 'В ПОДАРОК К ВАШЕМУ КУРСУ',
      giftText: 'Вся библиотека Self-Study (668+ интерактивных уроков по грамматике, лексике, аудированию, чтению и книгам) + 60 минут AI-голоса + мгновенный переводчик и карточки на 90 дней.',
      courseDesc: {
        a1: 'База с нуля, знакомство и первые живые диалоги.',
        a2: 'Повседневные темы, путешествия и уверенные планы.',
        b1: 'Связная речь, истории и выражение своего мнения.',
        b1plus: 'Свободное общение, работа и естественные фразы.',
        b2: 'Тонкие оттенки речи, аргументация и сложные темы.',
      },
      compareTitle: 'Почему этот пакет на 3 месяца выгоднее репетитора',
      tutorColTitle: 'Индивидуальный репетитор',
      tutorPrice: '$20–$40 / час',
      tutorSub: '$240–$480 за 3 месяца (всего 1 урок в неделю)',
      tutorItems: [
        'Жёсткое расписание — сложно переносить занятия',
        'Только 1 час в неделю, нет разговорной практики 24/7',
        'Материалы и карточки слов приходится собирать вручную',
      ],
      evoColTitle: 'Пакет Evo-English −50%',
      evoSub: 'За 3 ПОЛНЫХ месяца · Разовый платёж',
      evoItems: [
        'Любой 1 полный пошаговый курс (A1–B2) на 90 дней',
        'Вся библиотека Self-Study (668+ уроков) — в подарок',
        '60 минут практики с AI-голосом + мгновенный переводчик и флэш-карточки',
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
      loading: 'Проверяем ваше персональное предложение…',
      loginTitle: 'Войдите, чтобы открыть личную скидку 50%',
      loginText: 'Этот закрытый 72-часовой пакет (1 курс A1–B2 + вся библиотека Self-Study 668+ уроков + 60 мин AI-голоса на 90 дней) закреплён за вашим аккаунтом Evo-English.',
      loginBtn: 'Войти и открыть скидку',
      expiredTitle: 'Срок личного 72-часового предложения истёк',
      expiredText: 'Окно со скидкой 50% закрылось, но все курсы и библиотека Self-Study доступны на основной странице тарифов.',
      noOfferTitle: 'Эта страница — для персональных приглашений',
      noOfferText: 'На вашем аккаунте сейчас нет активного персонального предложения со скидкой 50%. Посмотрите доступные курсы или пройдите бесплатный тест уровня.',
      goPricing: 'Перейти к тарифам',
      goTest: 'Пройти бесплатный тест',
      redeemedTitle: 'Ваш пакет −50% на 3 месяца активирован!',
      redeemedText: 'Выбранный курс, вся библиотека Self-Study (668+ уроков) и 60 минут практики с AI-голосом открыты на 90 дней.',
      openCourse: 'Открыть {course}',
      openLibrary: 'Открыть библиотеку Self-Study',
      openAccount: 'В личный кабинет',
      paymentChecking: 'Подтверждаем платёж в банке…',
      paymentPending: 'Ожидаем подтверждение от банка. Обычно это занимает несколько секунд.',
      paymentFailed: 'Платёж не был завершён. Ваше 72-часовое предложение ещё действует, пока не вышло время.',
      checkStatus: 'Проверить статус оплаты',
      continuePay: 'Продолжить оплату',
      tryAgain: 'Попробовать снова',
      errUnavailable: 'Персональное предложение уже недоступно для этого аккаунта.',
      errGeneric: 'Не удалось открыть оплату. Попробуйте ещё раз через несколько секунд.',
    },
    hy: {
      badge: 'ԱՆՀԱՏԱԿԱՆ 50% ԱՌԱՋԱՐԿ · ՄԻԱՅՆ 72 ԺԱՄ',
      title: '1 ամբողջական դասընթաց + ողջ Self-Study գրադարանը 3 ամսով',
      subtitle: 'Ընտրեք ցանկացած դասընթաց (A1–B2) և ստացեք 668+ Self-Study դասերի ողջ գրադարանն անվճար՝ գումարած 60 րոպե AI ձայնային պրակտիկա։',
      timerLabel: 'Ձեր անհատական առաջարկի ավարտին մնացել է',
      days: 'ՕՐ', hrs: 'ԺԱՄ', min: 'ՐՈՊԵ', sec: 'ՎՐԿ',
      regularLabel: 'Փաթեթի սովորական արժեքը',
      yourPriceLabel: 'Ձեր անհատական մեկանգամյա գինը',
      chargedOnce: 'մեկանգամյա վճարում · 90 օր ամբողջական հասանելիություն · առանց ավտոմատ երկարաձգման',
      rateNote: 'Պաշտոնական փոխարժեք ({date}) · Վճարումը AMD-ով',
      pickCourseTitle: '1. Ընտրեք ձեր դասընթացը (A1–B2)',
      recommended: 'Առաջարկվող',
      giftTitle: 'ՆՎԵՐ ՁԵՐ ԴԱՍԸՆԹԱՑԻ ՀԵՏ',
      giftText: 'Ամբողջ Self-Study գրադարանը (668+ դաս՝ քերականություն, բառապաշար, լսողական, ընթերցանություն և գրքեր) + 60 րոպե AI ձայն + ակնթարթային թարգմանիչ և քարտեր 90 օրով։',
      courseDesc: {
        a1: 'Հիմնական անգլերեն և առաջին առօրյա երկխոսություններ։',
        a2: 'Առօրյա թեմաներ, ճամփորդություն և պլաններ։',
        b1: 'Կապակցված խոսք, պատմություններ և կարծիքի արտահայտում։',
        b1plus: 'Ազատ հաղորդակցություն, աշխատանք և բնական արտահայտություններ։',
        b2: 'Խորացված խոսք, փաստարկներ և վստահ հաղորդակցություն։',
      },
      compareTitle: 'Ինչու է 3-ամսյա փաթեթն ավելի շահավետ, քան մասնավոր ուսուցիչը',
      tutorColTitle: 'Մասնավոր ուսուցիչ',
      tutorPrice: '$20–$40 / ժամ',
      tutorSub: '$240–$480 3 ամսվա համար (շաբաթը ընդամենը 1 դաս)',
      tutorItems: [
        'Ֆիքսված գրաֆիկ՝ դժվար է տեղափոխել դասերը',
        'Շաբաթը 1 ժամ՝ առանց 24/7 խոսակցական պրակտիկայի',
        'Նյութերն ու բառաքարտերը ստիպված եք ինքներդ հավաքել',
      ],
      evoColTitle: 'Evo-English 50% փաթեթ',
      evoSub: '3 ԱՄԲՈՂՋ ամսվա համար · Մեկանգամյա վճարում',
      evoItems: [
        'Ցանկացած 1 ամբողջական դասընթաց (A1–B2) 90 օրով',
        '668+ Self-Study դասերի գրադարանն՝ ամբողջությամբ նվեր',
        '60 րոպե AI ձայնային պրակտիկա + թարգմանիչ և քարտեր',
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
      loading: 'Ստուգում ենք ձեր անհատական առաջարկը…',
      loginTitle: 'Մուտք գործեք՝ ձեր 50% առաջարկը տեսնելու համար',
      loginText: 'Այս փակ 72-ժամյա փաթեթը կապված է ձեր Evo-English հաշվի հետ։',
      loginBtn: 'Մուտք գործել',
      expiredTitle: 'Ձեր 72-ժամյա առաջարկի ժամկետն ավարտվել է',
      expiredText: '50% զեղչի պատուհանը փակվել է, սակայն բոլոր դասընթացները հասանելի են սովորական սակագների էջում։',
      noOfferTitle: 'Այս էջը միայն անհատական հրավերների համար է',
      noOfferText: 'Ձեր հաշվում ներկայումս ակտիվ 50% առաջարկ չկա։ Դիտեք մեր դասընթացները կամ անցեք մակարդակի անվճար թեստը։',
      goPricing: 'Տեսնել սակագները',
      goTest: 'Անցնել անվճար թեստ',
      redeemedTitle: 'Ձեր 3-ամսյա 50% փաթեթն ակտիվացված է։',
      redeemedText: 'Ընտրված դասընթացը, Self-Study գրադարանը (668+ դաս) և 60 րոպե AI ձայնը բացված են 90 օրով։',
      openCourse: 'Բացել {course}',
      openLibrary: 'Բացել Self-Study գրադարանը',
      openAccount: 'Անձնական հաշիվ',
      paymentChecking: 'Հաստատում ենք վճարումը բանկի հետ…',
      paymentPending: 'Սպասում ենք բանկի հաստատմանը։ Սովորաբար տևում է մի քանի վայրկյան։',
      paymentFailed: 'Վճարումը չավարտվեց։ Կարող եք փորձել կրկին, քանի դեռ 72 ժամը չի լրացել։',
      checkStatus: 'Ստուգել վճարման կարգավիճակը',
      continuePay: 'Շարունակել վճարումը',
      tryAgain: 'Փորձել կրկին',
      errUnavailable: 'Այս անհատական առաջարկն այլևս հասանելի չէ ձեր հաշվի համար։',
      errGeneric: 'Չհաջողվեց բացել վճարումը։ Փորձեք մի փոքր ուշ։',
    },
    pt: {
      badge: 'OFERTA PESSOAL DE 50% · APENAS 72 HORAS',
      title: '1 Curso Completo + Toda a Biblioteca Self-Study por 3 Meses',
      subtitle: 'Escolha qualquer curso (A1–B2) e ganhe toda a biblioteca Self-Study (668+ aulas) grátis — mais 60 minutos de prática ao vivo com Voz IA.',
      timerLabel: 'Sua oferta pessoal termina em',
      days: 'DIAS', hrs: 'HRS', min: 'MIN', sec: 'SEG',
      regularLabel: 'Preço normal do pacote',
      yourPriceLabel: 'Seu preço pessoal único',
      chargedOnce: 'pagamento único · 90 dias de acesso total · sem renovação automática',
      rateNote: 'Taxa oficial ({date}) · Cobrado em AMD',
      pickCourseTitle: '1. Escolha seu curso (A1–B2)',
      recommended: 'Recomendado',
      giftTitle: 'GRÁTIS COM O SEU CURSO',
      giftText: 'Biblioteca completa Self-Study (668+ aulas interativas de Gramática, Vocabulário, Listening, Leitura e Livros) + 60 min de Voz IA + tradutor instantâneo e flashcards por 90 dias.',
      courseDesc: {
        a1: 'Base do inglês e primeiras conversas do dia a dia.',
        a2: 'Rotinas, viagens, pessoas e planos claros.',
        b1: 'Fala conectada, histórias e opiniões com confiança.',
        b1plus: 'Fluência, trabalho e expressões naturais.',
        b2: 'Nuances, argumentação e conversas avançadas.',
      },
      compareTitle: 'Por que este pacote de 3 meses compensa muito mais',
      tutorColTitle: 'Professor particular',
      tutorPrice: '$20–$40 / hora',
      tutorSub: '$240–$480 em 3 meses (apenas 1 aula/semana)',
      tutorItems: [
        'Horário fixo — difícil remarcar',
        'Só 1 hora por semana, sem prática de fala 24/7',
        'Você ainda precisa montar materiais e flashcards sozinho',
      ],
      evoColTitle: 'Pacote Evo-English 50%',
      evoSub: 'Por 3 MESES completos · Pagamento único',
      evoItems: [
        'Qualquer 1 curso completo estruturado (A1–B2) por 90 dias',
        '668+ aulas Self-Study liberadas grátis',
        '60 min de Voz IA + tradutor instantâneo e flashcards',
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
      loading: 'Verificando sua oferta pessoal…',
      loginTitle: 'Entre para ver sua oferta pessoal de 50%',
      loginText: 'Este pacote privado de 72 horas está vinculado à sua conta Evo-English.',
      loginBtn: 'Entrar para liberar a oferta',
      expiredTitle: 'Esta oferta pessoal de 72 horas terminou',
      expiredText: 'A janela de 50% foi encerrada. Você ainda pode ver todos os cursos na nossa página normal de preços.',
      noOfferTitle: 'Esta página é para ofertas pessoais convidadas',
      noOfferText: 'Sua conta não possui uma oferta ativa de 50% no momento. Veja nossos planos ou faça o teste de nível gratuito.',
      goPricing: 'Ver preços normais',
      goTest: 'Fazer teste de nível grátis',
      redeemedTitle: 'Seu pacote 50% de 3 meses está ativo!',
      redeemedText: 'Seu curso escolhido, toda a biblioteca Self-Study (668+ aulas) e 60 minutos de Voz IA estão liberados por 90 dias.',
      openCourse: 'Abrir {course}',
      openLibrary: 'Abrir biblioteca Self-Study',
      openAccount: 'Ir para Minha Conta',
      paymentChecking: 'Confirmando pagamento com o banco…',
      paymentPending: 'Aguardando confirmação do banco. Normalmente leva alguns segundos.',
      paymentFailed: 'O pagamento não foi concluído. Você pode tentar novamente enquanto houver tempo.',
      checkStatus: 'Verificar status do pagamento',
      continuePay: 'Continuar pagamento',
      tryAgain: 'Tentar novamente',
      errUnavailable: 'Esta oferta pessoal não está mais ativa para sua conta.',
      errGeneric: 'Não foi possível abrir o checkout agora. Tente novamente em instantes.',
    },
    es: {
      badge: 'OFERTA PERSONAL DEL 50% · SOLO 72 HORAS',
      title: '1 Curso Completo + Toda la Biblioteca Self-Study por 3 Meses',
      subtitle: 'Elige cualquier curso (A1–B2) y llévate toda la biblioteca Self-Study (668+ lecciones) gratis — más 60 minutos de práctica con Voz IA.',
      timerLabel: 'Tu oferta personal vence en',
      days: 'DÍAS', hrs: 'HRS', min: 'MIN', sec: 'SEG',
      regularLabel: 'Precio habitual del paquete',
      yourPriceLabel: 'Tu precio personal único',
      chargedOnce: 'pago único · 90 días de acceso total · sin renovación automática',
      rateNote: 'Tipo de cambio oficial ({date}) · Cobro en AMD',
      pickCourseTitle: '1. Elige tu curso (A1–B2)',
      recommended: 'Recomendado',
      giftTitle: 'GRATIS CON TU CURSO',
      giftText: 'Toda la biblioteca Self-Study (668+ lecciones interactivas de Gramática, Vocabulario, Listening, Lectura y Libros) + 60 min de Voz IA + traductor instantáneo y flashcards por 90 días.',
      courseDesc: {
        a1: 'Bases cotidianas y primeras conversaciones reales.',
        a2: 'Rutinas, viajes, personas y planes claros.',
        b1: 'Habla conectada, historias y opiniones con seguridad.',
        b1plus: 'Fluidez, trabajo y expresiones naturales.',
        b2: 'Matices, argumentación y conversaciones avanzadas.',
      },
      compareTitle: 'Por qué este paquete de 3 meses rinde mucho más',
      tutorColTitle: 'Profesor particular',
      tutorPrice: '$20–$40 / hora',
      tutorSub: '$240–$480 por 3 meses (solo 1 clase/semana)',
      tutorItems: [
        'Horario fijo — difícil cambiar una clase',
        'Solo 1 hora a la semana, sin práctica oral 24/7',
        'Tienes que buscar materiales y tarjetas por tu cuenta',
      ],
      evoColTitle: 'Paquete Evo-English 50%',
      evoSub: 'Por 3 MESES completos · Pago único',
      evoItems: [
        'Cualquier 1 curso completo estructurado (A1–B2) por 90 días',
        '668+ lecciones Self-Study desbloqueadas gratis',
        '60 min de Voz IA + traductor instantáneo y flashcards',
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
      loading: 'Comprobando tu oferta personal…',
      loginTitle: 'Inicia sesión para ver tu oferta personal del 50%',
      loginText: 'Este paquete privado de 72 horas está vinculado a tu cuenta de Evo-English.',
      loginBtn: 'Iniciar sesión para desbloquear',
      expiredTitle: 'Esta oferta personal de 72 horas ha terminado',
      expiredText: 'La ventana del 50% ha cerrado. Aún puedes ver todos los cursos en nuestra página habitual de precios.',
      noOfferTitle: 'Esta página es para invitaciones personales',
      noOfferText: 'Tu cuenta no tiene actualmente una oferta activa del 50%. Explora nuestros cursos o haz el test de nivel gratis.',
      goPricing: 'Ver precios habituales',
      goTest: 'Hacer test de nivel gratis',
      redeemedTitle: '¡Tu paquete del 50% por 3 meses está activo!',
      redeemedText: 'Tu curso elegido, toda la biblioteca Self-Study (668+ lecciones) y 60 minutos de Voz IA están desbloqueados por 90 días.',
      openCourse: 'Abrir {course}',
      openLibrary: 'Abrir biblioteca Self-Study',
      openAccount: 'Ir a Mi Cuenta',
      paymentChecking: 'Confirmando tu pago con el banco…',
      paymentPending: 'Esperando confirmación bancaria. Normalmente tarda unos segundos.',
      paymentFailed: 'El pago no se completó. Puedes volver a intentarlo mientras siga activa tu oferta.',
      checkStatus: 'Comprobar estado del pago',
      continuePay: 'Continuar pago',
      tryAgain: 'Intentar de nuevo',
      errUnavailable: 'Esta oferta personal ya no está activa para tu cuenta.',
      errGeneric: 'No pudimos abrir el pago ahora. Inténtalo de nuevo en un momento.',
    },
    tr: {
      badge: 'KİŞİSEL %50 TEKLİF · SADECE 72 SAAT',
      title: '1 Tam Kurs + Tüm Self-Study Kütüphanesi 3 Ay Boyunca',
      subtitle: 'İstediğin İngilizce kursunu seç (A1–B2) ve 668+ derslik Self-Study kütüphanesini ücretsiz kazan — ayrıca 60 dakika canlı AI Sesli konuşma pratiği.',
      timerLabel: 'Kişisel teklifinin bitmesine kalan süre',
      days: 'GÜN', hrs: 'SAAT', min: 'DK', sec: 'SN',
      regularLabel: 'Normal paket fiyatı',
      yourPriceLabel: 'Sana özel tek seferlik fiyat',
      chargedOnce: 'tek seferlik ödeme · 90 gün tam erişim · otomatik yenileme yok',
      rateNote: 'Resmi kur ({date}) · Ödeme AMD üzerinden alınır',
      pickCourseTitle: '1. Kursunu seç (A1–B2)',
      recommended: 'Önerilen',
      giftTitle: 'KURSUNLA BİRLİKTE ÜCRETSİZ',
      giftText: 'Tüm Self-Study kütüphanesi (668+ etkileşimli Gramer, Kelime, Dinleme, Okuma ve Kitap dersi) + 60 dk AI Sesli Koç + anlık çevirmen ve kelime kartları 90 gün boyunca.',
      courseDesc: {
        a1: 'Temel İngilizce ve ilk günlük konuşmalar.',
        a2: 'Günlük rutinler, seyahat ve net planlar.',
        b1: 'Akıcı konuşma, hikâyeler ve fikir ifade etme.',
        b1plus: 'İş İngilizcesi, akıcılık ve doğal ifadeler.',
        b2: 'İnce anlamlar, ikna edici konuşma ve ileri anlama.',
      },
      compareTitle: 'Bu 3 aylık paket neden çok daha avantajlı?',
      tutorColTitle: 'Özel İngilizce Öğretmeni',
      tutorPrice: '$20–$40 / saat',
      tutorSub: '3 ay için $240–$480 (haftada sadece 1 ders)',
      tutorItems: [
        'Sabit saatler — dersi ertelemek zor',
        'Haftada 1 saat, 7/24 konuşma pratiği yok',
        'Materyal ve kelime kartlarını kendin toplaman gerekir',
      ],
      evoColTitle: 'Evo-English %50 Paketi',
      evoSub: '3 TAM ay boyunca · Tek seferlik ödeme',
      evoItems: [
        'Seçtiğin 1 tam yapılandırılmış kurs (A1–B2) 90 gün',
        '668+ Self-Study dersi tamamen ücretsiz',
        '60 dk AI Sesli konuşma pratiği + anlık çevirmen ve kartlar',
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
      loading: 'Kişisel teklifin kontrol ediliyor…',
      loginTitle: 'Kişisel %50 teklifini görmek için giriş yap',
      loginText: 'Bu özel 72 saatlik paket Evo-English hesabına tanımlıdır.',
      loginBtn: 'Giriş yap ve teklifi aç',
      expiredTitle: '72 saatlik kişisel teklifin süresi doldu',
      expiredText: '%50 indirim penceresi kapandı. Tüm kurslarımızı standart fiyatlandırma sayfamızda görebilirsin.',
      noOfferTitle: 'Bu sayfa kişisel davetler içindir',
      noOfferText: 'Hesabında şu an aktif bir %50 davet teklifi yok. Kurslarımızı inceleyebilir veya ücretsiz seviye testine girebilirsin.',
      goPricing: 'Standart fiyatları gör',
      goTest: 'Ücretsiz seviye testi',
      redeemedTitle: '3 Aylık %50 Paketin aktif!',
      redeemedText: 'Seçtiğin kurs, tüm Self-Study kütüphanesi (668+ ders) ve 60 dakika AI Sesli konuşma 90 gün boyunca açıldı.',
      openCourse: '{course} kursunu aç',
      openLibrary: 'Self-Study kütüphanesini aç',
      openAccount: 'Hesabıma git',
      paymentChecking: 'Ödemen banka ile doğrulanıyor…',
      paymentPending: 'Banka onayı bekleniyor. Genellikle birkaç saniye sürer.',
      paymentFailed: 'Ödeme tamamlanmadı. Teklifin aktif olduğu sürece tekrar deneyebilirsin.',
      checkStatus: 'Ödeme durumunu kontrol et',
      continuePay: 'Ödemeye devam et',
      tryAgain: 'Tekrar dene',
      errUnavailable: 'Bu kişisel teklif artık hesabın için aktif değil.',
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
    if (document.getElementById('evo-winback-style')) return;
    const style = document.createElement('style');
    style.id = 'evo-winback-style';
    style.textContent = `
      .evw {
        --evw-ink: #0f1c3f;
        --evw-muted: #4b5b7a;
        --evw-border: #dce6f9;
        --evw-bg: #f4f8ff;
        --evw-blue: #2563eb;
        --evw-blue-dark: #1d4ed8;
        --evw-green: #059669;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
        color: var(--evw-ink);
        max-width: 980px;
        margin: 28px auto 64px;
        padding: 0 16px;
        box-sizing: border-box;
      }
      .evw *, .evw *::before, .evw *::after { box-sizing: border-box; }
      .evw-topbar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
        gap: 10px 16px; margin-bottom: 18px;
      }
      .evw-pills { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .evw-pill {
        appearance: none; border: 1px solid #d4e0f7; background: #fff; color: #2b3d63;
        border-radius: 999px; padding: 6px 12px; font-size: 12px; font-weight: 700;
        cursor: pointer; transition: all .15s ease;
      }
      .evw-pill:hover { border-color: #93c5fd; background: #eff6ff; }
      .evw-pill.is-active { background: #1d4ed8; color: #fff; border-color: #1d4ed8; }
      .evw-card {
        background: #fff; border: 1px solid var(--evw-border); border-radius: 22px;
        box-shadow: 0 18px 46px rgba(15, 28, 63, 0.08); overflow: hidden;
      }
      .evw-hero {
        background: linear-gradient(135deg, #0f1c3f 0%, #1d4ed8 100%);
        color: #fff; padding: 34px 32px 30px; text-align: center;
      }
      .evw-badge {
        display: inline-flex; align-items: center; gap: 8px;
        background: rgba(255,255,255,0.16); border: 1px solid rgba(255,255,255,0.28);
        color: #fef08a; padding: 7px 14px; border-radius: 999px;
        font-size: 12px; font-weight: 800; letter-spacing: 0.05em; margin-bottom: 14px;
      }
      .evw-hero h1 {
        margin: 0 auto 12px; max-width: 760px; font-size: clamp(26px, 3.8vw, 38px);
        line-height: 1.16; font-weight: 800; color: #fff;
      }
      .evw-hero p {
        margin: 0 auto 22px; max-width: 680px; font-size: 16px; line-height: 1.6;
        color: #dbeafe;
      }
      .evw-timer-wrap {
        display: inline-flex; flex-direction: column; align-items: center; gap: 10px;
        background: rgba(15, 23, 42, 0.34); border: 1px solid rgba(255,255,255,0.2);
        border-radius: 16px; padding: 14px 22px;
      }
      .evw-timer-label { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #bfdbfe; }
      .evw-timer-grid { display: flex; align-items: center; gap: 8px; }
      .evw-timer-box {
        min-width: 66px; background: #0f172a; border: 1px solid rgba(147,197,253,0.35);
        border-radius: 12px; padding: 8px 10px; text-align: center;
      }
      .evw-timer-num { display: block; font-size: 26px; font-weight: 800; line-height: 1.05; color: #fff; font-variant-numeric: tabular-nums; }
      .evw-timer-unit { display: block; font-size: 10px; font-weight: 700; color: #93c5fd; margin-top: 3px; letter-spacing: 0.06em; }
      .evw-timer-sep { font-size: 22px; font-weight: 800; color: #93c5fd; }
      .evw-body { padding: 30px 32px 34px; display: grid; gap: 26px; }
      .evw-price-strip {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 18px;
        background: linear-gradient(180deg, #f7fbff 0%, #eef5ff 100%);
        border: 1px solid #cfe0ff; border-radius: 18px; padding: 22px 24px;
      }
      .evw-price-old { font-size: 14px; color: #64748b; margin-bottom: 4px; }
      .evw-price-old s { color: #dc2626; font-weight: 700; font-size: 17px; }
      .evw-price-main { font-size: clamp(32px, 4.5vw, 44px); font-weight: 900; color: #1d4ed8; line-height: 1.08; }
      .evw-price-sub { font-size: 14px; color: #1e293b; font-weight: 600; margin-top: 6px; }
      .evw-price-rate { font-size: 12px; color: #64748b; margin-top: 4px; }
      .evw-save-chip {
        background: #dcfce7; color: #166534; border: 1px solid #86efac;
        border-radius: 14px; padding: 12px 18px; font-weight: 800; font-size: 15px; text-align: center;
      }
      .evw-section-title { margin: 0 0 12px; font-size: 19px; font-weight: 800; color: var(--evw-ink); }
      .evw-courses { display: grid; grid-template-columns: repeat(auto-fit, minmax(168px, 1fr)); gap: 12px; }
      .evw-course-btn {
        appearance: none; text-align: left; background: #f8fbff; border: 2px solid #dbe7fa;
        border-radius: 14px; padding: 14px 14px 13px; cursor: pointer; position: relative;
        transition: all .15s ease; display: flex; flex-direction: column; gap: 6px;
      }
      .evw-course-btn:hover { border-color: #93c5fd; background: #eff6ff; }
      .evw-course-btn.is-selected {
        border-color: #2563eb; background: #eff6ff;
        box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.14);
      }
      .evw-course-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
      .evw-course-name { font-size: 15px; font-weight: 800; color: var(--evw-ink); }
      .evw-course-rec {
        font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em;
        background: #dbeafe; color: #1d4ed8; padding: 3px 7px; border-radius: 999px;
      }
      .evw-course-desc { font-size: 12.5px; line-height: 1.45; color: var(--evw-muted); }
      .evw-gift {
        display: flex; align-items: flex-start; gap: 14px;
        background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 16px; padding: 16px 18px;
      }
      .evw-gift-ico {
        flex: 0 0 auto; width: 36px; height: 36px; border-radius: 12px;
        background: #059669; color: #fff; display: flex; align-items: center; justify-content: center;
        font-size: 18px; font-weight: 800;
      }
      .evw-gift-title { font-size: 12px; font-weight: 800; letter-spacing: 0.05em; color: #065f46; margin-bottom: 4px; }
      .evw-gift-text { font-size: 14px; line-height: 1.5; color: #064e3b; }
      .evw-compare { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
      .evw-cmp-col {
        border-radius: 16px; padding: 20px; border: 1px solid var(--evw-border); background: #f8fafc;
      }
      .evw-cmp-col.is-evo {
        background: linear-gradient(180deg, #eff6ff 0%, #f8fbff 100%);
        border: 2px solid #2563eb;
      }
      .evw-cmp-title { font-size: 16px; font-weight: 800; margin: 0 0 6px; }
      .evw-cmp-price { font-size: 24px; font-weight: 900; color: #475569; margin-bottom: 4px; }
      .evw-cmp-col.is-evo .evw-cmp-price { color: #1d4ed8; }
      .evw-cmp-sub { font-size: 13px; color: var(--evw-muted); margin-bottom: 12px; }
      .evw-cmp-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; font-size: 13.5px; line-height: 1.45; }
      .evw-cmp-list li { display: flex; gap: 8px; align-items: flex-start; }
      .evw-pay-panel {
        background: #f8fbff; border: 1px solid #d5e4fb; border-radius: 18px; padding: 22px 24px;
      }
      .evw-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 14px; }
      .evw-btn {
        appearance: none; border: none; border-radius: 12px; padding: 15px 22px;
        font-size: 16px; font-weight: 800; cursor: pointer; text-decoration: none;
        display: inline-flex; align-items: center; justify-content: center; gap: 8px;
        transition: transform .12s ease, background .15s ease;
      }
      .evw-btn:disabled { opacity: 0.6; cursor: wait; }
      .evw-btn-primary {
        background: #2563eb; color: #fff; box-shadow: 0 10px 24px rgba(37, 99, 235, 0.24);
        flex: 1 1 260px;
      }
      .evw-btn-primary:hover:not(:disabled) { background: #1d4ed8; transform: translateY(-1px); }
      .evw-btn-secondary {
        background: #fff; color: #0f1c3f; border: 1px solid #cbd5e1; flex: 1 1 180px;
      }
      .evw-btn-secondary:hover:not(:disabled) { background: #f1f5f9; }
      .evw-guarantee {
        display: flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 600;
        color: #1e3a8a; background: #eff6ff; border: 1px solid #bfdbfe;
        border-radius: 12px; padding: 10px 14px; margin-bottom: 14px;
      }
      .evw-trust-grid { display: grid; gap: 8px; margin-bottom: 14px; }
      .evw-trust-item { display: flex; gap: 8px; align-items: flex-start; font-size: 13.5px; color: #334155; }
      .evw-trust-ico { color: #059669; font-weight: 900; }
      .evw-brands { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .evw-brand-chip {
        display: inline-flex; align-items: center; gap: 5px; background: #fff;
        border: 1px solid #dbe4f3; border-radius: 8px; padding: 5px 10px;
        font-size: 12px; font-weight: 700; color: #1e293b;
      }
      .evw-brand-chip svg { height: 15px; width: auto; display: block; }
      .evw-status {
        margin: 10px 0 0; font-size: 14px; font-weight: 600; color: #b91c1c;
      }
      .evw-status.is-info { color: #1d4ed8; }
      .evw-foot { text-align: center; font-size: 13px; color: #64748b; }
      .evw-foot a { color: #2563eb; text-decoration: underline; }
      .evw-state-card {
        background: #fff; border: 1px solid var(--evw-border); border-radius: 22px;
        box-shadow: 0 16px 40px rgba(15, 28, 63, 0.08); padding: 40px 28px; text-align: center;
      }
      .evw-state-card h1 { margin: 0 0 12px; font-size: clamp(24px, 3.2vw, 32px); font-weight: 800; }
      .evw-state-card p { margin: 0 auto 22px; max-width: 560px; font-size: 16px; line-height: 1.6; color: var(--evw-muted); }
      .evw-state-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
      @media (max-width: 720px) {
        .evw-hero { padding: 26px 18px 24px; }
        .evw-body { padding: 20px 18px 26px; }
        .evw-compare { grid-template-columns: 1fr; }
        .evw-timer-box { min-width: 56px; padding: 7px 8px; }
        .evw-timer-num { font-size: 22px; }
      }
    `;
    document.head.appendChild(style);
  }

  const root = document.createElement('section');
  root.className = 'evw';
  root.setAttribute('aria-label', 'Evo-English Special 50% Offer');
  script.before(root);

  function t() { return I18N[currentLang] || I18N.en; }

  function renderTopBar(showCurrencies = true) {
    const langPills = SUPPORTED_LANGS.map((code) =>
      `<button type="button" class="evw-pill ${code === currentLang ? 'is-active' : ''}" data-evw-lang="${code}">${LANG_LABELS[code]}</button>`
    ).join('');
    const curPills = showCurrencies ? CURRENCY_ORDER.map((cur) =>
      `<button type="button" class="evw-pill ${cur === currentCurrency ? 'is-active' : ''}" data-evw-cur="${cur}">${cur}</button>`
    ).join('') : '';
    return `<div class="evw-topbar">
      <div class="evw-pills" aria-label="Language">${langPills}</div>
      ${showCurrencies ? `<div class="evw-pills" aria-label="Currency">${curPills}</div>` : ''}
    </div>`;
  }

  function renderBrands() {
    return `<div class="evw-brands" aria-label="Accepted payment cards">
      <span class="evw-brand-chip"><svg viewBox="0 0 60 20" aria-hidden="true"><text x="0" y="16" fill="#1434CB" font-family="system-ui,Arial,sans-serif" font-weight="900" font-style="italic" font-size="18">VISA</text></svg></span>
      <span class="evw-brand-chip"><svg viewBox="0 0 32 20" aria-hidden="true"><circle cx="11" cy="10" r="8" fill="#EB001B"/><circle cx="21" cy="10" r="8" fill="#F79E1B" fill-opacity=".92"/></svg>Mastercard</span>
      <span class="evw-brand-chip"><svg viewBox="0 0 54 20" aria-hidden="true"><text x="0" y="16" fill="#0F57AB" font-family="system-ui,Arial,sans-serif" font-weight="900" font-style="italic" font-size="17">ArCa</text></svg></span>
      <span class="evw-brand-chip"><svg viewBox="0 0 44 20" aria-hidden="true"><text x="0" y="16" fill="#0F754E" font-family="system-ui,Arial,sans-serif" font-weight="900" font-size="17">MIR</text></svg></span>
    </div>`;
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
      setVal('[data-evw-d]', d);
      setVal('[data-evw-h]', h);
      setVal('[data-evw-m]', m);
      setVal('[data-evw-s]', s);
    };
    tick();
    timerInterval = setInterval(tick, 1000);
  }

  function renderStateCard(title, text, buttonsHtml) {
    stopTimer();
    root.innerHTML = `${renderTopBar(false)}
      <div class="evw-state-card">
        <h1>${escape(title)}</h1>
        <p>${escape(text)}</p>
        <div class="evw-state-actions">${buttonsHtml}</div>
      </div>`;
  }

  function renderActiveOffer(statusMessage = '', isInfo = false) {
    const L = t();
    const offerAmd = Number(offerState?.price_amd) || DEFAULT_OFFER_AMD;
    const offerFormatted = formatAmd(offerAmd);
    const regularFormatted = formatAmd(REGULAR_BUNDLE_AMD);
    const recKey = COURSE_BY_KEY[offerState?.recommended_product] ? offerState.recommended_product : null;
    const rateLine = L.rateNote.replace('{date}', fxData?.rateDate || FALLBACK_FX.rateDate);

    const courseCards = COURSES.map((c) => {
      const sel = c.key === selectedCourse;
      const recBadge = recKey === c.key ? `<span class="evw-course-rec">${escape(L.recommended)}</span>` : '';
      return `<button type="button" class="evw-course-btn ${sel ? 'is-selected' : ''}" data-evw-course="${c.key}" aria-pressed="${sel ? 'true' : 'false'}">
        <span class="evw-course-head"><span class="evw-course-name">${escape(c.name)}</span>${recBadge}</span>
        <span class="evw-course-desc">${escape(L.courseDesc[c.key] || '')}</span>
      </button>`;
    }).join('');

    const trustItems = L.trust.map((row, idx) =>
      `<div class="evw-trust-item"><span class="evw-trust-ico">${idx === 2 ? '🔒' : '✓'}</span><span><strong>${escape(row[0])}</strong>${escape(row[1])}</span></div>`
    ).join('');

    root.innerHTML = `${renderTopBar(true)}
      <div class="evw-card">
        <div class="evw-hero">
          <div class="evw-badge">⚡ ${escape(L.badge)}</div>
          <h1>${escape(L.title)}</h1>
          <p>${escape(L.subtitle)}</p>
          <div class="evw-timer-wrap" aria-live="off">
            <div class="evw-timer-label">${escape(L.timerLabel)}</div>
            <div class="evw-timer-grid">
              <div class="evw-timer-box"><span class="evw-timer-num" data-evw-d>--</span><span class="evw-timer-unit">${escape(L.days)}</span></div>
              <span class="evw-timer-sep">:</span>
              <div class="evw-timer-box"><span class="evw-timer-num" data-evw-h>--</span><span class="evw-timer-unit">${escape(L.hrs)}</span></div>
              <span class="evw-timer-sep">:</span>
              <div class="evw-timer-box"><span class="evw-timer-num" data-evw-m>--</span><span class="evw-timer-unit">${escape(L.min)}</span></div>
              <span class="evw-timer-sep">:</span>
              <div class="evw-timer-box"><span class="evw-timer-num" data-evw-s>--</span><span class="evw-timer-unit">${escape(L.sec)}</span></div>
            </div>
          </div>
        </div>

        <div class="evw-body">
          <div class="evw-price-strip">
            <div>
              <div class="evw-price-old">${escape(L.regularLabel)}: <s>${escape(regularFormatted)}</s></div>
              <div class="evw-price-main">${escape(offerFormatted)}</div>
              <div class="evw-price-sub"><strong>${offerAmd.toLocaleString('en-US')} AMD</strong> · ${escape(L.chargedOnce)}</div>
              <div class="evw-price-rate">${escape(rateLine)}</div>
            </div>
            <div class="evw-save-chip">−50% + FREE Self-Study<br><small style="font-weight:700;">668+ lessons · 60 min AI Voice</small></div>
          </div>

          <div>
            <h2 class="evw-section-title">${escape(L.pickCourseTitle)}</h2>
            <div class="evw-courses">${courseCards}</div>
          </div>

          <div class="evw-gift">
            <div class="evw-gift-ico">🎁</div>
            <div>
              <div class="evw-gift-title">${escape(L.giftTitle)}</div>
              <div class="evw-gift-text">${escape(L.giftText)}</div>
            </div>
          </div>

          <div>
            <h2 class="evw-section-title">${escape(L.compareTitle)}</h2>
            <div class="evw-compare">
              <div class="evw-cmp-col">
                <h3 class="evw-cmp-title">${escape(L.tutorColTitle)}</h3>
                <div class="evw-cmp-price">${escape(L.tutorPrice)}</div>
                <div class="evw-cmp-sub">${escape(L.tutorSub)}</div>
                <ul class="evw-cmp-list">
                  ${L.tutorItems.map((it) => `<li><span>✕</span><span>${escape(it)}</span></li>`).join('')}
                </ul>
              </div>
              <div class="evw-cmp-col is-evo">
                <h3 class="evw-cmp-title">${escape(L.evoColTitle)}</h3>
                <div class="evw-cmp-price">${escape(offerFormatted)}</div>
                <div class="evw-cmp-sub">${escape(L.evoSub)}</div>
                <ul class="evw-cmp-list">
                  ${L.evoItems.map((it) => `<li><span style="color:#059669;font-weight:900;">✓</span><span>${escape(it)}</span></li>`).join('')}
                </ul>
              </div>
            </div>
          </div>

          <div class="evw-pay-panel">
            <h2 class="evw-section-title">${escape(L.payTitle)} — <span style="color:#1d4ed8;">${escape(COURSE_BY_KEY[selectedCourse]?.name || 'B1 Intermediate')}</span></h2>
            <div class="evw-actions">
              <button type="button" class="evw-btn evw-btn-primary" data-evw-pay="fastbank">${escape(L.payMain)}</button>
              <button type="button" class="evw-btn evw-btn-secondary" data-evw-pay="vtb">${escape(L.payMir)}</button>
            </div>
            <div class="evw-guarantee"><span>🔄</span><span>${escape(L.levelGuarantee)}</span></div>
            <div class="evw-trust-grid">${trustItems}</div>
            ${renderBrands()}
            ${statusMessage ? `<p class="evw-status ${isInfo ? 'is-info' : ''}" role="status">${escape(statusMessage)}</p>` : ''}
          </div>

          <div class="evw-foot">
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
      const loginUrl = `/login?tab=login&next=${encodeURIComponent(location.pathname + location.search)}`;
      renderStateCard(
        L.loginTitle,
        L.loginText,
        `<a class="evw-btn evw-btn-primary" href="${escape(loginUrl)}">${escape(L.loginBtn)}</a>`
      );
      return;
    }
    if (offerState.redeemed) {
      const course = COURSE_BY_KEY[offerState.chosen_product] || COURSE_BY_KEY.b1;
      renderStateCard(
        L.redeemedTitle,
        L.redeemedText,
        `<a class="evw-btn evw-btn-primary" href="${escape(course.path)}">${escape(L.openCourse.replace('{course}', course.name))}</a>
         <a class="evw-btn evw-btn-secondary" href="/self-study-access">${escape(L.openLibrary)}</a>
         <a class="evw-btn evw-btn-secondary" href="/personal-account">${escape(L.openAccount)}</a>`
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
        `<a class="evw-btn evw-btn-primary" href="/pricing">${escape(L.goPricing)}</a>
         <a class="evw-btn evw-btn-secondary" href="/find-your-level">${escape(L.goTest)}</a>`
      );
      return;
    }
    renderStateCard(
      L.noOfferTitle,
      L.noOfferText,
      `<a class="evw-btn evw-btn-primary" href="/pricing">${escape(L.goPricing)}</a>
       <a class="evw-btn evw-btn-secondary" href="/find-your-level">${escape(L.goTest)}</a>`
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
        const refreshed = await sbClient.rpc('evo_winback_status');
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
          `<a class="evw-btn evw-btn-primary" href="/special-offer">${escape(L.tryAgain)}</a>`
        );
        return;
      }
      renderStateCard(
        L.paymentPending,
        '',
        `${resumeUrl ? `<a class="evw-btn evw-btn-primary" href="${escape(resumeUrl)}">${escape(L.continuePay)}</a>` : ''}
         <button type="button" class="evw-btn evw-btn-secondary" data-evw-verify="${escape(paymentId)}">${escape(L.checkStatus)}</button>`
      );
    } catch {
      renderStateCard(
        L.paymentPending,
        '',
        `<button type="button" class="evw-btn evw-btn-secondary" data-evw-verify="${escape(paymentId)}">${escape(L.checkStatus)}</button>`
      );
    }
  }

  async function startCheckout(provider) {
    const L = t();
    const btns = [...root.querySelectorAll('[data-evw-pay]')];
    btns.forEach((b) => { b.disabled = true; });
    renderActiveOffer(L.openingCheckout, true);
    root.querySelectorAll('[data-evw-pay]').forEach((b) => { b.disabled = true; });

    try {
      await invokeFn(sbClient, 'evo-course-launch', {
        product: selectedCourse,
        action: 'onboard',
        language: currentLang,
      }).catch(() => null);

      const data = await invokeFn(sbClient, 'evo-create-one-time-checkout', {
        provider,
        plan_key: 'evo_launch_' + selectedCourse,
        winback: true,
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
      const msg = err?.message === 'winback_offer_unavailable' ? L.errUnavailable : L.errGeneric;
      renderActiveOffer(msg, false);
    }
  }

  root.addEventListener('click', (ev) => {
    const langBtn = ev.target.closest?.('[data-evw-lang]');
    if (langBtn) {
      const next = langBtn.getAttribute('data-evw-lang');
      if (SUPPORTED_LANGS.includes(next)) {
        currentLang = next;
        try { localStorage.setItem('evo_lesson_language', next); } catch {}
        render();
      }
      return;
    }

    const curBtn = ev.target.closest?.('[data-evw-cur]');
    if (curBtn) {
      const next = curBtn.getAttribute('data-evw-cur');
      if (Object.prototype.hasOwnProperty.call(FORMATTERS, next)) {
        currentCurrency = next;
        writeJson(FX_PREF_KEY, next);
        render();
      }
      return;
    }

    const courseBtn = ev.target.closest?.('[data-evw-course]');
    if (courseBtn) {
      const next = courseBtn.getAttribute('data-evw-course');
      if (COURSE_BY_KEY[next]) {
        selectedCourse = next;
        renderActiveOffer();
      }
      return;
    }

    const payBtn = ev.target.closest?.('[data-evw-pay]');
    if (payBtn && !payBtn.disabled) {
      void startCheckout(payBtn.getAttribute('data-evw-pay'));
      return;
    }

    const verifyBtn = ev.target.closest?.('[data-evw-verify]');
    if (verifyBtn) {
      void verifyPayment(verifyBtn.getAttribute('data-evw-verify'));
    }
  });

  async function init() {
    injectStyles();
    currentLang = detectLang(null);
    render();

    await loadFx();
    sbClient = await waitClient();

    const { data, error } = await sbClient.rpc('evo_winback_status');
    if (error) throw error;
    offerState = data || { signed_in: false, has_offer: false, active: false };

    if (offerState.server_now) {
      const srvMs = Date.parse(offerState.server_now);
      if (Number.isFinite(srvMs)) clockSkewMs = srvMs - Date.now();
    }

    currentLang = detectLang(offerState.lang);
    if (COURSE_BY_KEY[offerState.recommended_product]) {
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
    renderStateCard(t().noOfferTitle, t().noOfferText, `<a class="evw-btn evw-btn-primary" href="/pricing">${escape(t().goPricing)}</a>`);
  });
})();
