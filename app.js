let DATA=null,quiz=[],answers=[],marked=[],idx=0,timerInt=null,secondsLeft=0,lastConfig=null;
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function load(){DATA=await(await fetch('data/questions.json')).json();
 $('chapters').innerHTML=DATA.chapters.map(c=>`<div class="card chapter"><div class="sub">Chapter ${c.id}</div><h3>${esc(c.name)}</h3><p>${c.count} MCQs</p><div class="row"><button class="primary" onclick="startChapter(${c.id},50)">50 Q Test</button><button onclick="startChapter(${c.id},200)">All 200</button></div></div>`).join('');
 $('customChapters').innerHTML=DATA.chapters.map(c=>`<label><input type="checkbox" class="cchk" value="${c.id}" checked onchange="pool()"> Ch ${c.id}. ${esc(c.name)} (${c.count})</label>`).join('');pool();}
function show(id){['home','custom','quiz','result'].forEach(x=>$(x).classList.toggle('hidden',x!==id));window.scrollTo(0,0)}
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
function tick(){$('timer').textContent=secondsLeft>0?`⏱ ${String(Math.floor(secondsLeft/60)).padStart(2,'0')}:${String(secondsLeft%60).padStart(2,'0')}`:'No timer';$('timer').classList.toggle('low',secondsLeft>0&&secondsLeft<300)}
function render(){let q=quiz[idx];$('progressText').textContent=`Question ${idx+1} / ${quiz.length} • Answered ${answers.filter(a=>a!==null).length}`;
 $('barFill').style.width=((idx+1)/quiz.length*100)+'%';$('qMeta').textContent=`Chapter ${q.chapter}: ${q.chapterName} • Q${q.num}`;
 $('qText').textContent=q.q;$('options').innerHTML=q.options.map((o,i)=>`<button class="opt ${answers[idx]===i?'sel':''}" onclick="choose(${i})"><b>${'ABCD'[i]}.</b> ${esc(o)}</button>`).join('');
 $('markBtn').textContent=marked[idx]?'★ Marked':'☆ Mark for review';
 $('palette').innerHTML=quiz.map((_,i)=>`<button class="${answers[i]!==null?'answered':''} ${marked[i]?'marked':''} ${i===idx?'current':''}" onclick="idx=${i};render()">${i+1}</button>`).join('')}
function choose(i){answers[idx]=i;render()}function clearAns(){answers[idx]=null;render()}function toggleMark(){marked[idx]=!marked[idx];render()}
function prevQ(){if(idx>0){idx--;render()}}function nextQ(){if(idx<quiz.length-1){idx++;render()}}
function submitQuiz(){clearInterval(timerInt);let correct=0,wrong=0,skip=0;quiz.forEach((q,i)=>{if(answers[i]===null)skip++;else if(answers[i]===q.answer)correct++;else wrong++});
 let score=correct*4-wrong,max=quiz.length*4;$('scoreTitle').textContent=`Score: ${score} / ${max}`;
 $('scoreLine').textContent=`✅ Correct ${correct} • ❌ Wrong ${wrong} • ⏭ Skipped ${skip} • Accuracy ${correct+wrong?Math.round(correct/(correct+wrong)*100):0}%`;
 try{let best=JSON.parse(localStorage.getItem('biotraceBest')||'[]');best.push({title:lastConfig.title,score,max,date:new Date().toISOString()});localStorage.setItem('biotraceBest',JSON.stringify(best))}catch(e){}
 filterReview('all');show('result')}
function filterReview(f){$('review').innerHTML=quiz.map((q,i)=>{let ok=answers[i]===q.answer;if(f=='correct'&&!ok)return'';if(f=='wrong'&&ok)return'';
 return `<div class="card reviewq ${ok?'correct':'wrong'}"><div class="sub">Q${i+1} • Chapter ${q.chapter} ${esc(q.chapterName)} • Book Q${q.num}</div><h3>${esc(q.q)}</h3>
 <p>Your answer: <b>${answers[i]===null?'Skipped':'ABCD'[answers[i]]+'. '+esc(q.options[answers[i]])}</b></p>
 <p>Correct answer: <b>${'ABCD'[q.answer]}. ${esc(q.options[q.answer])}</b></p>
 ${q.explanation?`<div class="exp"><b>Explanation:</b> ${esc(q.explanation)}</div>`:''}</div>`}).join('')||'<p>No questions in this filter.</p>'}
function retry(){if(lastConfig)begin(lastConfig.qs,lastConfig.title,lastConfig.mins)}
load();
