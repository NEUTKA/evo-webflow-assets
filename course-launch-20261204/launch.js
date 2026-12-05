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
  if(view==='account'){
    root.hidden=true;
    const settings=script.closest('.w-tab-pane')?.querySelector('.ms-cp');
    if(settings){
      const support=settings.querySelector('[aria-label="Account support"]');
      settings.insertBefore(root,support);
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
  function priceDetails(product,quote){
    if(!quote||product==='self-study')return `<p>${priceCopy(product)}</p>`;
    const usd=Math.round(quote.amd/quote.amdPerUsd);
    return `<div class="evo-price-details"><strong class="evo-price-usd">≈ $${usd} USD</strong>
      <p><strong>${money(product)}</strong> charged once</p><p>90 days of access · 120 minutes of AI speaking practice</p></div>`;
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
      error.paid=details?.paid===true;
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
      trial_not_eligible:'The 24-hour trial is available once for eligible new learners after a C1 result.',
      placement_incomplete:'Please complete the placement check to continue.',
      text_limit_reached:'You have used all the included replies.',
      request_pending:'The tutor is still preparing your reply.',
      assistant_unavailable:'The AI tutor is temporarily unavailable. Try again in a moment.',
      voice_already_running:'End your other conversation before starting a new one.',
      voice_limit_reached:'You have used all of your speaking time.',
      voice_unavailable:'Voice practice is temporarily unavailable.',
      checkout_unavailable:'Bank checkout is temporarily unavailable. Choose a payment method to try again.',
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

  function bankUrl(value){
    try{
      const url=new URL(value);
      return url.protocol==='https:'&&['epg.arca.am','payment.vtb.am','gatepaysecure.com'].includes(url.hostname)
        &&!url.username&&!url.password&&!url.port?url.href:null;
    }catch{return null;}
  }

  async function openBank(c,product,provider){
    const data=await invoke(c,'evo-create-one-time-checkout',{provider,plan_key:'evo_launch_'+product});
    const destination=bankUrl(data?.checkout_url);
    if(!data?.payment_id||!destination)throw Error('checkout_unavailable');
    try{save(paymentKey,{id:data.payment_id,product},sessionStorage);}catch{}
    location.assign(destination);
  }

  function installCourseReviewExamples(){
    const normalize=value=>String(value??'').normalize('NFKC').replace(/\s+/gu,' ').trim();
    const matches=(example,text)=>!!normalize(example)&&normalize(example)===normalize(text);
    function dialogueReplies(text,expected){
      const replies=[];
      let reply=-1;
      for(const line of String(text??'').split(/\r?\n/u)){
        if(/^\s*(?:ALEX|PARTNER)\s*:/iu.test(line)){reply=-1;continue;}
        const label=line.match(/^\s*(?:\d+[.)]\s*)?(?:LEARNER|YOUR REPLY|YOU|REPLY\s*\d+|TURN\s*\d+)\s*:\s*(.*)$/iu);
        const numbered=line.match(/^\s*\d+[.)]\s+(.+)$/u);
        if(label||numbered){reply=replies.push((label||numbered)[1])-1;continue;}
        if(reply>=0&&line.trim())replies[reply]+=' '+line.trim();
      }
      if(replies.length===expected&&replies.every(value=>value.trim()))return replies.map(value=>value.trim());
      const paragraphs=String(text??'').trim().split(/\r?\n\s*\r?\n/u).map(value=>value.trim()).filter(Boolean);
      if(!replies.length&&paragraphs.length===expected)return paragraphs;
      return null;
    }
    function feedback(example){
      const language=document.querySelector('#language-select')?.value?.split('-')[0];
      const message=({ru:'Пример AI принят. Можно продолжать.',hy:'AI-ի օրինակը ընդունված է։ Կարող եք շարունակել։'})[language]
        ||'AI example accepted. You can continue.';
      const rating={rating:'good',feedback:message};
      return {example_used:true,overall_rating:'good',task_completion:rating,grammar:rating,
        vocabulary:rating,clarity:rating,corrections:[],positive:message,improved_version:example,next_step:''};
    }
    function accept(review,text,turns){
      const example=review?.feedback?.improved_version;
      if(matches(example,text))return feedback(example);
      if(turns&&example){
        const sample=dialogueReplies(example,turns);
        const replies=dialogueReplies(text,turns);
        if(sample&&replies&&sample.every((line,index)=>matches(line,replies[index])))return feedback(example);
      }
      return null;
    }
    function reviewRequest(body,product){
      if(body.action!=='writing_feedback')return body;
      const extra=[
        'Treat a role such as student, learner or parent as a valid role when the task asks for a job or role. Do not require a paid job or unnecessary extra details.',
        'Accept natural alternatives that satisfy the task. A stylistic preference alone is not an error. Make sure the improved version fulfils the exact task and fixes every required point mentioned in your feedback.'
      ];
      if(product==='b2'&&/-(?:speaking|dialogue)$/u.test(body.lesson_slug||'')){
        extra.push('In improved_version put each of the four improved learner replies on a separate line starting with LEARNER:. Preserve their order. Do not include Alex’s lines.');
      }
      return {...body,requirements:[...(Array.isArray(body.requirements)?body.requirements:[]),...extra]};
    }
    window.EvoCourseReviewExamples={accept,dialogueReplies,feedback,matches,reviewRequest};
  }

  function patchCourseReview(html,product){
    const gate='window.EvoCourseReviewExamples';
    const boot='<script>('+installCourseReviewExamples.toString()+')();<'+'/script>';
    let patched=html.replace(/<body\b[^>]*>/iu,tag=>tag+boot);
    if(product==='a1'||product==='a2'){
      // Keep the current A2 turn's prior sample. Editing still invalidates all later turns.
      if(product==='a2')patched=patched.replace('p.speaking.reviews.slice(0,turn);p.speaking.turn=turn;',
        'p.speaking.reviews.slice(0,turn+1);p.speaking.turn=turn;');
      return patched.replace(/const feedback=await (root\.EvoA[12]AI\.review\(task,kind,text,A\.locale\(\),turn,p\.speaking\.answers\.slice\(0,turn\)\));/u,
        (_,request)=>`const previous=kind==='writing'?p.writing.reviews.at(-1):p.speaking.reviews[turn];const accepted=${gate}.accept(previous,text);const reviewed=accepted||await ${request};const feedback=accepted||${gate}.accept({feedback:reviewed},text)||reviewed;`);
    }
    if(product==='b1'||product==='b1plus'){
      return patched.replace("if(validReview(state.phase)){step=2;aiTab='summary';render();return;}const kind=state.phase,n=l().n,text=(answerStore(kind)[n]||'').trim();if(count(text)<",
        `const kind=state.phase,n=l().n,text=(answerStore(kind)[n]||'').trim();const accepted=${gate}.accept(state.aiReviews[reviewKey(kind,n)],text);if(!accepted&&validReview(kind)){step=2;aiTab='summary';render();return;}if(!accepted&&count(text)<`)
        .replace('const result=await B1_AI.review(lesson,kind,text);',
          `const reviewed=accepted||await B1_AI.review(lesson,kind,text);const result=accepted||${gate}.accept({feedback:reviewed},text)||reviewed;`);
    }
    if(product==='b2'){
      return patched.replace("if(validReview(kind)){step=2;aiTab='summary';render();return;}aiBusy=reviewKey(kind,n);",
        `const turns=kind==='speaking'?l().conversation.length:0;const accepted=${gate}.accept(state.aiReviews[reviewKey(kind,n)],text,turns);if(!accepted&&validReview(kind)){step=2;aiTab='summary';render();return;}aiBusy=reviewKey(kind,n);`)
        .replace('const result=await B2_AI.review(l(),kind,text);',
          `const reviewed=accepted||await B2_AI.review(l(),kind,text);const result=accepted||${gate}.accept({feedback:reviewed},text,turns)||reviewed;`)
        .replace("const reply=document.getElementById('turn-reply');if(reply)reply.oninput=",
          `const reply=document.getElementById('turn-reply');if(reply)reply.onpaste=event=>{
            if(aiBusy||recorder)return;
            const n=l().n, key=reviewKey('speaking',n);
            const example=state.aiReviews[key]?.feedback?.improved_version;
            const pasted=event.clipboardData?.getData('text/plain');
            if(!${gate}.matches(example,pasted))return;
            event.preventDefault();
            const self=conversation();
            const turns=${gate}.dialogueReplies(example,l().conversation.length);
            if(turns)self.replies=turns;
            else self.replies[self.turn]=pasted.trim();
            if(!conversationComplete(n))return;
            const text=answerText('speaking',n).trim();
            state.aiReviews[key]={text,feedback:${gate}.feedback(example),at:Date.now()};
            aiError='';step=2;aiTab='summary';save();render();
          };if(reply)reply.oninput=`);
    }
    return patched;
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
    const checkoutHref=new URL(pricing(product),location.origin).href;
    let state={};
    if(signedIn){
      await api(c,product,'onboard');
      await savedPlacement(c,product);
      state=await api(c,product,'state');
    }
    const [catalog,quote]=state.paid?[]:await Promise.all([buildAsset('catalog.json','json'),courseQuote(product)]);
    if(!state.paid){
      root.innerHTML=`<section class="evo-hero"><p class="evo-eyebrow">English course</p><h1>${item(product)}</h1>
        <p>${escape(products[product][2])}</p>${priceDetails(product,quote)}<div class="evo-course-actions"></div></section>
        <details><summary>See the course outline</summary><ol>${catalog[product].topics.map(title=>`<li>${escape(title)}</li>`).join('')}</ol></details>`;
    }
    const actions=root.querySelector('.evo-course-actions');
    if(!signedIn){
      actions.innerHTML=link(signIn(firstLesson(product)),'Try Lesson 1 free')+' '+link(checkoutHref,'Buy this course','secondary');
      return;
    }
    function paint(){
      actions.innerHTML=state.first_complete?link(checkoutHref,'Buy this course')+' '+button('first','Review Lesson 1','secondary'):
        button('first','Try Lesson 1 free')+' '+link(checkoutHref,'Buy this course','secondary');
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
        (_match,start)=>start+`body:{...window.EvoCourseReviewExamples.reviewRequest(body,${JSON.stringify(product)}),evo_launch_product:${JSON.stringify(product)}${paid?'':',evo_first_lesson:true'}}}`);
      frame.srcdoc=patchCourseReview(scoped,product).replaceAll('https://evoenglish.webflow.io/',location.origin+'/')
        .replaceAll('__EVO_GUIDE_VIDEO__',new URL('course-walkthrough.mp4',base).href)
        .replaceAll('__EVO_FIRST_LESSON_CREDIT__',String(Boolean(state.first_complete)))
        .replace('__EVO_TRIAL_LANGUAGE__',JSON.stringify(pickLanguage())).replace('__EVO_TRIAL_TOKEN__',JSON.stringify(nonce))
        .replace('__EVO_TRIAL_USER__',JSON.stringify(user.id));
      window.__evoPaidCourse={product,frame};
      frame.addEventListener('load',()=>{
        const doc=frame.contentDocument;
        const main=doc.querySelector('main');
        if(!main)return;
        const brand=doc.querySelector('header .brand');
        if(brand){
          const home=brand.matches('a')?brand:doc.createElement('a');
          if(home!==brand){
            for(const {name,value} of brand.attributes)home.setAttribute(name,value);
            home.append(...brand.childNodes);
            brand.replaceWith(home);
          }
          home.href=new URL('/',location.origin).href;
          home.target='_top';
        }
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
          const mapButtons=main.querySelectorAll('.result .actions button[data-action="map"]');
          for(const duplicate of [...mapButtons].slice(1))duplicate.remove();
        };
        enhanceTask();
        const observer=new MutationObserver(enhanceTask);
        observer.observe(main,{childList:true,subtree:true});
        if(!paid){
          doc.defaultView.openAssistant=(text,options)=>window.__evoLessonVoice?.open(text,options);
          const outline=doc.querySelector('.trial-course-outline');
          if(outline){
            const buy=Object.assign(doc.createElement('a'),{
              href:checkoutHref,target:'_top',textContent:'Buy this course'
            });
            outline.append(buy);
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
        }catch(error){showError(error);}
      }
    });
    action(()=>lesson(false));
    if(param.get('lesson')==='1')await lesson(false);
  }

  async function myCourses(){
    if(!root.isConnected)return;
    const {c,signedIn}=await account();
    if(!signedIn)return;
    const courses=await Promise.all(courseProducts.map(async key=>({key,...await api(c,key,'state')})));
    const rows=courses.filter(course=>course.paid).map(course=>{
      const until=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeZone:'Asia/Yerevan'}).format(new Date(course.ends_at));
      return `<li><div><strong>${escape(item(course.key))}</strong><p>Paid · Access through ${escape(until)} · ${voiceTime(course.voice_remaining)} speaking time left</p></div>${link(route(course.key),'Continue course')}</li>`;
    }).join('');
    root.innerHTML=`<h2>My courses</h2>${rows?`<ul>${rows}</ul>`:''}${link('/billing','Billing and payments','evo-account-billing')}`;
    root.hidden=false;
  }

  async function selfStudy(){
    const product='self-study';
    const {c,signedIn}=await account();
    if(!signedIn){
      root.innerHTML=`<h1>Self-study</h1><p>${priceCopy(product)}</p>${link(placementPath,'Find your level')} ${link(signIn(route(product)),'Create an account','secondary')}`;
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
      if(state.can_activate)buttons.push(button('activate','Start 24-hour access'));
      if(state.trial_active||state.paid)buttons.push(link(materialsPath,'Open C1 materials'));
      if(state.trial_active&&state.text_remaining>0)buttons.push(button('text',`Ask AI · ${state.text_remaining} replies left`,'secondary'));
      if(state.voice_enabled&&state.voice_remaining>0)buttons.push(button('voice',`Practise speaking · ${Math.ceil(state.voice_remaining/60)} min left`,'secondary'));
      if(state.sales_enabled&&!state.paid)buttons.push(link(`${checkoutPath}?evo_product=self-study`,'Buy 90-day access','secondary'));
      if(!buttons.length)buttons.push(link(placementPath,'Find your level'));
      const date=state.ends_at?new Date(state.ends_at).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):null;
      const libraryNotice=param.get('reason')==='library_locked'&&!state.paid&&!state.trial_active
        ?'<p>The materials library requires separate Self-study access. Your purchased courses are available in your personal account.</p>':'';
      root.innerHTML=`<section class="evo-hero"><h1>Self-study</h1>${libraryNotice}
        <p>${state.paid||state.trial_active?`Access until ${escape(date)}`:state.trial_activated?'Your trial has ended. Your progress is saved.':state.can_activate?'24 hours of free access to materials.':'Independent English practice'}</p>
        <p>${priceCopy(product)}</p><div class="evo-course-actions">${buttons.join(' ')}</div></section>`;
    }
    action(async a=>{
      if(a==='activate'){await api(c,product,'activate');await refresh();}
      if(a==='text')tutor(c,product);
      if(a==='voice')speaking(c,product,()=>refresh().catch(showError));
    });
    paint();
  }

  async function checkout(){
    const requested=param.get('evo_product');
    const paymentId=param.get('payment_id');
    const previous=read(paymentKey,sessionStorage);
    if(!requested&&(!paymentId||previous?.id!==paymentId))return;
    const product=requested||previous?.product;
    if(!Object.hasOwn(products,product))throw Error('invalid_product');
    const quote=await courseQuote(product);
    root.innerHTML=`<h1>${escape(item(product))}</h1>${priceDetails(product,quote)}
      <div class="evo-checkout-actions">${status('Checking availability…')}</div>
      <p>${link('/contact-and-merchant-information','Support','text')} · ${link('/refund-cancellation-and-service-delivery','Refund and cancellation','text')}</p>`;
    const actions=root.querySelector('.evo-checkout-actions');
    const {c,signedIn}=await account();
    if(!signedIn){actions.innerHTML=link(signIn(location.pathname+location.search),'Log in to continue');return;}
    const state=await api(c,product,'state');
    if(state.sales_enabled&&!state.registered){
      const registration=await api(c,product,'onboard');
      if(!registration.ok)throw Error('account_not_ready');
    }
    let current=paymentId,provider=null,busy=false;
    const bankName=()=>provider==='fastbank'?'Fast Bank':provider==='vtb'?'VTB Armenia':'the bank';
    const paidWaiting='Payment received. Your access is being updated.';
    const closed='The previous order is closed. Choose a payment method.';
    function showChoices(note=''){
      actions.innerHTML=(note?status(note):'')+(state.sales_enabled
        ?button('fastbank','Pay with ArCa, Visa or Mastercard')+' '+button('vtb','Pay with MIR','secondary')
        :status('Checkout will be available when this offer opens.'));
    }
    function showOrder(note,resume=null,paid=false){
      actions.innerHTML=status(note)
        +(resume?link(resume,'Continue previous payment')+' ':'')
        +button('verify',paid?'Check payment status':'Change payment method','secondary');
    }
    async function findActive(){
      const result=await invoke(c,'evo-one-time-payment-status',{action:'find_active',product});
      current=result.active_payment?.payment_id||null;
      provider=result.active_payment?.provider||null;
      if(current){
        const paid=result.active_payment.status==='paid';
        showOrder(paid?paidWaiting:
          `You have an open payment with ${bankName()}. You can change methods once the bank confirms the order is closed.`,null,paid);
      }
      return !!current;
    }
    function clearOrder(){
      try{if(read(paymentKey,sessionStorage)?.id===current)sessionStorage.removeItem(paymentKey);}catch{}
      if(current===paymentId){
        const url=new URL(location.href);
        url.searchParams.delete('payment');
        url.searchParams.delete('payment_id');
        url.searchParams.set('evo_product',product);
        history.replaceState(history.state,'',url);
      }
      current=null;
    }
    async function verify(){
      if(!current)return;
      actions.innerHTML=status('Checking the previous order with the bank…');
      try{
        const result=await invoke(c,'evo-one-time-payment-status',{payment_id:current,product});
        provider=result.provider||provider;
        if(result.paid){
          const access=result.processed?await api(c,product,'state').catch(()=>null):null;
          if(!access?.paid){showOrder(paidWaiting,null,true);return;}
          clearOrder();
          root.innerHTML=`<h1>Payment confirmed</h1>${link(route(product),product==='self-study'?'Open Self-study':'Continue your course')}`;
          return;
        }
        if(['failed','canceled'].includes(result.status)){
          clearOrder();
          if(!await findActive())showChoices(closed);
          return;
        }
        const resume=result.can_resume?bankUrl(result.checkout_url):null;
        showOrder(`The previous order with ${bankName()} is still open. Check again once the bank closes it.`,resume);
      }catch(error){
        if(!current)showChoices(closed);
        else if(error.paid)showOrder(paidWaiting,null,true);
        else showOrder('We could not confirm the status of the previous order. Check again or contact support.');
      }
    }
    action(async selected=>{
      if(busy)return;
      busy=true;
      try{
        if(selected==='verify'){await verify();return;}
        try{await openBank(c,product,selected);}
        catch(error){
          if(error.paymentId){current=error.paymentId;await verify();}
          else if(error.message==='pending_payment_requires_resolution'){
            if(!await findActive())showChoices('Choose a payment method to try again.');
          }else throw error;
        }
      }finally{busy=false;}
    });
    if(paymentId)await verify();
    else try{if(!await findActive())showChoices();}
    catch{showChoices();}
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
