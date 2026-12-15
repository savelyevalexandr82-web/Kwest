import {Chess} from 'chess.js'
import {Chessground} from '@lichess-org/chessground'
import {days,route,position} from './missions.js'
import css from './ui.css'
const host=document.querySelector('#zero64'),root=host.attachShadow({mode:'open'}),$=s=>root.querySelector(s),key='ice.64.1',blank=()=>({name:'',step:[0,0,0,0,0,0],moves:[],mode:'',final:false,notes:[],sound:true})
let S=blank(),local=true,day=0,idx=0,b,api,epoch=0,botTimer,playing=false,done=false,marked=[],piece='r',hint=false,audio
try{Object.assign(S,JSON.parse(localStorage.getItem(key)))}catch{}
const esc=s=>String(s).replace(/[&<>"']/g,v=>'&#'+v.charCodeAt(0)+';'),name=()=>esc(S.name),btn=(a,t,c='')=>`<button data-a="${a}" class="${c}">${t}</button>`,go=(a,t)=>btn(a,t,'primary'),save=()=>{try{localStorage.setItem(key,JSON.stringify(S))}catch{local=false}},total=()=>S.step.reduce((a,b)=>a+b,0),passed=j=>j===6?S.final:S.step[j]===days[j].length,level=()=>S.step.findIndex((v,j)=>!passed(j))===-1?6:S.step.findIndex((v,j)=>!passed(j)),pn={r:'Ладья',n:'Конь',b:'Слон',q:'Ферзь',k:'Король',p:'Пешка'},role={r:'rook',n:'knight',b:'bishop',q:'queen',k:'king',p:'pawn'}
function ding(...ns){if(!S.sound)return;try{audio??=new AudioContext();audio.resume();ns.forEach((f,j)=>{let o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+.12*j;o.type='triangle';o.frequency.value=f;o.connect(v);v.connect(audio.destination);v.gain.setValueAtTime(.085,t);v.gain.exponentialRampToValueAtTime(.001,t+.3);o.start(t);o.stop(t+.32)})}catch{}}
const ff=css.match(/@font-face\{[^}]+\}/)?.[0];if(ff?.includes('data:font')){let f=document.createElement('style');f.textContent=ff;document.head.append(f)}
root.innerHTML='<style>'+css+'</style><section><main></main><dialog></dialog></section>'
function page(body,game=false){
 clearTimeout(botTimer);epoch++;api?.destroy();api=null;playing=game;done=false;hint=false;marked=[];piece='r'
 $('main').innerHTML=`<header><div class="logo"><b>♞</b> Тайна 64 клеток</div><div>${S.name?btn('map','Карта')+' ':''}${btn('audio',S.sound?'Звук вкл.':'Звук выкл.')}</div></header>${body}<footer><span>Александр Савельев · Новогодний квест</span>${S.name?btn('profile','Профиль'):''}</footer>${local?'':'<p>Для сохранения прогресса нужен доступ к хранилищу браузера.</p>'}`
 if(host.getBoundingClientRect().top<0)host.scrollIntoView()
 if($('#snow'))$('#snow').innerHTML=Array.from({length:44},(_,j)=>`<i style="left:${(j*j*17+j*39+12)%103}%;width:${2+j%4}px;height:${2+j%4}px;animation-delay:-${(j*2.35+j*j*.53)%7}s"></i>`).join('')
}
function pop(content){let d=$('dialog');d.innerHTML=content+'<div class="actions">'+btn('close','Закрыть')+'</div>';if(!d.open)d.showModal()}
function intro(){page(`<div class="hero"><div class="art"></div><div id="snow"></div><div class="copy"><small>31 декабря · 23:59 · круг 64</small><h1>Нулевая <span>минута</span></h1><p>Фейерверк взлетел и вернулся в коробку. На площади в 64-й раз начали отсчёт до Нового года.</p><p>В рации твой голос. «Если слышишь меня, найди ворона».</p><input id="name" aria-label="Позывной" maxlength="18" placeholder="Твой позывной" autocomplete="off"><div class="actions">${go('start','Выйти на связь →')}</div></div></div><div class="row panel"><small>7 глав · 32 испытания</small><span>С нуля до первой партии</span></div>`)}
const topics=['Доска и расстановка','Ладья, слон, ферзь и конь','Пешки и особые случаи','Король, шах, мат и пат','Вилка и цена взятия','Центр, защита и рокировка','Полная партия и разбор']
function map(){const l=level();page(`<small>Оператор · ${name()} / ${total()} из 32</small><h2>Маршрут до полуночи</h2><div class="bar"><div style="width:${total()/32*100}%"></div></div><div class="grid">${route.map(([title],j)=>`<button data-a="day${j}" class="card ${j===l?'ready':''}" ${j>l?'disabled':''}><div class="num">${passed(j)?'✓':'0'+(j+1)}</div><div><h3>${title}</h3><span>${topics[j]}${j<6?' · '+S.step[j]+'/'+days[j].length:''}</span></div></button>`).join('')}</div><div class="panel"><small>Запись из прошлого круга</small><p>${route.slice(0,6).map((r,j)=>passed(j)?r[3]:'•••').join(' ')}</p><div class="actions">${go(S.final?'end':'day'+l,S.final?'К диплому':'Продолжить →')}${btn('manual','Справочник')}${btn('practice','Свободная игра')}</div></div>`)}
function story(j){day=j;idx=j<6&&!passed(j)?S.step[j]:0;page(`<article class="story"><div class="scene"></div><small>Глава 0${j+1} / 07 · ${topics[j]}</small><h2>${route[j][0]}</h2><p>${route[j][1]}</p>${j===6?'<div class="signal">Не нажимай сброс, даже если проигрываешь. Пусть часы дойдут до полуночи.</div>':''}<div class="actions">${j===6?options(true):go('lesson',idx?'К заданию '+(idx+1):'Начать главу →')}${passed(j)&&j<6?btn('epilogue','Вспомнить финал'):''}</div></article>`)}
function epilogue(){ding(392,523,659);page(`<article class="story"><small>Глава 0${day+1} завершена</small><h2>${route[day][0]}</h2><p>${route[day][2]}</p><div class="signal">Фрагмент 0${day+1} · <strong>${route[day][3]}</strong></div><p>${['Покажи кому-нибудь дома, как отличить начальные поля ферзя и короля.','Проверь себя. Кто из фигур может перепрыгнуть через стену пешек?','Объясни, почему пешка может взять фигуру там, куда обычно не ходит.','Назови три способа спастись от шаха. Чем пат отличается от мата?','Найди в следующей партии одно взятие, после которого можно потерять больше, чем выиграть.','Придумай свой план на первые четыре хода. Что заставит тебя изменить его?'][day]}</p><div class="actions">${go('day'+(day+1),'Следующая глава →')}${btn('map','Карта')}</div></article>`)}
const q=()=>days[day][idx],layout=side=>`<div class="layout"><div><div class="frame"><div id="board"></div></div><div id="under"></div></div><article>${side}</article></div>`
function lesson(){
 const x=q();b=position(Chess,x.pos)
 page(layout(`<small>Глава 0${day+1} / Задание ${idx+1} из ${days[day].length}</small><h2>${x.title}</h2><p>${x.rule}</p><div class="signal" id="goal">${x.goal}</div><div id="feedback" aria-live="polite"></div><div id="answers" class="choices"></div><div class="actions" id="tools">${btn('hint','Подсказка')}${btn('retry','Сначала')}${btn('manual','Правила')}</div>`))
 if(x.pos==='setup')for(let f of 'abcdefgh')b.remove(f+'1')
 board()
 if(!day)overlay()
 if(x.pos==='setup')selectPiece()
 if(x.win.startsWith('?'))$('#answers').innerHTML=x.win.slice(1).split('|').map((s,k)=>btn('ans'+k,s)).join('')
}
function selectPiece(){$('#under').innerHTML='<div class="choice">'+[...'rnbqk'].map(k=>btn('pc'+k,pn[k],piece===k?'on':'')).join('')+'</div>'}
function overlay(){let d=document.createElement('div');d.className='overlay'
 for(let k=0;k<64;k++){let s='abcdefgh'[k%8]+(8-(k>>3)),el=document.createElement('button');el.dataset.s=s;el.setAttribute('aria-label',s);el.onclick=()=>tap(s,el);d.append(el)}
 $('.frame').append(d)}
function tap(s,el){
 if(done)return
 if(q().pos==='setup'){
 if(s[1]!=='1'||'rnbqkbnr'['abcdefgh'.indexOf(s[0])]!==piece)return msg('Проверь поле. Ладьи стоят по краям, рядом с ними кони, затем слоны. Ферзь на d1.')
 if(!b.get(s)){b.put({type:piece,color:'w'},s);api.set({fen:b.fen()});marked.push(s);ding(452)}
 if(marked.length===8)return success()
 return msg('Верно. Осталось расставить '+(8-marked.length)+'.',true)
 }
 if(!q().win.split(' ').includes(s))return msg('Это поле '+s+'. Проверь букву внизу и номер ряда слева.')
 marked=marked.includes(s)?marked.filter(z=>z!==s):marked.concat(s);el.classList.toggle('mark');el.classList.remove('hint')
 if(marked.length===q().win.split(' ').length)success();else msg('Отмечено '+marked.length+' из '+q().win.split(' ').length+'.',true)
}
function msg(t,ok=false){$('#feedback').className=ok?'ok':'warn';$('#feedback').textContent=t}
function success(){
 done=true;S.step[day]=Math.max(S.step[day],idx+1);save();ding(523,659);api.stop();api.setAutoShapes([])
 $('#goal').textContent='✓ '+q().reason;$('#answers').innerHTML='';msg('Испытание пройдено',true);$('#tools').innerHTML=go('next',idx===days[day].length-1?'Забрать запись →':'Дальше →')+btn('retry','Повторить')
}
function solutions(){return b.moves({verbose:true}).filter(m=>q().win==='mate'?m.san.endsWith('#'):m.lan===q().win)}
function clue(){
 const x=q()
 if(!day){const z=x.pos==='setup'?[...'abcdefgh'].map(f=>f+'1').filter(s=>!b.get(s)&&'rnbqkbnr'[s.charCodeAt(0)-97]===piece):x.win.split(' ').filter(s=>!marked.includes(s))
 if(!z.length)return msg('Все такие фигуры уже на месте. Выбери другую.')
 $('[data-s="'+z[0]+'"]').classList.add('hint');return msg('Проверь поле '+z[0]+'.',true)}
 if(x.win.startsWith('?'))return msg(['','','','На h8 нет шаха. Остались ли у чёрных ходы?','Чёрная ладья прямо за пешкой.','На b1 ещё стоит конь.'][day])
 const m=solutions()[0];api.setAutoShapes([{orig:m.from,dest:hint?m.to:undefined,brush:'green'}]);msg(hint?'Попробуй '+m.from+' → '+m.to:'Начни с поля '+m.from+'. Ещё одна подсказка покажет направление.',true);hint=true
}
function board(){
 const view=playing?b.isGameOver()||S.mode==='bot'&&b.turn()==='b':done||!day||q().win.startsWith('?'),turn=b.turn()==='w'?'white':'black',dest=new Map(),ver=epoch,fen=b.fen(),last=b.history({verbose:true}).at(-1)
 if(!view)for(let m of b.moves({verbose:true})){if(!dest.has(m.from))dest.set(m.from,[]);if(!dest.get(m.from).includes(m.to))dest.get(m.from).push(m.to)}
 const cfg={fen,orientation:playing?'white':(q().win.startsWith('?')?'white':position(Chess,q().pos).turn()==='w'?'white':'black'),turnColor:turn,lastMove:last?[last.from,last.to]:undefined,check:b.isCheck()?turn:false,disableContextMenu:true,animation:{duration:145},premovable:{enabled:false},movable:{free:false,color:view?undefined:turn,dests:dest,events:{after:(f,t)=>{if(epoch!==ver||fen!==b.fen()||done)return;let a=b.moves({verbose:true}).filter(m=>m.from===f&&m.to===t)
 if(a.length>1){board();pop('<h3>Превращение пешки</h3><div class="actions">'+a.map(m=>btn('promo'+m.lan,pn[m.promotion])).join('')+'</div>')}else submit(a[0])}}}}
 if(!api)api=Chessground($('#board'),cfg);else{api.cancelMove();api.setShapes([]);api.setAutoShapes([]);api.set(cfg)}
}
function submit(m){
 if(!m)return board()
 if(!playing&&!solutions().some(z=>m.lan===z.lan)){board();return msg('Ход по правилам, но задача ещё не решена. Проверь цель и ответ соперника.')}
 b.move(m.lan);board()
 if(!playing)return success()
 S.moves.push(m.lan);save();ding(b.isCheck()?551:313);refresh()
}
function options(final){return (S.mode&&(!final||S.eligible&&!S.final)?go('resume','Продолжить партию'):'')+btn('bot','Играть с Роком','primary')+btn('duo','Вдвоём на экране')}
function practice(){pop('<h2>Свободная игра</h2><p>Можно потренироваться и вернуться на карту. Для диплома партию нужно закончить после шести глав.</p><div class="actions">'+options()+'</div>')}
function newgame(mode){
 if(S.moves.length&&!S.final)return pop('<h3>Начать другую партию?</h3><p>Текущая запись будет заменена. Пройденные задания сохранятся.</p>'+btn('replace'+mode,'Начать новую партию'))
 launch(mode)}
function launch(mode){if(mode){S.mode=mode;S.moves=[];S.notes=[];S.eligible=total()===32;save()}
 b=new Chess();for(let z of S.moves)b.move(z)
 page(layout(`<small>${S.mode==='bot'?'Ты белыми · Рок чёрными':'Два игрока · одна доска'}</small><h2 id="turn"></h2><div id="feedback" aria-live="polite"></div><div id="control" class="actions"></div><details><summary>Как выбрать ход?</summary><p>Что угрожает моему королю? Есть ли у меня шах или выгодное взятие? Какая фигура ещё не играет? Проверь, что соперник сделает в ответ.</p></details><p>Запись партии</p><div class="log"></div><div class="actions">${btn('pgn','Скачать PGN')}${btn('manual','Правила')}</div>`),true)
 board();refresh()}
const value={p:1,b:3,n:3,r:5,q:9,k:100}
function choose(){
 const pool=b.moves({verbose:true});let top=-1e6,best
 for(let m of pool){if(m.san.endsWith('#'))return m
 let score=Math.random()*2+(value[m.captured]||0)+(m.promotion?8:0)+(m.san.includes('+')?.65:0)+(['e5','d5','f6','c6'].includes(m.to)?.6:0)+(m.san==='O-O'?1.5:0)
 b.move(m.lan);if(b.isAttacked(m.to,'w'))score-=value[m.piece]*.68
 if(b.isStalemate())score-=3;b.undo()
 if(score>top){top=score;best=m}}
 return best
}
function refresh(){
 clearTimeout(botTimer)
 let over=b.isGameOver(),cpu=S.mode==='bot'&&b.turn()==='b',check=b.isCheck(),label=b.isCheckmate()?(b.turn()==='b'?'Мат. Белые выиграли':'Мат. Чёрные выиграли'):b.isStalemate()?'Пат. Ничья':b.isThreefoldRepetition()?'Троекратное повторение. Ничья':b.isInsufficientMaterial()?'Мат невозможен. Ничья':'50 ходов. Ничья'
 $('#turn').textContent=over?label:cpu?'Рок думает…':b.turn()==='w'?'Ход белых':'Ход чёрных'
 $('.log').textContent=b.history().map((m,k)=>(k%2?'':(k/2+1)+'. ')+m).join(' ')||'Первый ход за белыми.';$('.log').scrollTop=99999
 if(over){
 if(S.eligible){S.final=true;S.result=label;S.record=b.pgn();save()}
 msg(S.eligible?'На часах 00:00. Петля разорвана!':'Тренировка окончена. Запись можно скачать.',true)
 $('#control').innerHTML=S.eligible?go('review','К разбору →'):btn('practice','Ещё партия')+btn('map','Карта');ding(392,523,659,784);return}
 msg(check?'Шах! Уйди, возьми атакующую фигуру или закрой линию.':cpu?'Подумай, что может задумать соперник.':'Выбери фигуру. Отмеченные поля показывают разрешённые ходы.',!check)
 $('#control').innerHTML=(!S.eligible&&S.moves.length?btn('undo','Вернуть ход'):'')+btn('map','Отложить партию')
 if(cpu)botTimer=setTimeout(()=>submit(choose()),480)
}
function review(){
 let x=new Chess();x.loadPgn(S.record)
 const h=x.history({verbose:true}),first=h.find(m=>m.captured),castle=h.find(m=>m.san.startsWith('O-O'))
 page(`<article class="story"><small>00:00 / Разбор партии</small><h2>${S.result}</h2><p>${route[6][2]}</p><div class="signal">${Math.ceil(h.length/2)} ходов · ${h.filter(m=>m.captured).length} взятий · ${h.filter(m=>/[+#]/.test(m.san)).length} шахов</div><p>${first?'Первое взятие с '+first.from+' на '+first.to+'. Как можно было ответить?':'Какая фигура первой вышла в центр?'}</p><input id="one" placeholder="Твой вариант" maxlength="140"><p>${castle?'Почему в партии сделали рокировку?':'Как можно было обезопасить короля?'}</p><input id="two" placeholder="Мой план на следующую партию" maxlength="140"><div class="actions">${go('reflect','Записать и получить диплом')}${btn('end','Обсудить устно')}</div></article>`)}
function file(data,type,n){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)}
function end(){
 page(`<article class="win"><small>01 января · 00:00</small><h2>Город снова в движении</h2><p>${name()}, Рок просит реванш. А пока сохрани диплом и партию для разбора с тренером.</p><img id="cert" alt="Диплом"><div class="actions"><a class="primary" download="Diploma-64.png" id="dl">Диплом PNG</a>${btn('report','Отчёт тренеру')}${btn('record','Партия PGN')}${btn('review','Разбор')}${btn('practice','Реванш')}</div></article>`)
 document.fonts.load('40px Ice').catch(()=>{}).then(()=>{if(!$('#cert'))return
 const c=document.createElement('canvas');c.width=1500;c.height=1000;let a=c.getContext('2d');a.fillStyle='#10213d';a.fillRect(0,0,1500,1000);a.lineWidth=7;a.strokeStyle='#69ebd6';a.strokeRect(40,40,1420,920);a.textAlign='center'
 ;[['Т А Й Н А   6 4   К Л Е Т О К',150,36],['ДИПЛОМ',325,120],['НУЛЕВАЯ МИНУТА',407,38],[S.name,595,118],['Семь глав пройдены. Партия сыграна до конца.',719,44],['32 испытания из 32',805,32],['Александр Савельев    •    Шахматный квест',900,31]].forEach(([s,y,z],j)=>{a.fillStyle=j===3?'#ffcd61':j%2?'white':'#78ffe1';a.font=(j<3?'':'bold ')+z+'px '+(j<3?'Ice,':'')+'Arial';a.fillText(s,750,y,1300)})
 $('#cert').src=$('#dl').href=c.toDataURL()});ding(392,523,659,784,1047)
}
function manual(){pop('<h3>Карманный справочник</h3><p>Белые начинают. Ходи по очереди. Нажми на фигуру и на поле назначения. Чужую фигуру на пути можно взять, через неё нельзя пройти.</p><p>Ладья — по прямой. Слон — наискосок. Ферзь — оба варианта. Конь прыгает буквой Г. Король на одно безопасное поле. Пешка вперёд на одно, в начале можно на два. Бьёт по диагонали вперёд.</p><p>Шах — король атакован. Мат — шах без защиты. Пат — нет хода и нет шаха, ничья.</p><p>При рокировке двигай короля на две клетки к ладье. Пешка у края превращается. Взятие на проходе доступно сразу после двойного шага чужой пешки мимо твоей.</p><p>В игре ничья фиксируется автоматически при трёх повторениях, 50 ходах каждой стороны без взятий и ходов пешками или недостатке фигур для мата по правилам программы.</p>')}
const acts={start(){S.name=$('#name').value.trim()||'Север';save();ding(392,523);story(0)},map,lesson,retry:lesson,manual,hint:clue,next(){if(++idx===days[day].length)epilogue();else lesson()},epilogue,practice,bot(){newgame('bot')},duo(){newgame('duo')},resume(){launch()},review,end,reflect(){S.notes=[$('#one').value,$('#two').value];save();end()},pgn(){file(b.pgn(),'application/x-chess-pgn','Game.pgn')},record(){file(S.record,'application/x-chess-pgn','Final.pgn')},report(){file([S.name,'Нулевая минута · 32 из 32',S.result,...S.notes,S.record].join('\n'),'text/plain','Report.txt')},audio(){S.sound=!S.sound;save();$('[data-a=audio]').textContent=S.sound?'Звук вкл.':'Звук выкл.';ding(523)},profile(){pop('<h3>'+name()+'</h3><p>Прогресс хранится только в этом браузере. При сбросе все задания и партия будут удалены.</p>'+btn('reset','Сбросить после подтверждения'))},reset(){pop('<h3>Удалить прогресс?</h3><p>Отменить это действие нельзя.</p>'+btn('erase','Да, начать с нуля'))},erase(){S=blank();save();intro()},undo(){S.moves.splice(-((S.mode==='bot'&&b.turn()==='w')?2:1));save();launch()}}
root.addEventListener('click',e=>{let a=e.target.closest('button')?.dataset.a;if(!a)return;if($('dialog').open)$('dialog').close()
 if(acts[a])return acts[a]()
 if(a.startsWith('day'))story(+a[3])
 if(a.startsWith('pc')){piece=a[2];selectPiece()}
 if(a.startsWith('promo'))submit(b.moves({verbose:true}).find(m=>m.lan===a.slice(5)))
 if(a.startsWith('replace'))launch(a.slice(7))
 if(a.startsWith('ans')){if(+a[3]===[0,0,0,0,1,1][day])success();else msg('Посмотри ещё раз. '+(['','','','Под шахом ли король?','Кто защищает пешку?','Какая фигура ещё не вступила в игру?'][day]))}
})
save();if(S.name)map();else intro();host.previousElementSibling.hidden=true
