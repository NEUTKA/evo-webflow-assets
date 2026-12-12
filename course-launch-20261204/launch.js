(() => {
  'use strict';
  const script=document.currentScript;
  const {evoLaunch,evoProduct}=script.dataset;
  const scriptUrl=new URL(script.src);
  const linkedCourse=scriptUrl.searchParams.get('course');
  if(!evoLaunch&&!linkedCourse)return;
  const view=evoLaunch||(linkedCourse==='self-study'?'self-study':'course');
  const selectedProduct=evoLaunch?evoProduct:linkedCourse;
  const base=new URL('.',scriptUrl);
  const root=document.createElement('section');
  root.className=view==='placement'?'evo-launch evo-launch--placement':view==='account'?'card evo-account-courses':'evo-launch';
  function mountAccountRoot(){
    if(root.isConnected)return true;
    const settings=(script.closest('.w-tab-pane')||document).querySelector('.ms-cp');
    if(settings){
      const support=settings.querySelector('[aria-label="Account support"]');
      settings.insertBefore(root,support||null);
      return true;
    }
    return false;
  }
  if(view==='account'){
    root.hidden=true;
    if(!mountAccountRoot()){
      document.addEventListener('DOMContentLoaded',()=>{mountAccountRoot();},{once:true});
    }
  }else script.before(root);
  const style=document.createElement('link');
  style.rel='stylesheet';style.href=new URL('launch.css',base);
  document.head.append(style);

  const products={
    a1:['A1 Elementary','/a1-course-preview','Introduce yourself and start everyday conversations.'],
    a2:['A2 Pre-Intermediate','/a2-course','Talk about routines, people and plans.'],
    b1:['B1 Intermediate','/b1-course','Tell stories and express opinions in connected English.'],
    b1plus:['B1+ Upper-Intermediate','/b1-upper-course','Ask clear questions and keep conversations going.'],
    b2:['B2 Pre-Advanced','/b2-pre-advanced-course','Express nuance and connect ideas in longer conversations.'],
    'self-study':['Self-study','/self-study-access','Use the materials library to practise at your own pace.'],
  };
  const placementPath='/find-your-level';
  const checkoutPath='/pricing';
  const accountPath='/personal-account';
  const materialsPath='/listening-c1-advanced';
  const pendingKey='evo.launch.placement.v1';
  const paymentKey='evo.launch.checkout.v1';
  const param=new URLSearchParams(location.search);
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const attr=escape;
  const route=product=>products[product]?.[1];
  const item=product=>products[product]?.[0];
  const voiceTime=seconds=>`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
  const courseProducts=Object.keys(products).filter(key=>key!=='self-study');
  const firstLesson=product=>route(product)+'?lesson=1';
  const pricing=product=>`${checkoutPath}?evo_product=${product}`;
  const money=product=>product==='self-study'?'10,900 AMD':'10,000 AMD';
  const signIn=path=>`/login?tab=signup&next=${encodeURIComponent(path)}`;
  const link=(path,label,kind='primary')=>`<a class="${kind}" href="${attr(path)}">${escape(label)}</a>`;
  const button=(action,label,kind='primary')=>`<button type="button" class="${kind}" data-launch-action="${action}">${escape(label)}</button>`;
  const priceCopy=product=>`${money(product)} once · Access for 90 days · 120 minutes of AI speaking practice`;
  const read=(key,scope=localStorage)=>{try{return JSON.parse(scope.getItem(key));}catch{return null;}};
  const save=(key,value,scope=localStorage)=>scope.setItem(key,JSON.stringify(value));
  const status=value=>`<p role="status" class="evo-launch-status">${escape(value)}</p>`;
  const pickLanguage=()=>{
    try{return localStorage.getItem('evo_lesson_language')||'en';}catch{return 'en';}
  };
  const buildAsset=(name,format='text')=>fetch(new URL(name,base),{credentials:'omit'}).then(r=>{if(!r.ok)throw Error('asset_unavailable');return r[format]();});
  const courseQuote=product=>product==='self-study'?null:buildAsset('course-price.json','json').catch(()=>null);
  function loadFxScript(){
    if(window.EvoFxPricing||document.querySelector('script[data-evo-fx-pricing]'))return;
    const s=document.createElement('script');
    s.src=new URL('fx-pricing.js',base).href;
    s.dataset.evoFxPricing='1';
    document.head.append(s);
  }
  function priceDetails(product,quote){
    const amd=product==='self-study'?10900:(quote?.amd||10000);
    const usd=Math.round(amd/(quote?.amdPerUsd||360));
    const lang=String(document.querySelector('.evp[data-evo-page="pricing"]')?.getAttribute('lang')||pickLanguage()||'en').slice(0,2);
    const guaranteeCopy={
      ru:'Не подошёл уровень? Бесплатно переключим на соседний в течение 3 дней после оплаты.',
      hy:'Մակարդակը չհամապատասխանե՞ց։ Վճարումից հետո 3 օրվա ընթացքում անվճար կփոխենք հարևան մակարդակի։',
      en:'Wrong level? We will switch you to an adjacent level for free within 3 days of payment.'
    }[lang]||'Wrong level? We will switch you to an adjacent level for free within 3 days of payment.';
    const guarantee=product==='self-study'?'':`<div class="evo-level-guarantee" data-evo-guarantee><span>🔄</span><span>${escape(guaranteeCopy)}</span></div>`;
    return `<div class="evo-price-details" data-evo-fx-amd="${amd}"><strong class="evo-price-usd" data-evo-fx-primary>≈ $${usd} USD</strong>
      <p data-evo-fx-sub><strong>${money(product)}</strong> charged once</p><p>90 days of access · 120 minutes of AI speaking practice</p>${guarantee}</div>`;
  }
  function checkoutTrustHtml(){
    const lang=String(document.querySelector('.evp[data-evo-page="pricing"]')?.getAttribute('lang')||pickLanguage()||'en').slice(0,2);
    const t=({
      ru:[
        ['Разовый платёж',' — никаких скрытых подписок и автосписаний.'],
        ['14 дней гарантии возврата',' — вернём деньги по нашей политике возврата, если курс не подойдёт.'],
        ['Безопасная оплата картой',' — официальный защищённый платёжный шлюз банка.']
      ],
      hy:[
        ['Մեկանգամյա վճարում',' — առանց թաքնված բաժանորդագրությունների և ավտոմատ գանձումների։'],
        ['14 օրվա վերադարձի երաշխիք',' — գումարի վերադարձ՝ եթե դասընթացը չհամապատասխանի։'],
        ['Անվտանգ քարտային վճարում',' — բանկի պաշտոնական պաշտպանված վճարային համակարգով։']
      ],
      en:[
        ['One-time payment',' — no hidden subscriptions or automatic renewals.'],
        ['14-day money-back guarantee',' — covered by our 14-day refund policy if the course does not fit.'],
        ['Secure card payment',' — processed via official bank checkout.']
      ]
    })[lang]||[
      ['One-time payment',' — no hidden subscriptions or automatic renewals.'],
      ['14-day money-back guarantee',' — covered by our 14-day refund policy if the course does not fit.'],
      ['Secure card payment',' — processed via official bank checkout.']
    ];
    return `<div class="evo-trust-box" data-evo-trust>
      <div class="evo-trust-grid">
        <div class="evo-trust-item"><span class="evo-trust-ico">✓</span><span><strong>${escape(t[0][0])}</strong>${escape(t[0][1])}</span></div>
        <div class="evo-trust-item"><span class="evo-trust-ico">✓</span><span><strong>${escape(t[1][0])}</strong>${escape(t[1][1])}</span></div>
        <div class="evo-trust-item"><span class="evo-trust-ico">🔒</span><span><strong>${escape(t[2][0])}</strong>${escape(t[2][1])}</span></div>
      </div>
      <div class="evo-pay-brands" aria-label="Accepted payment cards">
        <span class="evo-pay-chip"><svg viewBox="0 0 60 20" aria-hidden="true"><text x="0" y="16" fill="#1434CB" font-family="system-ui,Arial,sans-serif" font-weight="900" font-style="italic" font-size="18">VISA</text></svg></span>
        <span class="evo-pay-chip"><svg viewBox="0 0 32 20" aria-hidden="true"><circle cx="11" cy="10" r="8" fill="#EB001B"/><circle cx="21" cy="10" r="8" fill="#F79E1B" fill-opacity=".92"/></svg>Mastercard</span>
        <span class="evo-pay-chip"><svg viewBox="0 0 54 20" aria-hidden="true"><text x="0" y="16" fill="#0F57AB" font-family="system-ui,Arial,sans-serif" font-weight="900" font-style="italic" font-size="17">ArCa</text></svg></span>
        <span class="evo-pay-chip"><svg viewBox="0 0 44 20" aria-hidden="true"><text x="0" y="16" fill="#0F754E" font-family="system-ui,Arial,sans-serif" font-weight="900" font-size="17">MIR</text></svg></span>
      </div>
    </div>`;
  }
  function mountLesson1Guide(frame){
    try{if(sessionStorage.getItem('evo_l1_guide_closed')==='1')return;}catch{}
    if(root.querySelector('.evo-l1-guide'))return;
    const lang=String(pickLanguage()||'en').slice(0,2);
    const copy=({
      ru:{
        title:'Попробуйте 3 фишки на 1-м уроке:',
        s1:'Выделите любое слово — перевод',
        s2:'Нажмите Save to Cards',
        s3:'Скажите 1 фразу AI-голосу',
        done:'Отлично! Вы попробовали все 3 инструмента'
      },
      hy:{
        title:'Փորձեք 3 գործիք 1-ին դասում․',
        s1:'Նշեք ցանկացած բառ՝ թարգմանության համար',
        s2:'Սեղմեք Save to Cards',
        s3:'Ասեք 1 արտահայտություն AI ձայնին',
        done:'Հիանալի է․ դուք փորձեցիք բոլոր 3 գործիքները'
      },
      en:{
        title:'Try 3 tools in Lesson 1:',
        s1:'Select any word to translate',
        s2:'Click Save to Cards',
        s3:'Say 1 phrase to AI Voice',
        done:'Awesome! You tried all 3 Evo-English tools'
      }
    })[lang]||{
      title:'Try 3 tools in Lesson 1:',
      s1:'Select any word to translate',
      s2:'Click Save to Cards',
      s3:'Say 1 phrase to AI Voice',
      done:'Awesome! You tried all 3 Evo-English tools'
    };
    const bar=document.createElement('div');
    bar.className='evo-l1-guide';
    bar.setAttribute('role','region');
    bar.setAttribute('aria-label','Lesson 1 quick start');
    bar.innerHTML=`<div class="evo-l1-guide-title"><span>✨</span><span data-l1-title>${escape(copy.title)}</span></div>
      <div class="evo-l1-steps">
        <button type="button" class="evo-l1-step" data-l1-step="translate"><span class="evo-l1-step-num">1</span><span>${escape(copy.s1)}</span></button>
        <button type="button" class="evo-l1-step" data-l1-step="card"><span class="evo-l1-step-num">2</span><span>${escape(copy.s2)}</span></button>
        <button type="button" class="evo-l1-step" data-l1-step="voice"><span class="evo-l1-step-num">3</span><span>${escape(copy.s3)}</span></button>
      </div>
      <button type="button" class="evo-l1-close" aria-label="Close hint">×</button>`;
    const stateDone={translate:false,card:false,voice:false};
    const markDone=(key)=>{
      if(stateDone[key])return;
      stateDone[key]=true;
      const btn=bar.querySelector(`[data-l1-step="${key}"]`);
      if(btn){btn.classList.add('is-done');const n=btn.querySelector('.evo-l1-step-num');if(n)n.textContent='✓';}
      if(stateDone.translate&&stateDone.card&&stateDone.voice){
        const titleEl=bar.querySelector('[data-l1-title]');
        if(titleEl)titleEl.textContent=copy.done;
      }
    };
    root.__evoMarkL1Step=markDone;
    bar.querySelector('.evo-l1-close').onclick=()=>{
      bar.remove();
      try{sessionStorage.setItem('evo_l1_guide_closed','1');}catch{}
    };
    bar.querySelector('[data-l1-step="voice"]').onclick=()=>{
      markDone('voice');
      const doc=frame.contentDocument;
      const langVal=doc?.querySelector('#language-select')?.value||pickLanguage();
      if(window.__evoLessonVoice?.open){
        window.__evoLessonVoice.open('Practice saying one short English phrase from Lesson 1.',{language:langVal});
      }else{
        const qAi=doc?.querySelector('.question-ai');
        if(qAi)qAi.click();
        else document.getElementById('ee-fab')?.click();
      }
    };
    bar.querySelector('[data-l1-step="translate"]').onclick=()=>{markDone('translate');};
    bar.querySelector('[data-l1-step="card"]').onclick=()=>{markDone('card');};
    const onParentClick=(ev)=>{
      if(ev.target?.closest?.('#ee-fab, #evo-lesson-voice .ee-v-main'))markDone('voice');
      const txt=String(ev.target?.textContent||'');
      if(/save to card|сохранить в карточ|պահել քարտ/i.test(txt))markDone('card');
    };
    document.addEventListener('click',onParentClick,true);
    frame.addEventListener('load',()=>{
      const doc=frame.contentDocument;
      if(!doc)return;
      doc.addEventListener('mouseup',()=>{
        const sel=String(doc.getSelection?.()||'').trim();
        if(sel.length>=2&&/[A-Za-z]/.test(sel))markDone('translate');
      });
      doc.addEventListener('touchend',()=>{
        setTimeout(()=>{
          const sel=String(doc.getSelection?.()||'').trim();
          if(sel.length>=2&&/[A-Za-z]/.test(sel))markDone('translate');
        },120);
      });
      doc.addEventListener('click',(ev)=>{
        if(ev.target?.closest?.('.question-ai'))markDone('voice');
        const txt=String(ev.target?.textContent||'');
        if(/save to card|saved card|сохранить|պահել/i.test(txt))markDone('card');
      },true);
      frame.contentWindow?.addEventListener('pagehide',()=>document.removeEventListener('click',onParentClick,true),{once:true});
    },{once:true});
    root.prepend(bar);
  }
  function installCourseTranslator(sb,frame,user){
    const LANG_KEY='tr.targetLang.v2';
    const LANGS_CACHE_KEY='tr.langs.cache.v1';
    const LANGS_TTL_MS=24*3600*1000;
    const FALLBACK_LANGS=[
      {language:'ru',name:'Russian'},{language:'hy',name:'Armenian'},{language:'en',name:'English'},
      {language:'es',name:'Spanish'},{language:'pt',name:'Portuguese'},{language:'de',name:'German'},
      {language:'fr',name:'French'},{language:'it',name:'Italian'},{language:'tr',name:'Turkish'},
      {language:'ar',name:'Arabic'},{language:'uk',name:'Ukrainian'},{language:'pl',name:'Polish'},
      {language:'zh-CN',name:'Chinese (Simplified)'},{language:'ja',name:'Japanese'},{language:'ko',name:'Korean'},
      {language:'hi',name:'Hindi'},{language:'vi',name:'Vietnamese'},{language:'id',name:'Indonesian'},
      {language:'kk',name:'Kazakh'},{language:'uz',name:'Uzbek'}
    ];
    let allLangs=FALLBACK_LANGS;
    try{
      const raw=JSON.parse(localStorage.getItem(LANGS_CACHE_KEY)||'null');
      if(raw&&raw.at&&Array.isArray(raw.languages)&&(Date.now()-raw.at)<=LANGS_TTL_MS&&raw.languages.length>10){
        allLangs=raw.languages;
      }
    }catch{}
    const getLang=()=>{
      try{
        const saved=localStorage.getItem(LANG_KEY);
        if(/^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,2}$/i.test(saved||'')&&!/^(?:und|zxx)$/i.test(saved))return saved;
      }catch{}
      const lessonLang=pickLanguage();
      if(lessonLang&&lessonLang!=='en')return lessonLang==='zh-Hans'?'zh-CN':lessonLang;
      const nav=String(navigator.language||'ru').split('-')[0].toLowerCase();
      return /^[a-z]{2,3}$/.test(nav)?nav:'ru';
    };
    const setLang=code=>{try{localStorage.setItem(LANG_KEY,code);}catch{}};
    const langName=code=>{
      const lc=String(code||'').toLowerCase();
      const hit=allLangs.find(l=>String(l.language).toLowerCase()===lc);
      return hit?.name||code;
    };
    const langOpts=cur=>{
      const lc=String(cur||'').toLowerCase();
      const sorted=allLangs.slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||'')));
      const has=sorted.some(l=>String(l.language).toLowerCase()===lc);
      return (has?'':`<option value="${attr(cur)}" selected>${escape(cur)}</option>`)+
        sorted.map(l=>`<option value="${attr(l.language)}"${String(l.language).toLowerCase()===lc?' selected':''}>${escape(l.name||l.language)}</option>`).join('');
    };
    let reqId=0,debounceT=null,selText='',selTranslation='',langsLoaded=allLangs.length>50;
    const removePop=()=>document.getElementById('translate-popup')?.remove();
    const speakWord=word=>{
      if(window.ttsEn?.speak){window.ttsEn.speak(word);return;}
      try{
        window.speechSynthesis?.cancel();
        const u=new SpeechSynthesisUtterance(word);
        u.lang='en-US';
        window.speechSynthesis?.speak(u);
      }catch{}
    };
    async function loadLangs(){
      if(langsLoaded||!sb?.functions?.invoke)return;
      langsLoaded=true;
      try{
        const {data,error}=await sb.functions.invoke('languages',{body:null});
        if(!error&&Array.isArray(data?.languages)&&data.languages.length>50){
          allLangs=data.languages;
          try{localStorage.setItem(LANGS_CACHE_KEY,JSON.stringify({at:Date.now(),languages:allLangs}));}catch{}
          const sel=document.querySelector('#translate-popup #evo-tr-lang');
          if(sel){const c=getLang();sel.innerHTML=langOpts(c);sel.value=c;}
        }
      }catch{}
    }
    async function translateWord(word){
      const id=++reqId;
      const target=getLang();
      try{
        const {data,error}=await sb.functions.invoke('translate',{body:{q:word,target}});
        if(id!==reqId)return;
        const box=document.querySelector('#translate-popup #evo-tr-res');
        if(error){if(box)box.textContent='Could not translate right now. Try again.';return;}
        selTranslation=data?.translation||'';
        if(box)box.innerHTML=`<strong>Translation (${escape(langName(target))}):</strong> ${escape(selTranslation)}`;
      }catch(e){
        if(id!==reqId)return;
        const box=document.querySelector('#translate-popup #evo-tr-res');
        if(box)box.textContent='Error: '+(e?.message||e);
      }
    }
    async function getActiveModuleId(uid){
      const key=`cards.activeModuleId:${uid}:personal`;
      let mid=null;
      try{mid=localStorage.getItem(key);}catch{}
      if(mid){
        const {data}=await sb.from('modules').select('id').eq('user_id',uid).eq('id',mid).maybeSingle();
        if(data?.id)return data.id;
      }
      const {data}=await sb.from('modules').select('id').eq('user_id',uid).order('created_at',{ascending:true}).limit(1);
      mid=data?.[0]?.id;
      if(!mid){
        const {data:created,error}=await sb.from('modules').insert({user_id:uid,name:'My Words'}).select('id').single();
        if(error)throw error;
        mid=created.id;
      }
      try{localStorage.setItem(key,mid);}catch{}
      return mid;
    }
    async function saveWordToCards(btn){
      btn.disabled=true;btn.textContent='Saving…';
      try{
        const uid=user?.id||(await sb.auth.getUser()).data?.user?.id;
        if(!uid){location.assign(signIn(location.pathname+location.search));return;}
        const word=selText.trim();
        const translation=(selTranslation||'').trim();
        if(!word)return;
        if(window.EvoCardsBridge?.hasProvider?.()){
          await window.EvoCardsBridge.saveWord({user:{id:uid},word,translation,source:'course-translator-popup'});
        }else{
          const module_id=await getActiveModuleId(uid);
          const {error}=await sb.from('cards').upsert({user_id:uid,module_id,word,translation},{onConflict:'user_id,module_id,word_norm'});
          if(error)throw error;
        }
        btn.textContent='Saved ✓';
        root.__evoMarkL1Step?.('card');
        setTimeout(removePop,850);
      }catch(e){
        btn.disabled=false;btn.textContent='⭐ Save to cards';
        alert(e?.message||'Could not save this word to your cards.');
      }
    }
    function showPop(word){
      removePop();
      const cur=getLang();
      const el=document.createElement('div');
      el.id='translate-popup';
      el.className='evo-course-tr-popup';
      el.innerHTML=`
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <div style="min-width:0;overflow-wrap:anywhere"><strong>Word:</strong> <span>${escape(word)}</span></div>
          <button type="button" id="evo-tr-say" class="ee-btn" title="Speak">🔊</button>
        </div>
        <div style="margin-top:8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span style="color:#64748b;font-size:12px">Translate to:</span>
          <select id="evo-tr-lang" class="ee-btn" style="padding:5px 9px;background:#fff;max-width:230px">${langOpts(cur)}</select>
        </div>
        <div id="evo-tr-res" style="margin-top:8px"><em>Translating to ${escape(langName(cur))}…</em></div>
        <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" id="evo-tr-save" class="ee-btn">⭐ Save to cards</button>
          <button type="button" id="evo-tr-ask" class="ee-btn">🤖 Ask AI</button>
          <button type="button" id="evo-tr-close" class="ee-btn">Close</button>
        </div>`;
      document.body.appendChild(el);
      root.__evoMarkL1Step?.('translate');
      el.querySelector('#evo-tr-say').onclick=()=>speakWord(word);
      el.querySelector('#evo-tr-close').onclick=removePop;
      el.querySelector('#evo-tr-save').onclick=ev=>saveWordToCards(ev.currentTarget);
      el.querySelector('#evo-tr-ask').onclick=()=>{
        const helpLang=el.querySelector('#evo-tr-lang')?.value||getLang();
        removePop();
        root.__evoMarkL1Step?.('voice');
        if(window.__evoLessonVoice?.open)window.__evoLessonVoice.open(selText||word,{language:helpLang});
        else window.openAssistant?.(selText||word,{language:helpLang});
      };
      el.querySelector('#evo-tr-lang').addEventListener('change',ev=>{
        const code=String(ev.target.value||'').trim();
        if(!code)return;
        setLang(code);
        const box=el.querySelector('#evo-tr-res');
        if(box)box.innerHTML=`<em>Translating to ${escape(langName(code))}…</em>`;
        translateWord(selText||word);
      });
      loadLangs();
    }
    const handleIframeSel=(doc,ev)=>{
      const t=ev?.target;
      if(t?.closest?.('input,textarea,select,button,.course-card-flow'))return;
      const txt=String(doc.getSelection?.()||'').trim();
      if(!txt||txt.length>240){
        if(!txt)removePop();
        return;
      }
      selText=txt;selTranslation='';
      showPop(txt);
      clearTimeout(debounceT);
      debounceT=setTimeout(()=>translateWord(txt),140);
    };
    const doc=frame.contentDocument;
    if(!doc)return;
    doc.addEventListener('mouseup',ev=>handleIframeSel(doc,ev),true);
    doc.addEventListener('touchend',ev=>setTimeout(()=>handleIframeSel(doc,ev),120),true);
    frame.contentWindow?.addEventListener('pagehide',removePop,{once:true});
  }
  async function client(){
    for(let i=0;i<80;i++){
      const current=[window.supabaseClient,window.evoSupabase,window.sb,window.supabase].find(c=>c?.auth?.getSession&&c?.functions?.invoke);
      if(current)return current;
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    throw Error('account_service_unavailable');
  }
  async function invoke(client,name,body){
    const response=await client.functions.invoke(name,{body});
    if(response.error){
      const details=await response.error.context?.json?.().catch(()=>null);
      const error=Error(details?.error||'request_failed');
      error.paymentId=details?.payment_id;
      throw error;
    }
    return response.data;
  }
  const api=(c,product,action,fields={})=>invoke(c,'evo-course-launch',{product,action,...fields,language:pickLanguage()});
  async function account(){
    const c=await client();
    const {data}=await c.auth.getSession();
    const user=data?.session?.user;
    return {c,user,signedIn:!!user&&!user.is_anonymous};
  }
  async function savedPlacement(c,product){
    const current=read(pendingKey);
    if(current?.product!==product)return;
    const sent=await api(c,product,'placement',{answers:current.answers});
    if(product==='self-study'&&sent.level!=='C1')throw Error('placement_incomplete');
    localStorage.removeItem(pendingKey);
  }
  function errors(error){
    return ({account_not_ready:'Confirm your email and complete your account setup, then try again.',
      trial_not_eligible:'The 3-day free trial is available once for eligible new learners after a C1 result.',
      placement_incomplete:'Please complete the placement check to continue.',
      text_limit_reached:'You have used all the included replies.',
      request_pending:'The tutor is still preparing your reply.',
      assistant_unavailable:'The AI tutor is temporarily unavailable. Try again in a moment.',
      voice_already_running:'End your other conversation before starting a new one.',
      voice_limit_reached:'You have used all of your speaking time.',
      voice_unavailable:'Voice practice is temporarily unavailable.',
      course_not_available:'This lesson is currently unavailable.',
      course_purchase_required:'Your access to this course has ended.'})[error.message]||'Please try again in a moment.';
  }
  function showError(error){
    let p=root.querySelector('.evo-launch-status');
    if(!p){p=document.createElement('p');p.className='evo-launch-status';p.setAttribute('role','status');root.append(p);}
    p.textContent=errors(error);
  }
  function action(fn){
    root.onclick=async event=>{
      const selected=event.target.closest('button[data-launch-action]');
      if(!selected||selected.disabled)return;
      selected.disabled=true;
      try{await fn(selected.dataset.launchAction);}catch(error){showError(error);}
      finally{selected.disabled=false;}
    };
  }

  function homepage(){
    root.innerHTML=`<section class="evo-hero"><h1>Start speaking English in your first lesson</h1>
      <p>Find your level, choose a course and try Lesson 1 free.</p>${link(placementPath,'Find your level')}</section>
      <section><h2>Choose a course</h2><div class="evo-cards">${Object.entries(products).filter(([key])=>key!=='self-study').map(([,product])=>
        `<a href="${attr(product[1])}"><strong>${escape(product[0])}</strong><span>${escape(product[2])}</span><small>First lesson free</small></a>`).join('')}</div></section>
      <section><h2>How to start</h2><ol class="evo-steps"><li>Find your level</li><li>Try the first lesson</li><li>Unlock your course</li></ol></section>
      <section><h2>Practise the skills you’ll use</h2><ul class="evo-skills"><li>Speaking</li><li>Grammar</li><li>Listening</li><li>Reading</li><li>Writing</li></ul>
      <p>Select words for an instant translation and save them to your flashcards.</p></section>
      <section><h2>See how the course works</h2><video controls preload="metadata" playsinline src="${attr(new URL('course-walkthrough.mp4',base))}"></video></section>
      <section><h2>Prefer to study on your own?</h2><p>Use the Self-study materials library to practise at your own pace.</p>${link(route('self-study'),'Explore Self-study','secondary')}</section>`;
  }

  async function placement(){
    const frame=document.createElement('iframe');
    frame.title='Evo-English placement check';
    frame.className='placement-frame';
    frame.setAttribute('sandbox','allow-scripts allow-downloads');
    const html=await buildAsset('placement.html');
    window.addEventListener('message',event=>{
      const d=event.data;
      if(event.source!==frame.contentWindow)return;
      if(d?.type==='evo-placement-size'){
        if(Number.isFinite(d.height)&&d.height>0&&d.height<=12000)frame.style.height=Math.ceil(d.height)+'px';
        return;
      }
      if(d?.type!=='evo-launch-placement'||!Object.hasOwn(products,d.product)||!d.answers)return;
      const destination=d.product==='self-study'
        ? (d.destination==='self-study'?route(d.product):null)
        : ({buy:pricing(d.product),lesson:firstLesson(d.product)})[d.destination];
      if(typeof destination!=='string')return;
      try{
        save(pendingKey,{product:d.product,answers:d.answers});
        localStorage.setItem('evo_lesson_language',d.language||'en');
      }catch(error){
        if(d.product==='self-study'){showError(error);return;}
      }
      location.assign(destination);
    });
    frame.srcdoc=html.replaceAll('__EVO_ASSET_BASE__',base.href);
    root.replaceChildren(frame);
  }

  async function inflate(content){
    const bytes=Uint8Array.from(atob(content),c=>c.charCodeAt(0));
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  }
  function tutor(c,product,question='',trial=null){
    const previousTutor=root.querySelector('.launch-tutor');
    if(previousTutor?.open)previousTutor.close();
    previousTutor?.remove();
    const dialog=document.createElement('dialog');
    dialog.className='launch-tutor';
    const practice=trial?.mode==='practice';
    const review=trial?.mode==='writing'||trial?.mode==='dialogue';
    const title=practice?'Practise a dialogue':review?'AI feedback on your answer':trial?'Talk to AI':'Ask the AI tutor';
    const recognition=trial&&!review&&(window.SpeechRecognition||window.webkitSpeechRecognition);
    const canRead=trial&&window.speechSynthesis&&window.SpeechSynthesisUtterance;
    dialog.innerHTML=`<form method="dialog"><button class="secondary">Close</button></form><h2>${title}</h2>
      <label>${review?'Task and answer':practice?'Your message':'Question'}<textarea maxlength="${practice?950:1600}"></textarea></label>
      ${button('ask',review?'Get feedback':practice?'Send':'Ask tutor')}
      ${recognition?'<button class="secondary" type="button" data-dictate>Use microphone</button>':''}
      ${canRead?'<button class="secondary" type="button" data-read style="display:none">Read reply aloud</button>':''}
      ${recognition?'<p><small>Your browser may send microphone audio to its speech recognition service. Check the transcript before sending.</small></p>':''}
      <p class="evo-launch-status" aria-live="polite"></p><div class="launch-reply"></div>`;
    root.append(dialog);
    const field=dialog.querySelector('textarea'),submit=dialog.querySelector('[data-launch-action]');
    const feedback=dialog.querySelector('.evo-launch-status');
    const response=dialog.querySelector('.launch-reply');
    const readReply=dialog.querySelector('[data-read]');
    const dictate=dialog.querySelector('[data-dictate]');
    const language=practice?'en':trial?.language||pickLanguage();
    const balance=remaining=>`${remaining} of 5 free requests left`;
    let previousReply='',previousMessage='',microphone,remaining;
    field.value=question;
    let requestId,lastPrompt;
    function showBalance(value){
      remaining=value;
      feedback.textContent=trial?balance(value):`${value} text replies left`;
      submit.disabled=value===0;
    }
    if(trial){
      submit.disabled=true;
      api(c,product,'state').then(state=>showBalance(state.text_remaining))
        .catch(error=>{feedback.textContent=errors(error);submit.disabled=false;});
    }
    if(dictate)dictate.onclick=()=>{
      if(microphone)return;
      const listener=new recognition();
      listener.lang=practice?'en-US':language;
      listener.onresult=event=>{field.value=event.results[0][0].transcript.trim().slice(0,field.maxLength);};
      listener.onerror=()=>{feedback.textContent='Microphone unavailable. You can type your message.';};
      listener.onend=()=>{microphone=null;dictate.disabled=false;};
      try{listener.start();microphone=listener;dictate.disabled=true;}
      catch{feedback.textContent='Microphone unavailable. You can type your message.';}
    };
    if(readReply)readReply.onclick=()=>{
      const speech=new SpeechSynthesisUtterance(response.textContent);
      speech.lang=practice?'en-US':language;
      speech.rate=product==='a1'||product==='a2'?0.86:1;
      window.speechSynthesis.speak(speech);
    };
    submit.onclick=async event=>{
      event.stopPropagation();
      if(!field.value.trim())return;
      submit.disabled=true;feedback.textContent='Preparing an explanation…';
      const message=field.value.trim();
      const prompt=practice&&previousReply
        ?`Continue the Lesson 1 dialogue. Give one brief correction if useful and ask one new question.\nPrevious learner message: ${previousMessage.slice(0,160)}\nPrevious tutor reply: ${previousReply.slice(0,370)}\nLearner's new reply: ${message}`
        :message;
      if(prompt.length>1600){feedback.textContent='Please shorten your message.';submit.disabled=false;return;}
      if(prompt!==lastPrompt){requestId=crypto.randomUUID();lastPrompt=prompt;}
      try {
        const data=await invoke(c,'evo-course-launch',{product,action:'text',prompt,request_id:requestId,language});
        response.textContent=data.answer;
        if(readReply)readReply.style.removeProperty('display');
        if(practice){previousReply=data.answer;previousMessage=message;field.value='';lastPrompt=null;}
        showBalance(data.text_remaining);
      } catch(error){
        if(error.message==='text_limit_reached'&&trial)showBalance(0);
        else feedback.textContent=errors(error);
      }
      finally{ submit.disabled=remaining===0; }
    };
    dialog.addEventListener('close',()=>{microphone?.abort();dialog.remove();},{once:true});
    dialog.showModal();
  }

  function speaking(c,product,onEnd=()=>{},language=pickLanguage(),question=''){
    if(root.querySelector('.launch-voice'))return;
    const dialog=document.createElement('dialog');
    dialog.className='launch-tutor launch-voice';
    dialog.innerHTML=`<h2>Practise speaking</h2><p>Use your microphone to take turns with your English coach.</p>
      <p class="evo-launch-status" aria-live="polite"></p><audio autoplay></audio>
      <button class="primary" data-connect>Start conversation</button> <button class="secondary" data-close>End</button>`;
    root.append(dialog);dialog.showModal();
    const audio=dialog.querySelector('audio'),message=dialog.querySelector('.evo-launch-status');
    const start=dialog.querySelector('[data-connect]');
    let pc,mic,lease,timer,heartbeat,closed=false;
    const closeMedia=()=>{
      clearInterval(timer);clearInterval(heartbeat);
      if(pc)pc.onconnectionstatechange=null;
      pc?.close();mic?.getTracks().forEach(track=>track.stop());audio.srcObject=null;
    };
    const close=async()=>{
      if(closed)return;
      closed=true;closeMedia();dialog.remove();
      window.removeEventListener('pagehide',close);
      if(lease)await api(c,product,'voice-end',{id:lease.id}).catch(()=>{});
      onEnd();
    };
    dialog.querySelector('[data-close]').onclick=()=>void close();
    dialog.oncancel=event=>{event.preventDefault();void close();};
    window.addEventListener('pagehide',close,{once:true});
    start.onclick=async()=>{
      start.disabled=true;message.textContent='Connecting…';
      try{
        mic=await navigator.mediaDevices.getUserMedia({audio:true});
        if(closed){closeMedia();return;}
        pc=new RTCPeerConnection();
        mic.getTracks().forEach(track=>pc.addTrack(track,mic));
        pc.ontrack=event=>{audio.srcObject=event.streams[0]||new MediaStream([event.track]);void audio.play().catch(()=>{});};
        const events=pc.createDataChannel('oai-events');
        events.onmessage=event=>{
          let data;try{data=JSON.parse(event.data);}catch{return;}
          if(data.type==='session.closed'){void close();return;}
          if(data.type==='session.started')events.send(JSON.stringify({
            type:'session.commentary.append',event_id:'lesson-greeting',delegation_id:null,
            content:question?'Greet briefly and help with this English lesson prompt: '+question.slice(0,450):'Greet the learner briefly, ask one question in English, then listen.'
          }));
        };
        pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')void close();};
        const offer=await pc.createOffer();await pc.setLocalDescription(offer);
        lease=await invoke(c,'evo-course-launch',{product,action:'voice-start',sdp:offer.sdp,language});
        if(closed){await api(c,product,'voice-end',{id:lease.id}).catch(()=>{});return;}
        await pc.setRemoteDescription({type:'answer',sdp:lease.sdp});
        if(closed)return;
        heartbeat=setInterval(async()=>{
          try{
            const status=await api(c,product,'voice-heartbeat',{id:lease.id});
            if(!status.ok)void close();
          }catch{}
        },12000);
        const duration=Date.parse(lease.deadline)-Date.parse(lease.server_now);
        const deadline=performance.now()+duration;
        const tick=()=>{
          const seconds=Math.ceil((deadline-performance.now())/1000);
          if(seconds<=0){void close();return;}
          message.textContent=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')} remaining`;
        };
        tick();timer=setInterval(tick,250);
      }catch(error){
        closeMedia();if(lease)await api(c,product,'voice-end',{id:lease.id}).catch(()=>{});
        lease=null;message.textContent=errors(error);start.disabled=false;
      }
    };
  }

  async function course(product){
    if(!Object.hasOwn(products,product)||product==='self-study')throw Error('invalid_product');
    root.innerHTML=status('Loading course…');
    const {c,user,signedIn}=await account();
    let state={};
    let woState=null;
    if(signedIn){
      await api(c,product,'onboard');
      await savedPlacement(c,product);
      state=await api(c,product,'state');
      if(!state.paid){
        woState=await c.rpc('evo_welcome_offer_status').then(r=>r.data).catch(()=>null);
      }
    }
    const woLang=String(pickLanguage()||'en').toLowerCase().slice(0,2);
    const woCtaLabels={
      ru:'Открыть Welcome-оффер −69% (6 500 AMD)',
      hy:'Բացել Welcome առաջարկը −69% (6 500 AMD)',
      pt:'Abrir oferta Welcome −69% (6,500 AMD)',
      es:'Abrir oferta Welcome −69% (6,500 AMD)',
      tr:'%69 Hoş Geldin teklifini aç (6,500 AMD)',
    };
    const buyHref=()=>woState?.active?`/welcome-offer?product=${encodeURIComponent(product)}`:pricing(product);
    const buyLabel=()=>woState?.active?(woCtaLabels[woLang]||'Unlock 69% Welcome Offer (6,500 AMD)'):'Buy this course';
    const catalog=state.paid?null:await buildAsset('catalog.json','json');
    if(!state.paid){
      root.innerHTML=`<section class="evo-hero"><p class="evo-eyebrow">English course</p><h1>${item(product)}</h1>
        <p>${escape(products[product][2])}</p><div class="evo-course-actions"></div></section>
        <details><summary>See the course outline</summary><ol>${catalog[product].topics.map(title=>`<li>${escape(title)}</li>`).join('')}</ol></details>`;
    }
    const actions=root.querySelector('.evo-course-actions');
    if(!signedIn){actions.innerHTML=link(signIn(firstLesson(product)),'Try Lesson 1 free');return;}
    function paint(){
      actions.innerHTML=state.first_complete?link(buyHref(),buyLabel())+' '+button('first','Review Lesson 1','secondary'):
        button('first','Try Lesson 1 free');
    }
    const frame=document.createElement('iframe');
    const nonces=()=>crypto.randomUUID();
    let nonce;
    const frameIds={a1:'evo-a1-course-preview-frame',a2:'evo-a2-course-preview-frame',b1:'evo-b1-course-preview-frame',b1plus:'evo-b1-upper-course-frame',b2:'evo-b2-pre-course-frame'};
    frame.title=item(product);
    frame.id=frameIds[product];
    frame.allow='autoplay; microphone; fullscreen';
    frame.className='course-frame';
    async function lesson(paid){
      if(!paid)state=await api(c,product,'first');
      const data=paid
        ? await api(c,product,'document',{paid:true})
        : await buildAsset('first-lessons/'+product+'.json','json');
      const html=await inflate(data.document);
      nonce=nonces();
      const scoped=html.replace(/(\.functions\.invoke\(['"]assistant_rest['"],\s*\{)\s*body\s*\}/g,
        (_match,start)=>start+`body:{...body,evo_launch_product:${JSON.stringify(product)}${paid?'':',evo_first_lesson:true'}}}`)
        .replaceAll('identity:()=>null',`identity:()=>${JSON.stringify(user.id)}`)
        .replaceAll('esc(login.href)',"esc(login?.href||'/login')")
        .replaceAll("login.getAttribute('aria-label')||'Log in'","(login?.getAttribute('aria-label')||'Log in')");
      frame.srcdoc=scoped.replaceAll('https://evoenglish.webflow.io/',location.origin+'/')
        .replaceAll('__EVO_GUIDE_VIDEO__',new URL('course-walkthrough.mp4',base).href)
        .replaceAll('__EVO_FIRST_LESSON_CREDIT__',String(Boolean(state.first_complete)))
        .replace('__EVO_TRIAL_LANGUAGE__',JSON.stringify(pickLanguage())).replace('__EVO_TRIAL_TOKEN__',JSON.stringify(nonce))
        .replace('__EVO_TRIAL_USER__',JSON.stringify(user.id));
      if(!paid)root.classList.add('evo-launch--first-lesson');
      window.__evoPaidCourse={product,frame};
      frame.addEventListener('load',()=>{
        const doc=frame.contentDocument;
        const main=doc.querySelector('main');
        if(!main)return;
        main.setAttribute('data-evo-ai-context','');
        const addTheoryButton=()=>{
          const theory=main.querySelector('.intro-examples,.theory-text');
          if(!theory||theory.closest('.question-heading'))return;
          const row=doc.createElement('div');
          row.className='question-heading';
          const help=doc.createElement('button');
          help.type='button';
          help.className='question-ai';
          help.lang='en';
          help.textContent='Talk to AI';
          help.setAttribute('aria-haspopup','dialog');
          help.onclick=()=>window.__evoLessonVoice?.open(theory.textContent.trim(),{language:doc.querySelector('#language-select')?.value});
          theory.replaceWith(row);
          row.append(theory,help);
        };
        const enhanceTask=()=>{
          addTheoryButton();
          if(!paid)root.toggleAttribute('data-contextual-voice',!!main.querySelector('.question-ai'));
        };
        enhanceTask();
        const observer=new MutationObserver(enhanceTask);
        observer.observe(main,{childList:true,subtree:true});
        installCourseTranslator(c,frame,user);
        if(!paid){
          doc.defaultView.openAssistant=(text,options)=>window.__evoLessonVoice?.open(text,options);
          const outline=doc.querySelector('.trial-course-outline');
          if(outline){
            if(state.first_complete){
              outline.append(Object.assign(doc.createElement('a'),{href:buyHref(),target:'_parent',textContent:buyLabel()}));
            }
            doc.addEventListener('click',event=>{
              if(!event.target.closest?.('[data-action="map"]'))return;
              event.preventDefault();
              event.stopImmediatePropagation();
              if(!outline.open)outline.showModal();
            },true);
          }
        }
        frame.contentWindow.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
      },{once:true});
      root.classList.add('evo-launch--paid-course');
      root.replaceChildren(frame);
      if(!paid)mountLesson1Guide(frame);
      document.body.append(root);
    }
    if(state.paid){await lesson(true);return;}
    paint();
    window.addEventListener('message',async event=>{
      const d=event.data;
      if(event.source!==frame.contentWindow||event.origin!==location.origin||d?.token!==nonce)return;
      if(d.type==='evo-first-lesson-complete'&&d.level===products[product][0].split(' ')[0]){
        try{
          state=await api(c,product,'first',{complete:true});
          if(state.first_complete&&!root.querySelector('.evo-post-lesson-cta')){
            const bar=document.createElement('div');
            bar.className='evo-post-lesson-cta';
            bar.style.cssText=woState?.active
              ?'position:sticky;bottom:0;z-index:50;background:linear-gradient(135deg,#0b1936 0%,#065f46 100%);color:#fff;padding:14px 20px;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:14px;box-shadow:0 -8px 28px rgba(6,95,70,.26)'
              :'position:sticky;bottom:0;z-index:50;background:#0f1c3f;color:#fff;padding:14px 20px;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:14px;box-shadow:0 -8px 28px rgba(15,28,63,.22)';
            bar.innerHTML=`<strong>Lesson 1 complete! Ready to unlock the full ${escape(item(product))} course?</strong> ${link(buyHref(),buyLabel())}`;
            root.append(bar);
          }
        }catch(error){showError(error);}
      }
    });
    action(()=>lesson(false));
    if(param.get('lesson')==='1')await lesson(false);
  }

  async function myCourses(){
    if(document.readyState==='loading'){
      await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
    }
    if(!mountAccountRoot()){
      script.before(root);
    }
    if(!root.isConnected)return;
    const {c,signedIn}=await account();
    if(!signedIn)return;
    loadFxScript();
    const lang=String(pickLanguage()||'en').toLowerCase().slice(0,2);
    const L=({
      ru:{
        courses:'Мои курсы',noCourse:'Пока нет купленных курсов.',until:'Доступ до',left:'осталось AI-голоса',
        open:'Открыть курс',openSs:'Открыть Self-Study',billing:'Платежи и чеки',
        switchLabel:'Вы в кабинете Self-Study (книги, карточки, прогресс)',switchBtn:'← Вернуться в «Мои курсы»',
        wbBanner:'⚡ Ваше персональное предложение 72ч активно: −50% на курс + Self-Study в подарок',wbBtn:'Открыть скидку →',
        woBanner:'🎁 Ваш Welcome-оффер новичка (6 500 AMD · −69%): курс + Self-Study + 60 мин AI',woBtn:'Открыть −69% →',
        vTitle:'Минуты AI-голоса',vBal:'Осталось для разговорной практики:',vSub:'Минуты работают на всех курсах, в Self-Study и в кнопке «Talk to AI». Разовый платёж на 90 дней без подписок.',
        best:'Выгоднее',pack60:'+60 минут',pack120:'+120 минут',once:'разовый платёж · 90 дней',
        payCard:'Карта (Visa / MC / ArCa)',payMir:'МИР',opening:'Открываем защищённую оплату банка…',
        checking:'Подтверждаем покупку минут в банке…',added:'Оплата подтверждена! Дополнительные минуты AI-голоса зачислены на ваш баланс.',
        pending:'Ожидаем подтверждение банка…',checkBtn:'Проверить статус',failed:'Оплата не завершена. Попробуйте ещё раз.',
        errPay:'Не удалось открыть оплату. Попробуйте снова через пару секунд.'
      },
      hy:{
        courses:'Իմ դասընթացները',noCourse:'Դեռ գնված դասընթացներ չկան։',until:'Հասանելի է մինչև',left:'AI ձայն է մնացել',
        open:'Բացել դասընթացը',openSs:'Բացել Self-Study',billing:'Վճարումներ և կտրոններ',
        switchLabel:'Դուք Self-Study էջում եք (գրքեր, քարտեր, առաջընթաց)',switchBtn:'← Վերադառնալ «Իմ դասընթացները»',
        wbBanner:'⚡ Ձեր անհատական 72-ժամյա առաջարկն ակտիվ է․ −50% դասընթաց + Self-Study նվեր',wbBtn:'Բացել առաջարկը →',
        woBanner:'🎁 Ձեր Welcome առաջարկը (6 500 AMD · −69%)․ դասընթաց + Self-Study + 60 ր AI',woBtn:'Բացել −69% →',
        vTitle:'AI ձայնային րոպեներ',vBal:'Մնացած խոսակցական ժամանակը․',vSub:'Րոպեները գործում են բոլոր դասընթացներում և Self-Study-ում։ Մեկանգամյա վճարում 90 օրով՝ առանց բաժանորդագրության։',
        best:'Ավելի շահավետ',pack60:'+60 րոպե',pack120:'+120 րոպե',once:'մեկանգամյա · 90 օր',
        payCard:'Քարտ (Visa / MC / ArCa)',payMir:'MIR',opening:'Բացում ենք բանկի պաշտպանված էջը…',
        checking:'Հաստատում ենք վճարումը բանկի հետ…',added:'Վճարումը հաստատված է։ Լրացուցիչ AI ձայնային րոպեները ավելացված են։',
        pending:'Սպասում ենք բանկի հաստատմանը…',checkBtn:'Ստուգել կարգավիճակը',failed:'Վճարումը չավարտվեց։ Փորձեք կրկին։',
        errPay:'Չհաջողվեց բացել վճարումը։ Փորձեք մի փոքր ուշ։'
      },
      pt:{
        courses:'Meus cursos',noCourse:'Nenhum curso pago ainda.',until:'Acesso até',left:'de Voz IA restante',
        open:'Continuar curso',openSs:'Abrir Self-Study',billing:'Pagamentos e recibos',
        switchLabel:'Você está no painel Self-Study (Livros, Cartões, Progresso)',switchBtn:'← Voltar para Meus Cursos',
        wbBanner:'⚡ Sua oferta pessoal de 72h está ativa: 50% OFF no curso + Self-Study grátis',wbBtn:'Abrir oferta →',
        woBanner:'🎁 Sua oferta Welcome 72h (6,500 AMD · −69%): curso + Self-Study + 60 min IA',woBtn:'Abrir −69% →',
        vTitle:'Minutos de Voz IA',vBal:'Tempo restante de conversação:',vSub:'Funciona em todos os cursos, Self-Study e Talk to AI. Pagamento único válido por 90 dias, sem assinatura.',
        best:'Melhor valor',pack60:'+60 minutos',pack120:'+120 minutos',once:'pagamento único · 90 dias',
        payCard:'Cartão (Visa / MC / ArCa)',payMir:'MIR',opening:'Abrindo checkout seguro do banco…',
        checking:'Confirmando seu pagamento…',added:'Pagamento confirmado! Seus minutos extras de Voz IA foram adicionados.',
        pending:'Aguardando confirmação do banco…',checkBtn:'Verificar status',failed:'O pagamento não foi concluído. Tente novamente.',
        errPay:'Não foi possível abrir o checkout agora.'
      },
      es:{
        courses:'Mis cursos',noCourse:'Aún no tienes cursos pagados.',until:'Acceso hasta',left:'de Voz IA restante',
        open:'Continuar curso',openSs:'Abrir Self-Study',billing:'Pagos y recibos',
        switchLabel:'Estás en el panel Self-Study (Libros, Tarjetas, Progreso)',switchBtn:'← Volver a Mis Cursos',
        wbBanner:'⚡ Tu oferta personal de 72h está activa: 50% OFF en curso + Self-Study gratis',wbBtn:'Ver oferta →',
        woBanner:'🎁 Tu oferta Welcome 72h (6,500 AMD · −69%): curso + Self-Study + 60 min IA',woBtn:'Abrir −69% →',
        vTitle:'Minutos de Voz IA',vBal:'Tiempo de conversación restante:',vSub:'Sirve en todos los cursos, Self-Study y Talk to AI. Pago único válido 90 días, sin suscripción.',
        best:'Mejor valor',pack60:'+60 minutos',pack120:'+120 minutos',once:'pago único · 90 días',
        payCard:'Tarjeta (Visa / MC / ArCa)',payMir:'MIR',opening:'Abriendo pasarela segura del banco…',
        checking:'Confirmando tu pago…',added:'¡Pago confirmado! Tus minutos extra de Voz IA ya están en tu saldo.',
        pending:'Esperando confirmación bancaria…',checkBtn:'Comprobar estado',failed:'El pago no se completó. Inténtalo de nuevo.',
        errPay:'No pudimos abrir el pago ahora.'
      },
      tr:{
        courses:'Kurslarım',noCourse:'Henüz satın alınmış kurs yok.',until:'Erişim bitişi',left:'AI Ses kaldı',
        open:'Kursa devam et',openSs:'Self-Study aç',billing:'Ödemeler ve makbuzlar',
        switchLabel:'Self-Study panelindesin (Kitaplar, Kartlar, İlerleme)',switchBtn:'← Kurslarıma Dön',
        wbBanner:'⚡ Kişisel 72 saatlik teklifin aktif: Kursta %50 indirim + Self-Study hediye',wbBtn:'Teklifi aç →',
        woBanner:'🎁 72 saatlik Hoş Geldin teklifin (6,500 AMD · −%69): kurs + Self-Study + 60 dk AI',woBtn:'−%69’u aç →',
        vTitle:'AI Ses Dakikaları',vBal:'Kalan konuşma pratiği süresi:',vSub:'Tüm kurslarda, Self-Study ve Talk to AI içinde geçerli. Aboneliksiz 90 günlük tek seferlik paket.',
        best:'En avantajlı',pack60:'+60 dakika',pack120:'+120 dakika',once:'tek seferlik · 90 gün',
        payCard:'Kart (Visa / MC / ArCa)',payMir:'MIR',opening:'Güvenli banka ödemesi açılıyor…',
        checking:'Ödemen doğrulanıyor…',added:'Ödeme onaylandı! Ekstra AI Ses dakikaların hesabına eklendi.',
        pending:'Banka onayı bekleniyor…',checkBtn:'Durumu kontrol et',failed:'Ödeme tamamlanmadı. Tekrar dene.',
        errPay:'Ödeme sayfası şu an açılamadı.'
      }
    })[lang]||{
      courses:'My courses',noCourse:'No purchased courses yet.',until:'Access through',left:'speaking time left',
      open:'Continue course',openSs:'Open Self-Study',billing:'Billing and payments',
      switchLabel:'You are in Self-Study workspace (Books, Cards, Progress)',switchBtn:'← Back to My Courses',
      wbBanner:'⚡ Your personal 72-hour offer is active: 50% off any course + Self-Study FREE',wbBtn:'Open offer →',
      woBanner:'🎁 Your 72h Welcome Offer (6,500 AMD · 69% OFF): any course + Self-Study FREE + 60 min AI',woBtn:'Unlock 69% OFF →',
      vTitle:'AI Voice Speaking Minutes',vBal:'Remaining speaking balance:',vSub:'Minutes work across all courses, Self-Study, and Talk to AI. One-time top-up valid for 90 days — no subscription.',
      best:'Best value',pack60:'+60 minutes',pack120:'+120 minutes',once:'one-time · 90 days',
      payCard:'Card (Visa / MC / ArCa)',payMir:'MIR',opening:'Opening secure bank checkout…',
      checking:'Confirming your voice pack payment…',added:'Payment confirmed! Your extra AI Voice minutes have been added.',
      pending:'Waiting for bank confirmation…',checkBtn:'Check status',failed:'Payment was not completed. Please try again.',
      errPay:'Could not open checkout right now. Please try again.'
    };

    const urlOk=value=>{try{const u=new URL(value);return u.protocol==='https:'&&['epg.arca.am','payment.vtb.am','gatepaysecure.com'].includes(u.hostname)&&!u.username&&!u.password&&!u.port?u.href:null;}catch{return null;}};
    const fmtDate=iso=>new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeZone:'Asia/Yerevan'}).format(new Date(iso));
    let notice='';let noticeKind='info';

    const verifyTopup=async(paymentId)=>{
      notice=L.checking;noticeKind='info';paintNow();
      try{
        const res=await invoke(c,'evo-one-time-payment-status',{payment_id:paymentId});
        if(res?.paid&&res?.processed){
          notice=L.added;noticeKind='ok';
          const clean=new URL(location.href);
          ['payment','payment_id','voice_pack'].forEach(k=>clean.searchParams.delete(k));
          history.replaceState({},document.title,clean.pathname+clean.search+clean.hash);
          await loadAndPaint();
          return;
        }
        if(res?.status==='failed'){notice=L.failed;noticeKind='err';paintNow();return;}
        notice=L.pending;noticeKind='info';paintNow(paymentId,res?.can_resume&&res?.checkout_url?urlOk(res.checkout_url):null);
      }catch{
        notice=L.pending;noticeKind='info';paintNow(paymentId,null);
      }
    };

    let stateData={courses:[],ss:null,voice:null,wb:null,wo:null};
    let woTick=null;
    function syncWelcomeTopBanner(hasPaid){
      if(woTick){clearInterval(woTick);woTick=null;}
      const existing=document.getElementById('evo-wo-top-banner');
      if(hasPaid||!stateData.wo?.active||!stateData.wo?.expires_at){
        if(existing)existing.remove();
        return;
      }
      const expMs=Date.parse(stateData.wo.expires_at);
      const srvMs=Date.parse(stateData.wo.server_now||'');
      const skew=Number.isFinite(srvMs)?(srvMs-Date.now()):0;
      if(!Number.isFinite(expMs)||expMs-(Date.now()+skew)<=0){
        if(existing)existing.remove();
        return;
      }
      const bar=existing||document.createElement('div');
      bar.id='evo-wo-top-banner';
      bar.className='evo-wo-top-banner';
      bar.innerHTML=`<span class="evo-wo-top-text">${escape(L.woBanner)}</span><div class="evo-wo-top-right"><span class="evo-wo-top-timer" data-wo-cd>--:--:--</span><a href="/welcome-offer">${escape(L.woBtn)}</a></div>`;
      if(!existing){
        const tabs=script.closest('.w-tabs')||document.querySelector('.w-tabs');
        if(tabs)tabs.before(bar);
        else root.prepend(bar);
      }
      const tick=()=>{
        const rem=expMs-(Date.now()+skew);
        if(rem<=0){
          if(woTick){clearInterval(woTick);woTick=null;}
          bar.remove();
          return;
        }
        const s=Math.floor(rem/1000);
        const hrs=Math.floor(s/3600);
        const mins=Math.floor((s%3600)/60);
        const secs=s%60;
        const el=bar.querySelector('[data-wo-cd]');
        if(el)el.textContent=`${String(hrs).padStart(2,'0')}h ${String(mins).padStart(2,'0')}m ${String(secs).padStart(2,'0')}s`;
      };
      tick();
      woTick=setInterval(tick,1000);
    }
    function paintNow(pendingPayId=null,resumeUrl=null){
      const rows=stateData.courses.filter(course=>course.paid).map(course=>{
        return `<li><div><strong>${escape(item(course.key))}</strong><p>${escape(L.until)} ${escape(fmtDate(course.ends_at))} · ${voiceTime(course.voice_remaining)} ${escape(L.left)}</p></div>${link(route(course.key),L.open)}</li>`;
      });
      if(stateData.ss?.paid&&stateData.ss?.ends_at){
        rows.push(`<li><div><strong>Self-Study Library (668+ lessons)</strong><p>${escape(L.until)} ${escape(fmtDate(stateData.ss.ends_at))}</p></div>${link('/self-study-access',L.openSs)}</li>`);
      }
      const wbHtml=stateData.wb?.active
        ?`<div class="evo-wb-banner"><span>${escape(L.wbBanner)}</span><a href="/special-offer">${escape(L.wbBtn)}</a></div>`:'';

      const v=stateData.voice;
      const totalSec=Number(v?.total_seconds_left||0);
      const salesOn=Boolean(v?.sales_enabled);
      const topupHtml=v?.signed_in?`
        <div class="evo-voice-topup">
          <div class="evo-vt-head">
            <div>
              <h3>🎙️ ${escape(L.vTitle)}</h3>
              <p class="evo-vt-sub">${escape(L.vSub)}</p>
            </div>
            <div class="evo-vt-bal">
              <small>${escape(L.vBal)}</small>
              <strong>${voiceTime(totalSec)}</strong>
            </div>
          </div>
          ${notice?`<div class="evo-vt-notice is-${noticeKind}">${escape(notice)}${resumeUrl?` <a href="${attr(resumeUrl)}">${escape(L.payCard)}</a>`:''}${pendingPayId?` <button type="button" class="evo-vt-mini" data-vp-verify="${attr(pendingPayId)}">${escape(L.checkBtn)}</button>`:''}</div>`:''}
          ${salesOn?`<div class="evo-vp-grid">
            <div class="evo-vp-card" data-evo-fx-amd="2500">
              <div class="evo-vp-top"><strong>${escape(L.pack60)}</strong></div>
              <div class="evo-vp-price" data-evo-fx-primary>≈ $7 USD</div>
              <div class="evo-vp-sub" data-evo-fx-sub>2,500 AMD · ${escape(L.once)}</div>
              <div class="evo-vp-btns">
                <button type="button" class="evo-vp-btn primary" data-vp-buy="evo_voice_pack_60" data-vp-prov="fastbank">${escape(L.payCard)}</button>
                <button type="button" class="evo-vp-btn" data-vp-buy="evo_voice_pack_60" data-vp-prov="vtb">${escape(L.payMir)}</button>
              </div>
            </div>
            <div class="evo-vp-card is-best" data-evo-fx-amd="4500">
              <div class="evo-vp-top"><strong>${escape(L.pack120)}</strong><span class="evo-vp-badge">${escape(L.best)}</span></div>
              <div class="evo-vp-price" data-evo-fx-primary>≈ $13 USD</div>
              <div class="evo-vp-sub" data-evo-fx-sub>4,500 AMD · ${escape(L.once)}</div>
              <div class="evo-vp-btns">
                <button type="button" class="evo-vp-btn primary" data-vp-buy="evo_voice_pack_120" data-vp-prov="fastbank">${escape(L.payCard)}</button>
                <button type="button" class="evo-vp-btn" data-vp-buy="evo_voice_pack_120" data-vp-prov="vtb">${escape(L.payMir)}</button>
              </div>
            </div>
          </div>`:''}
        </div>`:'';

      root.innerHTML=`${wbHtml}<h2>${escape(L.courses)}</h2>${rows.length?`<ul>${rows.join('')}</ul>`:`<p class="evo-vt-empty">${escape(L.noCourse)}</p>`}${topupHtml}${link('/billing',L.billing,'evo-account-billing')}`;
      root.hidden=false;
      const hasPaidCourse=stateData.courses.some(course=>course.paid);
      const hasAnyPaid=hasPaidCourse||Boolean(stateData.ss?.paid);
      const existingBar=document.getElementById('evo-ss-back-to-courses');
      if(hasPaidCourse){
        if(!existingBar){
          const bar=document.createElement('div');
          bar.id='evo-ss-back-to-courses';
          bar.className='evo-ss-switcher';
          bar.innerHTML=`<span>📚 ${escape(L.switchLabel)}</span><a href="/courses-account">${escape(L.switchBtn)}</a>`;
          const tabs=script.closest('.w-tabs')||document.querySelector('.w-tabs');
          if(tabs)tabs.before(bar);
          else root.prepend(bar);
        }
      }else if(existingBar){
        existingBar.remove();
      }
      syncWelcomeTopBanner(hasAnyPaid);
      window.EvoFxPricing?.apply();
    }

    async function loadAndPaint(){
      const [courses,ss,voiceRes,wbRes,woRes]=await Promise.all([
        Promise.all(courseProducts.map(async key=>({key,...await api(c,key,'state').catch(()=>({paid:false}))}))),
        api(c,'self-study','state').catch(()=>null),
        c.rpc('evo_voice_balance_summary').then(r=>r.data).catch(()=>null),
        c.rpc('evo_winback_status').then(r=>r.data).catch(()=>null),
        c.rpc('evo_welcome_offer_status').then(r=>r.data).catch(()=>null),
      ]);
      stateData={courses,ss,voice:voiceRes,wb:wbRes,wo:woRes};
      paintNow();
    }

    root.addEventListener('click',async ev=>{
      const vBtn=ev.target.closest?.('[data-vp-verify]');
      if(vBtn){await verifyTopup(vBtn.getAttribute('data-vp-verify'));return;}
      const btn=ev.target.closest?.('[data-vp-buy]');
      if(!btn||btn.disabled)return;
      const planKey=btn.getAttribute('data-vp-buy');
      const provider=btn.getAttribute('data-vp-prov');
      root.querySelectorAll('[data-vp-buy]').forEach(b=>{b.disabled=true;});
      notice=L.opening;noticeKind='info';paintNow();
      root.querySelectorAll('[data-vp-buy]').forEach(b=>{b.disabled=true;});
      try{
        const data=await invoke(c,'evo-create-one-time-checkout',{provider,plan_key:planKey});
        const href=data?.checkout_url?urlOk(data.checkout_url):null;
        if(!data?.payment_id||!href)throw Error('checkout_unavailable');
        location.assign(href);
      }catch(err){
        if(err?.paymentId){await verifyTopup(err.paymentId);return;}
        notice=L.errPay;noticeKind='err';paintNow();
      }
    });

    await loadAndPaint();
    const retPay=param.get('payment_id');
    if(retPay&&param.get('voice_pack')==='1'){
      await verifyTopup(retPay);
    }
  }

  async function selfStudy(){
    const product='self-study';
    const {c,signedIn}=await account();
    if(!signedIn){
      root.innerHTML=`<section class="evo-hero"><h1>Self-study</h1><p>Create a free account to start your 3-day free trial of the independent learning library (15 AI replies &amp; 5 min AI voice).</p><div class="evo-course-actions">${link(signIn(route(product)),'Start 3-day free trial')} ${link(placementPath,'Find your level','secondary')}</div></section>`;
      return;
    }
    await api(c,product,'onboard');await savedPlacement(c,product);
    let state=await api(c,product,'state'),expiryTimer;
    async function refresh(){state=await api(c,product,'state');paint();}
    function paint(){
      clearTimeout(expiryTimer);
      if(state.trial_active&&state.ends_at){
        const remaining=Date.parse(state.ends_at)-Date.parse(state.server_now);
        expiryTimer=setTimeout(()=>refresh().catch(showError),Math.max(0,remaining)+250);
      }
      const buttons=[];
      if(state.can_activate)buttons.push(button('activate','Start 3-day free access'));
      if(state.trial_active||state.paid)buttons.push(link(materialsPath,'Open C1 materials'));
      if(state.trial_active&&state.text_remaining>0)buttons.push(button('text',`Ask AI · ${state.text_remaining} replies left`,'secondary'));
      if(state.voice_enabled&&state.voice_remaining>0)buttons.push(button('voice',`Practise speaking · ${Math.ceil(state.voice_remaining/60)} min left`,'secondary'));
      if(state.sales_enabled&&!state.paid&&!state.trial_active&&!state.can_activate)buttons.push(link(`${checkoutPath}?evo_product=self-study`,'Buy Self-study'));
      if(!buttons.length)buttons.push(link(placementPath,'Find your level'));
      const date=state.ends_at?new Date(state.ends_at).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):null;
      const libraryNotice=param.get('reason')==='library_locked'&&!state.paid&&!state.trial_active
        ?'<p>The materials library requires separate Self-study access. Your purchased courses are available in your personal account.</p>':'';
      root.innerHTML=`<section class="evo-hero"><h1>Self-study</h1>${libraryNotice}
        <p>${state.paid||state.trial_active?`Access until ${escape(date)}`:state.trial_activated?'Your 3-day free trial has ended. Your progress is saved.':state.can_activate?'3 days of free access to the Self-study library (15 AI replies & 5 min AI voice).':'Independent English practice'}</p>
        <div class="evo-course-actions">${buttons.join(' ')}</div></section>`;
    }
    action(async a=>{
      if(a==='activate'){await api(c,product,'activate');await refresh();}
      if(a==='text')tutor(c,product);
      if(a==='voice')speaking(c,product,()=>refresh().catch(showError));
    });
    paint();
  }

  async function checkout(){
    loadFxScript();
    const requested=param.get('evo_product');
    const paymentId=param.get('payment_id');
    const previous=read(paymentKey,sessionStorage);
    if(!requested&&(!paymentId||previous?.id!==paymentId))return;
    const product=requested||previous?.product;
    if(!Object.hasOwn(products,product))throw Error('invalid_product');
    root.setAttribute('data-evo-fx-checkout','1');
    const quote=await courseQuote(product);
    root.innerHTML=`<h1>${escape(item(product))}</h1>${priceDetails(product,quote)}
      <div class="evo-checkout-actions">${status('Checking availability…')}</div>${checkoutTrustHtml()}
      <p>${link('/contact-and-merchant-information','Support','text')} · ${link('/refund-cancellation-and-service-delivery','Refund and cancellation','text')}</p>`;
    window.EvoFxPricing?.apply();
    document.addEventListener('click',ev=>{
      const btn=ev.target?.closest?.('[data-evp-lang]');
      if(!btn)return;
      setTimeout(()=>{
        const lang=btn.getAttribute('data-evp-lang')||'en';
        const gEl=root.querySelector('[data-evo-guarantee] span:last-child');
        if(gEl)gEl.textContent=({ru:'Не подошёл уровень? Бесплатно переключим на соседний в течение 3 дней после оплаты.',hy:'Մակարդակը չհամապատասխանե՞ց։ Վճարումից հետո 3 օրվա ընթացքում անվճար կփոխենք հարևան մակարդակի։',en:'Wrong level? We will switch you to an adjacent level for free within 3 days of payment.'})[lang]||'Wrong level? We will switch you to an adjacent level for free within 3 days of payment.';
        const tBox=root.querySelector('[data-evo-trust]');
        if(tBox)tBox.outerHTML=checkoutTrustHtml();
      },30);
    });
    const actions=root.querySelector('.evo-checkout-actions');
    const {c,signedIn}=await account();
    if(!signedIn){actions.innerHTML=link(signIn(location.pathname+location.search),'Log in to continue');return;}
    const state=await api(c,product,'state');
    if(state.sales_enabled&&!state.registered){
      const registration=await api(c,product,'onboard');
      if(!registration.ok)throw Error('account_not_ready');
    }
    const urlOk=value=>{const u=new URL(value);return u.protocol==='https:'&&['epg.arca.am','payment.vtb.am','gatepaysecure.com'].includes(u.hostname)&&!u.username&&!u.password&&!u.port?u.href:null;};
    const create=async provider=>{
      const data=await invoke(c,'evo-create-one-time-checkout',{provider,plan_key:'evo_launch_'+product});
      if(!data?.payment_id||!data.checkout_url||!urlOk(data.checkout_url))throw Error('checkout_unavailable');
      save(paymentKey,{id:data.payment_id,product},sessionStorage);
      location.assign(urlOk(data.checkout_url));
    };
    let current=paymentId||(previous?.product===product?previous.id:null);
    const verify=async()=>{
      if(!current)return;
      const result=await invoke(c,'evo-one-time-payment-status',{payment_id:current});
      if(result.paid&&result.processed){
        const access=await api(c,product,'state');
        if(!access.paid)throw Error('course_purchase_required');
        sessionStorage.removeItem(paymentKey);
        root.innerHTML=`<h1>Payment confirmed</h1>${link(route(product),product==='self-study'?'Open Self-study':'Continue your course')}`;
        return;
      }
      const resume=result.can_resume&&result.checkout_url?urlOk(result.checkout_url):null;
      if(result.status==='failed')sessionStorage.removeItem(paymentKey);
      root.innerHTML=`<h1>${escape(item(product))}</h1>${status(result.status==='failed'?'Payment was not completed.':'Waiting for payment confirmation.')}
        ${resume?link(resume,'Continue payment'):''} ${result.status==='failed'?link(pricing(product),'Try again'):button('verify','Check payment status','secondary')}`;
    };
    actions.innerHTML=state.sales_enabled
      ?button('fastbank','Pay with ArCa, Visa or Mastercard')+' '+button('vtb','Pay with MIR','secondary')
      :status('Checkout will be available when this offer opens.');
    window.EvoFxPricing?.apply();
    action(async a=>{
      if(a==='verify'){await verify();return;}
      try{await create(a);}catch(error){
        if(!error.paymentId)throw error;
        current=error.paymentId;save(paymentKey,{id:current,product},sessionStorage);await verify();
      }
    });
    if(paymentId)await verify();
  }

  async function init(){
    if(view==='home')homepage();
    else if(view==='placement')await placement();
    else if(view==='course')await course(selectedProduct);
    else if(view==='self-study')await selfStudy();
    else if(view==='account')await myCourses();
    else if(view==='checkout')await checkout();
  }
  init().catch(showError);
})();
