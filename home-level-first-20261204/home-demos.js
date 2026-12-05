(() => {
  'use strict';
  const home = document.getElementById('evo-level-first-home');
  const flashcards = home?.querySelector('.tools [data-copy="cards"]')?.closest('section');
  const catalog = home?.querySelector('#evo-home-courses');
  if (!flashcards || !catalog || home.querySelector('#evo-home-demos')) return;

  const tools = document.createElement('div');
  tools.id = 'evo-home-demos';
  tools.className = 'tools ehd-tools';
  flashcards.parentElement.classList.add('ehd-guide');
  catalog.before(tools);

  const translations = [
    {lang:'ru', label:'Русский', text:'Давай встретимся после занятий.'},
    {lang:'fr', label:'Français', text:'Retrouvons-nous après les cours.'},
    {lang:'it', label:'Italiano', text:'Vediamoci dopo le lezioni.'},
    {lang:'pt', label:'Português', text:'Vamos nos encontrar depois das aulas.'},
  ];
  const copy = {
    en:{assistant:'Practise with an AI assistant', description:'Ask about an exercise or practise a conversation in English.',
      translationDemo:'Translation demo', voiceDemo:'Voice assistant demo', replay:'Replay', languages:'Translation languages',
      translate:'Translate to', save:'Save to cards', saved:'Saved ✓', ask:'Ask AI', open:'Talk to AI', close:'Close demo',
      exercise:'Try an A1 exercise', lesson:'A1 · Lesson 1', answers:'Answer choices', check:'Check', correct:'Correct!', retry:'Try again',
      rule:'Use am with I, is with he, she or it, and are with you, we or they.', openLesson:'Open free Lesson 1',
      ready:'Ready to talk', listening:'Listening…', thinking:'Thinking…', speaking:'Speaking…', finished:'Example complete'},
    ru:{assistant:'Практикуйтесь с AI-ассистентом', description:'Задайте вопрос по упражнению или потренируйтесь говорить по-английски.',
      translationDemo:'Демо перевода', voiceDemo:'Демо голосового ассистента', replay:'Повторить', languages:'Языки перевода',
      translate:'Перевод на', save:'Сохранить в карточки', saved:'Сохранено ✓', ask:'Спросить AI', open:'Talk to AI', close:'Закрыть демо',
      exercise:'Попробуйте задание A1', lesson:'A1 · Урок 1', answers:'Варианты ответа', check:'Проверить', correct:'Верно!', retry:'Попробуйте ещё раз',
      rule:'С I используем am, с he, she, it — is, а с you, we, they — are.', openLesson:'Открыть бесплатный урок 1',
      ready:'Можно говорить', listening:'Слушаю…', thinking:'Думаю…', speaking:'Отвечаю…', finished:'Пример завершён'},
    hy:{assistant:'Պարապեք AI օգնականի հետ', description:'Հարցրեք վարժության մասին կամ փորձեք անգլերեն զրույց վարել։',
      translationDemo:'Թարգմանության ցուցադրում', voiceDemo:'Ձայնային օգնականի ցուցադրում', replay:'Կրկնել', languages:'Թարգմանության լեզուներ',
      translate:'Թարգմանել', save:'Պահել բառաքարտերում', saved:'Պահված է ✓', ask:'Հարցնել AI-ին', open:'Talk to AI', close:'Փակել ցուցադրումը',
      exercise:'Փորձեք A1 վարժությունը', lesson:'A1 · Դաս 1', answers:'Պատասխանի տարբերակներ', check:'Ստուգել', correct:'Ճիշտ է։', retry:'Փորձեք կրկին',
      rule:'I-ի հետ գործածվում է am, he, she, it-ի հետ՝ is, իսկ you, we, they-ի հետ՝ are։', openLesson:'Բացել անվճար առաջին դասը',
      ready:'Կարող եք խոսել', listening:'Լսում եմ…', thinking:'Մտածում եմ…', speaking:'Պատասխանում եմ…', finished:'Օրինակն ավարտված է'},
  };
  const samples = {
    conversation:['Could I have a coffee, please?','Of course. Would you like milk with it?'],
    selection:['What does “after class” mean?','It means after the lesson has finished.'],
  };
  // A1, Introduce yourself, item 1-2 in the course's published first-lesson bundle.
  const exercise = {prompt:'I ___ Anna.', options:['is','are','am'], answer:'am', solution:'I am Anna.'};
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let words = copy[home.lang] || copy.en;

  const style = document.createElement('style');
  style.textContent = `
    #evo-level-first-home .tools.ehd-tools{order:0;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;gap:12px;scroll-margin-block-start:85px}
    #evo-level-first-home .tools.ehd-guide{grid-template-columns:minmax(0,1fr)}
    #evo-level-first-home .ehd-tools > section{min-width:0}
    #evo-level-first-home .ehd-tools > section.ehd-assistant{background:#fff}
    #evo-level-first-home .ehd-tools .ehd-stage{margin-block:14px 0;padding:12px;border:1px solid #d2dff4;border-radius:14px;min-width:0;background:#eef4ff;text-align:start}
    #evo-level-first-home .ehd-tools .ehd-stage [hidden]{display:none!important}
    #evo-level-first-home .ehd-tools .ehd-label{margin:0 0 9px;color:#3d5376;font-size:12px;font-weight:750}
    #evo-level-first-home .ehd-tools .ehd-sentence{margin:0 0 13px;padding:9px 8px;border-radius:8px;background:#fff;color:#142044;font-size:clamp(13px,1.6vw,15px);font-weight:750;user-select:none}
    #evo-level-first-home .ehd-selection{padding:2px 1px;color:#162848;background:linear-gradient(#bdd5ff,#bdd5ff) left center/0 85% no-repeat;transition:background-size .36s ease}
    #evo-level-first-home .ehd-translate:not([data-phase="idle"]) .ehd-selection{background-size:100% 85%}
    #evo-level-first-home .ehd-popup{padding:10px;background:#fff;border:1px solid #cddcf2;border-radius:11px;box-shadow:0 5px 16px #25478213;transition:opacity .24s ease,transform .24s ease}
    #evo-level-first-home .ehd-translate:is([data-phase="idle"],[data-phase="selecting"]) .ehd-popup{opacity:0;transform:translateY(6px);visibility:hidden}
    #evo-level-first-home .ehd-tools .ehd-result{min-block-size:2.65em;margin:4px 0 8px;color:#15264b;font-size:14px;font-weight:750}
    #evo-level-first-home .ehd-target{color:#425b82;font-size:12px}
    #evo-level-first-home .ehd-popup-actions,#evo-level-first-home .ehd-languages{display:flex;flex-wrap:wrap;align-items:center;gap:5px}
    #evo-level-first-home .ehd-languages{margin-block:10px 0}
    #evo-level-first-home .tools.ehd-tools .ehd-control{margin:0;min-height:34px;max-width:100%;padding:5px 8px;border:1px solid #c5d5ef;border-radius:8px;background:#fff;color:#234389;font:700 12px/1.25 system-ui;text-align:center;cursor:pointer;white-space:normal}
    #evo-level-first-home .tools.ehd-tools .ehd-control:hover{background:#dfeaff}
    #evo-level-first-home .tools.ehd-tools .ehd-control:focus-visible{outline:2px solid #2659dd;outline-offset:2px}
    #evo-level-first-home .tools.ehd-tools .ehd-control[aria-pressed=true]{border-color:#264bda;background:#264bda;color:#fff}
    #evo-level-first-home .tools.ehd-tools .ehd-save[data-saved]{border-color:#95cfb7;background:#e9f8f1;color:#07583e}
    #evo-level-first-home .tools.ehd-tools .ehd-replay{margin-block-start:9px}
    #evo-level-first-home .ehd-tools .ehd-exercise{display:flex;flex-direction:column}
    #evo-level-first-home .ehd-tools .ehd-lesson-name{font-size:14px;font-weight:650}
    #evo-level-first-home .ehd-tools .ehd-question{margin:0 0 11px;color:#142044;font-size:clamp(19px,2.4vw,25px);font-weight:800}
    #evo-level-first-home .ehd-options{display:grid;gap:6px}
    #evo-level-first-home .tools.ehd-tools .ehd-option{display:flex;align-items:center;gap:8px;min-height:37px;width:100%;text-align:start;font-size:14px}
    #evo-level-first-home .ehd-option-key{display:inline-grid;place-items:center;width:22px;height:22px;flex:none;border:1px solid #c5d5ef;border-radius:6px;background:#eef4ff;color:#234389;font-size:11px}
    #evo-level-first-home .tools.ehd-tools .ehd-option[data-graded="correct"]{border-color:#70bca0;background:#e3f6ef;color:#07583e}
    #evo-level-first-home .tools.ehd-tools .ehd-option[data-graded="incorrect"]{border-color:#dda49c;background:#fff0ee;color:#862822}
    #evo-level-first-home .ehd-exercise-actions{display:flex;gap:6px;flex-wrap:wrap;margin-block-start:9px}
    #evo-level-first-home .tools.ehd-tools .ehd-check{border-color:#254bdc;background:#254bdc;color:#fff}
    #evo-level-first-home .tools.ehd-tools .ehd-check:disabled{border-color:#c5d5ef;background:#e6edff;color:#52648b;cursor:default}
    #evo-level-first-home .ehd-tools .ehd-feedback{display:grid;gap:3px;min-height:65px;margin:10px 0 0;font-size:12px;line-height:1.4;color:#405577}
    #evo-level-first-home .ehd-feedback[data-result="correct"] .ehd-verdict{color:#07583e}
    #evo-level-first-home .ehd-feedback[data-result="incorrect"] .ehd-verdict{color:#862822}
    #evo-level-first-home .ehd-tools .ehd-lesson-link{display:inline-flex;align-items:center;align-self:start;font-weight:750;min-height:44px;margin-block-start:auto;color:#234389;text-underline-offset:3px}
    #evo-level-first-home .ehd-tools .ehd-voice{--ehd-cyan:#baf4ff;background:radial-gradient(ellipse at 50% 30%,#13374c,#081b2b 59%,#06141e);border-color:#24485d;color:#e7f9ff}
    #evo-level-first-home .ehd-tools .ehd-voice .ehd-label{color:var(--ehd-cyan)}
    #evo-level-first-home .ehd-voice-frame{min-height:194px;display:grid;align-items:center}
    #evo-level-first-home .ehd-voice-panel{grid-area:1/1;display:grid;justify-items:center;gap:7px;min-width:0;transition:opacity .28s ease,transform .28s ease}
    #evo-level-first-home .ehd-voice[data-phase="idle"] .ehd-voice-panel,#evo-level-first-home .ehd-voice[data-phase="opening"] .ehd-voice-panel{visibility:hidden;opacity:0;transform:translateY(11px) scale(.98)}
    #evo-level-first-home .ehd-voice-stage-orb{grid-area:1/1;justify-self:center;transform:scale(1.6);transition:opacity .2s ease}
    #evo-level-first-home .ehd-voice:not([data-phase="idle"]):not([data-phase="opening"]) .ehd-voice-stage-orb{opacity:0}
    #evo-level-first-home .ehd-orb{display:inline-block;position:relative;flex:none;width:44px;height:44px;border-radius:50%;background:radial-gradient(circle at 31% 28%,#d1ffff 0,#54d1ea 16%,#176c89 38%,#082235 65%,#071723 83%);box-shadow:inset 0 0 13px #62def970,0 0 17px #52c7ef43}
    #evo-level-first-home .ehd-orb::after{content:'';position:absolute;inset:9px -3px;border:1px solid #b4f9ff94;border-radius:50%;transform:rotate(-30deg)}
    #evo-level-first-home .ehd-panel-orb{width:55px;height:55px;margin:4px 0 0}
    #evo-level-first-home .ehd-voice:is([data-phase="listening"],[data-phase="speaking"]) .ehd-panel-orb{animation:ehd-voice-breathe .82s ease-in-out 2}
    @keyframes ehd-voice-breathe{50%{transform:scale(1.1);filter:brightness(1.16)}}
    #evo-level-first-home .ehd-tools .ehd-voice-status{margin:0;color:var(--ehd-cyan);font-size:12px;font-weight:750;min-height:19px;text-align:center}
    #evo-level-first-home .ehd-transcript{align-self:end;width:min(100%,460px);min-width:0;min-height:93px;display:grid;align-content:center;gap:5px}
    #evo-level-first-home .ehd-tools p.ehd-message{margin:0;padding:5px 8px;border-radius:8px;background:#17354a;color:#f3fbff;font-size:12px;line-height:1.45}
    #evo-level-first-home .ehd-tools p.ehd-message + p.ehd-message{background:#11334b;border-inline-start:2px solid #76deee}
    #evo-level-first-home .ehd-voice:is([data-phase="ready"],[data-phase="listening"]) .ehd-message,#evo-level-first-home .ehd-voice[data-phase="thinking"] .ehd-message + .ehd-message{visibility:hidden}
    #evo-level-first-home .ehd-voice-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin-block-start:9px}
    #evo-level-first-home .tools.ehd-tools .ehd-open{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:3px 10px 3px 4px;border-radius:24px;border-color:#42768c;background:#071925;color:#e6f9ff}
    #evo-level-first-home .ehd-open .ehd-orb{width:28px;height:28px}
    #evo-level-first-home .ehd-open .ehd-orb::after{inset:6px -2px}
    #evo-level-first-home .ehd-voice[data-phase="opening"] .ehd-open{animation:ehd-press .35s ease both}
    @keyframes ehd-press{45%{box-shadow:0 0 0 6px #62d5ff55;transform:scale(.95)}}
    #evo-level-first-home .tools.ehd-tools .ehd-close{background:#153144;color:#def3fc;border-color:#42768c}
    @media(max-width:980px){#evo-level-first-home .tools.ehd-tools{grid-template-columns:repeat(2,minmax(0,1fr))}#evo-level-first-home .ehd-tools > section:last-child{grid-column:1/-1}}
    @media(max-width:600px){#evo-level-first-home .tools.ehd-tools{grid-template-columns:minmax(0,1fr)}}
    @media(prefers-reduced-motion:reduce){#evo-level-first-home .ehd-tools *,#evo-level-first-home .ehd-tools *::after{animation:none!important;transition:none!important}}
  `;
  document.head.append(style);

  const exerciseDemo = document.createElement('section');
  exerciseDemo.className = 'ehd-exercise';
  exerciseDemo.innerHTML = `
    <h2 data-ehd="exercise"></h2><p class="ehd-lesson-name" lang="en">Introduce yourself</p>
    <div class="ehd-stage ehd-exercise-stage">
      <p class="ehd-label" data-ehd="lesson"></p>
      <p class="ehd-question" lang="en" dir="ltr">${exercise.prompt}</p>
      <div class="ehd-options" role="group">${exercise.options.map((option,index)=>`<button type="button" class="ehd-control ehd-option" data-choice="${option}" lang="en" aria-pressed="false"><span class="ehd-option-key" aria-hidden="true">${index+1}</span>${option}</button>`).join('')}</div>
      <div class="ehd-exercise-actions"><button type="button" class="ehd-control ehd-check" data-ehd="check" disabled></button><button type="button" class="ehd-control ehd-try-again" data-ehd="replay"></button></div>
      <div class="ehd-feedback" aria-live="off"><strong class="ehd-verdict"></strong><span class="ehd-solution" lang="en" dir="ltr"></span><span class="ehd-rule"></span></div>
    </div>
    <a class="ehd-lesson-link" href="/a1-course-preview?lesson=1" data-ehd="openLesson"></a>`;
  tools.append(exerciseDemo,flashcards);

  const translationDemo = document.createElement('div');
  translationDemo.className = 'ehd-stage ehd-translate';
  translationDemo.innerHTML = `
    <p class="ehd-label" data-ehd="translationDemo"></p>
    <p class="ehd-sentence" lang="en" dir="ltr"><span class="ehd-selection">Let’s meet after class.</span></p>
    <div class="ehd-popup">
      <div class="ehd-target"><span data-ehd="translate"></span> <strong class="ehd-language" dir="auto"></strong></div>
      <p class="ehd-result" dir="auto"></p>
      <div class="ehd-popup-actions">
        <button class="ehd-control ehd-save" type="button" data-ehd="save"></button>
        <button class="ehd-control ehd-ask" type="button" data-ehd="ask"></button>
      </div>
    </div>
    <div class="ehd-languages" role="group">${translations.map(({lang,label})=>`<button class="ehd-control" type="button" lang="${lang}" data-language="${lang}" aria-pressed="false">${label}</button>`).join('')}</div>
    <button class="ehd-control ehd-replay" type="button" data-ehd="replay"></button>`;
  flashcards.append(translationDemo);

  const assistant = document.createElement('section');
  assistant.className = 'ehd-assistant';
  assistant.innerHTML = `
    <h2 data-ehd="assistant"></h2><p data-ehd="description"></p>
    <div class="ehd-stage ehd-voice" data-phase="idle">
      <p class="ehd-label" data-ehd="voiceDemo"></p>
      <div class="ehd-voice-frame">
        <span class="ehd-orb ehd-voice-stage-orb" aria-hidden="true"></span>
        <div class="ehd-voice-panel" id="evo-home-voice-demo-panel" aria-hidden="true">
          <span class="ehd-orb ehd-panel-orb" aria-hidden="true"></span>
          <p class="ehd-voice-status"></p>
          <div class="ehd-transcript" lang="en" dir="ltr"><p class="ehd-message"></p><p class="ehd-message"></p></div>
        </div>
      </div>
      <div class="ehd-voice-actions">
        <button class="ehd-control ehd-open" type="button" aria-controls="evo-home-voice-demo-panel" aria-expanded="false"><span class="ehd-orb" aria-hidden="true"></span><span data-ehd="open"></span></button>
        <button class="ehd-control ehd-close" type="button" data-ehd="close" hidden></button>
      </div>
    </div>`;
  tools.append(assistant);

  const popupText = translationDemo.querySelector('.ehd-result');
  const language = translationDemo.querySelector('.ehd-language');
  const languages = translationDemo.querySelector('.ehd-languages');
  const save = translationDemo.querySelector('.ehd-save');
  const voice = assistant.querySelector('.ehd-voice');
  const open = voice.querySelector('.ehd-open');
  const close = voice.querySelector('.ehd-close');
  const panel = voice.querySelector('.ehd-voice-panel');
  const status = voice.querySelector('.ehd-voice-status');
  const [spoken, reply] = voice.querySelectorAll('.ehd-message');
  const choices = exerciseDemo.querySelector('.ehd-options');
  const choiceButtons = [...choices.querySelectorAll('.ehd-option')];
  const check = exerciseDemo.querySelector('.ehd-check');
  const feedback = exerciseDemo.querySelector('.ehd-feedback');
  const verdict = feedback.querySelector('.ehd-verdict');
  const solution = feedback.querySelector('.ehd-solution');
  const rule = feedback.querySelector('.ehd-rule');

  let translationTimers = [];
  let voiceTimers = [];
  let exerciseTimers = [];
  let translationInteracted = false;
  let voiceInteracted = false;
  let exerciseInteracted = false;
  let choice = '';
  let result = '';

  function localize() {
    words = copy[home.lang] || copy.en;
    const lang = Object.hasOwn(copy,home.lang) ? home.lang : 'en';
    for (const region of [exerciseDemo,translationDemo,assistant]) {
      region.lang = lang;
      region.querySelectorAll('[data-ehd]').forEach(node=>{ node.textContent = words[node.dataset.ehd]; });
    }
    choices.setAttribute('aria-label',words.answers);
    updateExercise();
    languages.setAttribute('aria-label',words.languages);
    save.textContent = save.hasAttribute('data-saved') ? words.saved : words.save;
    status.textContent = words[voice.dataset.phase] || '';
  }

  function updateExercise() {
    for (const button of choiceButtons) {
      const option = button.dataset.choice;
      button.setAttribute('aria-pressed',String(option===choice));
      if (result && option===exercise.answer) button.dataset.graded = 'correct';
      else if (result==='incorrect' && option===choice) button.dataset.graded = 'incorrect';
      else delete button.dataset.graded;
    }
    check.disabled = !choice || Boolean(result);
    feedback.dataset.result = result;
    verdict.textContent = result ? words[result==='correct'?'correct':'retry'] : '';
    solution.textContent = result ? exercise.solution : '';
    rule.textContent = result ? words.rule : '';
  }

  function choose(option) {
    choice = option;
    result = '';
    updateExercise();
  }

  function grade() {
    result = choice===exercise.answer ? 'correct' : 'incorrect';
    updateExercise();
  }

  function playExercise() {
    exerciseTimers.forEach(clearTimeout);
    feedback.setAttribute('aria-live','off');
    choose('');
    if (motion.matches) {
      choose(exercise.answer);
      grade();
      return;
    }
    exerciseTimers = [setTimeout(()=>choose(exercise.answer),650),setTimeout(grade,1580)];
  }

  function setTranslation(index) {
    const next = translations[index];
    language.textContent = next.label;
    language.lang = next.lang;
    popupText.textContent = next.text;
    popupText.lang = next.lang;
    languages.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.language===next.lang)));
    save.removeAttribute('data-saved');
    save.textContent = words.save;
    translationDemo.dataset.phase = 'translated';
  }

  function saveExample() {
    save.setAttribute('data-saved','');
    save.textContent = words.saved;
  }

  function playTranslation() {
    translationTimers.forEach(clearTimeout);
    if (motion.matches) {
      setTranslation(0);
      return;
    }
    translationDemo.dataset.phase = 'idle';
    translationTimers = [
      setTimeout(()=>{ translationDemo.dataset.phase = 'selecting'; },150),
      ...translations.map((_,index)=>setTimeout(()=>setTranslation(index),650+index*950)),
      setTimeout(saveExample,4400),
    ];
  }

  function setVoice(phase) {
    voice.dataset.phase = phase;
    const expanded = phase !== 'idle' && phase !== 'opening';
    panel.setAttribute('aria-hidden',String(!expanded));
    open.setAttribute('aria-expanded',String(expanded));
    close.hidden = !expanded;
    status.textContent = words[phase] || '';
  }

  function playVoice(sample) {
    voiceTimers.forEach(clearTimeout);
    [spoken.textContent,reply.textContent] = sample;
    if (motion.matches) {
      setVoice('finished');
      return;
    }
    setVoice('opening');
    voiceTimers = [
      setTimeout(()=>setVoice('ready'),350),
      setTimeout(()=>setVoice('listening'),1050),
      setTimeout(()=>setVoice('thinking'),2050),
      setTimeout(()=>setVoice('speaking'),2850),
      setTimeout(()=>setVoice('finished'),4350),
    ];
  }

  languages.addEventListener('click',event=>{
    const chosen = event.target.closest('[data-language]');
    if (!chosen) return;
    translationInteracted = true;
    translationTimers.forEach(clearTimeout);
    setTranslation(translations.findIndex(({lang})=>lang===chosen.dataset.language));
  });
  translationDemo.querySelector('.ehd-replay').addEventListener('click',()=>{ translationInteracted = true; playTranslation(); });
  save.addEventListener('click',()=>{ translationInteracted = true; translationTimers.forEach(clearTimeout); saveExample(); });
  translationDemo.querySelector('.ehd-ask').addEventListener('click',()=>{
    voiceInteracted = true;
    playVoice(samples.selection);
    voice.scrollIntoView({block:'nearest',behavior:motion.matches?'instant':'smooth'});
  });
  open.addEventListener('click',()=>{ voiceInteracted = true; playVoice(samples.conversation); });
  close.addEventListener('click',()=>{ voiceInteracted = true; voiceTimers.forEach(clearTimeout); setVoice('idle'); open.focus(); });
  choices.addEventListener('click',event=>{
    const selected = event.target.closest('[data-choice]');
    if (!selected) return;
    exerciseInteracted = true;
    exerciseTimers.forEach(clearTimeout);
    choose(selected.dataset.choice);
  });
  check.addEventListener('click',()=>{
    exerciseInteracted = true;
    exerciseTimers.forEach(clearTimeout);
    feedback.setAttribute('aria-live','polite');
    grade();
  });
  exerciseDemo.querySelector('.ehd-try-again').addEventListener('click',()=>{ exerciseInteracted = true; playExercise(); });

  localize();
  setTranslation(0);
  new MutationObserver(localize).observe(home,{attributes:true,attributeFilter:['lang']});
  if (!motion.matches && 'IntersectionObserver' in window) {
    const onView = new IntersectionObserver(entries=>{
      entries.filter(entry=>entry.isIntersecting).forEach(entry=>{
        onView.unobserve(entry.target);
        if (entry.target === exerciseDemo && !exerciseInteracted) playExercise();
        if (entry.target === translationDemo && !translationInteracted) playTranslation();
        if (entry.target === voice && !voiceInteracted) playVoice(samples.conversation);
      });
    },{threshold:0.3});
    onView.observe(exerciseDemo);
    onView.observe(translationDemo);
    onView.observe(voice);
  }
})();
