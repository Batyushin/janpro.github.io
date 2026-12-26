(function(){
'use strict';

/* ================== Банк вопросов (из исходного опросника) ================== */
const has=(arr,v)=>Array.isArray(arr)&&arr.includes(v);
const isKV=a=>a.obj==='kv'||(a.obj==='other'&&a.other_where==='bld');
const isDOM=a=>a.obj==='dom'||(a.obj==='other'&&a.other_where==='plot');
const isHouse=a=>a.obj==='dom';
const flat=a=>a.obj==='kv';
/* УЗДП обязательно по СП 256.1325800.2016, прил. В, п. В.1: одноквартирный жилой дом площадью более 150 м² */
const afddRequired=a=>isHouse(a)&&['150-200','200-300','300+'].includes(a.dom_area);
/* УЗИП обязательно по ПУЭ, п. 7.1.22: при воздушном вводе должны устанавливаться ограничители импульсных перенапряжений */
const spdRequired=a=>isDOM(a)&&a.dom_feed==='air';

/* кнопка «N кВт» для вопросов о мощности техники (Эрнест 13.12.2026) */
const kwOpt=n=>{const t=String(n).replace('.',',');return {v:t,l:t,d:'кВт'}};
const Q=[
{id:'obj',s:'Объект',t:'Где будет стоять щит?',type:'one',tiles:true,opts:[
  {v:'kv',l:'Квартира',icon:'kv'},
  {v:'dom',l:'Частный дом',d:'коттедж, дача, таунхаус',icon:'dom'},
  {v:'other',l:'Другое помещение',d:'гараж, баня, мастерская, офис',icon:'other'}]},
{id:'other_where',s:'Где помещение',when:a=>a.obj==='other',t:'Где находится это помещение?',type:'one',opts:[
  {v:'plot',l:'Отдельная постройка на участке',d:'гараж, баня, мастерская, гостевой дом'},
  {v:'bld',l:'Внутри здания',d:'офис, магазин, помещение в жилом доме'}]},
{id:'other_what',s:'Что за помещение',when:a=>a.obj==='other',t:'Что это за помещение?',type:'text',ph:'Например: гараж с мастерской'},

/* квартира */
{id:'kv_area',s:'Площадь',when:isKV,t:a=>flat(a)?'Какая площадь квартиры?':'Какая площадь помещения?',type:'one',opts:[
  {v:'0-50',l:'До 50 м²'},{v:'50-100',l:'50–100 м²'},{v:'100-200',l:'100–200 м²'},{v:'200+',l:'Больше 200 м²'}]},
{id:'kv_rooms',s:'Комнат',when:flat,t:'Сколько комнат?',h:'Кухню отдельно не считайте.',type:'one',row:true,opts:[
  {v:'studio',l:'Студия'},{v:'1',l:'1'},{v:'2',l:'2'},{v:'3',l:'3'},{v:'4+',l:'4+'}]},

/* дом */
{id:'dom_feed',s:'Ввод',when:isDOM,t:a=>isHouse(a)?'Как электричество приходит к дому?':'Как электричество приходит к постройке?',h:'Посмотрите, тянется ли провод от столба.',type:'one',tiles:true,opts:[
  {v:'air',l:'По воздуху',d:'провод идёт от столба',icon:'air'},
  {v:'cable',l:'Под землёй',d:'провода по воздуху нет',icon:'under'},
  {v:'none',l:'Ещё не подключено',d:'электричества пока нет'}]},
{id:'dom_meter',s:'Счётчик',when:isDOM,t:'Где стоит счётчик?',type:'one',opts:[
  {v:'pole',l:'На столбе',d:'высоко под проводами или в шкафу на столбе'},
  {v:'outside',l:'В шкафу на заборе или на стене снаружи'},
  {v:'inside',l:a=>isHouse(a)?'В доме':'Внутри постройки'},
  {v:'none',l:'Счётчика ещё нет'}]},
{id:'dom_dist',s:'От счётчика до дома',when:a=>isDOM(a)&&a.dom_meter&&a.dom_meter!=='inside',
  t:a=>(a.dom_meter==='none'?'Сколько метров от столба до ':'Сколько метров от счётчика до ')+(isHouse(a)?'дома?':'постройки?'),
  h:'Примерно. Можно шагами: один шаг — около 0,7 м. От длины зависит, какой кабель нужен и как будет срабатывать защита.',type:'one',opts:[
  {v:'<15',l:'До 15 м'},{v:'15-30',l:'15–30 м'},{v:'30-50',l:'30–50 м'},{v:'50+',l:'Больше 50 м'}]},
{id:'dom_ground',s:'Контур заземления',when:isDOM,t:a=>isHouse(a)?'Есть ли у дома заземление?':'Есть ли заземление?',
  h:'Заземление — это металлические штыри, забитые в землю рядом с домом. От них к щиту идёт провод или металлическая полоса.',
  how:'Посмотрите у фундамента и под щитом: если из земли выходит металлическая полоса или толстый провод и идёт к дому — заземление есть. Если дом строили не вы, спросите у прежнего хозяина или у строителей.',
  type:'one',dk:'own',opts:[{v:'yes',l:'Есть'},{v:'no',l:'Нет'}]},
{id:'dom_area',s:'Площадь дома',when:isHouse,t:'Какая площадь дома?',type:'one',opts:[
  {v:'0-100',l:'До 100 м²'},{v:'100-150',l:'100–150 м²'},{v:'150-200',l:'150–200 м²'},{v:'200-300',l:'200–300 м²'},{v:'300+',l:'Больше 300 м²'}]},
{id:'dom_floors',s:'Этажей',when:isHouse,t:'Сколько этажей?',h:'Цокольный этаж и жилую мансарду тоже считайте.',type:'one',row:true,opts:[
  {v:'1',l:'1'},{v:'2',l:'2'},{v:'3+',l:'3+'}]},

{id:'baths',s:'Санузлов',when:a=>flat(a)||isHouse(a),t:'Сколько санузлов?',h:'Ванные и туалеты вместе.',type:'one',row:true,opts:[
  {v:'1',l:'1'},{v:'2',l:'2'},{v:'3',l:'3'},{v:'4+',l:'4+'}]},

/* квартира: питание */
{id:'kv_meter',s:'Счётчик',when:isKV,t:'Где стоит счётчик?',type:'one',opts:[
  {v:'floor',l:a=>flat(a)?'В щите на лестничной площадке':'В общем щите в коридоре или подвале'},
  {v:'inside',l:a=>flat(a)?'В квартире':'В самом помещении'}]},
{id:'kv_ground',s:'Заземление',when:isKV,t:a=>flat(a)?'Есть ли в квартире заземление?':'Есть ли заземление?',
  h:'Это нужно узнать точно: от ответа зависит защита в щите. Спросите в управляющей компании, проводилась ли реконструкция электросети дома.',
  how:'В розетках с заземлением сверху и снизу есть металлические «усики», и к ним подключён третий провод — обычно жёлто-зелёный. Но «усики» бывают и без провода, поэтому самое надёжное — спросить в управляющей компании или у электрика, который обслуживает дом. Этажный щит сами не открывайте.',
  type:'one',dk:'uk',opts:[{v:'yes',l:'Есть',d:'новостройка или электросеть дома уже реконструировали'},{v:'no',l:'Нет'},{v:'soon',l:'Нет, но реконструкция электросети дома ожидается'}]},

/* общее: питание */
{id:'phases',s:'Фазы',t:'Сколько фаз?',h:a=>isKV(a)?'В квартирах почти всегда 1 фаза.':'В частных домах бывает 1 или 3 фазы.',
  how:'Посмотрите на счётчик. «220 В» или «230 В» — одна фаза. «3×220/380 В» или «3×230/400 В» — три фазы. Ещё можно по вводному автомату у счётчика: шириной в 1–2 «клавиши» — обычно одна фаза, в 3–4 — три.',
  type:'one',dk:a=>isKV(a)?'uk':'en',opts:[{v:'1',l:'1 фаза',d:'220 В'},{v:'3',l:'3 фазы',d:'380 В'}]},
{id:'power',s:'Мощность',t:'Сколько киловатт вам выделено?',
  /* Эрнест 13.12.2026 : диапазоны «7–15 кВт» для проекта бесполезны — нужна точная цифра.
     Кнопки с ходовыми значениями + поле «впишите своё число» (поле num, рисует опросник сайта) + «Не знаю». */
  h:a=>(isDOM(a)?'Это написано в технических условиях на подключение (ТУ) или в договоре с энергосбытом. Если документов под рукой нет, их можно запросить в энергосбыте или в сетевой компании.':'Это написано в договоре с энергосбытом или в документах от застройщика. Если их нет, спросите в управляющей компании или в энергосбыте.')+' Нужна точная цифра — от неё зависит вводной автомат. Нет вашей среди кнопок — впишите её ниже.',
  type:'one',row:true,num:{l:'Другая мощность',u:'кВт',ph:'например, 17',max:500},dk:a=>isKV(a)?'uk':'en',
  /* 20 и 25 кВт — Эрнест 13.12.2026: на три фазы это автоматы 32 и 40 А (15 кВт — 25 А) */
  opts:a=>(isDOM(a)?[5,7,10,12,15,20,25]:[3,5,7,10,12,15,20,25]).map(n=>({v:String(n),l:String(n),d:'кВт'}))},
{id:'brk',s:'Вводной автомат',
  t:a=>isKV(a)&&a.kv_meter==='floor'?(flat(a)?'Какой автомат стоит на квартиру в щите на площадке?':'Какой автомат стоит на ваше помещение в общем щите?'):'Какой вводной автомат стоит у счётчика?',
  h:'На автомате написано, например, «C25»: число — это амперы. Нет вашего среди кнопок — впишите его ниже.',
  how:'Ищите автомат рядом со счётчиком — обычно он стоит прямо перед ним. На корпусе надпись вроде «C25» или «B32»: буква не важна, нужно число. У трёхфазного автомата 3–4 клавиши, но число на нём одно. Внутренние крышки щита не снимайте — нужна только надпись. Не видно — нажмите «Не знаю».',
  type:'one',row:true,num:{l:'Другой автомат',u:'А',ph:'например, 80',max:1000},dk:a=>isKV(a)?'uk':'en',
  opts:[16,20,25,32,40,50,63].map(n=>({v:String(n),l:String(n),d:'А'}))},

/* дом: отопление */
{id:'heat',s:'Отопление',when:isHouse,t:'Чем отапливается дом?',h:'Можно отметить несколько.',type:'many',opts:[
  {v:'gas',l:'Газовый котёл'},
  {v:'el',l:'Электрический котёл'},
  {v:'hp',l:'Тепловой насос'},
  {v:'solid',l:'Котёл на дровах или пеллетах'},
  {v:'conv',l:'Электрообогреватели',d:'конвекторы, масляные радиаторы — всё, что греет от розетки'},
  {v:'stove',l:'Печь или камин'},
  {v:'undecided',l:'Ещё не решили',x:true}]},
{id:'heat_kw',s:'Мощность электрокотла',when:a=>has(a.heat,'el'),t:'Какой мощности электрокотёл?',
  /* Эрнест 13.12.2026: точная цифра вместо диапазонов. Кнопки — ходовые мощности (ZOTA LUX-X, Protherm «Скат»: 6, 9, 12, 15, 18, 24 кВт),
     своё число, «ещё не купили», «не знаю». «Не знаю» и «не купили» — вопрос монтажнику отопления (dk:'heat'), а не в УК или энергосбыт. */
  h:'Написано на табличке котла или в его паспорте. Нужна самая большая мощность — та, что в названии котла. Нет вашей среди кнопок — впишите её ниже.',
  type:'one',row:true,num:{l:'Другая мощность',u:'кВт',ph:'например, 7,5',max:300},dk:'heat',
  opts:[6,9,12,15,18,24].map(n=>({v:String(n),l:String(n),d:'кВт'})).concat([{v:'nobuy',l:'Котёл ещё не купили',d:'спросим монтажника отопления, какой он советует',wide:true}])},

/* стадия и план */
{id:'stage',s:'Стадия',t:'Что сейчас на объекте?',type:'one',opts:[
  {v:'build',l:'Стройка или ремонт ещё не начались'},
  {v:'walls',l:'Стены готовы, проводки ещё нет'},
  {v:'wired',l:'Проводка уже проложена',d:'нужен щит под готовые кабели'},
  {v:'replace',l:'Всё готово, меняем старый щит'}]},
{id:'wires',s:'Кабелей у щита',when:a=>a.stage==='wired'||a.stage==='replace',t:'Сколько кабелей приходит к месту щита?',h:'Посчитайте кабели, которые выходят из стены там, где будет щит. Не получается — отметьте «Не знаю» и пришлите нам фото этого места.',type:'one',dk:'own',opts:[
  {v:'<10',l:'До 10'},{v:'10-20',l:'10–20'},{v:'20-40',l:'20–40'},{v:'40+',l:'Больше 40'}]},
{id:'plan',s:'План',t:'Есть ли план с размерами?',h:'По плану мы считаем длины кабелей для журнала. В конце его можно будет прикрепить.',type:'one',opts:[
  {v:'design',l:'Есть дизайн-проект',d:'с розетками и светом'},
  {v:'plan',l:'Есть планировка',d:'от застройщика, БТИ или архитектора'},
  {v:'draw',l:'Нарисую от руки',d:'комнаты с размерами, сфотографирую'},
  {v:'no',l:'Ничего нет',d:'тогда длины в журнале будут примерные'}]},

/* техника */
{id:'appl',s:'Техника',t:'Что из этого будет?',h:'Отметьте всё, что есть или планируется. Такой технике нужна своя линия от щита.',type:'many',opts:[
  {v:'stove',l:'Электроплита или варочная панель'},
  {v:'oven',l:'Духовой шкаф'},
  {v:'dish',l:'Посудомоечная машина'},
  {v:'wash',l:'Стиральная машина'},
  {v:'dry',l:'Сушильная машина'},
  {v:'boiler',l:'Водонагреватель (бойлер)'},
  {v:'flow',l:'Проточный водонагреватель'},
  {v:'ac',l:'Кондиционеры'},
  {v:'floor',l:'Электрический тёплый пол'},
  {v:'conv',l:'Электрообогреватели',d:'конвекторы, масляные радиаторы — всё, что греет от розетки',when:a=>!isHouse(a)},
  {v:'towel',l:'Электрический полотенцесушитель'},
  {v:'leak',l:'Защита от протечек',d:'краны, которые сами перекрывают воду'},
  {v:'sauna',l:'Сауна или электрокаменка'},
  {v:'shop',l:'Мастерская',d:'станки, сварка, компрессор'},
  {v:'ev',l:'Зарядка электромобиля'},
  {v:'none',l:'Ничего из этого',x:true}]},
/* мощность крупной техники — Эрнест 13.12.2026: «если делать, давай сразу все». Только техника, от которой зависит ввод:
   плита, проточник, каменка, зарядка (котёл — выше). Кнопки — ходовые мощности: варочные панели 4 конфорки ~7,4 кВт;
   проточники 1 фаза 3,5–8, 3 фазы Stiebel Eltron 11/13,5, 18/21/24, 27; каменки Harvia 4,5–15; зарядки 3,7 / 7,4 (1 фаза) и 11 / 22 (3 фазы).
   Своё число, «ещё не купили», «не знаю». «Не знаю»: проточник — сантехнику, каменка — мастеру сауны, плита и зарядка — посмотреть самим. */
{id:'stove_kw',s:'Мощность варочной панели',when:a=>has(a.appl,'stove'),t:'Какой мощности варочная панель или плита?',
  h:'Нужна общая мощность всех конфорок — она на табличке снизу панели и в паспорте. Нет вашей среди кнопок — впишите её ниже.',
  type:'one',row:true,num:{l:'Другая мощность',u:'кВт',ph:'например, 7,2',max:30},dk:'own',
  opts:[3.5,5.5,6.5,7.4,8.5,10].map(kwOpt).concat([{v:'nobuy',l:'Ещё не выбрали',d:'заложим обычную для 4 конфорок — 7,4 кВт',wide:true}])},
{id:'flow_kw',s:'Мощность проточника',when:a=>has(a.appl,'flow'),t:'Какой мощности проточный водонагреватель?',
  h:'Написано на табличке и в паспорте. Если мощность настраивается (например, 18/21/24 кВт) — нужна самая большая. Нет вашей среди кнопок — впишите её ниже.',
  type:'one',row:true,num:{l:'Другая мощность',u:'кВт',ph:'например, 13,5',max:60},dk:'heat',
  opts:[3.5,5.5,6.5,8,12,18,21,24].map(kwOpt).concat([{v:'nobuy',l:'Ещё не купили',d:'спросим сантехника, какой он советует',wide:true}])},
{id:'sauna_kw',s:'Мощность каменки',when:a=>has(a.appl,'sauna'),t:'Какой мощности электрокаменка?',
  h:'Написано на табличке каменки и в паспорте. Нет вашей среди кнопок — впишите её ниже.',
  type:'one',row:true,num:{l:'Другая мощность',u:'кВт',ph:'например, 13,5',max:60},dk:'sauna',
  opts:[4.5,6,7.5,8,9,10.5,12,15].map(kwOpt).concat([{v:'nobuy',l:'Ещё не купили',d:'спросим мастера, который делает сауну',wide:true}])},
{id:'ev_kw',s:'Мощность зарядки',when:a=>has(a.appl,'ev'),t:'Какой мощности зарядная станция?',
  h:'Написано в паспорте и на корпусе станции. Обычно 3,7 или 7,4 кВт на одну фазу, 11 или 22 кВт на три. Нет вашей среди кнопок — впишите её ниже.',
  type:'one',row:true,num:{l:'Другая мощность',u:'кВт',ph:'например, 9,6',max:50},dk:'own',
  opts:[3.7,7.4,11,22].map(kwOpt).concat([{v:'nobuy',l:'Ещё не купили',d:'подберём под вашу выделенную мощность',wide:true}])},
/* где блок защиты от протечек — Эрнест 13.12.2026: чаще всего в сантехнише (от щита только линия 220 В), но бывает и в щите
   (тогда модуль на DIN-рейку, например Wiren Board WB-MWAC — 3 модуля, его рисуем в раскладке, кабели к кранам и датчикам — в журнал) */
{id:'leak_where',s:'Блок защиты от протечек',when:a=>has(a.appl,'leak'),t:'Где будет стоять блок защиты от протечек?',
  h:'Блок — это коробка, к которой подключаются краны и датчики протечки.',type:'one',opts:[
  {v:'niche',l:'В нише для сантехники или в котельной',d:'от щита к нему пойдёт одна линия 220 В'},
  {v:'panel',l:'В электрощите',d:'поставим модуль в щит, от щита пойдут кабели к кранам и датчикам'},
  {v:'undecided',l:'Ещё не решили',d:'подскажем, как лучше'}]},
{id:'ac_n',s:'Кондиционеров',when:a=>has(a.appl,'ac'),t:'Сколько кондиционеров?',h:'Считайте блоки внутри комнат.',type:'one',row:true,opts:[
  {v:'1',l:'1'},{v:'2',l:'2'},{v:'3',l:'3'},{v:'4',l:'4'},{v:'5+',l:'5+'}]},
{id:'floor_n',s:'Тёплый пол, помещений',when:a=>has(a.appl,'floor'),t:'В скольких помещениях электрический тёплый пол?',type:'one',row:true,opts:[
  {v:'1',l:'1'},{v:'2',l:'2'},{v:'3',l:'3'},{v:'4',l:'4'},{v:'5+',l:'5+'}]},

/* участок */
{id:'plot',s:'На участке',when:isHouse,t:'Что ещё есть или будет на участке?',h:'Всему этому нужно электричество от щита.',type:'many',opts:[
  {v:'well',l:'Скважина или колодец с насосом'},
  {v:'septic',l:'Септик или станция очистки',d:'если работает от электричества'},
  {v:'bath',l:'Баня'},
  {v:'garage',l:'Гараж'},
  {v:'guest',l:'Гостевой дом или мастерская'},
  {v:'summer',l:'Беседка, летняя кухня, теплица'},
  {v:'pool',l:'Бассейн'},
  {v:'gate',l:'Ворота с электроприводом'},
  {v:'light',l:'Освещение участка'},
  {v:'sock',l:'Розетки на улице'},
  {v:'melt',l:'Обогрев крыши, водостоков или дорожек'},
  {v:'none',l:'Ничего из этого',x:true}]},

/* качество электричества */
{id:'volt',s:'Проблемы с электричеством',t:'Бывают ли проблемы с электричеством?',type:'many',opts:[
  {v:'low',l:'Свет тусклый, техника не включается'},
  {v:'jump',l:'Скачки: свет моргает, техника ломалась'},
  {v:'off',l:'Часто отключают электричество'},
  {v:'ok',l:'Всё нормально',x:true}]},
{id:'gen',s:'Генератор',when:isDOM,t:'Есть ли генератор?',h:'Если есть или собираетесь купить, заложим его подключение в щит.',type:'one',opts:[
  {v:'yes',l:'Есть'},{v:'plan',l:'Собираемся купить'},{v:'no',l:'Нет'}]},

/* место щита */
{id:'mount',s:'Как стоит щит',t:'Где будет висеть щит?',type:'one',tiles:true,opts:[
  {v:'niche',l:'В нише в стене',d:'снаружи видна только дверца',icon:'niche'},
  {v:'wall',l:'На стене',d:'щит висит снаружи',icon:'wall'},
  {v:'undecided',l:'Ещё не решили',d:'подскажем, как лучше'}]},
{id:'niche',s:'Размер ниши',when:a=>a.mount==='niche',t:'Какого размера ниша?',h:'В сантиметрах. Не знаете или ниши ещё нет — нажмите «Пока не знаю» и отвечайте дальше. Если ниши нет, подскажем, какую сделать.',type:'size'},

/* сборка щита (Эрнест 08.12.2026): отметили «нужна» — сборку передаём отделу */
{id:'assembly',s:'Сборка щита',t:'Нужна ли сборка щита?',h:'Можем собрать щит по этому проекту. Или соберёте сами либо отдадите своему электрику.',type:'one',opts:[
  {v:'yes',l:'Нужна сборка',d:'соберём щит по проекту'},
  {v:'no',l:'Соберём сами',d:'нужен только проект'}]},

/* марка автоматики (Эрнест 14.12.2026): вопрос необязательный — заказчик может выбрать марку или пропустить.
   Порядок как в калькуляторах: первым и с пометкой «Рекомендуем» — EKF Averes, дальше CHINT, ABB, Systeme Electric.
   Почему появился: в одном проекте аппараты остались без марки, от неё зависят спецификация, цена и ширина наклеек.
   Поле rec — пометка «РЕКОМЕНДУЕМ» на кнопке (рисует опросник сайта). */
{id:'brand',s:'Марка автоматики',tag:'По желанию',t:'Есть ли пожелание по марке автоматов?',h:'Пункт необязательный. Нет пожеланий — нажмите «Пропустить»: марку подберём сами.',type:'one',opts:[
  {v:'ekf',l:'EKF Averes',d:'рекомендуем',rec:true},
  {v:'chint',l:'CHINT'},
  {v:'abb',l:'ABB'},
  {v:'se',l:'Systeme Electric',d:'Systeme9, City9'},
  {v:'other',l:'Другая марка',d:'напишете на следующем шаге'},
  {v:'any',l:'Пропустить',d:'подберите сами'}]},
{id:'brand_other',s:'Какая марка',when:a=>a.brand==='other',t:'Какую марку автоматов хотите?',type:'text',ph:'Например: IEK, Schneider Electric, Legrand'},

/* фото */
{id:'files',s:'Фото и файлы',t:'Пришлите фото и план',h:'Со снимками схема будет точнее. Подойдут фото с телефона. Нет под рукой — нажмите «Пришлю позже».',type:'files',want:[
  /* Эрнест 13.12.2026: заказчик прислал скриншоты вместо проекта — просим проект целиком, а место щита отдельно */
  {l:'Дизайн-проект целиком, одним PDF — все листы, а не только электрика. Если файл не загружается, пришлите его нам в мессенджере после заявки'},
  {l:'Где будет щит — отметьте на скриншоте плана или напишите словами в комментарии'},
  {l:'Счётчик и автомат рядом с ним, крупно, чтобы читались надписи'},
  {l:'Договор или акт, где указана выделенная мощность',when:a=>a.power==='dk'},
  {l:'Место, где будет висеть щит'},
  {l:'Старый щит или кабели в месте щита',when:a=>a.stage==='wired'||a.stage==='replace'}]},

/* дополнительная защита, в самом конце. Эрнест 09.12.2026: что требуют нормы — ставим в любом случае и прямо говорим об этом заказчику
   (купить придётся); что нормы не требуют — по желанию, галочкой.
   Замечание 12.12.2026: обязательный прибор пропадал из списка — вопрос получался про УЗИП, а пояснение про УЗДП.
   Теперь обязательный прибор остаётся в списке уже отмеченным, снять нельзя (поле req, рисует опросник сайта).
   В ответ (A.extras) он не входит — инженеру идёт строка «ставим обязательно» из сводки. */
{id:'extras',s:'Дополнительная защита',tag:'Дополнительно',t:'Нужна ли дополнительная защита?',
  req:a=>[afddRequired(a)&&{l:'Защита от возгорания проводки (УЗДП)',d:'обязательна по нормам: дом больше 150 м²'},
          spdRequired(a)&&{l:'Защита от грозы (УЗИП)',d:'обязательна по нормам: провод идёт по воздуху'}].filter(Boolean),
  h:a=>{const f=afddRequired(a),g=spdRequired(a);
    if(f&&g)return 'Обе защиты для вашего дома обязательны по нормам. Они уже в проекте — купить их придётся в любом случае.';
    if(f)return 'Защита от возгорания проводки (УЗДП) для вашего дома обязательна по нормам. Она уже в проекте — купить её придётся в любом случае. Защиту от грозы (УЗИП) добавим, если отметите.';
    if(g)return 'Защита от грозы (УЗИП) для вашего дома обязательна по нормам. Она уже в проекте — купить её придётся в любом случае. Защиту от возгорания проводки (УЗДП) добавим, если отметите.';
    return 'Иногда эти приборы обязательны по нормам — тогда мы ставим их в любом случае и заранее вас предупредим. В остальных случаях они по желанию: отметьте, если хотите дополнительно себя обезопасить.'},type:'many',opts:[
  {v:'afdd',l:'Защита от возгорания проводки (УЗДП)',d:'отключает линию, если в проводке или розетке начинает искрить. Стоит заметно дороже обычного автомата',when:a=>!afddRequired(a)},
  {v:'spd',l:'Защита от грозы (УЗИП)',d:'бережёт технику от сильных импульсов в сети во время грозы',when:a=>!spdRequired(a)},
  {v:'no',l:a=>afddRequired(a)||spdRequired(a)?'Дополнительно ничего не нужно':'Не нужно',x:true}]}
];
const QI={};Q.forEach(q=>QI[q.id]=q);
const val=(x,a)=>typeof x==='function'?x(a):x;


const ACC={extras:'обязательна по нормам',kv_ground:'Это нужно узнать точно',dom_ground:'металлические штыри, забитые в землю',power:'в договоре с энергосбытом',phases:'почти всегда 1 фаза',wires:'отметьте «Не знаю» и пришлите нам фото',dom_dist:'Можно шагами'};

const GROUP={"obj": "Объект", "other_where": "Объект", "other_what": "Объект", "kv_area": "Квартира", "kv_rooms": "Квартира", "dom_feed": "Частный дом", "dom_meter": "Частный дом", "dom_dist": "Частный дом", "dom_ground": "Частный дом", "dom_area": "Частный дом", "dom_floors": "Частный дом", "baths": "Санузлы (квартира и дом)", "kv_meter": "Квартира: питание", "kv_ground": "Квартира: питание", "phases": "Общее: питание", "power": "Общее: питание", "brk": "Общее: питание", "heat": "Дом: отопление", "heat_kw": "Дом: отопление", "stage": "Стадия и план", "wires": "Стадия и план", "plan": "Стадия и план", "appl": "Техника", "stove_kw": "Техника", "flow_kw": "Техника", "sauna_kw": "Техника", "ev_kw": "Техника", "leak_where": "Техника", "ac_n": "Техника", "floor_n": "Техника", "plot": "Участок", "volt": "Качество электричества", "gen": "Качество электричества", "mount": "Место щита", "niche": "Место щита", "assembly": "Сборка щита", "brand": "Марка автоматики", "brand_other": "Марка автоматики", "files": "Фото и файлы", "extras": "Дополнительная защита"};

const SUPABASE_URL='https://bbivukxiuyaqfhqlgugk.supabase.co';
const SUPABASE_KEY='sb_publishable_xghNrDUKahApgJhdkiHnJQ_VelE9lWr';
const STORE='janpro-opros-v1';
const OPROS_NOTIFY_URL='https://137.22.150.46.sslip.io/hooks/opros';
const OPROS_REPORT_URL='https://137.22.150.46.sslip.io/hooks/opros/report';
const OPROS_MAX_CHAT='https://max.ru/u/f9LHodD0cOLmhI_-FjUpSaJxYWjCiVgVYRQNEPkizYnEvnVNQfA4_g2Colo';
const WORK_PHONE_PRETTY='+7 982 469-94-34';
const FILE_BUCKET='opros-files';
const MAX_FILES=15;
const MAX_FILE_BYTES=20*1024*1024;

let sb=null;
try { if(window.supabase && window.supabase.createClient) sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY); }
catch(e){ console.warn('Supabase не инициализирован', e); }

/* ================== Состояние ================== */
function emptyContact(){ return {name:'',city:'',phone:'',email:'',nomail:false,how:'',comment:'',agree:false}; }
let A={};
let stack=['obj'];
let files=[];
let fillMode=false;
let sending=false;
let responseId='';
let lastResult=null;
let contact=emptyContact();

let appEl=null, navEl=null, nextBtn=null, backBtn=null, toastEl=null;
let advTimer=0, toastTimer=0;
let upBusy=false;
let progressHigh=0;

const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function readDraft(){
  let s=null; try{s=JSON.parse(localStorage.getItem(STORE)||'null')}catch(e){}
  if(!s||typeof s!=='object'||!s.A||typeof s.A!=='object') return false;
  A=s.A;
  stack=Array.isArray(s.stack)?s.stack.filter(id=>QI[id]||id==='review'||id==='contacts'):['obj'];
  if(!stack.length) stack=['obj'];
  if(s.contact) contact=Object.assign(emptyContact(),s.contact);
  files=Array.isArray(s.files)?s.files.filter(f=>f&&f.path).map(f=>Object.assign({},f,{file:null,st:'ok',pct:100})):[];
  responseId=typeof s.responseId==='string'?s.responseId:'';
  return true;
}
function writeDraft(){
  try{
    localStorage.setItem(STORE, JSON.stringify({A,stack,contact,responseId,files:files.filter(f=>f.st==='ok'&&f.path).map(f=>({name:f.name,type:f.type,size:f.size,path:f.path,st:'ok',pct:100}))}));
  }catch(e){}
}
function clearDraft(){ try{localStorage.removeItem(STORE)}catch(e){} }

function path(){
  const p=[];
  for(const q of Q){ if(!q.when||q.when(A)) p.push(q.id); }
  p.push('review','contacts');
  return p;
}
function answered(id){
  const q=QI[id],v=A[id]; if(!q)return true;
  if(q.type==='many')return Array.isArray(v)&&v.length>0;
  if(q.type==='size')return !!(v&&(v.h||v.w||v.d))||v==='skip'||v==='later';
  if(q.type==='files')return files.length>0||v==='skip'||v==='later';
  if(q.type==='text')return (v&&v!=='skip')||v==='skip'||(q.opt&&v!==undefined);
  return v!==undefined&&v!=='';
}
function cleanup(){ const p=new Set(path()); for(const k of Object.keys(A)){ if(QI[k]&&!p.has(k)) delete A[k]; } }
function objName(){ return A.obj==='kv'?'Квартира':A.obj==='dom'?'Частный дом':'Другое помещение'; }
function viewRows(){ return [['Объект',objName()]].concat(path().filter(id=>QI[id]&&id!=='obj').map(id=>[QI[id].s,answerText(id)||'нет ответа'])); }

/* ================== Ответы → текст ================== */
function answerText(id){
  const q=QI[id],v=A[id]; if(!q)return '';
  if(q.type==='files')return files.length?files.length+' шт.: '+files.map(f=>f.name).join(', '):(v==='later'?'пришлёт позже':'не прислал');
  if(v===undefined||v==='')return '';
  if(v==='later')return 'пока не знает — уточнить';
  if(v==='dk'&&q.dk)return 'не знаю — нужно узнать';
  if(v==='skip')return q.type==='size'?'не указан':'—';
  if(q.type==='text')return v;
  if(q.type==='size')return [v.h&&'высота '+v.h,v.w&&'ширина '+v.w,v.d&&'глубина '+v.d].filter(Boolean).join(', ')+' см';
  if(q.num){const o=val(q.opts,A).find(o=>o.v===v);return o&&o.wide?val(o.l,A):v+' '+q.num.u}
  const list=val(q.opts,A);
  const lab=x=>{const o=list.find(o=>o.v===x);return o?val(o.l,A)+(o.d&&q.type==='many'&&id!=='extras'?' ('+val(o.d,A)+')':''):x};
  return q.type==='many'?v.map(lab).join('; '):lab(v);
}

/* ================== Навигация ================== */
function cancelAdvance(){ if(advTimer){clearTimeout(advTimer); advTimer=0;} }
function scheduleAdvance(ms){ cancelAdvance(); advTimer=setTimeout(()=>{advTimer=0; goNext();},ms||320); }

function push(id){
  cancelAdvance();
  stack.push(id);
  try{ history.pushState({opros:stack.length},'','#'+id); }catch(e){}
  render(); writeDraft();
}
function goBack(){
  if(stack.length<=1)return;
  cancelAdvance();
  if(history.state && history.state.opros===stack.length){ try{ history.back(); return; }catch(e){} }
  stack.pop(); render(); writeDraft();
}
function goNext(){
  cancelAdvance();
  const cur=stack[stack.length-1]; cleanup(); const p=path();
  if(fillMode){
    const nx=p.find(id=>QI[id]&&!answered(id));
    if(nx&&nx!==cur){ push(nx); return; }
    fillMode=false; push('review'); return;
  }
  if(stack.includes('review')&&cur!=='review'&&QI[cur]){
    const nx=p.find(id=>QI[id]&&!answered(id));
    if(nx){ fillMode=true; push(nx); return; }
    push('review'); return;
  }
  const i=p.indexOf(cur);
  if(i<0){ push(p[0]); return; }
  push(p[Math.min(i+1,p.length-1)]);
}

function showToast(msg){
  if(!toastEl)return;
  toastEl.textContent=msg;
  toastEl.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{ toastEl.hidden=true; },4500);
}

/* ================== Мелкие помощники ================== */
function optList(q){
  const l=val(q.opts,A).filter(o=>!o.when||o.when(A));
  return q.dk?l.concat([{v:'dk',l:'Не знаю',d:'узнаю и сообщу позже',dko:1}]):l;
}
function numParse(t,q){
  const n=parseFloat(String(t).trim().replace(',','.'));
  return n>0&&n<=q.num.max?String(Math.round(n*10)/10).replace('.',','):'';
}
function formatBytes(n){ if(!n)return '0 Б'; if(n<1024)return n+' Б'; if(n<1048576)return Math.round(n/1024)+' КБ'; return (Math.round(n/104857.6)/10).toString().replace('.',',')+' МБ'; }
function isImgType(t){ return /^image\/(jpeg|png|webp)$/.test(t||''); }
function ensureResponseId(){ if(!responseId){ responseId=(crypto&&crypto.randomUUID)?crypto.randomUUID():('xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return (c==='x'?r:(r&0x3|0x8)).toString(16)})); writeDraft(); } return responseId; }

/* ================== Файлы: сжатие и загрузка в Supabase Storage ================== */
async function shrinkImage(file,side,quality){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type||''))return null;
  try{
    const bmp=await createImageBitmap(file); const k=Math.min(1,side/Math.max(bmp.width,bmp.height));
    const c=document.createElement('canvas'); c.width=Math.round(bmp.width*k); c.height=Math.round(bmp.height*k);
    const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(bmp,0,0,c.width,c.height); if(bmp.close)bmp.close();
    return await new Promise(r=>c.toBlob(r,'image/jpeg',quality));
  }catch(e){ return null; }
}
function fileExt(name){ const m=String(name||'').match(/\.([A-Za-z0-9]{1,8})$/); return m?m[1].toLowerCase():'bin'; }
function upPending(){ return files.some(f=>f.st==='new'||f.st==='up'); }

async function uploadOne(f){
  f.st='up'; f.pct=0; f.msg=''; drawFileList();
  try{
    if(!sb) throw new Error('Нет подключения к базе.');
    let blob=f.file, ext=fileExt(f.name);
    if(isImgType(f.type)&&f.file&&f.file.size>1200000){
      const b=await shrinkImage(f.file,2000,.82);
      if(b&&b.size<f.file.size){ blob=b; ext='jpg'; }
    }
    if(blob.size>MAX_FILE_BYTES) throw new Error('Файл больше 20 МБ — пришлите его в мессенджере.');
    const id=ensureResponseId();
    const p=id+'/'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7)+'.'+ext;
    const res=await sb.storage.from(FILE_BUCKET).upload(p,blob,{contentType:blob.type||f.type||'application/octet-stream',upsert:false});
    if(res.error) throw res.error;
    f.st='ok'; f.pct=100; f.path=(res.data&&res.data.path)||p; f.type=blob.type||f.type; f.size=blob.size;
    f.file=null;
  }catch(e){ f.st='err'; f.msg=(e&&e.message)||'Не загрузилось.'; }
}
function uploadPump(){
  if(upBusy)return;
  const f=files.find(x=>x.st==='new'); if(!f){ return; }
  upBusy=true;
  uploadOne(f).then(()=>{ upBusy=false; writeDraft(); drawFileList(); updateFilesNext(); uploadPump(); });
}
function removeFile(f){
  const i=files.indexOf(f); if(i<0)return;
  files.splice(i,1); writeDraft();
  if(f.path&&sb){ try{ sb.storage.from(FILE_BUCKET).remove([f.path]).catch(()=>{}); }catch(e){} }
  drawFileList(); updateFilesNext();
}

/* ================== Рендер вопроса ================== */
function optButtonHTML(q,o,multi){
  const sel=multi?(Array.isArray(A[q.id])&&A[q.id].includes(o.v)):(A[q.id]===o.v);
  let cls='opros-opt'+(sel?' is-selected':'')+(o.wide?' is-wide':'')+(o.dko?' is-dk':'');
  const attr=multi?('aria-pressed="'+sel+'"'):('role="radio" aria-checked="'+sel+'"');
  let h='<button type="button" class="'+cls+'" data-v="'+esc(o.v)+'" '+attr+'>';
  h+='<span class="opros-opt-mark '+(multi?'opros-check':'opros-radio')+'"></span>';
  h+='<span class="opros-opt-main"><span class="opros-opt-l">'+esc(val(o.l,A))+'</span>';
  if(o.d) h+='<span class="opros-opt-d">'+esc(val(o.d,A))+'</span>';
  h+='</span>';
  if(o.rec) h+='<span class="opros-tag opros-tag-rec">РЕКОМЕНДУЕМ</span>';
  h+='</button>';
  return h;
}

function numHTML(q,list){
  const cur=A[q.id];
  const own=cur!==undefined&&cur!=='dk'&&!list.some(o=>o.v===cur);
  return '<div class="opros-num"><label for="oprosNum">'+esc(q.num.l.toUpperCase())+', '+esc(q.num.u)+'</label>'+
    '<div class="opros-numrow"><input id="oprosNum" type="text" inputmode="decimal" autocomplete="off" placeholder="'+esc(q.num.ph)+'" value="'+esc(own?cur:'')+'"><button type="button" class="opros-numok">ВНЕСТИ</button></div></div>';
}

function optsHTML(q){
  const list=optList(q), multi=q.type==='many';
  const req=q.req?q.req(A):[];
  let h='';
  if(req.length){
    h+='<div class="opros-opts opros-opts-req">';
    req.forEach(o=>{
      h+='<button type="button" class="opros-opt is-selected is-locked" aria-disabled="true" data-locked="1">'+
        '<span class="opros-opt-mark opros-check"></span><span class="opros-opt-main"><span class="opros-opt-l">'+esc(o.l)+'</span>'+
        (o.d?'<span class="opros-opt-d">'+esc(o.d)+'</span>':'')+'</span><span class="opros-tag">В ПРОЕКТЕ</span></button>';
    });
    h+='</div>';
  }
  const normal=q.num?list.filter(o=>!o.wide&&!o.dko):list;
  const tail=q.num?list.filter(o=>o.wide||o.dko):[];
  h+='<div class="opros-opts'+(q.row?' opros-opts-row':'')+(q.tiles?' opros-opts-tiles':'')+'" id="oprosOpts" role="'+(multi?'group':'radiogroup')+'">';
  normal.forEach(o=>{ h+=optButtonHTML(q,o,multi); });
  h+='</div>';
  if(q.num) h+=numHTML(q,list);
  if(tail.length){
    h+='<div class="opros-opts opros-opts-tail">';
    tail.forEach(o=>{ h+=optButtonHTML(q,o,multi); });
    h+='</div>';
  }
  return h;
}

function textHTML(q){
  const v=typeof A[q.id]==='string'&&A[q.id]!=='skip'?A[q.id]:'';
  return '<div class="opros-field"><input id="oprosText" type="text" autocomplete="off" placeholder="'+esc(q.ph||'')+'" value="'+esc(v)+'"></div>';
}

function sizeHTML(q){
  const v=A[q.id]&&typeof A[q.id]==='object'?A[q.id]:{};
  let h='<div class="opros-size">';
  [['h','ВЫСОТА'],['w','ШИРИНА'],['d','ГЛУБИНА']].forEach(([k,label])=>{
    h+='<label class="opros-szfield" for="sz-'+k+'"><span>'+label+'</span><input type="number" inputmode="numeric" min="0" id="sz-'+k+'" value="'+esc(v[k]||'')+'"></label>';
  });
  h+='</div>';
  h+='<button type="button" class="opros-later" id="oprosSizeLater"><span class="opros-later-k">?</span><span>Пока не знаю<small>отметим как неотвеченный — ответите позже</small></span></button>';
  return h;
}

function filesHTML(q){
  const want=(q.want||[]).filter(w=>!w.when||w.when(A));
  let h='<div class="opros-drop"><input type="file" id="oprosFile" multiple accept="image/*,.pdf,.dwg,.docx,.xlsx,.jpg,.jpeg,.png,.heic" hidden>'+
    '<label class="opros-uploadbtn" for="oprosFile">ВЫБРАТЬ ФОТО ИЛИ ФАЙЛ<small>можно сразу несколько</small></label>'+
    '<span class="opros-drophint">до 15 файлов · до 20 МБ каждый</span></div>';
  h+='<div id="oprosFileList" class="opros-filelist"></div>';
  h+='<p id="oprosFileErr" class="opros-fileerr" hidden></p>';
  if(want.length){
    h+='<div class="opros-want"><div class="opros-want-title">ЧТО ПРИСЛАТЬ</div><ul>';
    want.forEach(w=>{ h+='<li>'+esc(w.l)+'</li>'; });
    h+='</ul></div>';
  }
  return h;
}

function bindOpts(q){
  const list=optList(q), multi=q.type==='many';
  const all=appEl.querySelectorAll('#oprosOpts [data-v], .opros-opts-tail [data-v]');
  all.forEach(btn=>{
    btn.addEventListener('click',()=>{
      const v=btn.getAttribute('data-v');
      if(multi){
        let cur=Array.isArray(A[q.id])?A[q.id].slice():[];
        const adding=!cur.includes(v);
        const o=list.find(x=>x.v===v)||{};
        if(!adding) cur=cur.filter(x=>x!==v);
        else{ if(o.x) cur=[v]; else cur=cur.filter(x=>!(list.find(y=>y.v===x)||{}).x).concat(v); }
        A[q.id]=cur; writeDraft();
        all.forEach(b=>{const s=cur.includes(b.getAttribute('data-v')); b.classList.toggle('is-selected',s); b.setAttribute('aria-pressed',s);});
      } else {
        A[q.id]=v; writeDraft();
        all.forEach(b=>{const s=b.getAttribute('data-v')===v; b.classList.toggle('is-selected',s); b.setAttribute('aria-checked',s);});
        if(q.num){ const ni=document.getElementById('oprosNum'); if(ni) ni.value=''; }
        scheduleAdvance(280);
      }
    });
  });
  appEl.querySelectorAll('[data-locked]').forEach(btn=>{
    btn.addEventListener('click',()=>showToast('Обязательно по нормам. Исключению не подлежит.'));
  });
  if(q.num) bindNum(q,list);
}

function bindNum(q,list){
  const inp=document.getElementById('oprosNum'); if(!inp)return;
  const ok=appEl.querySelector('.opros-numok');
  const go=()=>{
    const v=numParse(inp.value,q);
    if(!v){ showToast('Впишите число, '+q.num.ph); inp.focus(); return; }
    A[q.id]=v; writeDraft();
    appEl.querySelectorAll('#oprosOpts [data-v], .opros-opts-tail [data-v]').forEach(b=>{
      const s=b.getAttribute('data-v')===v; b.classList.toggle('is-selected',s); b.setAttribute('aria-checked',s);
    });
    scheduleAdvance(240);
  };
  inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); cancelAdvance(); go(); } });
  if(ok) ok.addEventListener('click',()=>{ cancelAdvance(); go(); });
}

function bindText(q){
  const inp=document.getElementById('oprosText'); if(!inp)return;
  inp.addEventListener('input',()=>{ A[q.id]=inp.value.trim(); writeDraft(); });
  inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); cancelAdvance(); validateAndNext(q); } });
}

function bindSize(q){
  const fromFields=()=>({h:document.getElementById('sz-h').value,w:document.getElementById('sz-w').value,d:document.getElementById('sz-d').value});
  appEl.querySelectorAll('.opros-size input').forEach(inp=>{
    inp.addEventListener('input',()=>{ A[q.id]=fromFields(); writeDraft(); inp.closest('.opros-szfield').classList.remove('is-invalid'); });
  });
  const later=document.getElementById('oprosSizeLater');
  if(later) later.addEventListener('click',()=>{ cancelAdvance(); A[q.id]='later'; writeDraft(); goNext(); });
}

function bindFiles(q){
  const inp=document.getElementById('oprosFile'); if(!inp)return;
  inp.addEventListener('change',e=>{
    let add=Array.from(e.target.files||[]); e.target.value='';
    if(!add.length)return;
    const room=Math.max(0,MAX_FILES-files.length);
    if(add.length>room){ add=add.slice(0,room); showToast('Принимается не больше '+MAX_FILES+' листов. Остальное — после подачи заявки.'); }
    if(!add.length)return;
    for(const file of add){
      files.push({name:file.name,type:file.type||'',size:file.size||0,file:file,st:'new',pct:0,msg:'',path:''});
    }
    delete A[q.id]; writeDraft(); drawFileList(); updateFilesNext(); uploadPump();
  });
  drawFileList();
  updateFilesNext();
}

function updateFilesNext(){
  if(stack[stack.length-1]!=='files'||!nextBtn)return;
  nextBtn.textContent=files.length?'ДАЛЕЕ →':'ПРИШЛЮ ПОЗЖЕ →';
}

function drawFileList(){
  const box=document.getElementById('oprosFileList'); if(!box)return;
  const errEl=document.getElementById('oprosFileErr');
  const bad=files.filter(f=>f.st==='err');
  if(errEl){
    errEl.hidden=!bad.length;
    errEl.textContent=bad.length?((bad[0].msg||'Не загрузилось.')+' Нажмите «Повторить» или уберите файл крестиком.'):'';
  }
  let h='';
  files.forEach((f,i)=>{
    const ext=fileExt(f.name).toUpperCase();
    const state=f.st==='ok'?'загружено ✓':f.st==='up'?'загружается…':f.st==='err'?'ошибка':'ожидает';
    h+='<div class="opros-file '+(f.st==='ok'?'is-ok':f.st==='err'?'is-err':'is-wait')+'">'+
      '<span class="opros-file-ext">'+esc(ext)+'</span>'+
      '<span class="opros-file-main"><b>'+esc(f.name)+'</b><small>'+formatBytes(f.size)+' · '+state+'</small></span>'+
      (f.st==='err'?'<button type="button" class="opros-file-retry" data-file-retry="'+i+'">Повторить</button>':'')+
      '<button type="button" class="opros-file-x" data-file-remove="'+i+'" aria-label="Убрать файл">×</button></div>';
  });
  box.innerHTML=h;
  box.querySelectorAll('[data-file-remove]').forEach(b=>b.addEventListener('click',e=>{
    e.preventDefault(); e.stopPropagation(); removeFile(files[+b.getAttribute('data-file-remove')]);
  }));
  box.querySelectorAll('[data-file-retry]').forEach(b=>b.addEventListener('click',e=>{
    e.preventDefault(); e.stopPropagation(); const f=files[+b.getAttribute('data-file-retry')]; if(!f)return;
    if(!f.file){ showToast('Выберите этот файл заново — после перезагрузки страницы его нужно прикрепить ещё раз.'); return; }
    f.st='new'; f.msg=''; writeDraft(); drawFileList(); uploadPump();
  }));
}

function validateAndNext(q){
  const v=A[q.id];
  if(q.type==='one'){
    if(v===undefined||v===''){ showToast('Выберите один из вариантов.'); return; }
    goNext();
  } else if(q.type==='many'){
    if(!(Array.isArray(v)&&v.length>0)){ showToast('Отметьте хотя бы один вариант — хотя бы «Ничего из этого».'); return; }
    goNext();
  } else if(q.type==='text'){
    const inp=document.getElementById('oprosText');
    const t=inp?inp.value.trim():'';
    if(!t){ showToast('Напишите ответ — без него дальше не пройти.'); if(inp)inp.focus(); return; }
    A[q.id]=t; writeDraft(); goNext();
  } else if(q.type==='size'){
    const s=A[q.id]; let bad=null;
    ['h','w','d'].forEach(k=>{
      const inp=document.getElementById('sz-'+k); if(!inp)return;
      const ok=s&&+s[k]>0; inp.closest('.opros-szfield').classList.toggle('is-invalid',!ok);
      if(!ok&&!bad)bad=inp;
    });
    if(bad){ showToast('Впишите все три размера или нажмите «Пока не знаю».'); bad.focus(); return; }
    goNext();
  } else if(q.type==='files'){
    if(files.some(f=>f.st==='err')){ showToast('Не загрузилось файлов: '+files.filter(f=>f.st==='err').length+'. Повторите загрузку или уберите их.'); return; }
    if(upPending()){ showToast('Дождитесь окончания загрузки файлов.'); return; }
    if(files.length){ delete A[q.id]; writeDraft(); goNext(); }
    else { A[q.id]='later'; writeDraft(); goNext(); }
  } else { goNext(); }
}

/* ================== Навигационная панель ================== */
function setNav(opt){
  if(!navEl)return;
  navEl.hidden=false;
  backBtn.hidden=!(opt.back!==false);
  backBtn.onclick=e=>{ e.preventDefault(); cancelAdvance(); goBack(); };
  if(opt.next){
    nextBtn.hidden=false; nextBtn.disabled=!!opt.disabled; nextBtn.textContent=opt.nextLabel||'ДАЛЕЕ →';
    nextBtn.onclick=e=>{ e.preventDefault(); if(nextBtn.disabled)return; cancelAdvance(); opt.next(); };
  } else {
    nextBtn.hidden=true; nextBtn.disabled=false; nextBtn.onclick=null;
  }
}

/* ================== Сверка ================== */
function renderReview(){
  const p=path().filter(id=>QI[id]);
  let miss=0, rows='';
  p.forEach(id=>{
    const q=QI[id], ok=answered(id);
    if(!ok&&!q.opt) miss++;
    const later=A[id]==='later'&&!(q.type==='files'&&files.length);
    const ans=later?(q.type==='files'?'Не отвечено — пришлёте позже':'Не отвечено — пока не знаете'):(ok?answerText(id):(q.opt?'—':'Нет ответа'));
    rows+='<li class="opros-review-item '+(ok&&!later?'':'is-missing')+'">'+
      '<div class="opros-review-main"><span class="opros-review-label">'+esc(q.s)+'</span><b class="opros-review-answer">'+esc(ans)+'</b></div>'+
      '<button type="button" class="opros-btn opros-btn-small" data-edit="'+esc(id)+'">'+(ok&&!later?'ИЗМЕНИТЬ':'ОТВЕТИТЬ')+'</button></li>';
  });
  appEl.innerHTML='<section class="opros-screen">'+
    '<div class="opros-topline"><span class="opros-kicker">СВЕРКА ДАННЫХ</span></div>'+
    '<h2 class="opros-question">Проверьте ответы</h2>'+
    '<p class="opros-hint">Если что-то не так — нажмите «Изменить».</p>'+
    '<ul class="opros-review">'+rows+'</ul></section>';
  appEl.querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>{ fillMode=false; push(b.getAttribute('data-edit')); }));
  if(miss){
    setNav({back:true,nextLabel:'ОТВЕТИТЬ ('+miss+') →',next:()=>{ fillMode=true; const nx=p.find(id=>!answered(id)&&!QI[id].opt); if(nx)push(nx); }});
  } else {
    setNav({back:true,nextLabel:'ВСЁ ВЕРНО →',next:()=>push('contacts')});
  }
}

/* ================== Контакты ================== */
function emailOk(e){ return /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(String(e||'').trim()); }

function renderContacts(){
  const c=contact;
  const hows=['Telegram','WhatsApp','MAX','Позвонить'];
  const chips=hows.map(m=>'<button type="button" class="opros-chip'+(c.how===m?' is-selected':'')+'" data-how="'+m+'" role="radio" aria-checked="'+(c.how===m)+'">'+m+'</button>').join('');
  appEl.innerHTML='<section class="opros-screen">'+
    '<div class="opros-topline"><span class="opros-kicker">РЕКВИЗИТЫ ЗАЯВИТЕЛЯ</span></div>'+
    '<h2 class="opros-question">Куда направить ответ?</h2>'+
    '<p class="opros-hint">Спросим только то, что нужно, чтобы с вами связаться. Поля со звёздочкой обязательны.</p>'+
    '<div class="opros-form">'+
    '<div class="opros-fld" id="f-name"><label for="c-name">КАК К ВАМ ОБРАЩАТЬСЯ <span class="opros-req">*</span></label>'+
      '<input type="text" id="c-name" autocomplete="given-name" placeholder="Имя" value="'+esc(c.name)+'">'+
      '<div class="opros-err">Напишите, как к вам обращаться</div></div>'+

    '<div class="opros-fld" id="f-how"><span class="opros-label">ГДЕ УДОБНЕЕ ОБЩАТЬСЯ <span class="opros-req">*</span></span>'+
      '<div class="opros-chips" role="radiogroup" aria-label="Где удобнее общаться">'+chips+'</div>'+
      '<div class="opros-err">Выберите один вариант</div></div>'+

    '<div class="opros-fld" id="f-phone"><label for="c-phone">НОМЕР ТЕЛЕФОНА <span class="opros-req">*</span></label>'+
      '<span class="opros-subhint">По нему найдём вас в мессенджере или позвоним</span>'+
      '<input type="tel" id="c-phone" autocomplete="tel" inputmode="tel" placeholder="+7 900 000-00-00" value="'+esc(c.phone)+'">'+
      '<div class="opros-err">Проверьте номер</div></div>'+

    '<div class="opros-fld" id="f-email"><div id="emailBox">'+
      '<label for="c-email">ПОЧТА <span class="opros-req">*</span></label>'+
      '<span class="opros-subhint" id="em-hint">Пришлём ссылку на ваш лист. Все ваши листы — в личном кабинете с любого телефона</span>'+
      '<input type="email" id="c-email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="name@mail.ru" value="'+esc(c.email)+'">'+
      '<div class="opros-err" id="em-err">Проверьте почту — в адресе ошибка</div></div>'+
      '<label class="opros-checkline"><input type="checkbox" id="c-nomail"'+(c.nomail?' checked':'')+'><span>У меня нет почты — продолжить без неё</span></label>'+
      '<p class="opros-nomailnote" id="nm-note"'+(c.nomail?'':' hidden')+'>Ссылка на лист будет только на этом телефоне. Сохраните её после отправки.</p></div>'+

    '<div class="opros-fld"><label for="c-city">ГОРОД ИЛИ ПОСЁЛОК <span class="opros-optional">необязательно</span></label>'+
      '<input type="text" id="c-city" autocomplete="address-level2" placeholder="Например: Пермь" value="'+esc(c.city)+'"></div>'+

    '<div class="opros-fld"><label for="c-com">ЧТО ЕЩЁ ВАЖНО <span class="opros-optional">необязательно</span></label>'+
      '<textarea id="c-com" rows="3" placeholder="Например: щит нужен к 20 марта">'+esc(c.comment)+'</textarea></div>'+

    '<input type="text" id="c-site" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">'+

    '<div class="opros-fld" id="f-agree">'+
      '<label class="opros-checkline"><input type="checkbox" id="c-agree"'+(c.agree?' checked':'')+'><span>Даю согласие на обработку персональных данных</span></label>'+
      '<a class="opros-link" href="confidentiality.html" target="_blank" rel="noopener">Политика конфиденциальности</a>'+
      '<div class="opros-err">Без согласия мы не можем принять заявку</div></div>'+
    '</div></section>';

  const bindings=[['#c-name','name'],['#c-phone','phone'],['#c-email','email'],['#c-city','city'],['#c-com','comment']];
  bindings.forEach(([sel,key])=>{
    const inp=appEl.querySelector(sel); if(!inp)return;
    inp.addEventListener('input',()=>{ contact[key]=inp.value; inp.closest('.opros-fld').classList.remove('is-invalid'); writeDraft(); });
  });
  appEl.querySelectorAll('[data-how]').forEach(b=>b.addEventListener('click',()=>{
    contact.how=b.getAttribute('data-how'); writeDraft();
    appEl.querySelectorAll('[data-how]').forEach(x=>{const s=x===b; x.classList.toggle('is-selected',s); x.setAttribute('aria-checked',s);});
    document.getElementById('f-how').classList.remove('is-invalid');
  }));
  const nm=document.getElementById('c-nomail');
  const applyNoMail=()=>{
    document.getElementById('emailBox').hidden=!!contact.nomail;
    document.getElementById('nm-note').hidden=!contact.nomail;
    document.getElementById('f-email').classList.remove('is-invalid');
  };
  nm.addEventListener('change',()=>{ contact.nomail=nm.checked; applyNoMail(); writeDraft(); });
  applyNoMail();
  const ag=document.getElementById('c-agree');
  ag.addEventListener('change',()=>{ contact.agree=ag.checked; if(ag.checked)document.getElementById('f-agree').classList.remove('is-invalid'); writeDraft(); });

  setNav({back:true,nextLabel:'ОТПРАВИТЬ →',next:onContactsSubmit});
}

function onContactsSubmit(){
  if(sending)return;
  let bad=null;
  const mark=(id,ok)=>{ const f=document.getElementById(id); f.classList.toggle('is-invalid',!ok); if(!ok&&!bad)bad=f; return ok; };
  mark('f-name',contact.name.trim().length>0);
  mark('f-how',!!contact.how);
  mark('f-phone',contact.phone.replace(/\D/g,'').length>=10);
  const em=document.getElementById('em-err');
  em.textContent=(contact.email||'').trim()?'Проверьте почту — в адресе ошибка':'Укажите почту или отметьте «У меня нет почты»';
  mark('f-email',!!contact.nomail||emailOk(contact.email));
  mark('f-agree',!!contact.agree);
  if(bad){ showToast('Сначала заполните то, что подсвечено красным.'); setTimeout(()=>bad.scrollIntoView({block:'center',behavior:'smooth'}),200); return; }
  if(files.some(f=>f.st==='err')){ showToast('Не загрузилось файлов: '+files.filter(f=>f.st==='err').length+'. Вернитесь к пункту «Фото и файлы»: повторите загрузку или уберите их.'); return; }
  if(upPending()){ showToast('Дождитесь окончания загрузки файлов.'); return; }
  submitApplication();
}

async function submitApplication(){
  if(sending)return;
  if(!sb){ showToast('Нет связи с базой. Попробуйте позже.'); return; }
  sending=true;
  if(nextBtn){ nextBtn.disabled=true; nextBtn.textContent='ОТПРАВЛЯЕМ…'; }
  const payload={
    response_id:ensureResponseId(),
    answers:A,
    view:viewRows(),
    summary:summary(),
    contact:{name:contact.name.trim(),phone:contact.phone.trim(),email:contact.email.trim(),nomail:!!contact.nomail,how:contact.how,city:contact.city.trim(),comment:contact.comment.trim(),agree:!!contact.agree},
    files:files.filter(f=>f.st==='ok'&&f.path).map(f=>({name:f.name,type:f.type||'',size:f.size||0,path:f.path})),
    page_url:location.origin+location.pathname,
    user_agent:navigator.userAgent||''
  };
  try{
    const res=await sb.rpc('opros_submit',{payload:payload});
    if(res.error) throw res.error;
    const data=res.data;
    if(!data||!data.ok) throw new Error('Сайт не принял заявку.');
    lastResult={id:data.id,responseId:data.response_id||payload.response_id,date:new Date(),pdfState:'sending',pdfError:''};
    sending=false;
    clearDraft();
    stack.push('done');
    try{ history.pushState({opros:stack.length},'','#done'); }catch(e){}
    render();
    sendPdf();
  } catch(e){
    sending=false;
    if(nextBtn){ nextBtn.disabled=false; nextBtn.textContent='ОТПРАВИТЬ →'; }
    showToast('Не удалось отправить: '+((e&&e.message)||'нет связи с сайтом')+'. Ответы сохранены — нажмите «Отправить» ещё раз.');
  }
}

/* ================== Экран вопроса и общий render ================== */
let firstRender=true;
function scrollToApp(){
  try{ const y=appEl.getBoundingClientRect().top+window.pageYOffset-16; window.scrollTo(0,Math.max(0,y)); }catch(e){}
}

function renderQuestion(q,qids){
  const idx=qids.indexOf(q.id)+1, total=qids.length;
  const pct=total?Math.round(idx/total*100):0;
  progressHigh=Math.max(progressHigh, pct);
  const kicker=q.tag?'ДОПОЛНИТЕЛЬНЫЙ РАЗДЕЛ':'ПУНКТ '+idx;
  let html='<section class="opros-screen">';
  html+='<div class="opros-topline"><span class="opros-kicker">'+esc(kicker)+'</span></div>';
  html+='<div class="opros-progress" aria-hidden="true"><i style="width:'+progressHigh+'%"></i></div>';
  if(GROUP[q.id]) html+='<div class="opros-group">'+esc(GROUP[q.id])+'</div>';
  html+='<h2 class="opros-question">'+esc(val(q.t,A))+'</h2>';
  if(q.h){
    let h=esc(val(q.h,A));
    const k=ACC[q.id];
    if(k&&h.includes(k)) h=h.replace(k,'<b class="opros-acc">'+esc(k)+'</b>');
    html+='<p class="opros-hint">'+h+'</p>';
  }
  if(q.how) html+='<details class="opros-how"><summary>КАК УЗНАТЬ?</summary><p>'+esc(q.how)+'</p></details>';
  if(q.type==='one'||q.type==='many') html+=optsHTML(q);
  else if(q.type==='text') html+=textHTML(q);
  else if(q.type==='size') html+=sizeHTML(q);
  else if(q.type==='files') html+=filesHTML(q);
  if(q.dk) html+='<p class="opros-note"><b>«Не знаю»</b> не значит, что узнавать не нужно. Узнать придётся — а мы соберём такие вопросы и в конце дадим готовое сообщение: кому его отправить и что спросить.</p>';
  html+='</section>';
  appEl.innerHTML=html;

  if(q.type==='one'||q.type==='many') bindOpts(q);
  else if(q.type==='text') bindText(q);
  else if(q.type==='size') bindSize(q);
  else if(q.type==='files') bindFiles(q);

  setNav({back:stack.length>1,nextLabel:q.type==='files'?(files.length?'ДАЛЕЕ →':'ПРИШЛЮ ПОЗЖЕ →'):'ДАЛЕЕ →',next:()=>validateAndNext(q)});
}

function render(){
  const cur=stack[stack.length-1];
  const p=path();
  const qids=p.filter(id=>QI[id]);
  if(cur==='review') renderReview();
  else if(cur==='contacts') renderContacts();
  else if(cur==='done') renderDone();
  else {
    const q=QI[cur];
    if(!q){ stack=['obj']; return render(); }
    renderQuestion(q,qids);
  }
  if(!firstRender) scrollToApp();
  firstRender=false;
}

/* ================== Экран «Принято» ================== */
function fmtDate(d){
  d=d||new Date();
  return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear();
}
function copyText(text,btn){
  const ok=()=>{ if(!btn)return; const o=btn.textContent; btn.textContent='Скопировано ✓'; setTimeout(()=>btn.textContent=o,1600); };
  const fb=()=>{ const ta=document.createElement('textarea'); ta.value=text; ta.style.position='fixed'; ta.style.opacity='0'; document.documentElement.appendChild(ta); ta.select(); try{document.execCommand('copy'); ok();}catch(e){} ta.remove(); };
  try{ navigator.clipboard.writeText(text).then(ok,fb); }catch(e){ fb(); }
}

function oprosReportUrl(responseId){
  return OPROS_REPORT_URL+'/'+encodeURIComponent(String(responseId||''));
}

function oprosMaxHref(){
  if(!lastResult||!lastResult.responseId) return '';
  const reportUrl=oprosReportUrl(lastResult.responseId);
  const no=String(lastResult.id||'').padStart(4,'0');
  const lines=['Привет! 🛠 Заявка с сайта JanPro — опросный лист №'+no+'.'];
  if(contact.name&&contact.name.trim()) lines.push('Имя: '+contact.name.trim());
  if(contact.phone&&contact.phone.trim()) lines.push('Телефон: '+contact.phone.trim());
  const obj=objName();
  if(obj) lines.push('Объект: '+obj);
  lines.push('PDF с ответами: '+reportUrl);
  return OPROS_MAX_CHAT+'?text='+encodeURIComponent(lines.join('\n'));
}

function renderDone(){
  const d=(lastResult&&lastResult.date)||new Date();
  const dd=fmtDate(d);
  const id=lastResult&&lastResult.id?String(lastResult.id).padStart(4,'0'):'—';
  const nm=esc(contact.name.trim())||'Здравствуйте';
  const how=contact.how==='Позвонить'?'позвоним вам':(contact.how?'напишем вам в '+esc(contact.how):'свяжемся с вами');
  let html='<section class="opros-screen opros-done">'+
    '<div class="opros-done-mark" aria-hidden="true">✓</div>'+
    '<div class="opros-kicker">ПРИНЯТО</div>'+
    '<h2 class="opros-question">Заявка принята</h2>'+
    '<div class="opros-done-no">ВХ. № '+id+'-ЩТ ОТ '+dd+'</div>'+
    '<div class="opros-pdfstatus" id="oprosPdfStatus"></div>'+
    (lastResult&&lastResult.responseId?
      '<div class="opros-leadbox">'+
        '<div class="opros-kicker">ПЕРЕДАТЬ В amoCRM</div>'+
        '<h3>Отправьте заявку в MAX</h3>'+
        '<p>Нажмите кнопку — откроется MAX с готовым сообщением и ссылкой на PDF. В MAX нажмите «Отправить»: после этого заявка попадёт в amoCRM.</p>'+
        '<div class="opros-leadbox-actions">'+
          '<a class="opros-btn opros-btn-main" id="oprosMaxSend" href="'+esc(oprosMaxHref())+'" target="_blank" rel="noopener noreferrer">ОТПРАВИТЬ В MAX</a>'+
          '<a class="opros-btn opros-btn-ghost" id="oprosPdfOpen" href="'+esc(oprosReportUrl(lastResult.responseId))+'" target="_blank" rel="noopener noreferrer">ОТКРЫТЬ PDF</a>'+
        '</div>'+
      '</div>':'')+
    '<p>'+nm+', ваша заявка принята к рассмотрению. Посмотрим ответы, назовём стоимость проекта и '+how+'.</p>'+
    '<p>Стоимость проекта — 400 ₽ за модуль щита, минимум 9 600 ₽. Точную сумму и способ оплаты согласуем с вами до начала работы.</p>';
  if(A.assembly==='yes') html+='<p>Щит соберём мы. </p>';
  html+='<p>Вопросы по проекту и сборке — пишите в любой мессенджер на номер нашего отдела: <b>+7 982 469-94-34</b>. Пожалуйста, пишите, а не звоните.</p>'+
    '<div class="opros-done-note">К ИСПОЛНЕНИЮ: СХЕМА ЩИТА, ПЕРЕЧЕНЬ АВТОМАТИКИ, КАБЕЛЬНЫЙ ЖУРНАЛ</div>';
  if(files.filter(f=>f.st==='ok').length) html+='<p class="opros-hint">Фото и файлы получили: '+files.filter(f=>f.st==='ok').length+' шт.</p>';

  const dm=dkMessages();
  if(dm.length){
    const intro=dm.n?('Вы отметили «не знаю» в '+dm.n+' '+(dm.n===1?'вопросе':'вопросах')+'. Ниже — готовые сообщения: скопируйте и отправьте.'):'Часть техники ещё не выбрана. Ниже — готовые сообщения: скопируйте и отправьте.';
    html+='<section class="opros-dkblock"><h3>ОСТАЛОСЬ УЗНАТЬ</h3><p>'+intro+' Ответы пришлите нам — без них проект не закончить.</p>';
    dm.forEach((m,i)=>{
      html+='<div class="opros-dkmsg"><b>'+esc(m.title)+'</b>'+(m.hint?'<small>'+esc(m.hint)+'</small>':'')+'<pre>'+esc(m.text)+'</pre>'+(m.copy?'<button type="button" class="opros-btn opros-btn-small" data-copy="'+i+'">СКОПИРОВАТЬ</button>':'')+'</div>';
    });
    html+='</section>';
  }

  html+='<div class="opros-done-actions"><a class="opros-btn opros-btn-ghost" href="index.html">НА ГЛАВНУЮ</a><button type="button" class="opros-btn opros-btn-main" id="oprosAgain">ЗАПОЛНИТЬ ЕЩЁ РАЗ</button></div>'+
    '<p class="opros-hint">Заявка сохранена. Если понадобится что-то добавить — напишите нам в мессенджер.</p>'+
    '</section>';
  appEl.innerHTML=html;
  if(navEl) navEl.hidden=true;
  updatePdfStatus();
  appEl.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',()=>copyText(dm[+b.getAttribute('data-copy')].text,b)));
  const again=document.getElementById('oprosAgain'); if(again) again.addEventListener('click',restart);
}


function updatePdfStatus(){
  const el=document.getElementById('oprosPdfStatus'); if(!el)return;
  const state=lastResult&&lastResult.pdfState||'sending';
  if(state==='sent'){
    el.className='opros-pdfstatus is-sent';
    el.innerHTML='<span class="opros-pdfic" aria-hidden="true">✓</span><span>PDF-отчёт сформирован и отправлен в MAX на рабочий номер '+WORK_PHONE_PRETTY+'.</span>';
  } else if(state==='error'){
    el.className='opros-pdfstatus is-err';
    el.innerHTML='<span class="opros-pdfic" aria-hidden="true">!</span><span>PDF-отчёт пока не сформирован. Заявка сохранена.</span><button type="button" class="opros-btn opros-btn-small" id="oprosPdfRetry">ОТПРАВИТЬ PDF ЕЩЁ РАЗ</button>';
    const b=document.getElementById('oprosPdfRetry');
    if(b) b.addEventListener('click',()=>{ if(lastResult&&lastResult.pdfState!=='sending') sendPdf(); });
  } else {
    el.className='opros-pdfstatus';
    el.innerHTML='<span class="opros-pdfspin" aria-hidden="true">…</span><span>Формирую PDF и отправляю копию в MAX на рабочий номер '+WORK_PHONE_PRETTY+'…</span>';
  }
}

function sendPdf(){
  if(!lastResult||!lastResult.responseId)return;
  lastResult.pdfState='sending'; lastResult.pdfError='';
  updatePdfStatus();
  fetch(OPROS_NOTIFY_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({response_id:lastResult.responseId})})
    .then(async r=>{ let j=null; try{j=await r.json();}catch(e){} if(!r.ok||!j||!j.ok) throw new Error((j&&(j.detail||j.error))||('HTTP '+r.status)); return j; })
    .then(j=>{ if(!lastResult)return; lastResult.pdfState='sent'; lastResult.pdfResult=j; updatePdfStatus(); })
    .catch(err=>{ if(!lastResult)return; lastResult.pdfState='error'; lastResult.pdfError=(err&&err.message)||'ошибка'; updatePdfStatus(); });
}

function restart(){
  A={}; stack=['obj']; files=[]; fillMode=false; contact=emptyContact(); responseId=''; lastResult=null; sending=false; progressHigh=0;
  clearDraft();
  try{ history.replaceState({opros:1},'','#obj'); }catch(e){}
  render();
}

/* ================== Запуск ================== */
function initOpros(){
  appEl=document.getElementById('oprosApp');
  navEl=document.getElementById('oprosNav');
  nextBtn=document.getElementById('oprosNext');
  backBtn=document.getElementById('oprosBack');
  toastEl=document.getElementById('oprosToast');
  if(!appEl||!navEl||!nextBtn||!backBtn)return;

  let restored=false;
  try{ restored=readDraft(); }catch(e){}
  if(restored&&stack[stack.length-1]==='done') stack=['obj'];

  try{
    history.replaceState({opros:1},'','#'+stack[0]);
    for(let i=1;i<stack.length;i++) history.pushState({opros:i+1},'','#'+stack[i]);
  }catch(e){}

  window.addEventListener('popstate',e=>{
    const n=e.state&&e.state.opros;
    if(typeof n==='number'&&n<stack.length){ stack.length=Math.max(1,n); fillMode=false; render(); writeDraft(); }
  });

  document.addEventListener('keydown',e=>{
    if(e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
    const cur=stack[stack.length-1], q=QI[cur];
    if(q&&(q.type==='one'||q.type==='many')&&/^[1-9]$/.test(e.key)){
      const buttons=appEl.querySelectorAll('.opros-opt[data-v]');
      const b=buttons[+e.key-1];
      if(b){ e.preventDefault(); b.click(); }
    } else if(e.key==='Enter'&&nextBtn&&!nextBtn.hidden&&!nextBtn.disabled&&e.target&&!/^(BUTTON|A)$/.test(e.target.tagName)){
      e.preventDefault(); nextBtn.click();
    }
  });

  render();
}

/* «не знаю»: готовые запросы — в управляющую компанию, в энергосбыт и список «посмотреть самим» (решение Эрнеста 08.12.2026, 20:23) */
function dkMessages(){
  const ids=path().filter(id=>QI[id]&&QI[id].dk&&A[id]==='dk'),fl=flat(A),uk=[],en=[],own=[],heat=[],sauna=[],out=[];out.n=ids.length;
  ids.forEach(id=>{const to=val(QI[id].dk,A);
    if(id==='kv_ground')uk.push('Есть ли в доме защитное заземление квартир: проложен ли в стояках и этажных щитах отдельный защитный проводник (PE)? Проводилась ли реконструкция электросети дома, а если нет — планируется ли она?');
    else if(id==='phases')(to==='uk'?uk:en).push(to==='uk'?'Сколько фаз подведено к '+(fl?'квартире':'помещению')+': одна (230 В) или три (400 В)?':'Сколько фаз подведено к объекту по договору: одна (230 В) или три (400 В)?');
    else if(id==='power')(to==='uk'?uk:en).push(to==='uk'?'Какая мощность выделена на '+(fl?'квартиру':'помещение')+' (в киловаттах) и на какой ток рассчитан вводной автомат в этажном щите?':'Какая максимальная мощность разрешена по договору (в киловаттах) и на какой ток рассчитан вводной автомат у счётчика?');
    else if(id==='brk'){if(A.power!=='dk')(to==='uk'?uk:en).push(to==='uk'?'На какой ток рассчитан вводной автомат '+(fl?'квартиры':'помещения')+' в этажном щите?':'На какой ток рассчитан вводной автомат у счётчика?')}
    else if(id==='heat_kw')heat.push('Какой мощности электрокотёл (кВт)? Нужна самая большая ступень — как в названии котла. Он подключается на 220 или на 380 В? Если можно — пришлите фото таблички котла.');
    else if(id==='flow_kw')heat.push('Какой мощности проточный водонагреватель (кВт)? Если мощность настраивается — самая большая. Он подключается на 220 или на 380 В?');
    else if(id==='sauna_kw')sauna.push('Какой мощности электрокаменка (кВт)? Она подключается на 220 или на 380 В? Пульт управления встроенный или отдельный?');
    else if(id==='stove_kw')own.push('Мощность варочной панели или плиты. Она на табличке снизу панели и в паспорте — общая мощность всех конфорок, в кВт.');
    else if(id==='ev_kw')own.push('Мощность зарядной станции. Она в паспорте и на корпусе: обычно 3,7 или 7,4 кВт на одну фазу, 11 или 22 кВт на три.');
    else if(id==='dom_ground')own.push('Заземление. Посмотрите у фундамента и под щитом: выходит ли из земли металлическая полоса или толстый провод к дому. Спросите у строителей или прежнего хозяина. Не найдёте — так нам и напишите.');
    else if(id==='wires')own.push('Сколько кабелей приходит к месту щита. Посчитайте кабели, которые выходят из стены там, где будет щит, или пришлите нам фото этого места. Внутри старого щита ничего не трогайте.');});
  const num=a=>a.map((t,i)=>(i+1)+'. '+t).join('\n');
  if(uk.length)out.push({copy:1,title:'Сообщение в управляющую компанию (ТСЖ)',hint:'Если управляющей компании нет — отправьте этот же текст в энергосбытовую компанию: её название и телефон есть в квитанции за электричество.',
    text:'Здравствуйте!\n\nЯ '+(fl?'собственник квартиры № ___ по адресу: ___.':'пользуюсь помещением по адресу: ___.')+'\nДля проекта электрощита прошу сообщить:\n'+num(uk)+'\n\nСпасибо!'});
  if(en.length)out.push({copy:1,title:'Сообщение в энергосбытовую компанию',hint:'Название и телефон компании — в квитанции за электричество или в договоре. Если там не ответят, тот же вопрос задайте сетевой организации, которая подключала объект.',
    text:'Здравствуйте!\n\nАдрес объекта: ___. Лицевой счёт (номер договора): ___.\nДля проекта электрощита прошу сообщить:\n'+num(en)+'\n\nСпасибо!'});
  /* котёл ещё не купили — тоже вопрос монтажнику (Эрнест 13.12.2026) */
  if(A.heat_kw==='nobuy'&&path().includes('heat_kw'))heat.push('Какой мощности электрокотёл вы советуете для нашего дома (кВт)? На 220 или на 380 В?');
  if(A.flow_kw==='nobuy'&&path().includes('flow_kw'))heat.push('Какой проточный водонагреватель вы советуете: мощность (кВт), на 220 или на 380 В?');
  if(A.sauna_kw==='nobuy'&&path().includes('sauna_kw'))sauna.push('Какую электрокаменку вы советуете для нашей сауны: мощность (кВт), на 220 или на 380 В, пульт встроенный или отдельный?');
  if(heat.length)out.push({copy:1,title:'Сообщение сантехнику (монтажнику отопления и водопровода)',hint:'Тому, кто делал или будет делать отопление и водопровод. Если техника уже стоит — то же самое написано на её табличке и в паспорте.',
    text:'Здравствуйте!\n\nДелаю проект электрощита для '+(fl?'квартиры':'дома')+'. Подскажите, пожалуйста:\n'+num(heat)+'\n\nСпасибо!'});
  if(sauna.length)out.push({copy:1,title:'Сообщение мастеру, который делает сауну',hint:'Если каменка уже куплена — то же самое написано на её табличке и в паспорте.',
    text:'Здравствуйте!\n\nДелаю проект электрощита. Подскажите, пожалуйста:\n'+num(sauna)+'\n\nСпасибо!'});
  if(own.length)out.push({copy:0,title:'Это нужно посмотреть самим',hint:'',text:num(own)});
  return out;
}

/* ---------- сводка для инженера ---------- */
function summary(){
  const p=path().filter(id=>QI[id]);const L=[];const a=A;
  const objName=a.obj==='kv'?'Квартира':a.obj==='dom'?'Частный дом':'Другое помещение';
  L.push('ЗАЯВКА: схема щита + список автоматики + кабельный журнал');
  L.push('Объект: '+objName);
  if(a.assembly==='yes')L.push('НУЖНА СБОРКА ЩИТА — отдел сборки, +7 982 469-94-34');
  L.push('');L.push('ОТВЕТЫ');
  p.forEach(id=>{if(id==='obj')return;const t=answerText(id);L.push('• '+QI[id].s+': '+(t||'нет ответа'))});
  const F=[],D=[];
  /* «не знаю» (решение Эрнеста 08.12.2026): заказчику показаны готовые запросы в управляющую компанию / энергосбыт */
  const DK=p.filter(id=>a[id]==='dk').map(id=>QI[id].s);
  if(DK.length)F.push('Заказчик не знает: '+DK.join(', ')+'. Ему показаны готовые запросы (управляющая компания / энергосбыт / сантехник / мастер сауны / посмотреть самому) — дождаться ответов, без них проект не закончить.');
  /* ввод: мощность по договору и автомат (Эрнест 13.12.2026) — сверка «сходится ли» */
  {const num=x=>parseFloat(String(x||'').replace(',','.')),kw=num(a.power),am=num(a.brk),ph=a.phases==='3'?3:a.phases==='1'?1:0;
   if(am>0&&ph){const byA=Math.round(ph*230*am/100)/10;
     F.push('Ввод: '+(kw>0?String(kw).replace('.',',')+' кВт по договору, ':'')+'автомат '+am+' А'+(ph===3?' (3 фазы)':'')+' — это примерно '+String(byA).replace('.',',')+' кВт'+(kw>0&&Math.abs(byA-kw)/kw>0.25?' — не сходится с договором, уточнить.':'.'))}}
  /* крупная техника против выделенной мощности (Эрнест 13.12.2026) */
  {const num=x=>parseFloat(String(x||'').replace(',','.')),f=x=>String(Math.round(x*10)/10).replace('.',','),kw=num(a.power);
   const big=[['котёл','heat_kw'],['проточник','flow_kw'],['варочная','stove_kw'],['каменка','sauna_kw'],['зарядка','ev_kw']].filter(x=>p.includes(x[1])).map(([n,id])=>[n,num(a[id]==='nobuy'&&id==='stove_kw'?'7,4':a[id])]).filter(x=>x[1]>0);
   const sum=big.reduce((t,x)=>t+x[1],0);
   if(p.includes('stove_kw')&&a.stove_kw==='nobuy')F.push('Варочная панель не выбрана — закладываем 7,4 кВт.');
   if(big.length&&kw>0&&sum>kw)F.push('Крупная техника: '+big.map(x=>x[0]+' '+f(x[1])).join(' + ')+' = '+f(sum)+' кВт при выделенных '+f(kw)+' кВт. Уточнить у заказчика, что работает одновременно. Если нужно — ограничение мощности в самой технике или реле приоритета.')}
  /* защита от протечек: где блок (Эрнест 13.12.2026) */
  if(has(a.appl,'leak')){if(a.leak_where==='panel')F.push('Защита от протечек — блок в щите: модуль на DIN-рейку (например, Wiren Board WB-MWAC, 3 модуля) — учесть место, питание кранов и кабели к кранам и датчикам в журнале.');
    else if(a.leak_where==='undecided')F.push('Место блока защиты от протечек не выбрано — по умолчанию в нише, от щита линия 220 В; уточнить у заказчика.');
    else if(a.leak_where==='niche')F.push('Защита от протечек — блок в нише для сантехники: от щита отдельная линия 220 В.')}
  /* марка автоматики (Эрнест 14.12.2026) */
  if(a.brand&&a.brand!=='any')F.push('Марка автоматики по пожеланию заказчика: '+(a.brand==='other'?(a.brand_other&&a.brand_other!=='skip'?a.brand_other:'другая — уточнить'):answerText('brand'))+'. В программе щита собирать на аппаратах этой марки (от марки зависят спецификация, цена и ширина наклеек); если такой линейки в программе нет — сказать Эрнесту.');
  else if(a.brand==='any')F.push('Марку автоматики заказчик не выбирал — подбираем сами.');
  if(spdRequired(a))F.push('УЗИП ставим обязательно: ввод по воздуху (ПУЭ, п. 7.1.22). Заказчику в опроснике об этом сказано.');
  if(isDOM(a)&&['30-50','50+'].includes(a.dom_dist))F.push('Длинная линия от счётчика — посчитать ток КЗ и падение напряжения, подобрать кабель.');
  if(isKV(a)&&(a.kv_ground==='no'||a.kv_ground==='soon'))F.push('Заземления нет'+(a.kv_ground==='soon'?' (реконструкция электросети дома ожидается)':'')+' — в программе щита отметить «в квартире нет защитного проводника»: дифзащита на всех линиях, PE-жилы к шине не подключаем. Проверить по ответу управляющей компании.');
  if(isDOM(a)&&a.dom_ground==='no')F.push('Контура заземления нет — обсудить с заказчиком устройство контура.');
  if(has(a.volt,'low')||has(a.volt,'jump'))F.push('Жалобы на напряжение — обсудить стабилизатор (реле напряжения ставим всегда).');
  if(has(a.volt,'off')&&a.gen!=='yes'&&a.gen!=='plan')F.push('Часто отключают электричество — обсудить резервное питание.');
  if(a.stage==='wired'||a.stage==='replace')F.push('Проводка уже проложена — журнал по существующим кабелям: нужны фото и подписи кабелей.');
  if(a.plan==='no')F.push('Плана нет — длины в журнале ориентировочные.');
  if(a.files==='later'&&!files.length)F.push('Фото и план заказчик пришлёт позже — напомнить.');
  if(a.mount==='niche'&&(a.niche==='skip'||a.niche==='later'))F.push('Размер ниши не отвечен (заказчик пока не знает) — уточнить или дать заказчику размеры ниши под щит.');
  if(afddRequired(a))F.push('УЗДП ставим обязательно на групповые линии: одноквартирный дом больше 150 м² (СП 256.1325800.2016, прил. В, п. В.1).');
  if(flat(a))F.push('Уточнить высоту дома: если больше 50 м — УЗДП обязательно (СП 256.1325800.2016, прил. В, п. В.1).');
  if(a.obj==='other'&&a.other_what&&a.other_what!=='skip')F.push('Помещение: '+a.other_what+'.');
  /* паспорта техники */
  if(has(a.heat,'el'))D.push('электрокотёл');
  if(has(a.heat,'hp'))D.push('тепловой насос');
  if(has(a.heat,'gas')||has(a.heat,'solid'))D.push('котёл (питание автоматики и насосов)');
  if(has(a.plot,'well'))D.push('насос скважины или насосная станция');
  if(has(a.plot,'septic'))D.push('септик или станция очистки');
  if(has(a.plot,'pool'))D.push('оборудование бассейна');
  if(has(a.plot,'gate'))D.push('привод ворот');
  if(has(a.plot,'melt'))D.push('система обогрева (проект или смета)');
  if(has(a.appl,'stove'))D.push('варочная панель или плита');
  if(has(a.appl,'flow'))D.push('проточный водонагреватель');
  if(has(a.appl,'sauna'))D.push('электрокаменка');
  if(has(a.appl,'ev'))D.push('зарядная станция');
  if(has(a.appl,'ac'))D.push('кондиционеры');
  if(has(a.appl,'leak'))D.push('защита от протечек');
  if(a.gen==='yes'||a.gen==='plan')D.push('генератор');
  if(F.length){L.push('');L.push('НА ЧТО ОБРАТИТЬ ВНИМАНИЕ');F.forEach(x=>L.push('• '+x))}
  if(D.length){L.push('');L.push('ЗАПРОСИТЬ ПАСПОРТА / ИНСТРУКЦИИ');L.push('• '+D.join(', '))}
  L.push('');L.push('КОНТАКТ');
  L.push('• Имя: '+contact.name.trim());
  L.push('• Связь: '+contact.how+', '+contact.phone.trim());
  if(contact.nomail)L.push('• Почта: нет — заказчик выбрал «без почты»');
  else if((contact.email||'').trim())L.push('• Почта: '+contact.email.trim());
  if(contact.city.trim())L.push('• Город: '+contact.city.trim());
  if(contact.comment.trim())L.push('• Комментарий: '+contact.comment.trim());
  return L.join('\n');
}

window.__oprosInit=initOpros;
})();
