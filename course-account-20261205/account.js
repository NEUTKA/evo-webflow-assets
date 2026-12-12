(() => {
  'use strict';
  const script = document.currentScript;
  if (!script || document.getElementById('evo-course-account')) return;

  const asset = filename => new URL(filename, script.src).href;
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = asset('account.css');
  document.head.append(style);

  const FX_URL = 'https://mwcvjqelccqgmvvydixi.supabase.co/functions/v1/evo-fx-rates';
  const FX_CACHE_KEY = 'evo_fx_rates_cache_v1';
  const FX_PREF_KEY = 'evo_fx_currency_pref_v1';
  const FX_CACHE_MS = 30 * 60 * 1000;
  const FALLBACK_FX = {
    defaultCurrency: 'USD',
    amdPerUnit: { AMD: 1, USD: 360, EUR: 390, BRL: 62, TRY: 7.0, MXN: 18.1, RUB: 4.3, GBP: 465 },
    rateDate: '2026-12-12',
  };
  const CUR_ORDER = ['USD', 'AMD', 'EUR', 'BRL', 'TRY', 'MXN', 'RUB', 'GBP'];
  const FORMATTERS = {
    AMD: v => `${Math.round(v).toLocaleString('en-US')} AMD`,
    USD: v => `≈ $${Math.round(v).toLocaleString('en-US')} USD`,
    EUR: v => `≈ €${Math.round(v).toLocaleString('en-US')} EUR`,
    BRL: v => `≈ R$${Math.round(v).toLocaleString('en-US')} BRL`,
    TRY: v => `≈ ₺${Math.round(v).toLocaleString('en-US')} TRY`,
    MXN: v => `≈ MX$${Math.round(v).toLocaleString('en-US')} MXN`,
    RUB: v => `≈ ${Math.round(v).toLocaleString('en-US')} ₽`,
    GBP: v => `≈ £${Math.round(v).toLocaleString('en-US')} GBP`,
  };

  const products = {
    a1: ['a1-foundations-v2', '/a1-course-preview', 'A1 Elementary', 'A1'],
    a2: ['a2-everyday-v2', '/a2-course', 'A2 Pre-Intermediate', 'A2'],
    b1: ['b1-intermediate-v1', '/b1-course', 'B1 Intermediate', 'B1'],
    b1plus: ['b1-upper-v1', '/b1-upper-course', 'B1+ Upper-Intermediate', 'B1+'],
    b2: ['b2-pre-v1', '/b2-pre-advanced-course', 'B2 Pre-Advanced', 'B2'],
  };

  const SUPPORTED_LANGS = ['en', 'ru', 'hy', 'pt', 'es', 'tr'];
  const locales = {
    en: {
      title: 'My Learning Hub', tabCourses: 'My courses', tabVoice: 'AI Voice Minutes', cards: 'Flashcards', settings: 'Account settings',
      loading: 'Loading your account…', login: 'Log in', signedOut: 'Log in to see your courses, progress and flashcards.',
      confirm: 'Confirm your email to open your course account.', unavailable: 'Could not load your account.',
      reload: 'Try again', continue: 'Continue course →', expires: 'Access until', voice: 'Speaking time left',
      paid: 'Amount paid', term: 'Access period', remaining: 'Days left',
      statCourses: 'Active courses', statVoice: 'AI Voice balance', buyMinutesBtn: '+ Buy minutes',
      days: c => `${c} ${c === 1 ? 'day' : 'days'}`,
      speaking: (m, s) => `${m} min ${String(s).padStart(2, '0')} sec`,
      progress: (done, total) => `${done} of ${total} lessons completed`,
      noCourses: 'You have no active course purchases yet.', browse: 'Explore courses',
      ssBadge: 'SELF-STUDY LIBRARY INCLUDED', ssTitle: 'Self-Study Library (668+ lessons)',
      ssDesc: 'Full Grammar, Vocabulary, Listening, Reading, Writing & 362 adapted book chapters unlocked.',
      ssBtn: 'Open Self-Study Library →', ssDeskBtn: 'Self-Study workspace (Books & Progress) →',
      calloutTitle: 'Want more speaking practice with AI Voice?',
      calloutDesc: 'Add +60 or +120 minutes anytime — one-time payment valid for 90 days, zero subscriptions.',
      calloutBtn: 'Buy AI Voice minutes →',
      vpTitle: 'AI Voice Speaking Minutes', vpSub: 'Top-up minutes work across all your courses, Self-Study, and Talk to AI. One-time payment, valid for 90 days, no auto-renewal.',
      vpCourseBal: 'Included in courses', vpExtraBal: 'Extra top-up packs', vpTotalBal: 'Total available now',
      pack60: '+60 minutes', pack120: '+120 minutes', bestValue: 'Best value',
      packOnce: 'charged once · valid 90 days · no subscription',
      packPerks60: ['60 full minutes of live 24/7 AI Voice Coach', 'Works inside all courses & Self-Study', 'Valid for 90 days · One-time payment'],
      packPerks120: ['120 full minutes of live 24/7 AI Voice Coach', 'Best price per minute — save 10%', 'Works inside all courses & Self-Study · 90 days'],
      payCard: 'Pay with Visa, Mastercard or ArCa', payMir: 'Pay with MIR',
      openingPay: 'Opening secure bank checkout…', checkingPay: 'Confirming your AI Voice pack with the bank…',
      payAdded: 'Payment confirmed! Your extra AI Voice minutes have been added to your balance.',
      payPending: 'Waiting for bank confirmation…', checkPay: 'Check status',
      payFailed: 'Payment was not completed. Please try again.', payErr: 'Could not start checkout. Please try again in a moment.',
      cardAccess: 'Flashcards are available once you have an active course.', cardError: 'Could not load your flashcards.',
      password: 'Change password', newPassword: 'New password', confirmPassword: 'Confirm password', savePassword: 'Save password',
      minLength: 'Use at least six characters.', mismatch: 'The passwords do not match.',
      saved: 'Password updated.', saveError: 'Could not update your password. Sign in again and retry.',
      saving: 'Saving…', billing: 'Billing and receipts', selfStudy: 'Self-Study workspace',
      activeCourseTag: 'Active course',
    },
    ru: {
      title: 'Мой учебный кабинет', tabCourses: 'Мои курсы', tabVoice: 'Минуты AI-голоса', cards: 'Карточки', settings: 'Настройки',
      loading: 'Загружаем личный кабинет…', login: 'Войти', signedOut: 'Войдите, чтобы открыть свои курсы, прогресс и карточки.',
      confirm: 'Подтвердите почту, чтобы открыть кабинет курсов.', unavailable: 'Не удалось загрузить кабинет.',
      reload: 'Попробовать снова', continue: 'Продолжить курс →', expires: 'Доступ до', voice: 'AI-голос осталось',
      paid: 'Оплачено', term: 'Срок доступа', remaining: 'Осталось дней',
      statCourses: 'Активных курсов', statVoice: 'Баланс AI-голоса', buyMinutesBtn: '+ Докупить минуты',
      days: c => `${c} дн.`,
      speaking: (m, s) => `${m} мин ${String(s).padStart(2, '0')} сек`,
      progress: (done, total) => `Пройдено ${done} из ${total} уроков`,
      noCourses: 'У вас пока нет активных покупок курсов.', browse: 'Выбрать курс',
      ssBadge: 'БИБЛИОТЕКА SELF-STUDY ОТКРЫТА', ssTitle: 'Библиотека Self-Study (668+ уроков)',
      ssDesc: 'Полный доступ ко всем урокам грамматики, лексики, аудирования, чтения и 362 главам книг.',
      ssBtn: 'Открыть библиотеку Self-Study →', ssDeskBtn: 'Кабинет Self-Study (книги и прогресс) →',
      calloutTitle: 'Нужно больше практики разговорного английского с AI?',
      calloutDesc: 'Докупите +60 или +120 минут в любой момент — разовый платёж на 90 дней без подписок.',
      calloutBtn: 'Докупить минуты AI-голоса →',
      vpTitle: 'Докупка минут AI-голоса', vpSub: 'Дополнительные минуты работают во всех курсах, в Self-Study и в кнопке «Talk to AI». Разовый платёж на 90 дней без автосписаний.',
      vpCourseBal: 'Включено в курсы', vpExtraBal: 'Докупленные пакеты', vpTotalBal: 'Всего доступно сейчас',
      pack60: '+60 минут', pack120: '+120 минут', bestValue: 'Выгоднее',
      packOnce: 'разовый платёж · действует 90 дней · без подписок',
      packPerks60: ['60 полных минут живого общения с AI 24/7', 'Работает на всех курсах и в Self-Study', 'Действует 90 дней · Разовый платёж'],
      packPerks120: ['120 полных минут живого общения с AI 24/7', 'Самая выгодная цена за минуту (−10%)', 'Работает на всех курсах и в Self-Study · 90 дней'],
      payCard: 'Оплатить Visa, Mastercard или ArCa', payMir: 'Оплатить картой МИР',
      openingPay: 'Открываем защищённую оплату банка…', checkingPay: 'Подтверждаем покупку минут в банке…',
      payAdded: 'Оплата подтверждена! Дополнительные минуты AI-голоса уже зачислены на ваш баланс.',
      payPending: 'Ожидаем подтверждение банка…', checkPay: 'Проверить статус',
      payFailed: 'Оплата не завершена. Попробуйте ещё раз.', payErr: 'Не удалось открыть оплату. Попробуйте снова через пару секунд.',
      cardAccess: 'Карточки доступны при активном курсе.', cardError: 'Не удалось загрузить карточки.',
      password: 'Сменить пароль', newPassword: 'Новый пароль', confirmPassword: 'Подтвердите пароль', savePassword: 'Сохранить пароль',
      minLength: 'Используйте не менее шести символов.', mismatch: 'Пароли не совпадают.',
      saved: 'Пароль обновлён.', saveError: 'Не удалось обновить пароль. Войдите заново и повторите попытку.',
      saving: 'Сохраняем…', billing: 'Платежи и чеки', selfStudy: 'Кабинет Self-Study',
      activeCourseTag: 'Активный курс',
    },
    hy: {
      title: 'Իմ ուսումնական էջը', tabCourses: 'Իմ դասընթացները', tabVoice: 'AI ձայնային րոպեներ', cards: 'Քարտեր', settings: 'Կարգավորումներ',
      loading: 'Անձնական էջը բեռնվում է…', login: 'Մուտք գործել', signedOut: 'Մուտք գործեք՝ ձեր դասընթացները և քարտերը տեսնելու համար։',
      confirm: 'Հաստատեք էլ․ փոստը՝ ձեր դասընթացները բացելու համար։', unavailable: 'Չհաջողվեց բեռնել անձնական էջը։',
      reload: 'Կրկին փորձել', continue: 'Շարունակել դասընթացը →', expires: 'Հասանելի է մինչև', voice: 'AI ձայն մնացած',
      paid: 'Վճարված գումար', term: 'Ժամկետ', remaining: 'Մնացած օրեր',
      statCourses: 'Ակտիվ դասընթացներ', statVoice: 'AI ձայնի մնացորդ', buyMinutesBtn: '+ Գնել րոպեներ',
      days: c => `${c} օր`,
      speaking: (m, s) => `${m} ր ${String(s).padStart(2, '0')} վ`,
      progress: (done, total) => `Ավարտված է ${done}-ը ${total}-ից`,
      noCourses: 'Դուք դեռ ակտիվ դասընթացներ չունեք։', browse: 'Ընտրել դասընթաց',
      ssBadge: 'SELF-STUDY ԳՐԱԴԱՐԱՆԸ ԲԱՑ Է', ssTitle: 'Self-Study գրադարան (668+ դաս)',
      ssDesc: 'Քերականություն, բառապաշար, լսողական, ընթերցանություն և 362 գրքի գլուխներ։',
      ssBtn: 'Բացել Self-Study գրադարանը →', ssDeskBtn: 'Self-Study էջ (գրքեր և առաջընթաց) →',
      calloutTitle: 'Ցանկանո՞ւմ եք ավելի շատ խոսակցական պրակտիկա AI-ի հետ',
      calloutDesc: 'Ավելացրեք +60 կամ +120 րոպե ցանկացած պահի՝ մեկանգամյա վճարում 90 օրով։',
      calloutBtn: 'Գնել AI ձայնային րոպեներ →',
      vpTitle: 'AI ձայնային րոպեների լիցքավորում', vpSub: 'Րոպեները գործում են բոլոր դասընթացներում և Self-Study-ում։ Մեկանգամյա վճարում 90 օրով՝ առանց բաժանորդագրության։',
      vpCourseBal: 'Դասընթացներում ներառված', vpExtraBal: 'Լրացուցիչ փաթեթներ', vpTotalBal: 'Ընդամենը հասանելի է',
      pack60: '+60 րոպե', pack120: '+120 րոպե', bestValue: 'Ավելի շահավետ',
      packOnce: 'մեկանգամյա վճարում · 90 օր · առանց բաժանորդագրության',
      packPerks60: ['60 ամբողջ րոպե կենդանի AI ձայն 24/7', 'Գործում է բոլոր դասընթացներում և Self-Study-ում', '90 օր ժամկետ · Մեկանգամյա վճարում'],
      packPerks120: ['120 ամբողջ րոպե կենդանի AI ձայն 24/7', 'Ամենաշահավետ գինը 1 րոպեի համար', 'Գործում է բոլոր դասընթացներում · 90 օր'],
      payCard: 'Վճարել Visa, Mastercard կամ ArCa', payMir: 'Վճարել MIR քարտով',
      openingPay: 'Բացում ենք բանկի պաշտպանված էջը…', checkingPay: 'Հաստատում ենք վճարումը բանկի հետ…',
      payAdded: 'Վճարումը հաստատված է։ Լրացուցիչ AI րոպեները ավելացված են։',
      payPending: 'Սպասում ենք բանկի հաստատմանը…', checkPay: 'Ստուգել կարգավիճակը',
      payFailed: 'Վճարումը չավարտվեց։ Փորձեք կրկին։', payErr: 'Չհաջողվեց բացել վճարումը։',
      cardAccess: 'Քարտերը հասանելի են ակտիվ դասընթացի դեպքում։', cardError: 'Չհաջողվեց բեռնել քարտերը։',
      password: 'Փոխել գաղտնաբառը', newPassword: 'Նոր գաղտնաբառ', confirmPassword: 'Հաստատեք գաղտնաբառը', savePassword: 'Պահպանել գաղտնաբառը',
      minLength: 'Օգտագործեք առնվազն վեց նիշ։', mismatch: 'Գաղտնաբառերը չեն համընկնում։',
      saved: 'Գաղտնաբառը թարմացվել է։', saveError: 'Չհաջողվեց թարմացնել գաղտնաբառը։',
      saving: 'Պահպանվում է…', billing: 'Վճարումներ և կտրոններ', selfStudy: 'Self-Study էջ',
      activeCourseTag: 'Ակտիվ դասընթաց',
    },
    pt: {
      title: 'Meu Painel de Estudos', tabCourses: 'Meus cursos', tabVoice: 'Minutos de Voz IA', cards: 'Flashcards', settings: 'Configurações',
      loading: 'Carregando sua conta…', login: 'Entrar', signedOut: 'Entre para ver seus cursos, progresso e flashcards.',
      confirm: 'Confirme seu e-mail para abrir sua conta.', unavailable: 'Não foi possível carregar sua conta.',
      reload: 'Tentar novamente', continue: 'Continuar curso →', expires: 'Acesso até', voice: 'Tempo de Voz IA',
      paid: 'Valor pago', term: 'Período de acesso', remaining: 'Dias restantes',
      statCourses: 'Cursos ativos', statVoice: 'Saldo de Voz IA', buyMinutesBtn: '+ Comprar minutos',
      days: c => `${c} ${c === 1 ? 'dia' : 'dias'}`,
      speaking: (m, s) => `${m} min ${String(s).padStart(2, '0')} seg`,
      progress: (done, total) => `${done} de ${total} aulas concluídas`,
      noCourses: 'Você ainda não tem cursos ativos.', browse: 'Explorar cursos',
      ssBadge: 'BIBLIOTECA SELF-STUDY LIBERADA', ssTitle: 'Biblioteca Self-Study (668+ aulas)',
      ssDesc: 'Gramática, Vocabulário, Listening, Leitura, Escrita e 362 capítulos de livros desbloqueados.',
      ssBtn: 'Abrir biblioteca Self-Study →', ssDeskBtn: 'Painel Self-Study (Livros e Progresso) →',
      calloutTitle: 'Quer praticar ainda mais conversação com IA?',
      calloutDesc: 'Adicione +60 ou +120 minutos a qualquer momento — pagamento único válido por 90 dias, sem assinatura.',
      calloutBtn: 'Comprar minutos de Voz IA →',
      vpTitle: 'Minutos extras de Voz IA', vpSub: 'Funcionam em todos os seus cursos, Self-Study e Talk to AI. Pagamento único válido por 90 dias, sem renovação automática.',
      vpCourseBal: 'Incluído nos cursos', vpExtraBal: 'Pacotes extras', vpTotalBal: 'Total disponível',
      pack60: '+60 minutos', pack120: '+120 minutos', bestValue: 'Melhor valor',
      packOnce: 'pagamento único · 90 dias · sem assinatura',
      packPerks60: ['60 minutos de AI Voice Coach 24/7', 'Funciona em todos os cursos e Self-Study', 'Válido por 90 dias · Pagamento único'],
      packPerks120: ['120 minutos de AI Voice Coach 24/7', 'Melhor preço por minuto (−10%)', 'Funciona em todos os cursos e Self-Study · 90 dias'],
      payCard: 'Pagar com Visa, Mastercard ou ArCa', payMir: 'Pagar com MIR',
      openingPay: 'Abrindo pagamento seguro do banco…', checkingPay: 'Confirmando seu pacote de minutos…',
      payAdded: 'Pagamento confirmado! Seus minutos extras de Voz IA foram adicionados.',
      payPending: 'Aguardando confirmação do banco…', checkPay: 'Verificar status',
      payFailed: 'O pagamento não foi concluído. Tente novamente.', payErr: 'Não foi possível abrir o checkout agora.',
      cardAccess: 'Flashcards estão disponíveis com um curso ativo.', cardError: 'Não foi possível carregar seus flashcards.',
      password: 'Alterar senha', newPassword: 'Nova senha', confirmPassword: 'Confirmar senha', savePassword: 'Salvar senha',
      minLength: 'Use pelo menos seis caracteres.', mismatch: 'As senhas não coincidem.',
      saved: 'Senha atualizada.', saveError: 'Não foi possível atualizar sua senha.',
      saving: 'Salvando…', billing: 'Pagamentos e recibos', selfStudy: 'Área Self-Study',
      activeCourseTag: 'Curso ativo',
    },
    es: {
      title: 'Mi Panel de Aprendizaje', tabCourses: 'Mis cursos', tabVoice: 'Minutos de Voz IA', cards: 'Flashcards', settings: 'Configuración',
      loading: 'Cargando tu cuenta…', login: 'Iniciar sesión', signedOut: 'Inicia sesión para ver tus cursos, progreso y tarjetas.',
      confirm: 'Confirma tu correo para abrir tu cuenta.', unavailable: 'No pudimos cargar tu cuenta.',
      reload: 'Intentar de nuevo', continue: 'Continuar curso →', expires: 'Acceso hasta', voice: 'Tiempo de Voz IA',
      paid: 'Importe pagado', term: 'Periodo de acceso', remaining: 'Días restantes',
      statCourses: 'Cursos activos', statVoice: 'Saldo de Voz IA', buyMinutesBtn: '+ Comprar minutos',
      days: c => `${c} ${c === 1 ? 'día' : 'días'}`,
      speaking: (m, s) => `${m} min ${String(s).padStart(2, '0')} seg`,
      progress: (done, total) => `${done} de ${total} lecciones completadas`,
      noCourses: 'Aún no tienes cursos activos.', browse: 'Ver cursos',
      ssBadge: 'BIBLIOTECA SELF-STUDY INCLUIDA', ssTitle: 'Biblioteca Self-Study (668+ lecciones)',
      ssDesc: 'Gramática, Vocabulario, Listening, Lectura, Escritura y 362 capítulos de libros desbloqueados.',
      ssBtn: 'Abrir biblioteca Self-Study →', ssDeskBtn: 'Panel Self-Study (Libros y Progreso) →',
      calloutTitle: '¿Quieres practicar más inglés hablado con IA?',
      calloutDesc: 'Añade +60 o +120 minutos cuando quieras — pago único válido 90 días, sin suscripciones.',
      calloutBtn: 'Comprar minutos de Voz IA →',
      vpTitle: 'Minutos extra de Voz IA', vpSub: 'Funcionan en todos tus cursos, Self-Study y Talk to AI. Pago único válido 90 días, sin renovación automática.',
      vpCourseBal: 'Incluido en cursos', vpExtraBal: 'Paquetes extra', vpTotalBal: 'Total disponible',
      pack60: '+60 minutos', pack120: '+120 minutos', bestValue: 'Mejor valor',
      packOnce: 'pago único · 90 días · sin suscripción',
      packPerks60: ['60 minutos de AI Voice Coach 24/7', 'Válido en todos los cursos y Self-Study', 'Válido 90 días · Pago único'],
      packPerks120: ['120 minutos de AI Voice Coach 24/7', 'Mejor precio por minuto (−10%)', 'Válido en todos los cursos y Self-Study · 90 días'],
      payCard: 'Pagar con Visa, Mastercard o ArCa', payMir: 'Pagar con MIR',
      openingPay: 'Abriendo pasarela bancaria segura…', checkingPay: 'Confirmando tu paquete de minutos…',
      payAdded: '¡Pago confirmado! Tus minutos extra de Voz IA ya están disponibles.',
      payPending: 'Esperando confirmación bancaria…', checkPay: 'Comprobar estado',
      payFailed: 'El pago no se completó. Inténtalo de nuevo.', payErr: 'No pudimos abrir el pago ahora.',
      cardAccess: 'Las tarjetas están disponibles con un curso activo.', cardError: 'No pudimos cargar tus tarjetas.',
      password: 'Cambiar contraseña', newPassword: 'Nueva contraseña', confirmPassword: 'Confirmar contraseña', savePassword: 'Guardar contraseña',
      minLength: 'Usa al menos seis caracteres.', mismatch: 'Las contraseñas no coinciden.',
      saved: 'Contraseña actualizada.', saveError: 'No pudimos actualizar tu contraseña.',
      saving: 'Guardando…', billing: 'Pagos y recibos', selfStudy: 'Área Self-Study',
      activeCourseTag: 'Curso activo',
    },
    tr: {
      title: 'Öğrenme Panelim', tabCourses: 'Kurslarım', tabVoice: 'AI Ses Dakikaları', cards: 'Kelime Kartları', settings: 'Hesap ayarları',
      loading: 'Hesabın yükleniyor…', login: 'Giriş yap', signedOut: 'Kurslarını, ilerlemeni ve kartlarını görmek için giriş yap.',
      confirm: 'Kurs hesabını açmak için e-postanı onayla.', unavailable: 'Hesabın yüklenemedi.',
      reload: 'Tekrar dene', continue: 'Kursa devam et →', expires: 'Erişim bitişi', voice: 'Kalan AI Ses süresi',
      paid: 'Ödenen tutar', term: 'Erişim süresi', remaining: 'Kalan gün',
      statCourses: 'Aktif kurslar', statVoice: 'AI Ses bakiyesi', buyMinutesBtn: '+ Dakika ekle',
      days: c => `${c} gün`,
      speaking: (m, s) => `${m} dk ${String(s).padStart(2, '0')} sn`,
      progress: (done, total) => `${total} dersten ${done} tamamlandı`,
      noCourses: 'Henüz aktif kurs satın alımın yok.', browse: 'Kursları incele',
      ssBadge: 'SELF-STUDY KÜTÜPHANESİ AÇIK', ssTitle: 'Self-Study Kütüphanesi (668+ ders)',
      ssDesc: 'Gramer, Kelime, Dinleme, Okuma, Yazma ve 362 kitap bölümü tamamen açık.',
      ssBtn: 'Self-Study Kütüphanesini Aç →', ssDeskBtn: 'Self-Study Paneli (Kitaplar ve İlerleme) →',
      calloutTitle: 'AI ile daha fazla konuşma pratiği yapmak ister misin?',
      calloutDesc: 'İstediğin zaman +60 veya +120 dakika ekle — 90 gün geçerli tek seferlik ödeme, abonelik yok.',
      calloutBtn: 'AI Ses dakikası satın al →',
      vpTitle: 'Ekstra AI Ses Dakikaları', vpSub: 'Tüm kurslarında, Self-Study ve Talk to AI içinde geçerli. 90 gün geçerli tek seferlik ödeme, otomatik yenileme yok.',
      vpCourseBal: 'Kurslara dahil', vpExtraBal: 'Ekstra paketler', vpTotalBal: 'Toplam bakiye',
      pack60: '+60 dakika', pack120: '+120 dakika', bestValue: 'En avantajlı',
      packOnce: 'tek seferlik · 90 gün · abonelik yok',
      packPerks60: ['60 tam dakika 7/24 canlı AI Ses Koçu', 'Tüm kurslarda ve Self-Study’de geçerli', '90 gün geçerli · Tek seferlik ödeme'],
      packPerks120: ['120 tam dakika 7/24 canlı AI Ses Koçu', 'Dakika başına en avantajlı fiyat (−%10)', 'Tüm kurslarda ve Self-Study’de geçerli · 90 gün'],
      payCard: 'Visa, Mastercard veya ArCa ile öde', payMir: 'MIR ile öde',
      openingPay: 'Güvenli banka ödemesi açılıyor…', checkingPay: 'Ödemen banka ile doğrulanıyor…',
      payAdded: 'Ödeme onaylandı! Ekstra AI Ses dakikaların bakiyene eklendi.',
      payPending: 'Banka onayı bekleniyor…', checkPay: 'Durumu kontrol et',
      payFailed: 'Ödeme tamamlanmadı. Lütfen tekrar dene.', payErr: 'Ödeme sayfası şu an açılamadı.',
      cardAccess: 'Kelime kartları aktif kursla birlikte açılır.', cardError: 'Kelime kartların yüklenemedi.',
      password: 'Şifre değiştir', newPassword: 'Yeni şifre', confirmPassword: 'Şifreyi onayla', savePassword: 'Şifreyi kaydet',
      minLength: 'En az altı karakter kullan.', mismatch: 'Şifreler eşleşmiyor.',
      saved: 'Şifre güncellendi.', saveError: 'Şifre güncellenemedi.',
      saving: 'Kaydediliyor…', billing: 'Ödemeler ve makbuzlar', selfStudy: 'Self-Study alanı',
      activeCourseTag: 'Aktif kurs',
    },
  };

  let language = (() => {
    try {
      const saved = (localStorage.getItem('evo_lesson_language') || document.documentElement.lang || 'en').toLowerCase().slice(0, 2);
      return SUPPORTED_LANGS.includes(saved) ? saved : 'en';
    } catch { return 'en'; }
  })();
  let fxData = FALLBACK_FX;
  let currentCurrency = 'USD';

  const root = document.createElement('section');
  root.id = 'evo-course-account';
  root.lang = language;
  script.before(root);

  const t = () => locales[language] || locales.en;
  const escape = v => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const readJson = k => { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch { return null; } };
  const writeJson = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const login = '/login?tab=login&next=' + encodeURIComponent('/courses-account');
  const courseIndex = Object.entries(products);
  const qp = new URLSearchParams(location.search);

  let client, user, courses = [], cardStudy, tab = 'courses', viewVersion = 0, cardLibrary, legacyAccess = false;
  let voiceSummary = null, selfStudyState = null;
  let voiceNotice = '', voiceNoticeKind = 'info', pendingVoicePayId = null, resumeVoiceUrl = null;

  async function loadFx() {
    const cached = readJson(FX_CACHE_KEY);
    if (cached && cached.fetchedAt && Date.now() - cached.fetchedAt < FX_CACHE_MS && cached.data?.amdPerUnit) {
      fxData = cached.data;
    } else {
      try {
        const res = await fetch(FX_URL, { method: 'GET', cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json?.amdPerUnit?.USD) {
            fxData = json;
            writeJson(FX_CACHE_KEY, { fetchedAt: Date.now(), data: fxData });
          }
        }
      } catch {}
    }
    const saved = readJson(FX_PREF_KEY);
    const valid = c => c && Object.prototype.hasOwnProperty.call(FORMATTERS, c);
    if (valid(saved)) currentCurrency = saved;
    else if (valid(fxData?.defaultCurrency)) currentCurrency = fxData.defaultCurrency;
    else currentCurrency = 'USD';
  }

  function formatAmd(amd) {
    const code = Object.prototype.hasOwnProperty.call(FORMATTERS, currentCurrency) ? currentCurrency : 'USD';
    const rate = fxData?.amdPerUnit?.[code] || FALLBACK_FX.amdPerUnit[code] || 1;
    const val = code === 'AMD' ? amd : amd / rate;
    return FORMATTERS[code](val);
  }

  function validateBankUrl(value) {
    try {
      const u = new URL(value);
      return u.protocol === 'https:' && ['epg.arca.am', 'payment.vtb.am', 'gatepaysecure.com'].includes(u.hostname) &&
        !u.username && !u.password && !u.port ? u.href : null;
    } catch { return null; }
  }

  async function invokeFn(name, body) {
    const res = await client.functions.invoke(name, { body });
    if (res.error) {
      const details = await res.error.context?.json?.().catch(() => null);
      const err = new Error(details?.error || 'request_failed');
      err.paymentId = details?.payment_id || null;
      throw err;
    }
    return res.data;
  }

  function status(message, action = '') {
    root.innerHTML = `<div class="eca-status"><h1>${escape(t().title)}</h1><p role="status">${escape(message)}</p>${action}</div>`;
  }

  function clientReady() {
    return new Promise((resolve, reject) => {
      const started = Date.now();
      const poll = () => {
        const ready = [window.supabaseClient, window.evoSupabase, window.supabase, window.sb]
          .find(candidate => candidate?.auth?.getUser && candidate?.rpc && candidate?.functions?.invoke);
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

  function totalVoiceSeconds() {
    if (voiceSummary && typeof voiceSummary.total_seconds_left === 'number') {
      return Math.max(0, Math.floor(voiceSummary.total_seconds_left));
    }
    return courses.reduce((acc, c) => acc + Math.max(0, Math.floor(Number(c.state.voice_remaining) || 0)), 0);
  }

  function fmtSpeak(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    return t().speaking(Math.floor(s / 60), s % 60);
  }

  function renderBrands() {
    return `<div class="eca-brands" aria-label="Accepted payment cards">
      <span class="eca-brand-chip"><svg viewBox="0 0 60 20" aria-hidden="true"><text x="0" y="16" fill="#1434CB" font-family="system-ui,Arial,sans-serif" font-weight="900" font-style="italic" font-size="18">VISA</text></svg></span>
      <span class="eca-brand-chip"><svg viewBox="0 0 32 20" aria-hidden="true"><circle cx="11" cy="10" r="8" fill="#EB001B"/><circle cx="21" cy="10" r="8" fill="#F79E1B" fill-opacity=".92"/></svg>Mastercard</span>
      <span class="eca-brand-chip"><svg viewBox="0 0 54 20" aria-hidden="true"><text x="0" y="16" fill="#0F57AB" font-family="system-ui,Arial,sans-serif" font-weight="900" font-style="italic" font-size="17">ArCa</text></svg></span>
      <span class="eca-brand-chip"><svg viewBox="0 0 44 20" aria-hidden="true"><text x="0" y="16" fill="#0F754E" font-family="system-ui,Arial,sans-serif" font-weight="900" font-size="17">MIR</text></svg></span>
    </div>`;
  }

  function courseCard({ product, state, completed, total }) {
    const L = t();
    const [, route, name, code] = products[product];
    const date = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'Asia/Yerevan' })
      .format(new Date(state.ends_at));
    const seconds = Math.max(0, Math.floor(Number(state.voice_remaining) || 0));
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    const cost = new Intl.NumberFormat(language).format(state.amount_amd) + ' AMD';
    return `<article class="eca-course">
      <div class="eca-course-study">
        <span class="eca-level-chip">${escape(code)} · ${escape(L.activeCourseTag)}</span>
        <h2>${escape(name)}</h2>
        <div class="eca-progress-wrap">
          <div class="eca-progress-head"><span>${escape(L.progress(completed, total))}</span><span class="eca-progress-pct">${pct}%</span></div>
          <progress value="${completed}" max="${total}"></progress>
        </div>
        <div class="eca-course-actions">
          <a class="eca-primary" href="${route}">${escape(L.continue)}</a>
          <button type="button" class="eca-secondary" data-eca-go-voice>${escape(L.buyMinutesBtn)}</button>
        </div>
      </div>
      <dl class="eca-course-details">
        <div><dt>${escape(L.paid)}</dt><dd>${escape(cost)}</dd></div>
        <div><dt>${escape(L.term)}</dt><dd>${escape(L.days(state.access_days))}</dd></div>
        <div><dt>${escape(L.expires)}</dt><dd>${escape(date)}</dd></div>
        <div><dt>${escape(L.remaining)}</dt><dd>${escape(new Intl.NumberFormat(language).format(state.days_left))}</dd></div>
        <div><dt>${escape(L.voice)}</dt><dd>${escape(fmtSpeak(seconds))}</dd></div>
      </dl>
    </article>`;
  }

  function selfStudyCard() {
    if (!selfStudyState?.paid || !selfStudyState?.ends_at) return '';
    const L = t();
    const date = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'Asia/Yerevan' })
      .format(new Date(selfStudyState.ends_at));
    return `<article class="eca-course is-gift">
      <div class="eca-course-study">
        <span class="eca-level-chip">🎁 ${escape(L.ssBadge)}</span>
        <h2>${escape(L.ssTitle)}</h2>
        <p class="eca-course-desc">${escape(L.ssDesc)}</p>
        <div class="eca-course-actions">
          <a class="eca-primary" href="/personal-account?workspace=self-study">${escape(L.ssDeskBtn)}</a>
          <a class="eca-secondary" href="/self-study-access">${escape(L.ssBtn)}</a>
        </div>
      </div>
      <dl class="eca-course-details">
        <div><dt>${escape(L.expires)}</dt><dd>${escape(date)}</dd></div>
        <div><dt>${escape(L.voice)}</dt><dd>${escape(fmtSpeak(totalVoiceSeconds()))}</dd></div>
      </dl>
    </article>`;
  }

  function renderVoicePanel(panel) {
    const L = t();
    const courseSecs = Number(voiceSummary?.course_seconds_left || 0);
    const extraSecs = Number(voiceSummary?.topup_seconds_left || 0);
    const totalSecs = totalVoiceSeconds();
    const curPills = CUR_ORDER.map(c =>
      `<button type="button" class="eca-cur-pill ${c === currentCurrency ? 'is-active' : ''}" data-eca-cur="${c}">${c}</button>`
    ).join('');

    const noticeHtml = voiceNotice
      ? `<div class="eca-notice is-${voiceNoticeKind}">
          <span>${escape(voiceNotice)}</span>
          ${resumeVoiceUrl ? `<a class="eca-primary" style="min-height:36px;padding:6px 14px;" href="${escape(resumeVoiceUrl)}">${escape(L.payCard)}</a>` : ''}
          ${pendingVoicePayId ? `<button type="button" class="eca-secondary" style="min-height:36px;padding:6px 14px;" data-eca-verify-vp="${escape(pendingVoicePayId)}">${escape(L.checkPay)}</button>` : ''}
        </div>`
      : '';

    panel.innerHTML = `<div class="eca-voice-panel">
      <div class="eca-vp-header">
        <div>
          <h2>🎙️ ${escape(L.vpTitle)}</h2>
          <p>${escape(L.vpSub)}</p>
        </div>
        <div class="eca-cur-bar" aria-label="Currency">${curPills}</div>
      </div>

      <div class="eca-vp-balance-bar">
        <div class="eca-vp-metric"><small>${escape(L.vpCourseBal)}</small><strong>${escape(fmtSpeak(courseSecs))}</strong></div>
        <div class="eca-vp-metric"><small>${escape(L.vpExtraBal)}</small><strong>${escape(fmtSpeak(extraSecs))}</strong></div>
        <div class="eca-vp-metric is-total"><small>${escape(L.vpTotalBal)}</small><strong>${escape(fmtSpeak(totalSecs))}</strong></div>
      </div>

      ${noticeHtml}

      <div class="eca-vp-grid">
        <div class="eca-vp-card">
          <div class="eca-vp-top"><span class="eca-vp-title">${escape(L.pack60)}</span></div>
          <div class="eca-vp-price">${escape(formatAmd(2500))}</div>
          <div class="eca-vp-sub"><strong>2,500 AMD</strong> · ${escape(L.packOnce)}</div>
          <ul class="eca-vp-perks">${L.packPerks60.map(p => `<li>✓ ${escape(p)}</li>`).join('')}</ul>
          <div class="eca-vp-btns">
            <button type="button" class="eca-primary" data-eca-buy="evo_voice_pack_60" data-eca-prov="fastbank">${escape(L.payCard)}</button>
            <button type="button" class="eca-secondary" data-eca-buy="evo_voice_pack_60" data-eca-prov="vtb">${escape(L.payMir)}</button>
          </div>
        </div>

        <div class="eca-vp-card is-best">
          <div class="eca-vp-top"><span class="eca-vp-title">${escape(L.pack120)}</span><span class="eca-vp-badge">${escape(L.bestValue)}</span></div>
          <div class="eca-vp-price">${escape(formatAmd(4500))}</div>
          <div class="eca-vp-sub"><strong>4,500 AMD</strong> · ${escape(L.packOnce)}</div>
          <ul class="eca-vp-perks">${L.packPerks120.map(p => `<li>✓ ${escape(p)}</li>`).join('')}</ul>
          <div class="eca-vp-btns">
            <button type="button" class="eca-primary" data-eca-buy="evo_voice_pack_120" data-eca-prov="fastbank">${escape(L.payCard)}</button>
            <button type="button" class="eca-secondary" data-eca-buy="evo_voice_pack_120" data-eca-prov="vtb">${escape(L.payMir)}</button>
          </div>
        </div>
      </div>

      ${renderBrands()}
    </div>`;
  }

  function stopCards() {
    viewVersion++;
    cardStudy?.suspend();
    cardStudy = null;
  }

  function loadCardLibrary() {
    if (!cardLibrary) {
      cardLibrary = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = asset('flashcards.js');
        s.onload = resolve;
        s.onerror = () => { s.remove(); reject(Error('Card library unavailable')); };
        document.head.append(s);
      }).catch(error => { cardLibrary = null; throw error; });
    }
    return cardLibrary;
  }

  async function showCards(panel, version) {
    const L = t();
    if (!courses.length) {
      panel.innerHTML = `<div class="eca-status"><p>${escape(L.cardAccess)}</p></div>`;
      return;
    }
    panel.innerHTML = `<div class="eca-status"><p role="status">${escape(L.loading)}</p></div>`;
    try {
      await loadCardLibrary();
      if (version !== viewVersion) return;
      const { owner, cards } = await window.EvoA1Cards.list(client);
      if (version !== viewVersion) return;
      if (owner !== user.id) throw Error('Card owner changed');
      cardStudy = window.EvoFlashcardStudy.create({
        owner, locale: () => (['en', 'ru', 'hy'].includes(language) ? language : 'en'),
        onStar: (card, starred) => window.EvoA1Cards.setStar(client, owner, card.id, starred),
      });
      const host = document.createElement('div');
      host.setAttribute('data-card-study', '');
      panel.replaceChildren(host);
      cardStudy.setDeck(cards);
      cardStudy.mount(host);
    } catch {
      if (version !== viewVersion) return;
      panel.innerHTML = `<div class="eca-status"><p role="status">${escape(L.cardError)}</p><button type="button" class="eca-primary">${escape(L.reload)}</button></div>`;
      panel.querySelector('button').onclick = () => showCards(panel, version);
    }
  }

  function settings(panel) {
    const L = t();
    panel.innerHTML = `<div class="eca-settings-layout">
      <div class="eca-settings">
        <h2>${escape(L.password)}</h2>
        <div class="eca-email-badge">${escape(user.email)}</div>
        <form>
          <label>${escape(L.newPassword)}<input type="password" name="password" autocomplete="new-password" required minlength="6"></label>
          <label>${escape(L.confirmPassword)}<input type="password" name="confirm" autocomplete="new-password" required minlength="6"></label>
          <button type="submit" class="eca-primary">${escape(L.savePassword)}</button>
          <p role="status"></p>
        </form>
      </div>
      <div class="eca-settings-links">
        <a class="eca-link-row" href="/billing">${escape(L.billing)}<span aria-hidden="true"></span></a>
        <button type="button" class="eca-link-row" data-eca-go-voice>🎙️ ${escape(L.tabVoice)}<span aria-hidden="true"></span></button>
        ${(legacyAccess || selfStudyState?.paid) ? `<a class="eca-link-row" href="/personal-account?workspace=self-study">${escape(L.selfStudy)}<span aria-hidden="true"></span></a>` : ''}
      </div>
    </div>`;
    const form = panel.querySelector('form');
    form.onsubmit = async event => {
      event.preventDefault();
      const password = form.elements.password.value;
      const message = form.querySelector('[role="status"]');
      if (password.length < 6) { message.textContent = L.minLength; return; }
      if (password !== form.elements.confirm.value) { message.textContent = L.mismatch; return; }
      const submit = form.querySelector('button');
      const owner = user.id;
      submit.disabled = true;
      message.textContent = L.saving;
      try {
        const verified = await client.auth.getUser();
        if (verified.error || verified.data?.user?.id !== owner) throw Error('Account changed');
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        form.reset();
        message.textContent = L.saved;
      } catch {
        message.textContent = L.saveError;
      } finally {
        submit.disabled = false;
      }
    };
  }

  async function verifyVoicePayment(paymentId) {
    const L = t();
    tab = 'voice';
    voiceNotice = L.checkingPay;
    voiceNoticeKind = 'info';
    pendingVoicePayId = paymentId;
    resumeVoiceUrl = null;
    render();
    try {
      const res = await invokeFn('evo-one-time-payment-status', { payment_id: paymentId });
      if (res?.paid && res?.processed) {
        voiceNotice = L.payAdded;
        voiceNoticeKind = 'ok';
        pendingVoicePayId = null;
        resumeVoiceUrl = null;
        const clean = new URL(location.href);
        ['payment', 'payment_id', 'voice_pack'].forEach(k => clean.searchParams.delete(k));
        history.replaceState({}, document.title, clean.pathname + clean.search + clean.hash);
        const vRes = await client.rpc('evo_voice_balance_summary').catch(() => ({ data: null }));
        if (vRes?.data) voiceSummary = vRes.data;
        render();
        return;
      }
      if (res?.status === 'failed') {
        voiceNotice = L.payFailed;
        voiceNoticeKind = 'err';
        pendingVoicePayId = null;
        render();
        return;
      }
      voiceNotice = L.payPending;
      voiceNoticeKind = 'info';
      resumeVoiceUrl = res?.can_resume && res?.checkout_url ? validateBankUrl(res.checkout_url) : null;
      render();
    } catch {
      voiceNotice = L.payPending;
      voiceNoticeKind = 'info';
      render();
    }
  }

  async function buyVoicePack(planKey, provider) {
    const L = t();
    voiceNotice = L.openingPay;
    voiceNoticeKind = 'info';
    pendingVoicePayId = null;
    resumeVoiceUrl = null;
    render();
    root.querySelectorAll('[data-eca-buy]').forEach(b => { b.disabled = true; });
    try {
      const data = await invokeFn('evo-create-one-time-checkout', {
        provider,
        plan_key: planKey,
        return_path: '/courses-account',
      });
      const href = data?.checkout_url ? validateBankUrl(data.checkout_url) : null;
      if (!data?.payment_id || !href) throw Error('checkout_unavailable');
      location.assign(href);
    } catch (err) {
      if (err?.paymentId) {
        await verifyVoicePayment(err.paymentId);
        return;
      }
      voiceNotice = L.payErr;
      voiceNoticeKind = 'err';
      render();
    }
  }

  function render() {
    const L = t();
    const tabMap = [
      ['courses', L.tabCourses],
      ['voice', '🎙️ ' + L.tabVoice],
      ['cards', L.cards],
      ['settings', L.settings],
    ];
    const langPills = SUPPORTED_LANGS.map(code =>
      `<button type="button" class="eca-lang-pill ${code === language ? 'is-active' : ''}" data-eca-lang="${code}">${code.toUpperCase()}</button>`
    ).join('');

    root.lang = language;
    root.innerHTML = `<header class="eca-hero">
        <div class="eca-hero-left">
          <h1>${escape(L.title)}</h1>
          <div class="eca-user-row">
            <span class="eca-user-pill">👤 ${escape(user?.email || '')}</span>
            <div class="eca-lang-pills" aria-label="Language">${langPills}</div>
          </div>
        </div>
        <div class="eca-hero-stats">
          <div class="eca-stat-tile">
            <span class="eca-stat-label">${escape(L.statCourses)}</span>
            <span class="eca-stat-val">${courses.length}</span>
          </div>
          <div class="eca-stat-tile is-voice">
            <div>
              <span class="eca-stat-label">${escape(L.statVoice)}</span>
              <span class="eca-stat-val">${escape(fmtSpeak(totalVoiceSeconds()))}</span>
            </div>
            <button type="button" class="eca-hero-buy" data-eca-go-voice>${escape(L.buyMinutesBtn)}</button>
          </div>
        </div>
      </header>
      <nav class="eca-nav" aria-label="${escape(L.title)}">${tabMap.map(([key, label]) =>
        `<button type="button" data-eca-tab="${key}" aria-pressed="${tab === key}">${escape(label)}</button>`).join('')}</nav>
      <div class="eca-panel"></div>`;

    const panel = root.querySelector('.eca-panel');
    if (tab === 'cards') return showCards(panel, viewVersion);
    if (tab === 'voice') return renderVoicePanel(panel);
    if (tab === 'settings') return settings(panel);

    const ssHtml = selfStudyCard();
    const voiceCallout = `<div class="eca-voice-callout">
      <div><h3>🎙️ ${escape(L.calloutTitle)}</h3><p>${escape(L.calloutDesc)}</p></div>
      <button type="button" class="eca-primary" data-eca-go-voice>${escape(L.calloutBtn)}</button>
    </div>`;

    panel.innerHTML = (courses.length || ssHtml)
      ? `<div class="eca-courses">${courses.map(courseCard).join('')}${ssHtml}${voiceCallout}</div>`
      : `<div class="eca-status"><p>${escape(L.noCourses)}</p><a class="eca-primary" href="/find-your-level">${escape(L.browse)}</a></div>`;
  }

  root.addEventListener('click', ev => {
    const tabBtn = ev.target.closest?.('[data-eca-tab]');
    if (tabBtn) {
      const next = tabBtn.dataset.ecaTab;
      if (next && next !== tab) {
        tab = next;
        stopCards();
        render();
        root.querySelector('[aria-pressed="true"]')?.focus();
      }
      return;
    }
    if (ev.target.closest?.('[data-eca-go-voice]')) {
      tab = 'voice';
      stopCards();
      render();
      root.querySelector('.eca-voice-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const langBtn = ev.target.closest?.('[data-eca-lang]');
    if (langBtn) {
      const next = langBtn.dataset.ecaLang;
      if (SUPPORTED_LANGS.includes(next)) {
        language = next;
        try { localStorage.setItem('evo_lesson_language', next); } catch {}
        stopCards();
        render();
      }
      return;
    }
    const curBtn = ev.target.closest?.('[data-eca-cur]');
    if (curBtn) {
      const next = curBtn.dataset.ecaCur;
      if (Object.prototype.hasOwnProperty.call(FORMATTERS, next)) {
        currentCurrency = next;
        writeJson(FX_PREF_KEY, next);
        render();
      }
      return;
    }
    const buyBtn = ev.target.closest?.('[data-eca-buy]');
    if (buyBtn && !buyBtn.disabled) {
      void buyVoicePack(buyBtn.dataset.ecaBuy, buyBtn.dataset.ecaProv);
      return;
    }
    const verifyBtn = ev.target.closest?.('[data-eca-verify-vp]');
    if (verifyBtn) {
      void verifyVoicePayment(verifyBtn.dataset.ecaVerifyVp);
    }
  });

  function signedOut(message = t().signedOut) {
    stopCards();
    user = null;
    courses = [];
    status(message, `<a class="eca-primary" href="${login}">${escape(t().login)}</a>`);
  }

  async function load() {
    status(t().loading);
    await loadFx();
    client = await clientReady();
    const { data, error } = await client.auth.getUser();
    const account = data?.user;
    if (error && error.name !== 'AuthSessionMissingError') throw error;
    if (!account?.id || account.is_anonymous) return signedOut();
    if (!account.email_confirmed_at) return signedOut(t().confirm);
    user = account;
    const version = ++viewVersion;
    client.auth.onAuthStateChange?.((event, session) => {
      if (event === 'SIGNED_OUT' || (session?.user?.id && session.user.id !== user?.id)) signedOut();
    });

    const [access, progress, catalog, voiceRes, ssRes] = await Promise.all([
      client.rpc('evo_get_access_status'),
      client.from('user_course_state').select('course_id,payload').eq('user_id', user.id)
        .in('course_id', courseIndex.map(([, [id]]) => id)),
      fetch(asset('../course-launch-20261204/catalog.json'), { credentials: 'omit' }).then(r => {
        if (!r.ok) throw Error('Course catalog unavailable');
        return r.json();
      }),
      client.rpc('evo_voice_balance_summary').then(r => r.data).catch(() => null),
      invokeFn('evo-course-launch', { product: 'self-study', action: 'state', language }).catch(() => null),
    ]);

    if (version !== viewVersion) return;
    if (access.error || !Array.isArray(access.data?.purchased_courses)) throw Error('Course access unavailable');
    if (progress.error) throw progress.error;

    legacyAccess = access.data.has_access === true;
    voiceSummary = voiceRes;
    selfStudyState = ssRes;

    const byId = new Map((progress.data || []).map(row => [row.course_id, row]));
    courses = access.data.purchased_courses.filter(state => Object.hasOwn(products, state.product)).map(state => {
      const product = state.product;
      const total = catalog[product].topics.length;
      return { product, state, total, completed: completedLessons(state, byId.get(products[product][0]), total) };
    });

    const retPay = qp.get('payment_id');
    if (retPay && qp.get('voice_pack') === '1') {
      await verifyVoicePayment(retPay);
      return;
    }
    if (qp.get('tab') === 'voice') tab = 'voice';
    render();
  }

  load().catch(() => status(t().unavailable,
    `<a class="eca-primary" href="${escape(location.pathname)}">${escape(t().reload)}</a>`));
})();
