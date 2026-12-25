let DATA=null,quiz=[],answers=[],marked=[],idx=0,timerInt=null,secondsLeft=0,lastConfig=null;
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function load(){DATA=await(await fetch('data/questions.json')).json();
 $('chapters').innerHTML=DATA.chapters.map(c=>`<div class="card chapter"><div class="sub">Chapter ${c.id}</div><h3>${esc(c.name)}</h3><p>${c.count} MCQs</p><div class="row"><button class="primary" onclick="startChapter(${c.id},50)">50 Q Test</button><button onclick="startChapter(${c.id},200)">All 200</button></div></div>`).join('');
 $('customChapters').innerHTML=DATA.chapters.map(c=>`<label><input type="checkbox" class="cchk" value="${c.id}" checked onchange="pool()"> Ch ${c.id}. ${esc(c.name)} (${c.count})</label>`).join('');pool();}
function show(id){['home','custom','papers','quiz','result'].forEach(x=>$(x).classList.toggle('hidden',x!==id));window.scrollTo(0,0)}
function pool(){let n=[...document.querySelectorAll('.cchk:checked')].length*200;$('pool').textContent=n+' questions available'}
function selectAll(v){document.querySelectorAll('.cchk').forEach(x=>x.checked=v);pool()}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function startChapter(id,count){let c=DATA.chapters[id-1];begin(DATA.questions.filter(q=>q.chapter==id).slice(0,count),`Chapter ${id}: ${c.name}`,count==200?180:45)}
function startCustom(){let ids=[...document.querySelectorAll('.cchk:checked')].map(x=>+x.value);if(!ids.length)return alert('Select at least one chapter');
 let poolQ=DATA.questions.filter(q=>ids.includes(q.chapter));if($('shuffle').checked)shuffle(poolQ);
 let n=Math.min(+$('qCount').value||50,poolQ.length);begin(poolQ.slice(0,n),$('modName').value||'Custom Module',+$('timerMin').value||0)}
function begin(qs,title,mins){quiz=qs;answers=Array(qs.length).fill(null);marked=Array(qs.length).fill(false);idx=0;lastConfig={qs,title,mins};
 $('quizTitle').textContent=title;show('quiz');secondsLeft=mins*60;clearInterval(timerInt);tick();
 if(mins>0)timerInt=setInterval(()=>{secondsLeft--;tick();if(secondsLeft<=0){clearInterval(timerInt);alert('Time up!');submitQuiz()}},1000);render()}
function tick(){$('timer').textContent=secondsLeft>0?`⏱ ${Math.floor(secondsLeft/3600)}:${String(Math.floor(secondsLeft%3600/60)).padStart(2,'0')}:${String(secondsLeft%60).padStart(2,'0')}`:'No timer';$('timer').classList.toggle('low',secondsLeft>0&&secondsLeft<300)}
function render(){let q=quiz[idx];$('progressText').textContent=`Question ${idx+1} / ${quiz.length} • Answered ${answers.filter(a=>a!==null).length}`;
 $('barFill').style.width=((idx+1)/quiz.length*100)+'%';$('qMeta').textContent=q.subject?`${q.subject}${q.sectionB?' • Section B (attempt any 10)':''} • Paper Q${q.num}${q.dropped?' • Dropped (+4 to all)':''}`:`Chapter ${q.chapter}: ${q.chapterName} • Q${q.num}`;
 $('qText').innerHTML=esc(q.q).replace(/\n/g,'<br>')+((q.images||[]).map(im=>`<br><img src="${im}" alt="Question figure" style="max-width:100%;border-radius:8px;margin-top:10px">`).join(''));$('options').innerHTML=q.options.map((o,i)=>`<button class="opt ${answers[idx]===i?'sel':''}" onclick="choose(${i})"><b>${'ABCD'[i]}.</b> ${esc(o)}</button>`).join('');
 $('markBtn').textContent=marked[idx]?'★ Marked':'☆ Mark for review';
 $('palette').innerHTML=quiz.map((_,i)=>`<button class="${answers[i]!==null?'answered':''} ${marked[i]?'marked':''} ${i===idx?'current':''}" onclick="idx=${i};render()">${i+1}</button>`).join('')}
function choose(i){answers[idx]=i;render()}function clearAns(){answers[idx]=null;render()}function toggleMark(){marked[idx]=!marked[idx];render()}
function prevQ(){if(idx>0){idx--;render()}}function nextQ(){if(idx<quiz.length-1){idx++;render()}}
let PAPERDATA=null;
async function startPaper(id){if(!PAPERDATA)PAPERDATA=await(await fetch('data/papers.json')).json();
 let p=PAPERDATA.papers.find(x=>x.id===id);if(!p)return alert('Paper not found');
 begin(p.questions,p.title+' — Full Paper Attempt',p.mins)}
function evaluated(i){let q=quiz[i];if(!q.sectionB)return true;
 let block=q.num<=50?0:q.num<=100?1:q.num<=150?2:3;let count=0;
 for(let j=0;j<=i;j++){let qq=quiz[j];let b=qq.num<=50?0:qq.num<=100?1:qq.num<=150?2:3;
  if(qq.sectionB&&b===block&&answers[j]!==null)count++}
 return answers[i]===null||count<=10}
function isCorrect(q,i){return q.dropped||(answers[i]!==null&&(q.answers||[q.answer]).includes(answers[i]))}
function submitQuiz(){clearInterval(timerInt);let correct=0,wrong=0,skip=0,subj={};
 quiz.forEach((q,i)=>{if(!evaluated(i))return;
  let st=q.subject||'Biology';subj[st]=subj[st]||{c:0,w:0,s:0,score:0,max:0};subj[st].max+=4;
  if(q.dropped){correct++;subj[st].c++;subj[st].score+=4}
  else if(answers[i]===null){skip++;subj[st].s++}
  else if(isCorrect(q,i)){correct++;subj[st].c++;subj[st].score+=4}
  else{wrong++;subj[st].w++;subj[st].score-=1}});
 Object.entries(subj).forEach(([k,v])=>{v.max=Math.min(v.max,k==='Biology'?360:180)});
 let score=correct*4-wrong,max=Object.values(subj).reduce((a,x)=>a+x.max,0);
 $('scoreTitle').textContent=`Score: ${score} / ${max}`;
 $('scoreLine').innerHTML=`✅ Correct ${correct} • ❌ Wrong ${wrong} • ⏭ Skipped ${skip} • Accuracy ${correct+wrong?Math.round(correct/(correct+wrong)*100):0}%`+
  Object.entries(subj).map(([k,v])=>`<br>${k}: <b>${v.score} / ${v.max}</b> (✅${v.c} ❌${v.w} ⏭${v.s})`).join('');
 try{let best=JSON.parse(localStorage.getItem('biotraceBest')||'[]');best.push({title:lastConfig.title,score,max,date:new Date().toISOString()});localStorage.setItem('biotraceBest',JSON.stringify(best))}catch(e){}
 filterReview('all');show('result')}
function filterReview(f){$('review').innerHTML=quiz.map((q,i)=>{let ok=isCorrect(q,i);if(f=='correct'&&!ok)return'';if(f=='wrong'&&ok)return'';
 return `<div class="card reviewq ${ok?'correct':'wrong'}"><div class="sub">Q${i+1} • ${q.subject?esc(q.subject)+' • Paper Q'+q.num:'Chapter '+q.chapter+' '+esc(q.chapterName)+' • Book Q'+q.num}${q.dropped?' • Dropped (+4 to all)':''}${q.sectionB&&!evaluated(i)?' • Section B extra — not evaluated':''}</div><h3>${esc(q.q)}</h3>${(q.images||[]).map(im=>`<img src="${im}" alt="Question figure" style="max-width:100%;border-radius:8px">`).join('')}
 <p>Your answer: <b>${answers[i]===null?'Skipped':'ABCD'[answers[i]]+'. '+esc(q.options[answers[i]])}</b></p>
 <p>Correct answer: <b>${q.dropped?'Dropped — +4 to all':(q.answers||[q.answer]).map(a=>'ABCD'[a]+'. '+esc(q.options[a])).join(' / ')}</b></p>
 ${q.explanation?`<div class="exp"><b>Explanation:</b> ${esc(q.explanation)}</div>`:''}</div>`}).join('')||'<p>No questions in this filter.</p>'}
function retry(){if(lastConfig)begin(lastConfig.qs,lastConfig.title,lastConfig.mins)}
const PAPERS=[
{year:'2026 — Re-NEET (counted paper)',attemptId:'re-neet-2026',date:'21 June 2026',codes:'Codes 50, 60, 70, 80',note:'Original 3 May exam cancelled; this re-exam counted for result. Final key released 16 July 2026.',paper:'https://medicine.careers360.com/articles/re-neet-2026-question-paper-pdf',paperLabel:'Paper PDF (all codes)',key:'https://docs.aglasem.com/view/26a77eb4-de13-4095-8b20-9f417a4d04bd',keyLabel:'Final Answer Key',source:'Paper: Careers360 archive page • Key: NTA final key, AglaSem archive copy'},
{year:'2026 — Original (cancelled, practice only)',attemptId:'neet-2026-original',date:'3 May 2026',codes:'Codes 11, 12, 13, 14',note:'Cancelled by NTA on 12 May 2026. No final key; use as extra full-length practice.',paper:'https://docs.aglasem.com/view/df678140-6562-11f1-a555-0a5e36bc6706',paperLabel:'Paper PDF (Code 11)',key:'https://docs.aglasem.com/view/7e17ce5f-dd27-45a8-ac9c-2fd705034d68',keyLabel:'Provisional Answer Key',source:'NTA paper/key, AglaSem archive copy'},
{year:'2025',attemptId:'neet-2025',date:'4 May 2025',codes:'Codes 45, 46, 47, 48',note:'180 compulsory questions, 3 hours.',paper:'https://docs.aglasem.com/view/f0119734-0599-11f1-93a7-0a5e36bc6706',paperLabel:'Paper PDF (Code 45)',key:'https://docs.aglasem.com/view/0e54be3e-058f-11f1-a532-0a5e36bc6706',keyLabel:'Final Answer Key',source:'NTA paper/key, AglaSem archive copy'},
{year:'2024',attemptId:'neet-2024',date:'5 May 2024',codes:'Paper Code S6 (key: all codes)',note:'200 questions, attempt 180, 3 hrs 20 min.',paper:'https://docs.aglasem.com/view/fcc6e1ea-2f1c-11f0-a4dd-0a5e36bc6706',paperLabel:'Paper PDF (Code S6)',key:'https://docs.aglasem.com/view/0620eb14-2f1d-11f0-a547-0a5e36bc6706',keyLabel:'Answer Key (all codes)',source:'NTA paper/key, AglaSem archive copy'},
{year:'2023',attemptId:'neet-2023',date:'7 May 2023',codes:'Paper Code G6 (key: all codes)',note:'200 questions, attempt 180, 3 hrs 20 min.',paper:'https://docs.aglasem.com/view/b5019250-4342-11ee-b742-0a5e36bc6706',paperLabel:'Paper PDF (Code G6)',key:'https://docs.aglasem.com/view/aaaad754-d892-11ee-8b58-0a5e36bc6706',keyLabel:'Final Answer Key',source:'NTA paper/key, AglaSem archive copy'},
{year:'2022',attemptId:'neet-2022',date:'17 July 2022',codes:'Codes Q/R/S/T series',note:'200 questions, attempt 180, 3 hrs 20 min.',paper:'https://docs.aglasem.com/view/b55e0162-9824-11ed-b3c8-0a5e36bc6706',paperLabel:'Paper PDF',key:'https://prepp.in/neet-exam/question-paper-2022',keyLabel:'Answer Key (all codes)',source:'Paper: NTA paper, AglaSem archive copy • Key: Prepp archive page'},
{year:'2021',attemptId:'neet-2021',date:'12 September 2021',codes:'Paper Code M4 (key: all codes)',note:'200 questions, attempt 180, 3 hours.',paper:'https://docs.aglasem.com/view/7bee1ef2-6ba8-11ec-9402-0a5e36bc6706',paperLabel:'Paper PDF (Code M4)',key:'https://docs.aglasem.com/view/f0c02716-6ba8-11ec-b24b-0a5e36bc6706',keyLabel:'Answer Key (all codes)',source:'NTA paper/key, AglaSem archive copy'},
{year:'2020',attemptId:'neet-2020',date:'13 September 2020',codes:'Paper Code E1 (key: E1–E6)',note:'180 compulsory questions, 3 hours.',paper:'https://docs.aglasem.com/view/e3bf718e-2d88-11eb-b9f8-02f21f5619c4',paperLabel:'Paper PDF (Code E1)',key:'https://docs.aglasem.com/view/70290194-2d89-11eb-95f8-02f21f5619c4',keyLabel:'Answer Key',source:'NTA paper/key, AglaSem archive copy'},
{year:'2019',attemptId:'neet-2019',date:'5 May 2019',codes:'English + Hindi (key: all codes)',note:'First NEET by NTA. 180 compulsory questions.',paper:'https://docs.aglasem.com/view/c925b19e-2d88-11eb-8a1a-02f21f5619c4',paperLabel:'Paper PDF',key:'https://docs.aglasem.com/view/6ff6b248-2d89-11eb-ad8b-02f21f5619c4',keyLabel:'Answer Key',source:'NTA paper/key, AglaSem archive copy'}
];
function renderPapers(){$('paperCards').innerHTML=PAPERS.map(x=>`<div class="card chapter"><div class="sub">NEET UG • ${esc(x.date)}</div><h3>${esc(x.year)}</h3><p>${esc(x.codes)}</p><p class="sub">${esc(x.note)}</p><div class="row"><button class="primary" onclick="startPaper(\'${x.attemptId}\')">▶ Attempt Paper</button><a class="btn" href="${x.paper}" target="_blank" rel="noopener">📄 ${esc(x.paperLabel)}</a><a class="btn" href="${x.key}" target="_blank" rel="noopener">🔑 ${esc(x.keyLabel)}</a></div><p class="sub">Source: ${esc(x.source)}</p></div>`).join('')}
renderPapers();

load();
