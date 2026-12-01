/* evo-course-card-editor-20261201-r2 */
(function (root) {
  'use strict';
  const pageSize = 200;

  async function signedInUser(client) {
    if (!client) return null;
    const { data, error } = await client.auth.getUser();
    if (error && error.name !== 'AuthSessionMissingError') throw error;
    const user = data?.user;
    return user?.id && !user.is_anonymous ? user : null;
  }

  async function count(client) {
    const user = await signedInUser(client);
    if (!user) return { owner: null, count: null };
    const { count, error } = await client.from('cards').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id);
    if (error) throw error;
    return { owner: user.id, count };
  }

  async function list(client) {
    const user = await signedInUser(client);
    if (!user) return { owner: null, cards: [] };

    const cards = [];
    for (let start = 0; ; start += pageSize) {
      const { data, error } = await client.from('cards').select('id,word,translation,starred,module_id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }).order('id', { ascending: false })
        .range(start, start + pageSize - 1);
      if (error) throw error;
      for (const item of data || []) {
        const word = String(item.word || '').trim();
        const translation = String(item.translation || '').trim();
        if (item.id && word) cards.push({ id: item.id, word, translation, starred: Boolean(item.starred), module_id: item.module_id });
      }
      if (!data || data.length < pageSize) break;
    }
    return { owner: user.id, cards };
  }

  async function setStar(client, owner, cardId, starred) {
    const user = await signedInUser(client);
    if (!user || user.id !== owner) throw Error('Sign in to update cards');
    const { data, error } = await client.from('cards').update({ starred })
      .eq('user_id', owner).eq('id', cardId).select('id').maybeSingle();
    if (error || !data) throw error || Error('Card not found');
  }

  const api = { list, count, setStar };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.EvoA1Cards = api;
})(globalThis);

(function(root){
  'use strict';
  const copy={
    en:['Add card','Edit card','English word or phrase','Translation','Module','Save','Cancel','Enter the word and its translation.','This word is already in the selected module.','Could not save the card. Try again.','Card saved.','Could not load modules. Try again.'],
    ru:['Добавить карточку','Редактировать карточку','Английское слово или фраза','Перевод','Модуль','Сохранить','Отмена','Введите слово и его перевод.','В этом модуле уже есть такое слово.','Не удалось сохранить карточку. Попробуйте ещё раз.','Карточка сохранена.','Не удалось загрузить модули. Попробуйте ещё раз.'],
    hy:['Ավելացնել քարտ','Խմբագրել քարտը','Անգլերեն բառ կամ արտահայտություն','Թարգմանություն','Մոդուլ','Պահպանել','Չեղարկել','Մուտքագրեք բառն ու թարգմանությունը։','Այս բառը արդեն կա ընտրված մոդուլում։','Քարտը չպահպանվեց։ Կրկին փորձեք։','Քարտը պահպանվեց։','Մոդուլները չբեռնվեցին։ Կրկին փորձեք։'],
    es:['Añadir tarjeta','Editar tarjeta','Palabra o frase en inglés','Traducción','Módulo','Guardar','Cancelar','Escribe la palabra y su traducción.','La palabra ya existe en ese módulo.','No se pudo guardar la tarjeta. Inténtalo de nuevo.','Tarjeta guardada.','No se pudieron cargar los módulos. Inténtalo de nuevo.'],
    pt:['Adicionar cartão','Editar cartão','Palavra ou frase em inglês','Tradução','Módulo','Salvar','Cancelar','Digite a palavra e a tradução.','A palavra já existe neste módulo.','Não foi possível salvar o cartão. Tente novamente.','Cartão salvo.','Não foi possível carregar os módulos. Tente novamente.'],
    de:['Karte hinzufügen','Karte bearbeiten','Englisches Wort oder englischer Ausdruck','Übersetzung','Modul','Speichern','Abbrechen','Gib das Wort und seine Übersetzung ein.','Dieses Wort gibt es bereits in diesem Modul.','Die Karte konnte nicht gespeichert werden. Versuche es erneut.','Karte gespeichert.','Die Module konnten nicht geladen werden. Versuche es erneut.'],
    fr:['Ajouter une carte','Modifier la carte','Mot ou expression en anglais','Traduction','Module','Enregistrer','Annuler','Saisissez le mot et sa traduction.','Ce mot figure déjà dans ce module.','Impossible d’enregistrer la carte. Réessayez.','Carte enregistrée.','Impossible de charger les modules. Réessayez.'],
    it:['Aggiungi scheda','Modifica scheda','Parola o espressione in inglese','Traduzione','Modulo','Salva','Annulla','Inserisci la parola e la traduzione.','La parola è già presente in questo modulo.','Impossibile salvare la scheda. Riprova.','Scheda salvata.','Impossibile caricare i moduli. Riprova.'],
    'zh-Hans':['添加卡片','编辑卡片','英文单词或短语','译文','模块','保存','取消','请输入单词和译文。','此模块中已有该单词。','无法保存卡片。请重试。','卡片已保存。','无法加载模块。请重试。'],
    ja:['カードを追加','カードを編集','英単語またはフレーズ','訳','モジュール','保存','キャンセル','単語と訳を入力してください。','この単語は選択したモジュールにあります。','保存できませんでした。もう一度お試しください。','カードを保存しました。','モジュールを読み込めませんでした。もう一度お試しください。'],
    ko:['카드 추가','카드 수정','영어 단어나 구절','번역','모듈','저장','취소','단어와 번역을 입력하세요.','선택한 모듈에 이미 있는 단어입니다.','카드를 저장하지 못했습니다. 다시 시도하세요.','카드를 저장했습니다.','모듈을 불러오지 못했습니다. 다시 시도하세요.'],
    hi:['कार्ड जोड़ें','कार्ड संपादित करें','अंग्रेज़ी शब्द या वाक्यांश','अनुवाद','मॉड्यूल','सहेजें','रद्द करें','शब्द और उसका अनुवाद लिखें।','यह शब्द चुने गए मॉड्यूल में पहले से है।','कार्ड सहेजा नहीं जा सका। फिर से कोशिश करें।','कार्ड सहेज लिया गया।','मॉड्यूल लोड नहीं हुए। फिर से कोशिश करें।'],
    bn:['কার্ড যোগ করুন','কার্ড সম্পাদনা করুন','ইংরেজি শব্দ বা বাক্যাংশ','অনুবাদ','মডিউল','সংরক্ষণ করুন','বাতিল','শব্দ ও তার অনুবাদ লিখুন।','এই মডিউলে শব্দটি আগে থেকেই আছে।','কার্ড সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।','কার্ড সংরক্ষণ হয়েছে।','মডিউল লোড করা যায়নি। আবার চেষ্টা করুন।'],
    ur:['کارڈ شامل کریں','کارڈ میں ترمیم کریں','انگریزی لفظ یا فقرہ','ترجمہ','ماڈیول','محفوظ کریں','منسوخ کریں','لفظ اور اس کا ترجمہ لکھیں۔','یہ لفظ اس ماڈیول میں پہلے سے موجود ہے۔','کارڈ محفوظ نہیں ہوا۔ دوبارہ کوشش کریں۔','کارڈ محفوظ ہوگیا۔','ماڈیول لوڈ نہیں ہوئے۔ دوبارہ کوشش کریں۔'],
    ar:['أضف بطاقة','عدّل البطاقة','كلمة أو عبارة بالإنجليزية','الترجمة','الوحدة','حفظ','إلغاء','أدخل الكلمة وترجمتها.','الكلمة موجودة في الوحدة المحددة بالفعل.','تعذّر حفظ البطاقة. حاول مرة أخرى.','تم حفظ البطاقة.','تعذّر تحميل الوحدات. حاول مرة أخرى.'],
    id:['Tambah kartu','Edit kartu','Kata atau frasa bahasa Inggris','Terjemahan','Modul','Simpan','Batal','Masukkan kata dan terjemahannya.','Kata ini sudah ada di modul yang dipilih.','Kartu gagal disimpan. Coba lagi.','Kartu disimpan.','Modul gagal dimuat. Coba lagi.'],
    tr:['Kart ekle','Kartı düzenle','İngilizce kelime veya ifade','Çeviri','Modül','Kaydet','İptal','Kelimeyi ve çevirisini yazın.','Bu kelime seçilen modülde zaten var.','Kart kaydedilemedi. Tekrar deneyin.','Kart kaydedildi.','Modüller yüklenemedi. Tekrar deneyin.'],
    vi:['Thêm thẻ','Sửa thẻ','Từ hoặc cụm từ tiếng Anh','Bản dịch','Mô-đun','Lưu','Hủy','Nhập từ và bản dịch.','Từ này đã có trong mô-đun đã chọn.','Không lưu được thẻ. Hãy thử lại.','Đã lưu thẻ.','Không tải được mô-đun. Hãy thử lại.'],
    kk:['Карточка қосу','Карточканы өңдеу','Ағылшын сөзі не тіркесі','Аудармасы','Модуль','Сақтау','Бас тарту','Сөз бен аудармасын енгізіңіз.','Бұл сөз осы модульде бар.','Карточка сақталмады. Қайталап көріңіз.','Карточка сақталды.','Модульдер жүктелмеді. Қайталап көріңіз.'],
    uz:['Kartochka qo‘shish','Kartochkani tahrirlash','Inglizcha so‘z yoki ibora','Tarjima','Modul','Saqlash','Bekor qilish','So‘z va tarjimasini kiriting.','Bu so‘z tanlangan modulda bor.','Kartochkani saqlab bo‘lmadi. Qayta urinib ko‘ring.','Kartochka saqlandi.','Modullar yuklanmadi. Qayta urinib ko‘ring.'],
  };
  const keys=['addCard','editCard','word','translation','module','save','cancel','missing','duplicate','saveError','saved','moduleError'];
  const moduleCopy={
    en:['New module','Module name','Create','No modules yet','Could not create the module. Try again.','Retry'],
    ru:['Новый модуль','Название модуля','Создать','Модулей пока нет','Не удалось создать модуль. Попробуйте ещё раз.','Повторить'],
    hy:['Նոր մոդուլ','Մոդուլի անունը','Ստեղծել','Մոդուլներ դեռ չկան','Մոդուլը չստեղծվեց։ Կրկին փորձեք։','Կրկին փորձել'],
    es:['Nuevo módulo','Nombre del módulo','Crear','Aún no hay módulos','No se pudo crear el módulo. Inténtalo de nuevo.','Reintentar'],
    pt:['Novo módulo','Nome do módulo','Criar','Ainda não há módulos','Não foi possível criar o módulo. Tente novamente.','Tentar novamente'],
    de:['Neues Modul','Modulname','Erstellen','Noch keine Module','Das Modul konnte nicht erstellt werden. Versuche es erneut.','Erneut versuchen'],
    fr:['Nouveau module','Nom du module','Créer','Aucun module pour le moment','Impossible de créer le module. Réessayez.','Réessayer'],
    it:['Nuovo modulo','Nome del modulo','Crea','Nessun modulo per ora','Impossibile creare il modulo. Riprova.','Riprova'],
    'zh-Hans':['新建模块','模块名称','创建','暂无模块','无法创建模块。请重试。','重试'],
    ja:['新しいモジュール','モジュール名','作成','モジュールはまだありません','モジュールを作成できませんでした。もう一度お試しください。','再試行'],
    ko:['새 모듈','모듈 이름','만들기','아직 모듈이 없습니다','모듈을 만들지 못했습니다. 다시 시도하세요.','다시 시도'],
    hi:['नया मॉड्यूल','मॉड्यूल का नाम','बनाएँ','अभी कोई मॉड्यूल नहीं है','मॉड्यूल नहीं बन सका। फिर से कोशिश करें।','फिर से कोशिश करें'],
    bn:['নতুন মডিউল','মডিউলের নাম','তৈরি করুন','এখনও কোনো মডিউল নেই','মডিউল তৈরি করা যায়নি। আবার চেষ্টা করুন।','আবার চেষ্টা করুন'],
    ur:['نیا ماڈیول','ماڈیول کا نام','بنائیں','ابھی کوئی ماڈیول نہیں ہے','ماڈیول نہیں بن سکا۔ دوبارہ کوشش کریں۔','دوبارہ کوشش کریں'],
    ar:['وحدة جديدة','اسم الوحدة','إنشاء','لا توجد وحدات بعد','تعذّر إنشاء الوحدة. حاول مرة أخرى.','أعد المحاولة'],
    id:['Modul baru','Nama modul','Buat','Belum ada modul','Modul gagal dibuat. Coba lagi.','Coba lagi'],
    tr:['Yeni modül','Modül adı','Oluştur','Henüz modül yok','Modül oluşturulamadı. Tekrar deneyin.','Tekrar dene'],
    vi:['Mô-đun mới','Tên mô-đun','Tạo','Chưa có mô-đun','Không tạo được mô-đun. Hãy thử lại.','Thử lại'],
    kk:['Жаңа модуль','Модуль атауы','Жасау','Модульдер әлі жоқ','Модуль жасалмады. Қайталап көріңіз.','Қайта көру'],
    uz:['Yangi modul','Modul nomi','Yaratish','Hozircha modullar yo‘q','Modulni yaratib bo‘lmadi. Qayta urinib ko‘ring.','Qayta urinib ko‘rish'],
  };
  const moduleKeys=['newModule','moduleName','create','noModules','createError','retry'];
  const label=(locale,key)=>keys.includes(key)?(copy[locale]||copy.en)[keys.indexOf(key)]:
    (moduleCopy[locale]||moduleCopy.en)[moduleKeys.indexOf(key)];
  function activeClient(){
    try{
      const host=root.parent;
      return [host.supabaseClient,host.evoSupabase,host.supabase,host.sb].find(client=>client?.auth?.getUser&&client?.from);
    }catch(_){return null;}
  }
  async function assertOwner(client,owner){
    if(!client||!owner)throw Error('Sign in to manage cards');
    const {data,error}=await client.auth.getUser();
    if(error||data?.user?.id!==owner||data.user.is_anonymous)throw Error('Card owner changed');
  }
  async function modulesFor(client,owner){
    await assertOwner(client,owner);
    const {data,error}=await client.from('modules').select('id,name').eq('user_id',owner)
      .order('created_at',{ascending:true}).order('id',{ascending:true});
    if(error)throw error;
    return data||[];
  }
  async function createModule(client,owner,name){
    await assertOwner(client,owner);
    const {data,error}=await client.from('modules').insert({user_id:owner,name}).select('id,name').single();
    if(error||!data?.id)throw error||Error('Missing created module');
    return data;
  }
  async function saveCard({client,owner,id,moduleId,word,translation}){
    const fields={word:word.trim(),translation:translation.trim()};
    if(!fields.word||!fields.translation)throw Error('Missing card text');
    await assertOwner(client,owner);
    if(!id&&!moduleId){
      const modules=await modulesFor(client,owner);
      moduleId=preferredModule(modules,owner)||(await createModule(client,owner,'Module 1')).id;
    }
    const cards=client.from('cards');
    const write=id
      ?cards.update(fields).eq('id',id).eq('user_id',owner)
      :cards.insert({...fields,user_id:owner,module_id:moduleId});
    const {data,error}=await write.select('id,word,translation,starred,module_id').single();
    if(error||!data)throw error||Error('Missing card');
    return data;
  }
  const moduleStorageKey=owner=>'cards.activeModuleId:'+owner+':personal';
  const legacyModuleKey='cards.activeModuleId';
  function preferredModule(modules,owner){
    try{
      for(const key of [moduleStorageKey(owner),legacyModuleKey]){
        const preferred=root.localStorage.getItem(key);
        if(modules.some(item=>item.id===preferred))return preferred;
      }
    }catch(_){}
    return modules[0]?.id||'';
  }
  function rememberModule(owner,id){
    if(!id)return;
    root.localStorage.setItem(moduleStorageKey(owner),id);
    root.localStorage.setItem(legacyModuleKey,id);
  }
  function create(options){
    const doc=root.document;
    let dialog=null;
    function close(){
      if(!dialog)return;
      const open=dialog;
      dialog=null;
      if(open.open)open.close();
      open.remove();
    }
    function open(card,selectedModule,creatingModule=false){
      if(dialog)return;
      const client=activeClient(),owner=options.owner;
      const locale=options.locale?.()||'en',t=key=>label(locale,key);
      const props={word:card?.word||'',translation:card?.translation||''};
      const box=doc.createElement('dialog');
      dialog=box;
      box.className='ec-card-editor';
      box.lang=locale;
      box.dir=['ar','ur'].includes(locale)?'rtl':'ltr';
      box.setAttribute('aria-labelledby','ec-card-editor-title');
      const cardFields=`<p class="ec-card-editor-module" dir="auto" hidden></p>
        <label><span data-label="word"></span><textarea name="word" rows="2" lang="en" dir="ltr" required></textarea></label>
        <label><span data-label="translation"></span><textarea name="translation" rows="2" dir="auto" required></textarea></label>`;
      box.innerHTML=`<form>
        <h2 id="ec-card-editor-title"></h2>
        ${creatingModule?'<label><span data-label="moduleName"></span><input name="module-name" dir="auto" maxlength="100" required></label>':cardFields}
        <p role="status" data-card-editor-status hidden></p>
        <div class="ec-card-editor-actions">
          <button type="button" data-card-editor-cancel></button><button type="submit" data-card-editor-save></button>
        </div>
      </form>`;
      const form=box.querySelector('form');
      const fields=form.elements;
      const submit=box.querySelector('[data-card-editor-save]');
      const cancel=box.querySelector('[data-card-editor-cancel]');
      const status=box.querySelector('[data-card-editor-status]');
      const message=key=>{status.hidden=!key;status.textContent=key?t(key):'';};
      const stillOpen=()=>dialog===box;
      let saving=false;
      box.querySelector('h2').textContent=t(creatingModule?'newModule':card?'editCard':'addCard');
      box.querySelectorAll('[data-label]').forEach(node=>node.textContent=t(node.dataset.label));
      submit.textContent=t(creatingModule?'create':'save');
      cancel.textContent=t('cancel');
      if(!creatingModule){
        for(const [key,value] of Object.entries(props))fields.namedItem(key).value=value;
        const destination=box.querySelector('.ec-card-editor-module');
        destination.hidden=!selectedModule;
        destination.textContent=selectedModule?`${t('module')}: ${selectedModule.name}`:'';
      }
      cancel.onclick=close;
      box.addEventListener('cancel',event=>{event.preventDefault();if(!saving)close();});
      form.onsubmit=async event=>{
        event.preventDefault();
        if(saving)return;
        const word=fields.namedItem('word')?.value,translation=fields.namedItem('translation')?.value;
        const name=fields.namedItem('module-name')?.value.trim();
        if(creatingModule?!name:!word.trim()||!translation.trim()){
          message(creatingModule?'moduleName':'missing');return;
        }
        saving=true;
        [submit,cancel].forEach(button=>button.disabled=true);
        message('');
        try{
          const saved=creatingModule?await createModule(client,owner,name):
            await saveCard({client,owner,id:card?.id,moduleId:selectedModule?.id,word,translation});
          if(!stillOpen())return;
          close();
          if(creatingModule)options.onModuleCreated(saved);
          else options.onSaved(saved,Boolean(card),t('saved'));
        }catch(error){
          if(stillOpen())message(creatingModule?'createError':error?.code==='23505'?'duplicate':'saveError');
        }finally{
          saving=false;
          if(stillOpen())[submit,cancel].forEach(button=>button.disabled=false);
        }
      };
      doc.body.append(box);
      box.showModal();
      fields.namedItem(creatingModule?'module-name':'word').focus();
    }
    return {open,close};
  }
  const api={create,label,activeClient,saveCard,modulesFor,preferredModule,rememberModule,moduleStorageKey};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.EvoCourseCardEditor=api;
})(globalThis);

(function (root) {
  'use strict';
  const keys = 'englishFirst translationFirst shuffle starred speak previous next stillLearning know repeat restart autoplay stop due'.split(' ');
  const labels = {
    en: ['English first','Translation first','Shuffle','Starred only','Hear English','Previous card','Next card','Still learning','I know it','Review difficult cards','Restart round','Auto-play','Stop auto-play','Due today'],
    ru: ['Сначала английский','Сначала перевод','Перемешать','Только избранные','Прослушать английский','Предыдущая карточка','Следующая карточка','Ещё учу','Знаю','Повторить трудные карточки','Начать раунд заново','Автопоказ','Остановить автопоказ','Повторить сегодня'],
    hy: ['Նախ անգլերենը','Նախ թարգմանությունը','Խառնել','Միայն ընտրյալները','Լսել անգլերենը','Նախորդ քարտը','Հաջորդ քարտը','Դեռ սովորում եմ','Գիտեմ','Կրկնել դժվար քարտերը','Վերսկսել փուլը','Ավտոմատ ցուցադրում','Կանգնեցնել ցուցադրումը','Կրկնել այսօր'],
    es: ['Inglés primero','Traducción primero','Mezclar','Solo destacadas','Escuchar en inglés','Tarjeta anterior','Tarjeta siguiente','Sigo aprendiendo','Ya lo sé','Repasar tarjetas difíciles','Reiniciar ronda','Reproducción automática','Detener reproducción','Repasar hoy'],
    pt: ['Inglês primeiro','Tradução primeiro','Embaralhar','Só favoritas','Ouvir em inglês','Cartão anterior','Próximo cartão','Ainda estou aprendendo','Já sei','Rever cartões difíceis','Reiniciar rodada','Reprodução automática','Parar reprodução','Rever hoje'],
    de: ['Englisch zuerst','Übersetzung zuerst','Mischen','Nur markierte Karten','Englisch anhören','Vorherige Karte','Nächste Karte','Lerne ich noch','Kann ich','Schwierige Karten wiederholen','Runde neu starten','Automatische Wiedergabe','Wiedergabe stoppen','Heute wiederholen'],
    fr: ['Anglais en premier','Traduction en premier','Mélanger','Favoris uniquement','Écouter en anglais','Carte précédente','Carte suivante','En cours','Je connais','Revoir les cartes difficiles','Recommencer la série','Lecture automatique','Arrêter la lecture','À revoir aujourd’hui'],
    it: ['Prima l’inglese','Prima la traduzione','Mescola','Solo preferite','Ascolta in inglese','Scheda precedente','Scheda successiva','Sto ancora imparando','La so','Ripassa le schede difficili','Ricomincia il giro','Riproduzione automatica','Interrompi riproduzione','Da ripassare oggi'],
    'zh-Hans': ['先显示英文','先显示译文','打乱顺序','仅收藏','听英文','上一张','下一张','还在学习','我会了','复习难卡片','重新开始本轮','自动播放','停止播放','今日待复习'],
    ja: ['英語を先に表示','訳を先に表示','シャッフル','お気に入りのみ','英語を聞く','前のカード','次のカード','学習中','覚えた','難しいカードを復習','最初からやり直す','自動再生','再生を停止','今日の復習'],
    ko: ['영어 먼저','번역 먼저','섞기','즐겨찾기만','영어 듣기','이전 카드','다음 카드','아직 학습 중','알아요','어려운 카드 복습','다시 시작','자동 재생','재생 중지','오늘 복습'],
    hi: ['पहले अंग्रेज़ी','पहले अनुवाद','क्रम बदलें','केवल पसंदीदा','अंग्रेज़ी सुनें','पिछला कार्ड','अगला कार्ड','अभी सीख रहे हैं','मुझे पता है','कठिन कार्ड दोहराएँ','फिर से शुरू करें','अपने आप चलाएँ','रोकें','आज दोहराएँ'],
    bn: ['আগে ইংরেজি','আগে অনুবাদ','এলোমেলো করুন','শুধু পছন্দের কার্ড','ইংরেজি শুনুন','আগের কার্ড','পরের কার্ড','এখনও শিখছি','আমি জানি','কঠিন কার্ড আবার দেখুন','পর্ব আবার শুরু করুন','স্বয়ংক্রিয়ভাবে দেখান','বন্ধ করুন','আজ অনুশীলন করুন'],
    ur: ['پہلے انگریزی','پہلے ترجمہ','ترتیب بدلیں','صرف پسندیدہ','انگریزی سنیں','پچھلا کارڈ','اگلا کارڈ','ابھی سیکھ رہا ہوں','مجھے آتا ہے','مشکل کارڈ دہرائیں','دوبارہ شروع کریں','خودکار چلائیں','روکیں','آج دہرائیں'],
    ar: ['الإنجليزية أولًا','الترجمة أولًا','خلط الترتيب','المفضّلة فقط','استمع بالإنجليزية','البطاقة السابقة','البطاقة التالية','ما زلت أتعلم','أعرفها','راجع البطاقات الصعبة','ابدأ الجولة مجددًا','تشغيل تلقائي','أوقف التشغيل','راجع اليوم'],
    id: ['Bahasa Inggris dulu','Terjemahan dulu','Acak','Hanya favorit','Dengarkan bahasa Inggris','Kartu sebelumnya','Kartu berikutnya','Masih belajar','Sudah tahu','Ulangi kartu sulit','Mulai putaran lagi','Putar otomatis','Hentikan pemutaran','Ulangi hari ini'],
    tr: ['Önce İngilizce','Önce çeviri','Karıştır','Yalnızca favoriler','İngilizceyi dinle','Önceki kart','Sonraki kart','Hâlâ öğreniyorum','Biliyorum','Zor kartları tekrar et','Turu yeniden başlat','Otomatik oynat','Oynatmayı durdur','Bugün tekrar et'],
    vi: ['Tiếng Anh trước','Bản dịch trước','Xáo trộn','Chỉ thẻ yêu thích','Nghe tiếng Anh','Thẻ trước','Thẻ sau','Đang học','Tôi đã biết','Ôn thẻ khó','Bắt đầu lại vòng học','Tự động phát','Dừng phát','Ôn hôm nay'],
    kk: ['Алдымен ағылшынша','Алдымен аударма','Араластыру','Тек таңдаулылар','Ағылшынша тыңдау','Алдыңғы карточка','Келесі карточка','Әлі үйреніп жүрмін','Білемін','Қиын карточкаларды қайталау','Қайта бастау','Автоматты көрсету','Көрсетуді тоқтату','Бүгін қайталау'],
    uz: ['Avval inglizcha','Avval tarjima','Aralashtirish','Faqat saralanganlar','Inglizchasini tinglash','Oldingi kartochka','Keyingi kartochka','Hali o‘rganyapman','Bilaman','Qiyin kartochkalarni takrorlash','Qaytadan boshlash','Avtomatik ko‘rsatish','Ko‘rsatishni to‘xtatish','Bugun takrorlash']
  };
  const fallback = {
    flipMode:'Flip cards', recallMode:'Type', flipCard:'Flip card', answerLabel:'English',
    cardsTranslation:'Translation', typeWord:'Type the English word or phrase', check:'Check',
    showAnswer:'Show answer', continue:'Continue', correctWord:'Correct', tryAgainWord:'Here’s the answer',
    cardsEmpty:'No cards to review.', sessionDone:'Round complete', cardsCaughtUp:'No cards are due today.',
    cardsSaveError:'Could not update the card. Try again.', starCard:'Star card'
  };
  const escape = text => String(text ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
  const normalize = text => String(text).normalize('NFKC').trim().toLocaleLowerCase('en').replace(/[.!?]+$/, '');
  const languageKey = 'evo.flashcards.firstSide.v1';
  const compact = root.matchMedia('(max-width: 640px), (max-height: 520px)');

  function observeViewport() {
    if (observeViewport.installed) return;
    observeViewport.installed = true;
    let viewport;
    try { viewport = root.top.visualViewport; } catch (_) {}
    viewport ||= root.visualViewport;
    if (!viewport) return;
    const refresh = () => {
      const style = root.document.documentElement.style;
      style.setProperty('--ec-viewport-height', Math.min(root.innerHeight, Math.round(viewport.height)) + 'px');
      if (root.top === root) style.setProperty('--ec-viewport-top', Math.round(viewport.offsetTop) + 'px');
    };
    viewport.addEventListener('resize', refresh);
    viewport.addEventListener('scroll', refresh);
    root.addEventListener('resize', refresh);
    refresh();
  }

  function create(options = {}) {
    const doc = root.document;
    const preference = languageKey + (options.owner ? ':' + options.owner : '');
    const firstSide = () => {
      try { return root.localStorage.getItem(preference) === 'translation' ? 'translation' : 'english'; }
      catch (_) { return 'english'; }
    };
    let side = firstSide(), mode = 'flip', host = null, source = [], deck = [], index = 0;
    let round = 'all', starredOnly = false, shuffled = false, revealed = false, typeResult = null;
    let marks = new Map(), auto = 0, touch = null, swallowClick = false, starPending = null, notice = '', draft = '';
    let part = 0, sizeObserver = null;
    const card = () => deck[index];
    const moduleApi=root.EvoCourseCardEditor;
    let allCards=[],modules=null,moduleId='',moduleRequest=null,moduleError=false;
    const selectedModule=()=>modules?.find(item=>item.id===moduleId);
    function filterDeck(){
      source=modules?.length?allCards.filter(item=>item.module_id===moduleId):allCards;
      starredOnly=false;
      begin();
    }
    function selectModule(id){
      if(!modules?.some(item=>item.id===id))return;
      try{
        moduleApi.rememberModule(options.owner,id);
        moduleId=id;
        moduleError=false;
        filterDeck();
      }catch(_){moduleError=true;render();}
    }
    function loadModules(){
      if(!editor||moduleRequest)return moduleRequest;
      moduleError=false;
      moduleRequest=moduleApi.modulesFor(moduleApi.activeClient(),options.owner).then(items=>{
        modules=items;
        const next=moduleApi.preferredModule(items,options.owner);
        if(next)selectModule(next);else filterDeck();
      }).catch(()=>{moduleError=true;render();}).finally(()=>{moduleRequest=null;});
      render();
      return moduleRequest;
    }
    function moduleChanged(event){
      if(event.key!==moduleApi.moduleStorageKey(options.owner)||!host?.isConnected||event.newValue===moduleId)return;
      if(!modules?.some(item=>item.id===event.newValue)){void loadModules();return;}
      moduleId=event.newValue;
      filterDeck();
    }
    function moduleBar(){
      if(!editor)return '';
      let choices=modules?.map(item=>'<option value="'+escape(item.id)+'" '+(item.id===moduleId?'selected':'')+'>'+escape(item.name)+'</option>').join('');
      if(!choices)choices='<option>'+escape(t(modules?'noModules':'loading'))+'</option>';
      const status=moduleError?'<div class="ec-study-module-error" role="status">'+escape(t('moduleError'))+' '+button('load-modules','retry')+'</div>':'';
      return '<div class="ec-study-module"><select data-study-module dir="auto" aria-label="'+escape(t('module'))+'" '+(!modules?.length?'disabled':'')+'>'+choices+'</select>'+button('new-module','newModule',modules?'':'disabled')+status+'</div>';
    }
    function updateTotal(){
      const section=host?.closest('.review-card');
      const badge=section?.querySelector('.review-head .pill,.review-card > .pill');
      if(badge)badge.textContent=badge.textContent.replace(/ · [0-9]+$/u,'')+' · '+source.length;
    }
    const editor=options.owner&&moduleApi?.create({
      owner:options.owner,locale:options.locale,
      onModuleCreated(saved){
        modules.push(saved);
        selectModule(saved.id);
        host?.querySelector('[data-study-module]')?.focus({preventScroll:true});
      },
      onSaved(saved,edited,message){
        if(edited){
          const stored=allCards.find(item=>item.id===saved.id);
          if(stored)Object.assign(stored,saved);
          resetFace();
        }else{
          allCards=[saved,...allCards];
          if(!selectedModule()){
            void loadModules();
            root.dispatchEvent(new root.Event('evo:course-cards-saved'));
            return;
          }
          if(saved.module_id!==moduleId)return;
          source=[saved,...source];
          if(round==='all'&&!starredOnly){
            index=Math.min(index,deck.length);
            deck.splice(index,0,saved);
            resetFace();
          }else{
            starredOnly=false;
            begin();
            index=deck.findIndex(item=>item.id===saved.id);
          }
        }
        render();
        const status=host?.querySelector('[data-card-edit-status]');
        if(status)status.textContent=message;
        host?.querySelector('[data-study-action="'+(edited?'edit-card':'add-card')+'"]')?.focus({preventScroll:true});
        root.dispatchEvent(new root.Event('evo:course-cards-saved'));
      },
    });
    const t = key => {
      if(['addCard','editCard','module','newModule','moduleError','noModules','retry'].includes(key))return moduleApi.label(options.locale?.(),key);
      if(key==='loading')return options.copy?.('loading')||'Loading…';
      const i = keys.indexOf(key);
      return i < 0 ? options.copy?.(key) || fallback[key] || key : (labels[options.locale?.()] || labels.en)[i];
    };
    const button = (action, key, attrs = '', copy = null) =>
      `<button type="button" data-study-action="${action}" ${attrs}>${copy ?? escape(t(key))}</button>`;
    const compactButton = (action, key, glyph, attrs = '') =>
      button(action, key, `aria-label="${escape(t(key))}" title="${escape(t(key))}" ${attrs}`,
        `<span class="ec-study-icon" aria-hidden="true">${glyph}</span><span class="ec-study-label">${escape(t(key))}</span>`);

    function stop() {
      root.clearTimeout(auto);
      auto = 0;
    }
    function resetFace() {
      revealed = false;
      typeResult = null;
      notice = '';
      draft = '';
      part = 0;
    }
    function begin(kind = 'all') {
      const previous = marks;
      const candidates = kind === 'due' ? options.dueCards(source) : kind === 'retry' ?
        source.filter(item => previous.get(item.id) === false) : source;
      round = kind;
      deck = candidates.filter(item => !starredOnly || item.starred);
      if (shuffled) {
        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }
      }
      marks = new Map();
      index = 0;
      stop();
      resetFace();
      render();
    }
    function step(delta) {
      index = Math.max(0, Math.min(index + delta, deck.length));
      if (!card()) stop();
      resetFace();
      render();
    }
    function mark(known) {
      const current = card();
      if (!current || marks.get(current.id) === known) return;
      marks.set(current.id, known);
      options.onRate?.(current, known);
    }
    function speak() {
      const current = card();
      if (!current) return;
      if (root.ttsEn?.speak) return root.ttsEn.speak(current.word);
      if (!root.speechSynthesis || !root.SpeechSynthesisUtterance) return;
      root.speechSynthesis.cancel();
      const utterance = new root.SpeechSynthesisUtterance(current.word);
      utterance.lang = 'en-US';
      utterance.rate = 0.85;
      root.speechSynthesis.speak(utterance);
    }
    async function star() {
      const current = card();
      if (!current || starPending || !options.onStar) return;
      const next = !current.starred;
      starPending = current;
      render();
      try {
        await options.onStar(current, next);
        current.starred = next;
        if (starredOnly && !next && deck.includes(current)) {
          const position = deck.indexOf(current);
          deck.splice(position, 1);
          if (position < index) index--;
          else if (position === index) resetFace();
          marks.delete(current.id);
        }
      } catch (_) { notice = t('cardsSaveError'); }
      finally { starPending = null; render(); }
    }
    function schedule() {
      auto = root.setTimeout(() => {
        if (!host?.isConnected || !host.getClientRects().length || doc.hidden || !card()) {
          stop();
          render();
          return;
        }
        if (revealed) step(1);
        else { revealed = true; part = 0; render(); }
        if (card()) schedule();
      }, 3000);
    }
    function recordAnswer(input, skipped) {
      if (typeResult !== null || !card()) return;
      stop();
      typeResult = !skipped && normalize(input) === normalize(card().word);
      revealed = true;
      part = 0;
      mark(typeResult);
      render();
    }
    function render() {
      if (!host?.isConnected) return;
      const active = host.contains(doc.activeElement) ? doc.activeElement : null;
      const focus = active?.dataset.studyAction;
      const focusedModule=active?.matches('[data-study-module]');
      const current = card();
      const typing = mode === 'type' && Boolean(current?.translation);
      const showingEnglish = current && (typing ? revealed : (side === 'english') !== revealed);
      const cardText = showingEnglish ? current?.word : current?.translation || '—';
      const count = deck.length;
      const difficult = source.some(item => marks.get(item.id) === false);
      const sorted = [...marks.values()];
      const known = sorted.filter(value => value).length;
      const learning = sorted.length - known;
      const chip = (action, key, pressed) => button(action,key,`aria-pressed="${pressed}"`);
      const face = `<span>${escape(t(showingEnglish?'answerLabel':'cardsTranslation'))}</span><strong data-study-text="${escape(cardText)}" ${showingEnglish?'lang="en" dir="ltr"':'dir="auto"'}>${escape(cardText)}</strong>`;
      host.innerHTML = `<div class="ec-study-options">
        ${moduleBar()}
        <div class="ec-study-group ec-study-sides">${chip('english','englishFirst',side==='english')}${chip('translation','translationFirst',side==='translation')}</div>
        <div class="ec-study-group ec-study-tools">${chip('flip-mode','flipMode',mode==='flip')}${chip('type-mode','recallMode',mode==='type')}${compactButton('shuffle','shuffle','⇄',`aria-pressed="${shuffled}"`)}${compactButton('starred','starred','★',`aria-pressed="${starredOnly}"`)}
          ${options.dueCards?compactButton('due','due','◷',`aria-pressed="${round==='due'}"`):''}</div>
          ${editor?`<div class="ec-study-group ec-card-edit-actions">${button('add-card','addCard',modules?'':'disabled')}${current?button('edit-card','editCard'):''}
          <span data-card-edit-status class="ec-card-editor-sr" aria-live="polite"></span></div>`:''}
        </div>
        ${current ? `
          <div class="ec-study-body">
            ${typing ? `<div class="ec-study-face" aria-live="polite">${face}</div>` : button('flip','flipCard',`class="ec-study-face" aria-label="${escape(t('flipCard'))}" aria-live="polite"`,face)}
            <div class="ec-study-pages" hidden>
              ${button('part-prev','previous','aria-label="Previous text part"','‹')}
              <span></span>${button('part-next','next','aria-label="Next text part"','›')}
            </div>
          </div>
          <div class="ec-study-controls">
          ${typing && !revealed ? `<form class="ec-study-type"><label><span>${escape(t('typeWord'))}</span><input name="answer" lang="en" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" value="${escape(draft)}" required></label>
            <button type="submit">${escape(t('check'))}</button>${button('reveal','showAnswer')}</form>` : ''}
          ${typing && revealed ? `<div class="ec-study-row ec-study-feedback"><span role="status">${escape(t(typeResult?'correctWord':'tryAgainWord'))}</span></div>` : ''}
          <div class="ec-study-row ec-study-navigation">
            ${button('prev','previous',`aria-label="${escape(t('previous'))}" ${index===0?'disabled':''}`,'‹')}
            <span class="ec-study-position" aria-live="polite">${index + 1} / ${count}</span>
            ${button('next','next',`aria-label="${escape(t('next'))}"`,'›')}
            ${compactButton('speak','speak','♪')}
            ${options.onStar?button('star','starCard',`aria-label="${escape(t('starCard'))}" aria-pressed="${Boolean(current.starred)}" ${starPending?'disabled':''}`,current.starred?'★':'☆'):''}
            ${typing?'':compactButton('auto',auto?'stop':'autoplay',auto?'Ⅱ':'▶',`aria-pressed="${Boolean(auto)}"`)}
          </div>
          ${!typing ? `<div class="ec-study-row ec-study-rating">
            ${button('again','stillLearning',revealed?'':'disabled')}${button('know','know',revealed?'':'disabled')}
          </div>` : ''}
          ${notice?`<p role="alert">${escape(notice)}</p>`:''}
          </div>
        ` : `<div class="ec-study-end">
          <p role="status">${escape(t(count?'sessionDone':round==='due'?'cardsCaughtUp':'cardsEmpty'))}</p>
          ${count?`<div class="ec-study-row"><span>${escape(t('know'))} · ${known}</span><span>${escape(t('stillLearning'))} · ${learning}</span></div>`:''}
          <div class="ec-study-row">${difficult?button('retry','repeat'):''}
            ${count||round!=='all'?button('restart','restart'):''}
            ${count?button('prev','previous'):''}</div>
          </div>`}`;
      updateTotal();
      fitText();
      if (active) {
        const retained = focusedModule?host.querySelector('[data-study-module]'):focus && host.querySelector(`[data-study-action="${focus}"]:not([disabled])`);
        (retained || host.querySelector('input,.ec-study-face[tabindex],button.ec-study-face,[data-study-action=retry],[data-study-action=restart]'))?.focus({ preventScroll:true });
      }
    }
    function fitText() {
      const box = host?.querySelector('.ec-study-face');
      const text = box?.querySelector('[data-study-text]');
      if (!text || !box.clientHeight) return;
      const pages = host.querySelector('.ec-study-pages');
      const value = text.dataset.studyText;
      pages.hidden = true;
      text.textContent = value;
      text.style.fontSize = '';
      if (!compact.matches) return;
      const css = root.getComputedStyle(box);
      const capacity = () => box.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom)
        - box.firstElementChild.offsetHeight - parseFloat(css.rowGap);
      const fits = () => text.getBoundingClientRect().height <= capacity() + 1;
      for (let size = Math.floor(parseFloat(root.getComputedStyle(text).fontSize)); !fits() && size > 12; size--) {
        text.style.fontSize = size - 1 + 'px';
      }
      if (fits()) return;
      pages.hidden = false;
      const letters = Array.from(value);
      const fragments = [];
      for (let start = 0; start < letters.length;) {
        let lo = start + 1, hi = letters.length;
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2);
          text.textContent = letters.slice(start, mid).join('');
          if (fits()) lo = mid;
          else hi = mid - 1;
        }
        let end = lo;
        if (end < letters.length) {
          const breakAt = letters.lastIndexOf(' ', end - 1);
          if (breakAt > start + (end - start) * 0.6) end = breakAt + 1;
        }
        fragments.push(letters.slice(start, end).join('').trim());
        start = end;
      }
      part = Math.max(0, Math.min(part, fragments.length - 1));
      text.textContent = fragments[part];
      pages.querySelector('span').textContent = `${part + 1} / ${fragments.length}`;
      pages.querySelector('[data-study-action=part-prev]').disabled = part === 0;
      pages.querySelector('[data-study-action=part-next]').disabled = part === fragments.length - 1;
    }
    function activate(action) {
      if (action === 'auto') {
        if (auto) stop();
        else if (card()) schedule();
        render();
        return;
      }
      stop();
      switch (action) {
        case 'english': case 'translation':
          side = action;
          mode = 'flip';
          try { root.localStorage.setItem(preference, side); } catch (_) {}
          resetFace();
          break;
        case 'flip-mode': case 'type-mode':
          mode = action === 'type-mode' ? 'type' : 'flip';
          resetFace();
          break;
        case 'flip': revealed = !revealed; part = 0; break;
        case 'part-prev': part--; return fitText();
        case 'part-next': part++; return fitText();
        case 'prev': return step(-1);
        case 'next': return step(1);
        case 'speak': speak(); break;
        case 'star': return void star();
        case 'add-card': return editor?.open(null,selectedModule());
        case 'edit-card': return card()&&editor?.open(card(),selectedModule());
        case 'new-module': return editor?.open(null,null,true);
        case 'load-modules': return void loadModules();
        case 'shuffle': shuffled = !shuffled; return begin(round === 'due' ? 'due' : 'all');
        case 'starred': starredOnly = !starredOnly; return begin();
        case 'again': case 'know':
          if (!revealed) break;
          mark(action === 'know');
          return step(1);
        case 'reveal': return recordAnswer('', true);
        case 'retry': return begin('retry');
        case 'due': return begin(round === 'due' ? 'all' : 'due');
        case 'restart': return begin();
        default: return;
      }
      render();
    }
    function mount(element) {
      host = element;
      side = firstSide();
      observeViewport();
      injectStyles(doc);
      sizeObserver?.disconnect();
      if (root.ResizeObserver) {
        sizeObserver = new root.ResizeObserver(fitText);
        sizeObserver.observe(host);
      }
      host.onclick = event => {
        const trigger = event.target.closest('[data-study-action]');
        if (!trigger || !host.contains(trigger) || trigger.disabled) return;
        if (swallowClick) return;
        activate(trigger.dataset.studyAction);
      };
      host.onchange=event=>{if(event.target.matches('[data-study-module]'))selectModule(event.target.value);};
      if(editor){
        root.addEventListener('storage',moduleChanged);
        if(!modules)void loadModules();
      }
      host.onsubmit = event => {
        event.preventDefault();
        recordAnswer(event.target.elements.answer.value, false);
      };
      host.oninput = event => { if (event.target.name === 'answer') draft = event.target.value; };
      host.onkeydown = event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.target.matches('input,textarea,select,[contenteditable]')) return;
        const rtl = root.getComputedStyle(host).direction === 'rtl';
        const action = { ArrowLeft:rtl?'next':'prev', ArrowRight:rtl?'prev':'next', '1':'again', '2':'know', s:'speak', S:'speak' }[event.key];
        if (!action || !card()) return;
        event.preventDefault();
        activate(action);
      };
      host.onpointerdown = event => {
        if (event.pointerType === 'touch' && event.target.closest('.ec-study-face')) touch = [event.clientX, event.clientY];
      };
      host.onpointercancel = () => { touch = null; };
      host.onpointerup = event => {
        if (!touch) return;
        const x = event.clientX - touch[0], y = event.clientY - touch[1];
        touch = null;
        if (Math.abs(x) < 40 || Math.abs(x) < 1.4 * Math.abs(y)) return;
        swallowClick = true;
        root.setTimeout(() => { swallowClick = false; }, 300);
        const rtl = root.getComputedStyle(host).direction === 'rtl';
        activate((x < 0) !== rtl ? 'next' : 'prev');
      };
      render();
    }
    return {
      mount,
      setDeck(cards) { allCards=cards; if(modules||!editor)filterDeck(); },
      suspend() { stop(); editor?.close(); root.removeEventListener('storage',moduleChanged); sizeObserver?.disconnect(); host = null; }
    };
  }

  function injectStyles(doc) {
    if (doc.getElementById('evo-card-study-style')) return;
    const style = doc.createElement('style');
    style.id = 'evo-card-study-style';
    style.textContent = `
      [data-card-study] {display:grid;gap:14px;color:#172a46;font-family:inherit}
      [data-card-study] button {background:#fff;color:#20365d;border:1px solid #c9d5e9;border-radius:10px;padding:8px 14px;min-height:42px;font:inherit;font-size:.9rem;font-weight:650;cursor:pointer}
      [data-card-study] button[aria-pressed="true"] {background:#e8efff;border-color:#466be9;color:#183aad}
      [data-card-study] button:disabled {opacity:.5;cursor:default}
      [data-card-study] button:focus-visible,[data-card-study] input:focus-visible {outline:3px solid #3159ef;outline-offset:2px}
      .ec-study-group,.ec-study-row {display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px}
      .ec-study-options,.ec-study-controls,.ec-study-body {display:grid;gap:8px}
      .ec-study-icon,.ec-study-pages[hidden] {display:none!important}
      .ec-study-pages {display:flex;justify-content:center;align-items:center;gap:7px}
      [data-card-study] .ec-study-face {display:grid;align-content:center;justify-items:center;gap:8px;min-height:clamp(150px,27vh,235px);padding:20px;text-align:center;background:#eef3fc;border:1px solid #c9d5e9;border-radius:15px;width:100%;touch-action:pan-y}
      [data-card-study] .ec-study-face span {color:#5a6e8f;font-size:.8rem}
      [data-card-study] .ec-study-face strong {font-size:clamp(1.3rem,4vw,2.25rem);overflow-wrap:anywhere;min-width:0;max-width:100%;line-height:1.25}
      [data-card-study] .ec-study-position {min-width:50px;text-align:center;font-variant-numeric:tabular-nums}
      [data-card-study] .ec-study-navigation button[data-study-action="prev"],[data-card-study] .ec-study-navigation button[data-study-action="next"] {font-size:1.24rem}
      [data-card-study] [data-study-action="know"],[data-card-study] button[type="submit"] {background:#3159ef;border-color:#3159ef;color:white}
      [data-card-study] .ec-study-type {display:flex;align-items:end;justify-content:center;gap:8px;flex-wrap:wrap}
      [data-card-study] .ec-study-type label {display:grid;gap:5px;flex:1 1 220px}
      [data-card-study] .ec-study-type input {border:1px solid #b8c7e0;border-radius:10px;min-height:42px;padding:8px 12px;font:inherit;width:100%}
      [data-card-study] .ec-study-end {padding:20px 12px;text-align:center;border-radius:15px;background:#eef3fc}
      [data-card-study] .ec-study-end .ec-study-row {margin-block:10px}
      @media (max-width:640px),(max-height:520px) {
        [data-card-study] {height:100%;min-width:0;min-height:0;grid-template-rows:auto minmax(0,1fr) auto;gap:6px;line-height:1.2}
        [data-card-study] button {min-width:0;min-height:38px;padding:4px 8px;font-size:12px;line-height:1.12;overflow-wrap:anywhere}
        [data-card-study] .ec-study-icon {display:inline!important;font:700 17px system-ui}
        [data-card-study] .ec-study-label {display:none}
        .ec-study-options,.ec-study-controls {gap:5px;min-width:0;align-content:start}
        .ec-study-row,.ec-study-group {gap:5px}
        .ec-study-sides,.ec-study-rating {display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
        .ec-study-tools>button {flex:1}
        .ec-study-tools button:has(.ec-study-icon) {flex:0 0 37px}
        .ec-study-body {min-width:0;min-height:0;gap:3px;grid-template-rows:minmax(0,1fr) auto}
        [data-card-study] .ec-study-face {min-height:0;height:100%;gap:3px;padding:6px;border-radius:13px;overflow:hidden}
        [data-card-study] .ec-study-face strong {font-size:clamp(15px, min(6vw,5vh), 23px);line-height:1.23}
        [data-card-study] .ec-study-face span,.ec-study-feedback {font-size:11px}
        [data-card-study] .ec-study-pages {font-size:11px}
        [data-card-study] .ec-study-pages button {min-height:28px;min-width:36px;padding:2px}
        [data-card-study] .ec-study-navigation {display:grid;grid-auto-columns:minmax(30px,1fr);grid-auto-flow:column;text-align:center}
        [data-card-study] .ec-study-position {min-width:0;font-size:11px}
        [data-card-study] .ec-study-type {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
        [data-card-study] .ec-study-type label {grid-column:1/-1;gap:2px;font-size:11px}
        [data-card-study] .ec-study-type input {font-size:16px;min-height:36px;padding:3px 8px}
        [data-card-study] .ec-study-end {min-height:0;padding:8px;display:grid;align-content:center;gap:4px}
        [data-card-study] .ec-study-end p,[data-card-study] p[role="alert"],[data-card-study] .ec-study-end .ec-study-row {margin:0}
      }
      @media (orientation:landscape) and (max-height:520px) {
        [data-card-study]:has(.ec-study-body) {grid-template:"tools face" auto "controls face" 1fr / minmax(180px,43%) minmax(0,1fr)}
        [data-card-study] .ec-study-options {grid-area:tools}
        [data-card-study] .ec-study-body {grid-area:face}
        [data-card-study] .ec-study-controls {grid-area:controls}
        [data-card-study] button {min-height:33px}
        [data-card-study] .ec-study-tools button:has(.ec-study-icon) {flex-basis:30px}
      }
    `;
    doc.head.appendChild(style);
  }
  root.EvoFlashcardStudy = { create, observeViewport };
})(window);

(()=>{const style=document.createElement('style');style.textContent=".ec-study-group.ec-card-edit-actions {position:relative; flex-wrap:wrap}\n.ec-card-edit-actions button {flex:1; color:#2346b8; border-color:#aabcf7}\n.ec-study-module {display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:stretch; gap:8px; min-width:0}\n.ec-study-module select {min-width:0; padding:6px 8px; border:1px solid #c9d5e9; border-radius:9px; color:#17243e; background:#fff; font:inherit; font-size:.9rem}\n.ec-study-module select:focus-visible {outline:3px solid #3159ef; outline-offset:2px}\n.ec-study-module-error {grid-column:1/-1; font-size:.8rem; color:#9d371e}\n.ec-card-editor-sr {position:absolute; width:1px; height:1px; margin:-1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap}\ndialog.ec-card-editor {\n  box-sizing:border-box; width:min(450px,calc(100vw - 20px)); max-height:min(560px,calc(var(--ec-viewport-height,100dvh) - 18px));\n  margin:auto; padding:clamp(12px,3vw,22px); border:1px solid #dce5f5; border-radius:16px; background:#fff; color:#17243e;\n  box-shadow:0 24px 66px #14244345; overflow:auto; overscroll-behavior:contain; font:15px/1.3 system-ui,sans-serif;\n}\n.ec-card-editor::backdrop {background:#131d3966}\n.ec-card-editor form {display:grid; gap:10px; margin:0}\n.ec-card-editor h2 {font-size:clamp(19px,5vw,27px); margin:0; line-height:1.15}\n.ec-card-editor label {display:grid; gap:4px; min-width:0; font-weight:600}\n.ec-card-editor [hidden] {display:none!important}\n.ec-card-editor textarea,.ec-card-editor input {\n  width:100%; min-width:0; font:16px/1.2 system-ui,sans-serif; resize:vertical; color:inherit; background:#fff;\n  padding:6px 8px; border:1px solid #bdcbe7; border-radius:9px; box-sizing:border-box;\n}\n.ec-card-editor-module {margin:0; color:#526785; font-size:13px}\n.ec-card-editor-actions {display:flex; justify-content:flex-end; gap:8px; flex-wrap:wrap}\n.ec-card-editor-actions button {font:inherit; min-height:38px; padding:5px 12px; background:#f5f7fc; border:1px solid #ced8ed; border-radius:9px; color:#17243e}\n.ec-card-editor-actions [type=submit] {color:#fff; background:#3159ef; border-color:#3159ef}\n.ec-card-editor-actions button:disabled {opacity:.55}\n.ec-card-editor [data-card-editor-status] {color:#9d371e; font-size:13px; margin:0}\n@media(max-width:640px),(max-height:520px){\n  [data-card-study] .ec-study-module {gap:5px}\n  [data-card-study] .ec-study-module button {min-height:33px; max-width:min(43vw,155px); padding:3px 7px}\n  [data-card-study] .ec-study-module select {font-size:16px; padding:3px 5px}\n  [data-card-study] .ec-card-edit-actions button {min-height:29px; line-height:1.05; padding:3px 4px}\n  .ec-card-editor form {gap:6px}\n}\n";document.head.append(style);})();