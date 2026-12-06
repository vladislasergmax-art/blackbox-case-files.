import './style.css';
import { Capacitor } from '@capacitor/core';
import { StatusBar } from '@capacitor/status-bar';

// Hide Android's system status bar when the game starts.
if (Capacitor.isNativePlatform()) {
  StatusBar.hide().catch(() => {});
}

const state = {
  tab: 'map', minutes: 0, found: [], mapX: 0, mapY: 0, mapScale: 1, messages: [
    {from:'operator', text:'На связи. Получил ваше дело №001. Исходные данные уже в системе. С чего начнём?', time:'08:00'}
  ],
  tasks: [], selected: null, notes: ''
};
const locations = [
  {id:'station',name:'Полицейский участок',type:'УПРАВЛЕНИЕ',x:20,y:25,desc:'Дежурная часть гудит телефонами. У входа спорят двое сотрудников, а за стеклом дежурный листает журнал вызовов.',actions:[['Поговорить с дежурным','Узнать, кто и когда сообщил об исчезновении Ильи.','desk'],['Изучить материалы дела','Проверить протокол первичного осмотра и список свидетелей.','case_intro'],['Опросить напарника Ильи','Выяснить, почему коллега не сообщил важную деталь.','partner'],['Проверить журнал звонков','Сопоставить последние обращения и время исчезновения.','calls'],['Зайти в комнату улик','Осмотреть предметы, переданные вместе с делом.','evidence_room'],['Связаться с начальником смены','Получить разрешение на дополнительные запросы.','chief']]},
  {id:'cafe',name:'Кафе «Маяк»',type:'ОБЩЕСТВЕННОЕ МЕСТО',x:57,y:20,desc:'Последнее подтверждённое место, где видели Илью Воронова.',actions:[['Осмотреть зал','Проверить столик, чек и записи посещений.','cafe'],['Поговорить с бариста','Уточнить, что запомнил сотрудник.','barista']]},
  {id:'apartment',name:'Квартира Воронова',type:'ЖИЛОЙ ДОМ',x:75,y:53,desc:'Квартира пропавшего Ильи Воронова.',actions:[['Осмотреть квартиру','Изучить оставленные вещи и обстановку.','apartment'],['Проверить телефон','Изучить локальные сообщения из материалов дела.','phone']]},
  {id:'office',name:'Офис «Север»',type:'БИЗНЕС-ЦЕНТР',x:35,y:68,desc:'Место работы Ильи. Коллеги могут знать о его последних планах.',actions:[['Опросить коллегу','Поговорить с Мариной — администратором офиса.','colleague'],['Запросить пропускной журнал','Сверить время входа и выхода.','log']]},
  {id:'archive',name:'Городской архив',type:'АРХИВ',x:82,y:82,desc:'Старые дела, адреса и документы, которые могут оказаться связаны.',actions:[['Поиск по фамилии','Проверить, встречалась ли фамилия Воронов раньше.','oldcase'],['Поиск по адресу','Сопоставить адреса из материалов.','address']]}
];
const evidence = [
  {id:'receipt',title:'Чек из кафе «Маяк»',kind:'ДОКУМЕНТ',text:'Чек датирован 13 октября, 19:42. Заказ оплачен наличными. На обороте ручкой написано: «Не тот вход».',source:'Кафе «Маяк»'},
  {id:'message',title:'Фрагмент переписки',kind:'ЦИФРОВОЙ МАТЕРИАЛ',text:'Илья: «Я нашёл старую папку. Там снова этот адрес». Контакт: «Не лезь туда один». Сообщение отправлено 13 октября в 21:16.',source:'Телефон Ильи'},
  {id:'camera',title:'Сводка с камеры',kind:'ВИДЕОНАБЛЮДЕНИЕ',text:'На записи у входа в офис Илья выходит в 18:07. Позже в сводке отмечен человек с похожей курткой у остановки, но лицо неразличимо.',source:'Офис «Север»'}
];
const cases = [
  {id:'001',title:'Последний сигнал',status:'В РАБОТЕ',desc:'Илья Воронов не вышел на связь. Последний раз его видели вечером 13 октября.'},
  {id:'014',title:'Папка без номера',status:'ЗАКРЫТО / СВЯЗЬ ОБНАРУЖЕНА',desc:'В архиве обнаружена старая запись с тем же адресом, который упоминался в переписке.'}
];
const $ = s => document.querySelector(s);
const time = () => { const m=8*60+state.minutes; return `${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`; };
function advance(n){state.minutes+=n; $('#clock').textContent=time();$('#rail-clock').textContent=time();}
function notify(t){const el=$('#toast');el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2400);}
function setTab(tab){state.tab=tab;document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));render();}
function render(){
 const titles={map:['ГОРОД / СХЕМА ОБЪЕКТОВ','Карта города'],case:['ДЕЛО №001 / АКТИВНО','Текущее дело'],archive:['БАЗА МАТЕРИАЛОВ','Архив материалов'],board:['АНАЛИТИЧЕСКИЙ ОТДЕЛ','Доска связей'],operator:['ЗАЩИЩЁННЫЙ КАНАЛ','Оператор']};
 $('#eyebrow').textContent=titles[state.tab][0];$('#page-title').textContent=titles[state.tab][1];
 const v=$('#view');
 if(state.tab==='map') v.innerHTML=mapView();
 if(state.tab==='case') v.innerHTML=caseView();
 if(state.tab==='archive') v.innerHTML=archiveView();
 if(state.tab==='board') v.innerHTML=boardView();
 if(state.tab==='operator') v.innerHTML=operatorView();
 bind();
}
function mapView(){return `<div class="map-layout"><div class="city-map" id="city-map"><div class="map-world" id="map-world" style="transform:translate(${state.mapX}px,${state.mapY}px) scale(${state.mapScale})"><div class="map-grid"></div><div class="river"></div><div class="district d1">ЦЕНТРАЛЬНЫЙ РАЙОН</div><div class="district d2">ВОСТОЧНЫЙ СЕКТОР</div><div class="roads"></div><div class="block b1"></div><div class="block b2"></div><div class="block b3"></div><div class="block b4"></div>${locations.map(l=>`<button class="map-pin ${state.selected===l.id?'chosen':''}" style="left:${l.x}%;top:${l.y}%" data-location="${l.id}"><span class="pin-dot"></span><span>${l.name}</span></button>`).join('')}</div><div class="map-controls"><button id="map-minus">−</button><button id="map-plus">+</button><button id="map-reset">⌖</button></div><div class="map-hint">ЗАЖМИТЕ И ПЕРЕТАЩИТЕ КАРТУ · КОЛЁСИКОМ ИЛИ КНОПКАМИ — МАСШТАБ</div><div class="map-legend"><span>● ДОСТУПНАЯ ЛОКАЦИЯ</span><span>◉ АКТИВНОЕ ДЕЛО</span></div></div><div class="location-list"><div class="panel-heading">ТОЧКИ ИНТЕРЕСА <small>${locations.length} ОБЪЕКТОВ</small></div>${locations.map(l=>`<button class="location-row" data-location="${l.id}"><span class="loc-icon">⌖</span><span><b>${l.name}</b><small>${l.type}</small></span><i>↗</i></button>`).join('')}</div></div>`}
function caseView(){return `<div class="case-banner"><div><span class="eyebrow">АКТИВНОЕ РАССЛЕДОВАНИЕ / 001</span><h2>Последний сигнал</h2><p>Илья Воронов, 29 лет. Не выходит на связь с вечера 13 октября.</p></div><div class="case-stamp">ОТКРЫТО<br><b>14.10</b></div></div><div class="three-cards"><div class="info-card"><small>ПОСЛЕДНЕЕ МЕСТО</small><b>Кафе «Маяк»</b><p>Подтверждено двумя источниками</p></div><div class="info-card"><small>КЛЮЧЕВОЙ ВОПРОС</small><b>Что означает «тот вход»?</b><p>Фраза найдена на чеке</p></div><div class="info-card"><small>СОБРАНО МАТЕРИАЛОВ</small><b>${state.found.length} / 3</b><p>Новые материалы появятся по ходу дела</p></div></div><div class="section-title">КРАТКАЯ ХРОНОЛОГИЯ</div><div class="timeline"><div><b>18:07</b><span>Илья выходит из офиса «Север».</span></div><div><b>19:42</b><span>Покупка в кафе «Маяк».</span></div><div><b>21:16</b><span>Последнее найденное сообщение.</span></div><div><b>08:00</b><span>Дело передано вам.</span></div></div>`}
function archiveView(){return `<div class="archive-tools"><input id="search" placeholder="Поиск по материалам, именам, адресам..."><span>${state.found.length} ДОБАВЛЕНО / ${evidence.length} ДОСТУПНО</span></div><div class="evidence-list">${evidence.map((e,index)=>{const ready=state.found.includes(e.id);return `<details class="evidence-item ${ready?'unlocked':'locked'}"><summary><span class="evidence-index">${String(index+1).padStart(2,'0')}</span><span class="evidence-heading"><b>${e.title}</b><small>${e.kind} · ${ready?'МАТЕРИАЛ ПОЛУЧЕН':'ОЖИДАЕТСЯ ПОЛУЧЕНИЕ'}</small></span><span class="evidence-status">${ready?'ОТКРЫТ':'ЗАКРЫТ'}</span><span class="evidence-chevron">⌄</span></summary><div class="evidence-body"><p>${ready?e.text:'Материал пока не получен. Изучите соответствующую локацию или обратитесь к оператору.'}</p><small>ИСТОЧНИК: ${ready?e.source:'НЕ УСТАНОВЛЕН'}</small></div></details>`}).join('')}</div><div class="archive-note">Материалы из разных дел будут сохраняться здесь. Некоторые связи станут заметны только при сопоставлении старых и новых документов.</div>`}
function boardView(){return `<div class="board"><div class="board-note n1"><small>ОБЪЕКТ</small><b>Илья Воронов</b><p>Пропал после 13 октября</p></div><div class="board-note n2"><small>МЕСТО</small><b>Кафе «Маяк»</b><p>Последнее подтверждённое место</p></div><div class="board-note n3"><small>ФРАЗА</small><b>«Не тот вход»</b><p>Надпись на чеке</p></div><div class="board-note n4"><small>НЕИЗВЕСТНОЕ</small><b>Старый адрес</b><p>Упоминается в переписке</p></div><svg viewBox="0 0 800 430" preserveAspectRatio="none"><path d="M170 100 L420 100 L420 300 L650 300" /><path d="M170 100 L170 300 L420 300" /></svg><div class="board-caption">ЧЕРНОВИК СВЯЗЕЙ · Сопоставляйте материалы и формируйте собственные версии.</div></div>`}
function operatorView(){return `<div class="operator-screen"><div class="operator-profile"><div class="operator-avatar">ОП</div><div><b>ОПЕРАТОР / ЦЕНТР</b><small><span class="live-dot"></span> ЗАЩИЩЁННЫЙ КАНАЛ АКТИВЕН</small></div><span class="secure">ШИФРОВАНО</span></div><div class="chat" id="chat">${state.messages.map(m=>`<div class="message ${m.from}"><small>${m.from==='operator'?'ОПЕРАТОР':'АГЕНТ 014'} · ${m.time}</small><p>${m.text}</p></div>`).join('')}</div><div class="quick-requests"><small>БЫСТРЫЕ ПОРУЧЕНИЯ</small><div>${[['Проверить старые дела','oldcase'],['Собрать сведения об Илье','person'],['Проверить адрес из переписки','address'],['Запросить камеры района','cameras']].map(([t,id])=>`<button data-request="${id}">${t} ↗</button>`).join('')}</div></div><form id="chat-form"><input id="chat-input" placeholder="Напишите оператору поручение..." autocomplete="off"><button>ОТПРАВИТЬ ↗</button></form></div>`}
function openLocation(id){const l=locations.find(x=>x.id===id);state.selected=id;$('#modal-root').innerHTML=`<div class="modal-backdrop" id="backdrop"><div class="location-modal"><button class="close" id="close">×</button><div class="eyebrow">${l.type}</div><h2>${l.name}</h2><p>${l.desc}</p><div class="section-title">ДОСТУПНЫЕ ДЕЙСТВИЯ</div>${l.actions.map(a=>`<button class="action-row" data-action="${a[2]}"><span><b>${a[0]}</b><small>${a[1]}</small></span><i>→</i></button>`).join('')}<div class="modal-foot">ДЕЙСТВИЕ МОЖЕТ ЗАНЯТЬ ИГРОВОЕ ВРЕМЯ</div></div></div>`;$('#close').onclick=()=>$('#modal-root').innerHTML='';$('#backdrop').onclick=e=>{if(e.target.id==='backdrop')$('#modal-root').innerHTML='';};document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>doAction(b.dataset.action,l));}
function doAction(id,l){
 const responses={
 desk:['Дежурный поднимает глаза от журнала. «Заявление подала сестра Ильи в 07:12. Но до этого ночью звонил неизвестный мужчина и спрашивал, зарегистрировано ли исчезновение». Он обещает поднять запись разговора.',null],
 partner:['Напарник Ильи, Павел, сначала отказывается говорить. Потом признаётся: за день до исчезновения Илья просил его подменить смену и никому не рассказывать, куда он собирается. Павел называет адрес старого склада.',null],
 calls:['В журнале отмечен ночной звонок с таксофона возле восточного сектора. Звонивший не назвался, но спрашивал о деле №014. Время звонка — 23:48.',null],
 evidence_room:['В пакете с вещами обнаружен ключ с биркой «С-17». В описи он не указан. Дежурный уверяет, что пакет уже поступил таким.',null],
 chief:['Начальник смены разрешает запросить записи городских камер и повторно опросить сотрудников кафе. «Только сначала выясните, что связывает Воронова с делом №014».',null],
 cafe:['Осмотр завершён. На столике найден чек с рукописной пометкой «Не тот вход». Время на чеке — 19:42.','receipt'],
 barista:['Бариста вспомнил Илью: тот несколько раз спрашивал, есть ли у кафе второй выход во двор. Уходил один, но постоянно проверял телефон.',null],
 apartment:['В квартире порядок, но на рабочем столе лежит распечатка старого городского плана. На ней обведён адрес в восточном секторе.',null],
 phone:['В локальной копии переписки обнаружено сообщение: «Я нашёл старую папку. Там снова этот адрес».','message'],
 colleague:['Марина говорит, что Илья в последние дни интересовался архивом старых договоров. Она считает, что он боялся, что кто-то узнает о его поисках.',null],
 log:['Журнал показывает: Илья покинул офис в 18:07. Вход по его пропуску после этого не фиксировался.','camera'],
 oldcase:['Поиск выявил старую запись: дело №014 «Папка без номера». В нём фигурирует адрес из восточного сектора.','oldcase'],
 address:['Адрес совпадает с объектом, который фигурировал в архивном деле №014. Совпадение требует проверки.','address'],
 case_intro:['В деле пока нет признаков случайного исчезновения. Основные направления: кафе, офис и квартира. Начните с проверки временной линии.',null],
 summary:['Собрал первичную сводку: последняя активность Ильи связана с кафе «Маяк», офисом «Север» и неизвестным старым адресом. В деле есть несколько пробелов.',null]
 };
 const [msg,ev]=responses[id]||['Проверка завершена. Новых подтверждённых сведений пока нет.',null];
 if(ev && !state.found.includes(ev))state.found.push(ev);
 advance(id==='apartment'?35:20);
 state.messages.push({from:'operator',text:`${msg} ${ev?'Материал добавлен в архив.':''}`,time:time()});
 $('#latest-update').textContent=msg;$('#modal-root').innerHTML='';notify('Локация изучена · '+time());render();
}
function sendRequest(id){const reqs={oldcase:'Проверяю архивные дела по совпадениям. Дайте мне немного времени.',person:'Собираю доступные сведения об Илье Воронове: контакты, работу и известные адреса.',address:'Сверяю адрес с архивными материалами и городской базой.',cameras:'Запрашиваю сводку по доступным камерам района.'};state.messages.push({from:'agent',text:reqs[id],time:time()});advance(10);render();setTimeout(()=>{let answer={oldcase:'Есть совпадение. В архиве обнаружено дело №014 — «Папка без номера». Оно старое, но адрес совпадает с пометкой из ваших материалов.',person:'Илья Воронов, 29 лет. Работал в офисе «Север». За последнюю неделю дважды запрашивал документы из городского архива.',address:'Адрес фигурирует в деле №014. Документы частично закрыты, но я попробую восстановить цепочку.',cameras:'Получена сводка: камера у офиса подтверждает выход Ильи в 18:07. Запись у кафе пока не запрошена.'}[id];state.messages.push({from:'operator',text:answer,time:time()});if(id==='oldcase'&&!state.found.includes('oldcase'))state.found.push('oldcase');$('#latest-update').textContent=answer;$('#unread').textContent='•';if(state.tab==='operator')render();},1800);}
function bind(){
 const map=$('#city-map'), world=$('#map-world');
 if(map&&world){
   let dragging=false, sx=0, sy=0, ox=0, oy=0;
   map.onpointerdown=e=>{if(e.target.closest('button'))return;dragging=true;sx=e.clientX;sy=e.clientY;ox=state.mapX;oy=state.mapY;map.classList.add('dragging');map.setPointerCapture(e.pointerId);};
   map.onpointermove=e=>{if(!dragging)return;state.mapX=ox+e.clientX-sx;state.mapY=oy+e.clientY-sy;world.style.transform=`translate(${state.mapX}px,${state.mapY}px) scale(${state.mapScale})`;};
   map.onpointerup=map.onpointercancel=()=>{dragging=false;map.classList.remove('dragging');};
   map.onwheel=e=>{e.preventDefault();state.mapScale=Math.max(.75,Math.min(1.8,state.mapScale+(e.deltaY<0?.08:-.08)));world.style.transform=`translate(${state.mapX}px,${state.mapY}px) scale(${state.mapScale})`;};
   $('#map-plus').onclick=()=>{state.mapScale=Math.min(1.8,state.mapScale+.15);world.style.transform=`translate(${state.mapX}px,${state.mapY}px) scale(${state.mapScale})`;};
   $('#map-minus').onclick=()=>{state.mapScale=Math.max(.75,state.mapScale-.15);world.style.transform=`translate(${state.mapX}px,${state.mapY}px) scale(${state.mapScale})`;};
   $('#map-reset').onclick=()=>{state.mapX=0;state.mapY=0;state.mapScale=1;world.style.transform='translate(0px,0px) scale(1)';};
 }
 document.querySelectorAll('[data-location]').forEach(b=>b.onclick=()=>openLocation(b.dataset.location));
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
 document.querySelectorAll('[data-request]').forEach(b=>b.onclick=()=>sendRequest(b.dataset.request));
 const form=$('#chat-form');if(form)form.onsubmit=e=>{e.preventDefault();const input=$('#chat-input');if(!input.value.trim())return;state.messages.push({from:'agent',text:input.value.trim(),time:time()});input.value='';advance(5);render();setTimeout(()=>{state.messages.push({from:'operator',text:'Принял. Проверю это направление и вернусь с результатом. Пока советую сопоставить уже найденные материалы.',time:time()});if(state.tab==='operator')render();},1300);};
 const search=$('#search');if(search)search.oninput=()=>document.querySelectorAll('.evidence-item').forEach(c=>c.style.display=c.textContent.toLowerCase().includes(search.value.toLowerCase())?'':'none');
}
render();
