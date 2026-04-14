const {useState,useEffect,useRef,useCallback,useContext,createContext} = React;

/* ── NOTIFICATION STORE (global, shared across pages) ── */
const NotifContext = createContext(null);

/* ── AUTH ── */
const DEFAULT_USERS = {
  admin:{password:"admin",name:"admin",role:"admin"},
  login:{password:"password",name:"Екатерина",role:"manager"}
};
const USERS_KEY = "sp_users_v1";
function loadUsers(){try{const s=localStorage.getItem(USERS_KEY);return s?JSON.parse(s):DEFAULT_USERS;}catch{return DEFAULT_USERS;}}
function saveUsers(u){try{localStorage.setItem(USERS_KEY,JSON.stringify(u));}catch{}}

const PRODUCTS_LIST = ['Юридическое сопровождение','Сопровождение сделки','Продажа под ключ','Ипотека','Подбор недвижимости','Оценка недвижимости','Маркетинг объекта','Дистанционное сопровождение'];

/* ── PROMPT BUILDERS ── */
function buildGammaPrompt(item){return `Карусель Gamma 1080x1350, 7 карточек, белый/молочный фон, синий акцент (#1d6ef5).\nТема: «${item.title}»\nПродукт: ${item.product}\nСуть: ${(item.text||'').slice(0,220)}`;}
function buildLumaPrompt(item){return `Вертикальное видео 9:16, 35–45 сек. Светлый фон, синие акценты.\nТема: «${item.title}»\nПродукт: ${item.product}\nСценарий: ${(item.text||'').slice(0,220)}`;}

/* ── BASE PLAN ── */
const BASE_PLAN = {
  "2026-04-14":[{slot:"Утро",type:"Пост",title:"Как я проверяю квартиру до первого аванса",product:"Юридическое сопровождение",text:"Мой рабочий ориентир: как я проверяю квартиру до первого аванса.\n\nОбычно я смотрю на три вещи: проверяю историю права, ограничения и состав собственников; сверяю, кто и на каком основании участвует в сделке; снимаю юридические риски до денег, а не после проблемы.\n\nИменно для этого в сопровождении Самолет Плюс важен не один документ, а весь маршрут сделки целиком.\n\nНапишите «сделка» — подскажу, где у вашей ситуации тонкие места.",likes:0,userLiked:false,comments:[]},{slot:"Вечер",type:"Видео",title:"3 ошибки при проверке юридической чистоты квартиры",product:"Юридическое сопровождение",text:"В ролике — три частые ошибки при проверке юридической чистоты. CTA: напишите «проверка».",likes:0,userLiked:false,comments:[]}],
  "2026-04-15":[{slot:"Утро",type:"Пост",title:"Аванс или задаток: что безопаснее",product:"Сопровождение сделки",text:"Аванс или задаток — вопрос, который возникает в каждой сделке.\n\nНапишите «безопасность» — расскажу, какой вариант подойдёт именно вам.",likes:0,userLiked:false,comments:[]},{slot:"Вечер",type:"Пост",title:"Когда стоит отказаться от объекта: 4 признака",product:"Сопровождение сделки",text:"Не каждый объект стоит брать, даже если он нравится.\n\nНапишите «риски» — разберём вашу ситуацию.",likes:0,userLiked:false,comments:[]}],
  "2026-04-16":[{slot:"Утро",type:"Пост",title:"Дистанционная сделка: что реально можно сделать удалённо",product:"Дистанционное сопровождение",text:"Дистанционная сделка — уже не экзотика.\n\nНапишите «дистанционно» — покажу, что реально провести удалённо.",likes:0,userLiked:false,comments:[]},{slot:"Вечер",type:"Видео",title:"Как проходит дистанционная сделка с недвижимостью",product:"Дистанционное сопровождение",text:"В ролике — полный маршрут дистанционной сделки. CTA: напишите «дистанционно».",likes:0,userLiked:false,comments:[]}],
  "2026-04-20":[{slot:"Утро",type:"Пост",title:"Как я оцениваю квартиру: не по желанию, а по рынку",product:"Оценка недвижимости",text:"Оценка квартиры — это не интуиция.\n\nНапишите «цена» — покажу, как собрать стратегию под ваш объект.",likes:0,userLiked:false,comments:[]},{slot:"Вечер",type:"Видео",title:"3 способа усилить заявку на ипотеку",product:"Ипотека",text:"В ролике — три реальных способа усилить заявку на ипотеку. CTA: напишите «ипотека».",likes:0,userLiked:false,comments:[]}],
  "2026-04-21":[{slot:"Утро",type:"Пост",title:"Как упаковать квартиру для продажи за 3 дня без ремонта",product:"Продажа под ключ",text:"Упаковка квартиры — это не ремонт.\n\nНапишите «упаковка» — пришлю чек-лист.",likes:0,userLiked:false,comments:[]},{slot:"Вечер",type:"Пост",title:"Вторичка или новостройка: как подбираю решение по задаче",product:"Подбор недвижимости",text:"Вторичка или новостройка — вопрос не предпочтений, а задачи.\n\nНапишите «подбор» — помогу сузить выбор.",likes:0,userLiked:false,comments:[]}],
  "2026-04-27":[{slot:"Утро",type:"Пост",title:"Продажа с одновременной покупкой: как не зависнуть",product:"Продажа под ключ",text:"Альтернативная сделка — самый стрессовый формат.\n\nНапишите «альтернатива» — расскажу, как провести без нервов.",likes:0,userLiked:false,comments:[]},{slot:"Вечер",type:"Видео",title:"Как провести альтернативную сделку без срыва",product:"Продажа под ключ",text:"В ролике — три точки риска. CTA: напишите «альтернатива».",likes:0,userLiked:false,comments:[]}],
};

/* ── UTILS ── */
function deepClone(o){return JSON.parse(JSON.stringify(o))}
const LS_KEY="samolet_plus_v8";
function loadState(){try{const s=localStorage.getItem(LS_KEY);return s?JSON.parse(s):null}catch{return null}}
function saveState(s){try{localStorage.setItem(LS_KEY,JSON.stringify(s))}catch{}}
function relTime(ts){const d=Math.floor((Date.now()-ts)/1000);if(d<60)return"только что";if(d<3600)return Math.floor(d/60)+" мин. назад";if(d<86400)return Math.floor(d/3600)+" ч. назад";if(d<172800)return"Вчера";return Math.floor(d/86400)+" дн. назад";}
const HOLIDAYS_FE = new Set(['2026-05-01','2026-05-04','2026-05-11','2026-06-12','2026-11-04','2026-12-31']);
function getMonthWorkdays(ym){const[y,m]=ym.split('-').map(Number);const days=[],dim=new Date(y,m,0).getDate();for(let d=1;d<=dim;d++){const ds=`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;const dow=new Date(y,m-1,d).getDay();if(dow!==0&&dow!==6&&!HOLIDAYS_FE.has(ds))days.push(ds);}return days;}
const MONTH_OPTIONS=[{value:'2026-05',label:'Май 2026'},{value:'2026-06',label:'Июнь 2026'},{value:'2026-07',label:'Июль 2026'},{value:'2026-08',label:'Август 2026'},{value:'2026-09',label:'Сентябрь 2026'},{value:'2026-10',label:'Октябрь 2026'},{value:'2026-11',label:'Ноябрь 2026'},{value:'2026-12',label:'Декабрь 2026'},];

const TASK_ICONS = {'waiting':'⏳','todo':'🔴','in_progress':'🟡','done':'✅'};

/* ════════════════ COMPONENTS ════════════════ */

function Toast({msg}){return <div className={`toast${msg?' show':''}`}>{msg}</div>;}

function Confirm({title,text,danger,onOk,onCancel}){
  return(<div className="overlay"><div className="confirm-box"><div className="confirm-title">{title}</div><div className="confirm-text">{text}</div><div className="confirm-actions"><button className="btn-cancel" onClick={onCancel}>Отмена</button><button className={danger?'btn-danger':'btn-ok'} onClick={onOk}>{danger?'Удалить':'Подтвердить'}</button></div></div></div>);
}

function Rename({current,onOk,onCancel}){
  const[v,setV]=useState(current);
  return(<div className="overlay"><div className="confirm-box"><div className="confirm-title">Переименовать проект</div><input className="rename-input" value={v} onChange={e=>setV(e.target.value)} autoFocus/><div className="confirm-actions"><button className="btn-cancel" onClick={onCancel}>Отмена</button><button className="btn-ok" onClick={()=>onOk(v)}>Сохранить</button></div></div></div>);
}

/* ── NOTIFICATIONS ── */
function NotifBell({notifications,onClear}){
  const[open,setOpen]=useState(false);
  const ref=useRef();
  const unread=notifications.filter(n=>!n.read).length;
  useEffect(()=>{const h=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false);};document.addEventListener('mousedown',h);return()=>document.removeEventListener('mousedown',h);},[]);
  return(
    <div className="notif-wrap" ref={ref}>
      <button className="notif-btn" onClick={()=>setOpen(o=>!o)}>
        🔔{unread>0&&<span className="notif-dot"/>}
      </button>
      {open&&(
        <div className="notif-panel">
          <div className="notif-panel-hdr">
            <span>Уведомления {unread>0&&<span className="prop-badge">{unread}</span>}</span>
            {notifications.length>0&&<button className="notif-clear" onClick={()=>{onClear();setOpen(false);}}>Очистить</button>}
          </div>
          <div className="notif-list">
            {notifications.length===0?<div className="notif-empty">Нет уведомлений</div>:
              notifications.map((n,i)=>(
                <div key={i} className={`notif-item${n.read?'':' unread'}`}>
                  <div className="notif-icon">{n.icon||'ℹ️'}</div>
                  <div className="notif-body">
                    <div className="notif-msg">{n.msg}</div>
                    <div className="notif-time">{relTime(n.ts)}</div>
                  </div>
                </div>
              ))
            }
          </div>
        </div>
      )}
    </div>
  );
}

/* ── LOGIN ── */
function LoginPage({onLogin}){
  const[login,setLogin]=useState('');const[pwd,setPwd]=useState('');const[err,setErr]=useState('');
  const users=loadUsers();
  const go=()=>{const u=users[login];if(u&&u.password===pwd)onLogin({login,name:u.name,role:u.role});else setErr('Неверный логин или пароль');};
  return(
    <div className="login-page">
      <div className="login-bg-orb"/><div className="login-bg-orb"/>
      <div className="login-card">
        <div className="login-logo"><div className="login-logo-badge">с+</div><div className="login-logo-text">Самолет Плюс</div></div>
        <div className="login-title">Добро пожаловать</div>
        <div className="login-sub">Войдите в рабочее пространство</div>
        {err&&<div className="login-error">{err}</div>}
        <div className="login-field"><label>Логин</label><input value={login} placeholder="логин" onChange={e=>{setLogin(e.target.value);setErr('');}} onKeyDown={e=>e.key==='Enter'&&go()}/></div>
        <div className="login-field"><label>Пароль</label><input type="password" value={pwd} placeholder="••••••••" onChange={e=>{setPwd(e.target.value);setErr('');}} onKeyDown={e=>e.key==='Enter'&&go()}/></div>
        <button className="login-btn" onClick={go}>Войти →</button>
      </div>
    </div>
  );
}

/* ── HEADER ── */
function Header({user,projects,activeId,onSelect,onCreate,onRename,onDelete,onLogout,notifications,onClearNotif,onAdminPanel}){
  const[open,setOpen]=useState(false);const[confirm,setConfirm]=useState(null);const[rename,setRename]=useState(null);
  const ref=useRef();
  useEffect(()=>{const h=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false);};document.addEventListener('mousedown',h);return()=>document.removeEventListener('mousedown',h);},[]);
  const active=projects.find(p=>p.id===activeId);
  const isAdmin=user.role==='admin';
  return(
    <header className="header">
      <div className="header-logo" onClick={()=>window.dispatchEvent(new CustomEvent('sp-nav',{detail:'feed'}))}>
        <div className="header-badge">с+</div>
        <span className="header-name">Самолет Плюс</span>
      </div>
      <div className="header-spacer"/>
      <div className="project-dropdown" ref={ref}>
        <button className="project-dropdown-btn" onClick={()=>setOpen(o=>!o)}>
          <span className="proj-label">📁 {active?active.name:'Проекты'}</span>
          <span className={`dropdown-arrow${open?' open':''}`}>▾</span>
        </button>
        {open&&(
          <div className="dropdown-menu">
            {projects.map(p=>(
              <div key={p.id}>
                <div className={`dropdown-item${p.id===activeId?' active':''}`} onClick={()=>{onSelect(p.id);setOpen(false);}}>📋 {p.name}</div>
                <div className="dropdown-item rename-item" onClick={()=>{setRename(p);setOpen(false);}}>✏️ Переименовать</div>
                <div className="dropdown-item delete-item" onClick={()=>{setConfirm({type:'del',p});setOpen(false);}}>🗑 Удалить</div>
                <hr className="dropdown-divider"/>
              </div>
            ))}
            <div className="dropdown-create" onClick={()=>{onCreate();setOpen(false);}}>✨ Создать новый план с AI</div>
          </div>
        )}
      </div>
      <NotifBell notifications={notifications} onClear={onClearNotif}/>
      {isAdmin&&<button className="btn-icon" onClick={onAdminPanel} title="Администрирование" style={{fontSize:'18px',padding:'5px 7px'}}>⚙️</button>}
      <div className="header-user">
        <div className="user-avatar">{user.name[0].toUpperCase()}</div>
        <span className="user-name">{user.name}</span>
        <button className="logout-btn" onClick={onLogout}>Выйти</button>
      </div>
      {confirm?.type==='del'&&<Confirm title="Удалить проект?" text={`Удалить «${confirm.p.name}»?`} danger onOk={()=>{onDelete(confirm.p.id);setConfirm(null);}} onCancel={()=>setConfirm(null)}/>}
      {rename&&<Rename current={rename.name} onOk={n=>{onRename(rename.id,n);setRename(null);}} onCancel={()=>setRename(null)}/>}
    </header>
  );
}

/* ── FEED ── */
function FeedPage({user,onOpen}){
  const clk=<svg width="13" height="13" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5"/><path d="M8 4.5V8l2.5 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>;
  const tiles=[
    {id:'content-plan',icon:'📅',title:'Контент-планы',desc:'Редактируемый календарь постов и видео с промтами для Gamma и Luma Labs.',ts:Date.now()-120000},
    {id:'tasks',icon:'✅',title:'Задачи',desc:'Таск-менеджер для всей команды. Создавайте задачи, меняйте статусы.',ts:Date.now()-86400000},
    {id:'knowledge',icon:'📚',title:'База знаний',desc:'Страницы для создания, редактирования и завершения материалов.',ts:Date.now()-86400000*2},
  ];
  return(
    <div className="feed-page">
      <div className="feed-greeting">Привет, {user.name} 👋</div>
      <div className="feed-sub">Ваше рабочее пространство</div>
      <div className="feed-grid">
        {tiles.map(t=>(
          <div key={t.id} className="feed-card" onClick={()=>onOpen(t.id)}>
            <div className="feed-card-inner">
              <div className="feed-card-icon">{t.icon}</div>
              <div className="feed-card-title">{t.title}</div>
              <div className="feed-card-desc">{t.desc}</div>
            </div>
            <div className="feed-card-footer">{clk} {relTime(t.ts)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── POST CARD ── */
function PostCard({item,dateKey,idx,user,onUpdate,toast}){
  const[editing,setEditing]=useState(false);const[editText,setEditText]=useState(item.text);const[showComments,setShowComments]=useState(false);const[cInput,setCInput]=useState('');const[regenLoading,setRegenLoading]=useState(false);const[promptLoading,setPromptLoading]=useState(null);
  const isVideo=item.type==='Видео';
  const upd=patch=>onUpdate(dateKey,idx,patch);
  const handleLike=()=>{const liked=!item.userLiked;upd({likes:(item.likes||0)+(liked?1:-1),userLiked:liked});};
  const handleSave=()=>{upd({text:editText});setEditing(false);toast('Текст сохранён ✓');};
  const handleComment=()=>{if(!cInput.trim())return;upd({comments:[...(item.comments||[]),{author:user.name,text:cInput.trim(),ts:Date.now()}]});setCInput('');};
  const handleRegen=async()=>{setRegenLoading(true);try{const resp=await fetch('/api/regen-post',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:item.title,product:item.product,text:item.text,type:item.type})});const data=await resp.json();if(data.text){upd({text:data.text});toast('🔄 Перегенерировано через Grok');}else toast('⚠️ '+(data.error||'Ошибка'));}catch(e){toast('⚠️ Ошибка сети');}setRegenLoading(false);};
  const handleGeneratePrompt=async(promptType)=>{setPromptLoading(promptType);try{const resp=await fetch('/api/generate-prompt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:item.title,product:item.product,text:item.text,promptType})});const data=await resp.json();if(data.prompt){await navigator.clipboard.writeText(data.prompt);toast(promptType==='gamma'?'🎨 Промт для Gamma скопирован':'🎬 Промт для Luma скопирован');}else toast('⚠️ Ошибка');}catch{toast('⚠️ Ошибка сети');}setPromptLoading(null);};
  return(
    <div className="post-card">
      <div className="post-card-header">
        <div className="post-title-row">{isVideo?'🎥 ':'📝 '}{item.title}</div>
        <div style={{display:'flex',gap:'6px'}}>
          <button className="regen-btn" onClick={handleRegen} disabled={regenLoading}>{regenLoading?<span className="spinner" style={{width:'12px',height:'12px',border:'2px solid #c8dbff',borderTopColor:'#1d6ef5'}}/>:'🔄 AI'}</button>
          <button className="post-edit-btn" onClick={()=>{setEditing(!editing);setEditText(item.text);}}>{editing?'✕':'✏️'}</button>
        </div>
      </div>
      <div className="post-body">
        {editing?<><textarea className="post-text-edit" value={editText} onChange={e=>setEditText(e.target.value)} autoFocus/><button className="save-text-btn" onClick={handleSave}>💾 Сохранить</button></>:<div className="post-text">{item.text}</div>}
        <div style={{marginTop:'10px'}}>
          {!isVideo&&<button className="prompt-gen-btn" onClick={()=>handleGeneratePrompt('gamma')} disabled={promptLoading==='gamma'}>{promptLoading==='gamma'?'Генерация...':'🎨 Промт для Gamma'}</button>}
          {isVideo&&<button className="prompt-gen-btn" onClick={()=>handleGeneratePrompt('luma')} disabled={promptLoading==='luma'}>{promptLoading==='luma'?'Генерация...':'🎬 Промт для Luma Labs'}</button>}
        </div>
      </div>
      <div className="post-actions">
        <button className={`like-btn${item.userLiked?' liked':''}`} onClick={handleLike}>{item.userLiked?'❤️':'🤍'} {item.likes||0}</button>
        <button className="comment-toggle" onClick={()=>setShowComments(s=>!s)}>💬 {(item.comments||[]).length}</button>
        <button className="copy-btn ml-auto" onClick={()=>navigator.clipboard.writeText(item.text).then(()=>toast('Скопировано'))}>Копировать</button>
      </div>
      {showComments&&(
        <>
          <div className="comments-section">
            {(item.comments||[]).map((c,i)=>(
              <div key={i} className="comment-item">
                <div className="comment-avatar">{c.author[0].toUpperCase()}</div>
                <div className="comment-bubble">
                  <div className="comment-author">{c.author}</div>
                  <div className="comment-text">{c.text}</div>
                  <div className="comment-time">{relTime(c.ts)}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="comment-input-row">
            <input className="comment-input" placeholder="Написать комментарий..." value={cInput} onChange={e=>setCInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleComment()}/>
            <button className="comment-send" onClick={handleComment}>Отправить</button>
          </div>
        </>
      )}
    </div>
  );
}

/* ── DAY MODAL ── */
function DayModal({dateKey,plan,user,onClose,onUpdate,toast}){
  const items=plan[dateKey]||[];
  const months=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
  const days=['вс','пн','вт','ср','чт','пт','сб'];
  const[y,m,d]=dateKey.split('-').map(Number);
  const dt=new Date(y,m-1,d);
  const label=`${d} ${months[m-1]} ${y}, ${days[dt.getDay()]}`;
  return(
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div className="modal-date">{label}</div>
            <div className="modal-title">День контента</div>
            <div className="modal-subtitle">{items.length} публ. · {items.filter(i=>i.type==='Видео').length} видео · {items.filter(i=>i.type==='Пост').length} постов</div>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {items.map((item,idx)=><PostCard key={idx} item={item} dateKey={dateKey} idx={idx} user={user} onUpdate={onUpdate} toast={toast}/>)}
        </div>
      </div>
    </div>
  );
}

/* ── POST PROPOSAL FORM ── */
function PostProposalForm({project,onClose,onSave,user}){
  const dates=Object.keys(project.data).sort();
  const[date,setDate]=useState(dates[0]||'');const[slot,setSlot]=useState('Доп. слот');const[type,setType]=useState('Пост');const[product,setProduct]=useState(PRODUCTS_LIST[0]);const[title,setTitle]=useState('');const[text,setText]=useState('');
  const submit=()=>{if(!date||!title.trim()||!text.trim())return;onSave({date,slot,type,product,title:title.trim(),text:text.trim(),proposedBy:user.name});};
  return(
    <div className="overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="task-form">
        <div className="task-form-title">📝 Предложить пост</div>
        <div className="tf-row"><div className="tf-field"><label>Дата *</label><select value={date} onChange={e=>setDate(e.target.value)}>{dates.map(d=><option key={d} value={d}>{d}</option>)}</select></div><div className="tf-field"><label>Слот</label><select value={slot} onChange={e=>setSlot(e.target.value)}>{['Утро','Вечер','Доп. слот'].map(v=><option key={v} value={v}>{v}</option>)}</select></div><div className="tf-field"><label>Тип</label><select value={type} onChange={e=>setType(e.target.value)}>{['Пост','Видео'].map(v=><option key={v} value={v}>{v}</option>)}</select></div></div>
        <div className="tf-row"><div className="tf-field"><label>Продукт</label><select value={product} onChange={e=>setProduct(e.target.value)}>{PRODUCTS_LIST.map(v=><option key={v} value={v}>{v}</option>)}</select></div></div>
        <div className="tf-row"><div className="tf-field"><label>Заголовок *</label><input value={title} onChange={e=>setTitle(e.target.value)} autoFocus/></div></div>
        <div className="tf-row"><div className="tf-field"><label>Текст *</label><textarea value={text} onChange={e=>setText(e.target.value)} placeholder="Готовый черновик или описание идеи"/></div></div>
        <div className="tf-actions"><button className="btn-cancel" onClick={onClose}>Отмена</button><button className="btn-ok" onClick={submit} disabled={!date||!title.trim()||!text.trim()}>Отправить</button></div>
      </div>
    </div>
  );
}

/* ── PLAN PAGE ── */
function PlanPage({project,user,onUpdate,toast}){
  const[openDay,setOpenDay]=useState(null);const[showProposalForm,setShowProposalForm]=useState(false);const[postProposals,setPostProposals]=useState([]);
  const isAdmin=user.role==='admin';
  const plan=project.data;
  const allDates=Object.keys(plan).sort();
  const months={};
  allDates.forEach(d=>{const[y,m]=d.split('-');const k=`${y}-${m}`;(months[k]=months[k]||[]).push(d);});
  const MN=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
  const WD=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  const notifCtx=useContext(NotifContext);

  useEffect(()=>{fetch('/api/post-proposals').then(r=>r.json()).then(d=>setPostProposals(d.items||[])).catch(()=>{});},[]);
  const upd=(dk,idx,patch)=>{const nd=deepClone(plan);nd[dk][idx]={...nd[dk][idx],...patch};onUpdate(project.id,nd);};
  const submitProposal=async(payload)=>{try{const r=await fetch('/api/post-proposals',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const item=await r.json();setPostProposals(prev=>[item,...prev]);setShowProposalForm(false);toast('Пост отправлен на согласование');notifCtx&&notifCtx.addNotif({icon:'📝',msg:`${payload.proposedBy} предложил пост: «${payload.title}»`});}catch{toast('⚠️ Ошибка отправки');}};
  const approveProposal=async(item)=>{const next=deepClone(plan);if(!next[item.date])next[item.date]=[];next[item.date].push({slot:item.slot,type:item.type,title:item.title,product:item.product,text:item.text,likes:0,userLiked:false,comments:[],proposedBy:item.proposedBy});next[item.date].sort((a,b)=>['Утро','Вечер','Доп. слот'].indexOf(a.slot)-['Утро','Вечер','Доп. слот'].indexOf(b.slot));onUpdate(project.id,next);try{await fetch(`/api/post-proposals/${item.id}`,{method:'DELETE'});}catch{}setPostProposals(prev=>prev.filter(x=>x.id!==item.id));toast('Пост одобрен');notifCtx&&notifCtx.addNotif({icon:'✅',msg:`Пост «${item.title}» одобрен и добавлен в план`});};
  const rejectProposal=async(id)=>{try{await fetch(`/api/post-proposals/${id}`,{method:'DELETE'});}catch{}setPostProposals(prev=>prev.filter(x=>x.id!==id));toast('Предложение отклонено');};

  return(
    <div className="plan-page">
      <div className="plan-toolbar compact-toolbar">
        <div>
          <div className="section-eyebrow">Контент-план</div>
          <div className="section-subtle">Редактирование без лишних действий.</div>
        </div>
        {/* Только для не-админов кнопка предложить пост */}
        {!isAdmin&&<button className="btn-propose" onClick={()=>setShowProposalForm(true)}>📝 Предложить пост</button>}
      </div>
      {Object.entries(months).map(([mk])=>{
        const[y,m]=mk.split('-').map(Number);
        const dim=new Date(y,m,0).getDate();
        const fdow=(new Date(y,m-1,1).getDay()+6)%7;
        const cells=[];
        for(let i=0;i<fdow;i++)cells.push({t:'empty'});
        for(let day=1;day<=dim;day++){
          const dk=`${y}-${String(m).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
          const items=plan[dk];
          cells.push({t:items?(items.some(i=>i.type==='Видео')?'video':'post'):'plain',day,dk,items});
        }
        return(
          <div key={mk} className="month-section">
            <div className="month-header"><div className="month-title">{MN[m-1]} {y}</div></div>
            <div className="calendar-grid">
              {WD.map(w=><div key={w} className="weekday-header">{w}</div>)}
              {cells.map((c,i)=>{
                if(c.t==='empty')return <div key={i} className="day-cell empty-cell"/>;
                if(c.t==='plain')return <div key={i} className="day-cell muted-day"><div className="day-num">{c.day}</div></div>;
                return(
                  <div key={i} className={`day-cell ${c.t==='video'?'video-day':'post-day'}`} onClick={()=>setOpenDay(c.dk)} style={{cursor:'pointer'}}>
                    <div className="day-num">{c.day}</div>
                    {(c.items||[]).slice(0,2).map((item,idx)=>(
                      <div key={idx} className={`mini-post-btn${item.type==='Видео'?' video-btn':''}`}>
                        <div className="mini-post-slot">{item.slot}</div>
                        <div className="mini-post-title">{item.type==='Видео'?'🎥 ':'📝 '}{item.title}</div>
                      </div>
                    ))}
                    {(c.items||[]).length>2&&<div className="mini-more">+{c.items.length-2} ещё</div>}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      {isAdmin&&postProposals.length>0&&(
        <div className="proposals-section">
          <div className="proposals-title">📝 Предложенные посты <span className="prop-badge">{postProposals.length}</span></div>
          <div className="proposals-list">
            {postProposals.map(p=>(
              <div key={p.id} className="proposal-card">
                <div className="proposal-body"><div className="proposal-title">{p.title}</div><div className="proposal-meta">{p.date} · {p.slot} · {p.type}</div><div className="proposal-desc">{p.text}</div><div className="proposal-by">от {p.proposedBy} · {relTime(p.createdAt)}</div></div>
                <div className="proposal-actions"><button className="btn-approve" onClick={()=>approveProposal(p)}>✓ Одобрить</button><button className="btn-reject" onClick={()=>rejectProposal(p.id)}>✕</button></div>
              </div>
            ))}
          </div>
        </div>
      )}
      {openDay&&<DayModal dateKey={openDay} plan={plan} user={user} onClose={()=>setOpenDay(null)} onUpdate={upd} toast={toast}/>}
      {showProposalForm&&<PostProposalForm project={project} onClose={()=>setShowProposalForm(false)} onSave={submitProposal} user={user}/>}
    </div>
  );
}

/* ── NEW PROJECT MODAL ── */
function NewProjectModal({onClose,onDone,toast}){
  const[projectName,setProjectName]=useState('Контент-план май 2026');const[month,setMonth]=useState('2026-05');const[focus,setFocus]=useState('');const[tone,setTone]=useState('профессиональный и конкретный');const[loading,setLoading]=useState(false);const[progress,setProgress]=useState('');const[error,setError]=useState('');
  const generate=async()=>{setLoading(true);setError('');setProgress('Формирую расписание...');const workdays=getMonthWorkdays(month);if(!workdays.length){setError('Нет рабочих дней.');setLoading(false);return;}setProgress('Grok генерирует контент-план...');try{const resp=await fetch('/api/generate-plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({startDate:workdays[0],weeks:Math.ceil(workdays.length/5)+1,focus:focus||undefined,tone})});const data=await resp.json();if(data.error){setError('Ошибка AI: '+data.error);setLoading(false);setProgress('');return;}onDone(data.plan,projectName);onClose();toast('🎉 Контент-план создан');}catch(e){setError('Ошибка сети: '+e.message);}setLoading(false);setProgress('');};
  return(
    <div className="overlay" onClick={e=>e.target===e.currentTarget&&!loading&&onClose()}>
      <div className="gen-modal">
        <div className="gen-modal-title">✨ Новый контент-план</div>
        <div className="gen-modal-sub">AI создаст посты и видео на месяц.</div>
        <div className="gen-field"><label>Название проекта</label><input value={projectName} onChange={e=>setProjectName(e.target.value)}/></div>
        <div className="gen-field"><label>Месяц</label><select value={month} onChange={e=>{setMonth(e.target.value);const o=MONTH_OPTIONS.find(x=>x.value===e.target.value);if(o)setProjectName('Контент-план '+o.label);}}>{MONTH_OPTIONS.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
        <div className="gen-field"><label>Тон и стиль</label><select value={tone} onChange={e=>setTone(e.target.value)}>{['профессиональный и конкретный','дружелюбный и разговорный','экспертный и авторитетный','мотивирующий и вдохновляющий'].map(t=><option key={t} value={t}>{t}</option>)}</select></div>
        <div className="gen-field"><label>Фокус или тема</label><textarea placeholder="Например: акцент на ипотечных продуктах" value={focus} onChange={e=>setFocus(e.target.value)}/></div>
        {error&&<div className="gen-error">⚠️ {error}</div>}
        {loading&&<div className="gen-progress"><span className="spinner" style={{width:'15px',height:'15px',border:'2px solid #c8dbff',borderTopColor:'#1d6ef5'}}/><span className="gen-progress-text">{progress||'Генерируем...'}</span></div>}
        <div className="gen-actions"><button className="btn-cancel" onClick={onClose} disabled={loading}>Отмена</button><button className="btn-ok" onClick={generate} disabled={loading}>{loading?'Генерация...':'🚀 Создать план'}</button></div>
      </div>
    </div>
  );
}

/* ── TASK COMPONENTS ── */
function TaskCard({task,isAdmin,onDelete,onEdit,onDragStart,isDragging}){
  const overdue=task.dueDate&&new Date(task.dueDate)<new Date()&&task.status!=='done';
  return(
    <div className={`task-card${isDragging?' dragging':''}`} draggable onDragStart={e=>onDragStart(e,task.id)} onClick={()=>onEdit(task)}>
      <div className="task-card-title">{task.title}</div>
      {task.description&&<div className="task-card-desc">{task.description}</div>}
      <div className="task-card-footer">
        <span className={`task-priority ${task.priority}`}>{task.priority==='high'?'Высокий':task.priority==='medium'?'Средний':'Низкий'}</span>
        {task.assignee&&<span className="task-assignee">👤 {task.assignee}</span>}
        {task.dueDate&&<span className={`task-due${overdue?' overdue':''}`}>{overdue?'⚠️ ':''}{task.dueDate}</span>}
        {isAdmin&&<button className="task-del-btn" onClick={e=>{e.stopPropagation();onDelete(task.id)}} title="Удалить">✕</button>}
      </div>
    </div>
  );
}

function TaskEditModal({task,onSave,onClose,users}){
  const[title,setTitle]=useState(task.title||'');const[desc,setDesc]=useState(task.description||'');const[priority,setPriority]=useState(task.priority||'medium');const[assignee,setAssignee]=useState(task.assignee||'');const[dueDate,setDueDate]=useState(task.dueDate||'');
  const save=()=>{if(!title.trim())return;onSave({...task,title:title.trim(),description:desc.trim(),priority,assignee,dueDate});};
  const userList=Object.entries(users||{}).map(([k,v])=>v.name);
  return(
    <div className="overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="task-form">
        <div className="task-form-title">Редактировать задачу</div>
        <div className="tf-row"><div className="tf-field" style={{flex:2}}><label>Название *</label><input value={title} onChange={e=>setTitle(e.target.value)} autoFocus onKeyDown={e=>e.key==='Enter'&&save()}/></div></div>
        <div className="tf-row"><div className="tf-field"><label>Описание</label><textarea value={desc} onChange={e=>setDesc(e.target.value)}/></div></div>
        <div className="tf-row">
          <div className="tf-field"><label>Приоритет</label><select value={priority} onChange={e=>setPriority(e.target.value)}><option value="high">Высокий</option><option value="medium">Средний</option><option value="low">Низкий</option></select></div>
          <div className="tf-field"><label>Исполнитель</label><select value={assignee} onChange={e=>setAssignee(e.target.value)}><option value="">— никто —</option>{userList.map(n=><option key={n} value={n}>{n}</option>)}</select></div>
          <div className="tf-field"><label>Дедлайн</label><input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/></div>
        </div>
        <div className="tf-actions"><button className="btn-cancel" onClick={onClose}>Отмена</button><button className="btn-ok" onClick={save} disabled={!title.trim()}>Сохранить</button></div>
      </div>
    </div>
  );
}

function TaskForm({onSave,onClose,user,users,title:formTitle='Новая задача'}){
  const[title,setTitle]=useState('');const[desc,setDesc]=useState('');const[priority,setPriority]=useState('medium');const[assignee,setAssignee]=useState('');const[dueDate,setDueDate]=useState('');
  const save=()=>{if(!title.trim())return;onSave({title:title.trim(),description:desc.trim(),priority,assignee:assignee.trim(),dueDate,tags:[],createdBy:user.name});};
  const userList=Object.entries(users||{}).map(([k,v])=>v.name);
  return(
    <div className="overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="task-form">
        <div className="task-form-title">{formTitle}</div>
        <div className="tf-row"><div className="tf-field" style={{flex:2}}><label>Название *</label><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Что нужно сделать?" autoFocus onKeyDown={e=>e.key==='Enter'&&save()}/></div></div>
        <div className="tf-row"><div className="tf-field"><label>Описание</label><textarea value={desc} onChange={e=>setDesc(e.target.value)}/></div></div>
        <div className="tf-row">
          <div className="tf-field"><label>Приоритет</label><select value={priority} onChange={e=>setPriority(e.target.value)}><option value="high">Высокий</option><option value="medium">Средний</option><option value="low">Низкий</option></select></div>
          <div className="tf-field"><label>Исполнитель</label><select value={assignee} onChange={e=>setAssignee(e.target.value)}><option value="">— никто —</option>{userList.map(n=><option key={n} value={n}>{n}</option>)}</select></div>
          <div className="tf-field"><label>Дедлайн</label><input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/></div>
        </div>
        <div className="tf-actions"><button className="btn-cancel" onClick={onClose}>Отмена</button><button className="btn-ok" onClick={save} disabled={!title.trim()}>Создать</button></div>
      </div>
    </div>
  );
}

function ProposeForm({onSave,onClose,user}){
  const[title,setTitle]=useState('');const[desc,setDesc]=useState('');
  const save=()=>{if(!title.trim())return;onSave({title:title.trim(),description:desc.trim(),proposedBy:user.name});};
  return(
    <div className="overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="task-form">
        <div className="task-form-title">💡 Предложить задачу</div>
        <div style={{fontSize:'13px',color:'var(--muted)',marginBottom:'16px'}}>Задача попадёт на рассмотрение администратору.</div>
        <div className="tf-row"><div className="tf-field"><label>Название *</label><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ваша идея..." autoFocus onKeyDown={e=>e.key==='Enter'&&save()}/></div></div>
        <div className="tf-row"><div className="tf-field"><label>Описание</label><textarea value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Зачем это нужно?"/></div></div>
        <div className="tf-actions"><button className="btn-cancel" onClick={onClose}>Отмена</button><button className="btn-ok" onClick={save} disabled={!title.trim()}>Предложить</button></div>
      </div>
    </div>
  );
}

/* Mobile task detail sheet */
function MobileTaskDetail({task,isAdmin,onClose,onStatusChange,onDelete}){
  const overdue=task.dueDate&&new Date(task.dueDate)<new Date()&&task.status!=='done';
  const statuses=[{k:'waiting',l:'Ожидание'},{k:'todo',l:'К выполнению'},{k:'in_progress',l:'В работе'},{k:'done',l:'Готово'}];
  return(
    <div className="mobile-task-detail" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="mobile-task-detail-sheet">
        <div className="mobile-task-detail-handle"/>
        <div className="mobile-task-detail-title">{task.title}</div>
        {task.description&&<div className="mobile-task-detail-desc">{task.description}</div>}
        <div className="mobile-task-meta">
          <span className={`task-priority ${task.priority}`}>{task.priority==='high'?'Высокий':task.priority==='medium'?'Средний':'Низкий'}</span>
          {task.assignee&&<span className="task-assignee" style={{padding:'3px 8px',background:'var(--bg)',borderRadius:'6px',fontSize:'12px'}}>👤 {task.assignee}</span>}
          {task.dueDate&&<span className={`task-due${overdue?' overdue':''}`} style={{padding:'3px 8px',background:'var(--bg)',borderRadius:'6px',fontSize:'12px'}}>{overdue?'⚠️ ':''}{task.dueDate}</span>}
        </div>
        <div style={{marginBottom:'16px'}}>
          <div style={{fontSize:'12px',fontWeight:'700',color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:'10px'}}>Изменить статус</div>
          <div className="mobile-status-btns">
            {statuses.map(s=>(
              <button key={s.k} className={`status-chip s-${s.k}${task.status===s.k?' active':''}`} onClick={()=>{onStatusChange(task.id,s.k);onClose();}}>{s.l}</button>
            ))}
          </div>
        </div>
        {isAdmin&&<button className="btn-danger" style={{width:'100%',borderRadius:'12px',padding:'12px'}} onClick={()=>{onDelete(task.id);onClose();}}>Удалить задачу</button>}
      </div>
    </div>
  );
}

/* ── TASKS PAGE ── */
function TasksPage({user,toast}){
  const[tasks,setTasks]=useState([]);const[proposed,setProposed]=useState([]);const[loading,setLoading]=useState(true);const[showForm,setShowForm]=useState(false);const[showPropose,setShowPropose]=useState(false);const[editTask,setEditTask]=useState(null);const[dragId,setDragId]=useState(null);const[dragOverCol,setDragOverCol]=useState(null);
  // Mobile states
  const[activeCol,setActiveCol]=useState('todo');const[wiggling,setWiggling]=useState(false);const[mobileDetail,setMobileDetail]=useState(null);
  const longPressRef=useRef(null);
  const isAdmin=user.role==='admin';
  const users=loadUsers();
  const notifCtx=useContext(NotifContext);

  const loadTasks=async()=>{try{const r=await fetch('/api/tasks');const d=await r.json();setTasks(d.tasks||[]);setProposed(d.proposed||[]);}catch{}setLoading(false);};
  useEffect(()=>{loadTasks();},[]);

  const handleCreate=async(data)=>{try{const r=await fetch('/api/tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const t=await r.json();setTasks(p=>[t,...p]);setShowForm(false);toast('Задача создана');notifCtx&&notifCtx.addNotif({icon:'✅',msg:`Новая задача: «${data.title}»`});}catch{toast('⚠️ Ошибка создания');}};
  const handleStatusChange=async(id,status)=>{setTasks(p=>p.map(x=>x.id===id?{...x,status}:x));try{await fetch(`/api/tasks/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status})});}catch{toast('⚠️ Ошибка');}};
  const handleEdit=async(updated)=>{setTasks(p=>p.map(x=>x.id===updated.id?updated:x));setEditTask(null);try{await fetch(`/api/tasks/${updated.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(updated)});toast('Сохранено');}catch{toast('⚠️ Ошибка');}};
  const handleDelete=async(id)=>{try{await fetch(`/api/tasks/${id}`,{method:'DELETE'});setTasks(p=>p.filter(x=>x.id!==id));toast('Задача удалена');}catch{toast('⚠️ Ошибка');}};
  const handlePropose=async(data)=>{try{const r=await fetch('/api/tasks/propose',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const p=await r.json();setProposed(prev=>[p,...prev]);setShowPropose(false);toast('Предложение отправлено');notifCtx&&notifCtx.addNotif({icon:'💡',msg:`${data.proposedBy} предложил задачу: «${data.title}»`});}catch{toast('⚠️ Ошибка');}};
  const handleApprove=async(id)=>{try{const r=await fetch(`/api/tasks/proposals/${id}/approve`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({})});const t=await r.json();setTasks(p=>[t,...p]);setProposed(p=>p.filter(x=>x.id!==id));toast('Задача одобрена');}catch{toast('⚠️ Ошибка');}};
  const handleReject=async(id)=>{try{await fetch(`/api/tasks/proposals/${id}`,{method:'DELETE'});setProposed(p=>p.filter(x=>x.id!==id));toast('Предложение отклонено');}catch{toast('⚠️ Ошибка');}};
  const handleDragStart=(e,id)=>{setDragId(id||null);if(e?.dataTransfer)e.dataTransfer.effectAllowed='move';};
  const handleDropOnCol=(e,colKey)=>{e.preventDefault();if(dragId)handleStatusChange(dragId,colKey);setDragId(null);setDragOverCol(null);};

  // Mobile long-press
  const handleLongPressStart=(e)=>{longPressRef.current=setTimeout(()=>{setWiggling(true);},600);};
  const handleLongPressEnd=()=>{if(longPressRef.current)clearTimeout(longPressRef.current);};
  const handleIconTap=(task)=>{if(wiggling){setMobileDetail(task);}else{setMobileDetail(task);}};

  const cols=[{key:'waiting',label:'Ожидание',emoji:'⏳',cls:'col-waiting'},{key:'todo',label:'К выполнению',emoji:'🔴',cls:'col-todo'},{key:'in_progress',label:'В работе',emoji:'🟡',cls:'col-in-progress'},{key:'done',label:'Готово',emoji:'🟢',cls:'col-done'}];

  if(loading)return <div className="tasks-loading">Загружаем задачи...</div>;

  const colTasks=tasks.filter(t=>t.status===activeCol);

  return(
    <div className="tasks-page">
      <div className="tasks-header">
        <div>
          <div className="tasks-title">Задачи</div>
          <div className="section-subtle" style={{marginTop:'4px'}}>Управляйте задачами команды</div>
        </div>
        <div className="tasks-header-btns">
          {/* Только не-админы видят "предложить" */}
          {!isAdmin&&<button className="btn-propose" onClick={()=>setShowPropose(true)}>💡 Предложить</button>}
          {isAdmin&&<button className="btn-primary" onClick={()=>setShowForm(true)}>+ Создать</button>}
        </div>
      </div>

      {/* DESKTOP BOARD */}
      <div className="tasks-board">
        {cols.map(col=>{
          const colTasks=tasks.filter(t=>t.status===col.key);
          return(
            <div key={col.key} className={`tasks-col ${col.cls}${dragOverCol===col.key?' drag-over':''}`}
              onDragOver={e=>{e.preventDefault();setDragOverCol(col.key);}}
              onDragLeave={()=>setDragOverCol(v=>v===col.key?null:v)}
              onDrop={e=>handleDropOnCol(e,col.key)}>
              <div className="tasks-col-header"><div className="tasks-col-title">{col.emoji} {col.label}</div><span className="col-badge">{colTasks.length}</span></div>
              {colTasks.length===0?<div className="empty-col">Нет задач</div>:colTasks.map(t=><TaskCard key={t.id} task={t} isAdmin={isAdmin} onDelete={handleDelete} onEdit={setEditTask} onDragStart={handleDragStart} isDragging={dragId===t.id}/>)}
            </div>
          );
        })}
      </div>

      {/* MOBILE ICON GRID */}
      <div className="mobile-tasks-wrap">
        <div className="mobile-col-tabs">
          {cols.map(col=>(
            <button key={col.key} className={`mobile-col-tab${activeCol===col.key?' active':''}`} onClick={()=>{setActiveCol(col.key);setWiggling(false);}}>
              {col.emoji} {col.label} <span style={{opacity:.6,fontWeight:'normal'}}>({tasks.filter(t=>t.status===col.key).length})</span>
            </button>
          ))}
        </div>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'10px'}}>
          <div style={{fontSize:'12px',color:'var(--muted)'}}>
            {wiggling?'Зажмите иконку для действий':'Зажмите для редактирования'}
          </div>
          {wiggling&&<button onClick={()=>setWiggling(false)} style={{fontSize:'12px',padding:'4px 12px',background:'var(--bg)',border:'1px solid var(--line)',borderRadius:'8px',cursor:'pointer',fontFamily:'inherit'}}>Готово</button>}
        </div>
        <div className="mobile-icon-grid">
          {colTasks.length===0&&<div className="mobile-tasks-empty">Нет задач в этой колонке</div>}
          {colTasks.map(t=>{
            const overdue=t.dueDate&&new Date(t.dueDate)<new Date()&&t.status!=='done';
            return(
              <div key={t.id} className={`mobile-task-icon${wiggling?' wiggle':''}`}
                onTouchStart={handleLongPressStart} onTouchEnd={handleLongPressEnd}
                onMouseDown={handleLongPressStart} onMouseUp={handleLongPressEnd} onMouseLeave={handleLongPressEnd}
                onClick={()=>handleIconTap(t)}>
                {wiggling&&isAdmin&&<div className="icon-del-btn" onClick={e=>{e.stopPropagation();handleDelete(t.id);}}>×</div>}
                <div className={`icon-img priority-${t.priority}`}>
                  {t.priority==='high'?'🔴':t.priority==='medium'?'🟡':'🟢'}
                  {overdue&&<div className="icon-overdue-dot"/>}
                </div>
                <div className="icon-label">{t.title}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Proposals (admin only) */}
      {isAdmin&&proposed.length>0&&(
        <div className="proposals-section">
          <div className="proposals-title">💡 Предложения от команды <span className="prop-badge">{proposed.length}</span></div>
          <div className="proposals-list">
            {proposed.map(p=>(
              <div key={p.id} className="proposal-card">
                <div className="proposal-body"><div className="proposal-title">{p.title}</div>{p.description&&<div className="proposal-desc">{p.description}</div>}<div className="proposal-by">от {p.proposedBy} · {relTime(p.createdAt)}</div></div>
                <div className="proposal-actions"><button className="btn-approve" onClick={()=>handleApprove(p.id)}>✓ Одобрить</button><button className="btn-reject" onClick={()=>handleReject(p.id)}>✕</button></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showForm&&<TaskForm onSave={handleCreate} onClose={()=>setShowForm(false)} user={user} users={users}/>}
      {showPropose&&<ProposeForm onSave={handlePropose} onClose={()=>setShowPropose(false)} user={user}/>}
      {editTask&&<TaskEditModal task={editTask} onSave={handleEdit} onClose={()=>setEditTask(null)} users={users}/>}
      {mobileDetail&&<MobileTaskDetail task={mobileDetail} isAdmin={isAdmin} onClose={()=>setMobileDetail(null)} onStatusChange={handleStatusChange} onDelete={handleDelete}/>}
    </div>
  );
}

/* ── KNOWLEDGE BASE ── */
const DEFAULT_KB_DOCS=[
  {id:'kb-1',title:'Шаблон запуска нового материала',type:'guide',status:'Готово',updatedAt:Date.now()-1000*60*32,summary:'Пошаговый сценарий: постановка цели, референсы, проверка, публикация.',content:'### Как создавать материал\n\n1. Зафиксировать цель и аудиторию.\n2. Добавить ссылки на документы и исследования.\n3. Собрать структуру и согласовать черновик.\n4. После публикации перевести материал в статус «Готово».',links:[{title:'Документ со сценариями',url:'https://docs.google.com/document/d/demo-content-brief'}]},
  {id:'kb-2',title:'Регламент редактирования постов',type:'process',status:'В работе',updatedAt:Date.now()-1000*60*60*5,summary:'Что проверяем перед выпуском: тон, CTA, юридические формулировки.',content:'### Как редактировать\n\n- Проверить заголовок и ритм текста.\n- Убедиться, что CTA читается естественно.',links:[{title:'Таблица правок',url:'https://docs.google.com/spreadsheets/d/demo-editorial-log'}]},
  {id:'kb-3',title:'Чек-лист завершения проекта',type:'checklist',status:'Черновик',updatedAt:Date.now()-1000*60*60*24,summary:'Архивация, передача ссылок, финальная заметка.',content:'### Как завершать\n\n- Обновить итоговый статус.\n- Приложить все ссылки без загрузки файлов.',links:[{title:'Итоговая заметка',url:'https://notion.so/demo-project-close'}]},
];

function KbDocModal({doc,onClose,onSave}){
  const[title,setTitle]=useState(doc?.title||'');const[type,setType]=useState(doc?.type||'guide');const[status,setStatus]=useState(doc?.status||'Черновик');const[summary,setSummary]=useState(doc?.summary||'');const[content,setContent]=useState(doc?.content||'');const[links,setLinks]=useState(doc?.links||[{title:'',url:''}]);
  const updLink=(idx,key,value)=>setLinks(prev=>prev.map((l,i)=>i===idx?{...l,[key]:value}:l));
  const save=()=>{if(!title.trim())return;onSave({...(doc||{}),id:doc?.id||('kb-'+Date.now()),title:title.trim(),type,status,summary:summary.trim(),content:content.trim(),links:links.filter(x=>x.title.trim()&&x.url.trim()),updatedAt:Date.now()});};
  return(
    <div className="overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="task-form kb-modal">
        <div className="task-form-title">{doc?'Редактировать материал':'Новый материал'}</div>
        <div className="tf-row"><div className="tf-field"><label>Название *</label><input value={title} onChange={e=>setTitle(e.target.value)} autoFocus/></div></div>
        <div className="tf-row">
          <div className="tf-field"><label>Тип</label><select value={type} onChange={e=>setType(e.target.value)}>{['guide','process','checklist','brief'].map(v=><option key={v} value={v}>{v}</option>)}</select></div>
          <div className="tf-field"><label>Статус</label><select value={status} onChange={e=>setStatus(e.target.value)}>{['Черновик','В работе','Готово'].map(v=><option key={v} value={v}>{v}</option>)}</select></div>
        </div>
        <div className="tf-row"><div className="tf-field"><label>Краткое описание</label><textarea value={summary} onChange={e=>setSummary(e.target.value)}/></div></div>
        <div className="tf-row"><div className="tf-field"><label>Содержимое</label><textarea value={content} onChange={e=>setContent(e.target.value)} style={{minHeight:'160px'}}/></div></div>
        <div className="tf-field"><label>Ссылки</label>{links.map((link,idx)=><div key={idx} className="kb-link-row"><input value={link.title} onChange={e=>updLink(idx,'title',e.target.value)} placeholder="Название"/><input value={link.url} onChange={e=>updLink(idx,'url',e.target.value)} placeholder="https://..."/></div>)}<button className="btn-link-add" onClick={()=>setLinks(prev=>[...prev,{title:'',url:''}])}>+ Добавить ссылку</button></div>
        <div className="tf-actions"><button className="btn-cancel" onClick={onClose}>Отмена</button><button className="btn-ok" onClick={save} disabled={!title.trim()}>Сохранить</button></div>
      </div>
    </div>
  );
}

function KnowledgeBasePage({docs,setDocs,toast}){
  const[activeId,setActiveId]=useState(docs[0]?.id||null);const[filter,setFilter]=useState('all');const[query,setQuery]=useState('');const[editing,setEditing]=useState(null);
  useEffect(()=>{if(!docs.some(d=>d.id===activeId))setActiveId(docs[0]?.id||null);},[docs,activeId]);
  const filtered=docs.filter(doc=>(filter==='all'||doc.status===filter)&&(doc.title.toLowerCase().includes(query.toLowerCase())||doc.summary.toLowerCase().includes(query.toLowerCase())));
  const active=docs.find(d=>d.id===activeId)||filtered[0]||docs[0];
  const saveDoc=(item)=>{setDocs(prev=>{const exists=prev.some(x=>x.id===item.id);const next=exists?prev.map(x=>x.id===item.id?item:x):[item,...prev];return next.sort((a,b)=>b.updatedAt-a.updatedAt);});setEditing(null);setActiveId(item.id);toast('Материал сохранён');};
  const deleteDoc=(id)=>{setDocs(prev=>prev.filter(x=>x.id!==id));toast('Материал удалён');};
  return(
    <div className="kb-page">
      <div className="kb-sidebar">
        <div className="kb-sidebar-top">
          <div><div className="tasks-title">База знаний</div><div className="section-subtle" style={{marginTop:'4px'}}>Материалы, регламенты, чек-листы</div></div>
          <button className="btn-primary" onClick={()=>setEditing({})}>+ Материал</button>
        </div>
        <div className="kb-controls"><input className="kb-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Поиск по базе"/><select className="kb-filter" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Все статусы</option><option value="Черновик">Черновики</option><option value="В работе">В работе</option><option value="Готово">Готово</option></select></div>
        <div className="kb-list">
          {filtered.map(doc=>(
            <button key={doc.id} className={`kb-list-item${active?.id===doc.id?' active':''}`} onClick={()=>setActiveId(doc.id)}>
              <div className="kb-item-top"><span className="kb-type">{doc.type}</span><span className={`kb-status status-${doc.status.replace(/\s+/g,'-')}`}>{doc.status}</span></div>
              <div className="kb-item-title">{doc.title}</div>
              <div className="kb-item-summary">{doc.summary}</div>
              <div className="kb-item-time">Обновлено {relTime(doc.updatedAt)}</div>
            </button>
          ))}
          {filtered.length===0&&<div className="empty-col">Ничего не найдено</div>}
        </div>
      </div>
      <div className="kb-content">
        {active?<>
          <div className="kb-content-header">
            <div><div className="section-eyebrow">{active.type}</div><h1 className="kb-doc-title">{active.title}</h1><div className="section-subtle">Статус: {active.status} · обновлено {relTime(active.updatedAt)}</div></div>
            <div className="tasks-header-btns"><button className="btn-propose" onClick={()=>setEditing(active)}>✏️ Редактировать</button><button className="btn-cancel" onClick={()=>deleteDoc(active.id)}>Удалить</button></div>
          </div>
          <div className="kb-doc-summary">{active.summary}</div>
          <div className="kb-doc-body">{active.content}</div>
          <div className="kb-links-block">
            <div className="proposals-title" style={{fontSize:'14px',marginBottom:'10px'}}>Ссылки на документы</div>
            {active.links?.length?active.links.map((link,idx)=><a key={idx} className="kb-link-card" href={link.url} target="_blank" rel="noreferrer"><span>{link.title}</span><span>↗</span></a>):<div className="empty-col">Ссылок пока нет</div>}
          </div>
        </>:<div className="empty-col">Выберите материал</div>}
      </div>
      {editing&&<KbDocModal doc={editing.id?editing:null} onClose={()=>setEditing(null)} onSave={saveDoc}/>}
    </div>
  );
}

/* ── ADMIN PANEL ── */
function AdminPanel({onClose,notifications,toast}){
  const[tab,setTab]=useState('users');
  const[users,setUsers]=useState(loadUsers());
  const[editingUser,setEditingUser]=useState(null);
  // Add user form
  const[newLogin,setNewLogin]=useState('');const[newPwd,setNewPwd]=useState('');const[newName,setNewName]=useState('');const[newRole,setNewRole]=useState('manager');

  const saveUsersState=(u)=>{setUsers(u);saveUsers(u);};

  const handleAddUser=()=>{
    if(!newLogin.trim()||!newPwd.trim()||!newName.trim())return toast('⚠️ Заполните все поля');
    if(users[newLogin])return toast('⚠️ Логин уже занят');
    const updated={...users,[newLogin]:{password:newPwd,name:newName,role:newRole}};
    saveUsersState(updated);
    setNewLogin('');setNewPwd('');setNewName('');setNewRole('manager');
    toast(`✅ Пользователь «${newName}» добавлен`);
  };
  const handleDeleteUser=(login)=>{
    if(login==='admin')return toast('⚠️ Нельзя удалить главного администратора');
    const updated={...users};delete updated[login];
    saveUsersState(updated);
    toast('Пользователь удалён');
  };
  const handleSaveEdit=(login,patch)=>{
    const updated={...users,[login]:{...users[login],...patch}};
    saveUsersState(updated);setEditingUser(null);toast('Данные обновлены');
  };

  return(
    <div className="overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="task-form" style={{maxWidth:'860px',width:'min(860px,calc(100vw - 28px))',maxHeight:'92vh',overflowY:'auto'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'18px'}}>
          <div className="task-form-title" style={{margin:0}}>⚙️ Администрирование</div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="admin-tabs">
          {[{k:'users',l:'👥 Пользователи'},{k:'notifs',l:'🔔 Уведомления'}].map(t=>(
            <button key={t.k} className={`admin-tab${tab===t.k?' active':''}`} onClick={()=>setTab(t.k)}>{t.l}</button>
          ))}
        </div>

        {tab==='users'&&(
          <div>
            <div className="admin-section">
              <div className="admin-section-title">Пользователи системы</div>
              <table className="users-table">
                <thead><tr><th>Имя</th><th>Логин</th><th>Роль</th><th style={{textAlign:'right'}}>Действия</th></tr></thead>
                <tbody>
                  {Object.entries(users).map(([login,u])=>(
                    <React.Fragment key={login}>
                      <tr>
                        <td><strong>{u.name}</strong></td>
                        <td style={{color:'var(--muted)',fontFamily:'monospace'}}>{login}</td>
                        <td><span className={`user-role-badge ${u.role}`}>{u.role==='admin'?'Админ':'Менеджер'}</span></td>
                        <td>
                          <div className="user-actions-cell">
                            <button className="btn-icon" onClick={()=>setEditingUser(editingUser===login?null:login)} title="Редактировать">✏️</button>
                            <button className="btn-icon danger" onClick={()=>handleDeleteUser(login)} title="Удалить">🗑️</button>
                          </div>
                        </td>
                      </tr>
                      {editingUser===login&&(
                        <tr>
                          <td colSpan="4" style={{padding:'4px 0 10px'}}>
                            <EditUserRow login={login} user={u} onSave={handleSaveEdit} onCancel={()=>setEditingUser(null)}/>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
              <div className="add-user-grid" style={{marginTop:'18px',paddingTop:'16px',borderTop:'1px solid var(--line)'}}>
                <div className="gen-field" style={{marginBottom:0}}><label style={{fontSize:'11px',fontWeight:'700',textTransform:'uppercase',letterSpacing:'.05em',color:'var(--muted)',display:'block',marginBottom:'5px'}}>Имя</label><input style={{width:'100%',padding:'9px 11px',border:'1px solid var(--line)',borderRadius:'10px',fontFamily:'inherit',fontSize:'14px',outline:'none'}} value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Иван"/></div>
                <div className="gen-field" style={{marginBottom:0}}><label style={{fontSize:'11px',fontWeight:'700',textTransform:'uppercase',letterSpacing:'.05em',color:'var(--muted)',display:'block',marginBottom:'5px'}}>Логин</label><input style={{width:'100%',padding:'9px 11px',border:'1px solid var(--line)',borderRadius:'10px',fontFamily:'inherit',fontSize:'14px',outline:'none'}} value={newLogin} onChange={e=>setNewLogin(e.target.value)} placeholder="ivan"/></div>
                <div className="gen-field" style={{marginBottom:0}}><label style={{fontSize:'11px',fontWeight:'700',textTransform:'uppercase',letterSpacing:'.05em',color:'var(--muted)',display:'block',marginBottom:'5px'}}>Пароль</label><input style={{width:'100%',padding:'9px 11px',border:'1px solid var(--line)',borderRadius:'10px',fontFamily:'inherit',fontSize:'14px',outline:'none'}} value={newPwd} onChange={e=>setNewPwd(e.target.value)} placeholder="пароль" type="password"/></div>
                <div className="gen-field" style={{marginBottom:0}}><label style={{fontSize:'11px',fontWeight:'700',textTransform:'uppercase',letterSpacing:'.05em',color:'var(--muted)',display:'block',marginBottom:'5px'}}>Роль</label><select style={{width:'100%',padding:'9px 11px',border:'1px solid var(--line)',borderRadius:'10px',fontFamily:'inherit',fontSize:'14px',outline:'none',background:'#fff'}} value={newRole} onChange={e=>setNewRole(e.target.value)}><option value="manager">Менеджер</option><option value="admin">Админ</option></select></div>
                <div style={{gridColumn:'1/-1'}}><button className="btn-primary" onClick={handleAddUser} style={{width:'100%',justifyContent:'center',marginTop:'4px'}}>+ Добавить пользователя</button></div>
              </div>
            </div>
          </div>
        )}

        {tab==='notifs'&&(
          <div>
            <div className="admin-section">
              <div className="admin-section-title">
                <span>Журнал уведомлений</span>
                <span style={{fontSize:'12px',color:'var(--muted)',fontFamily:'Golos Text',fontWeight:'400'}}>{notifications.length} событий</span>
              </div>
              <div className="notif-log">
                {notifications.length===0&&<div className="empty-col">Нет уведомлений</div>}
                {notifications.map((n,i)=>(
                  <div key={i} className={`notif-log-item${n.read?'':' unread'}`}>
                    <div className="notif-log-icon">{n.icon||'ℹ️'}</div>
                    <div className="notif-log-body">
                      <div className="notif-log-msg">{n.msg}</div>
                      <div className="notif-log-time">{relTime(n.ts)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function EditUserRow({login,user,onSave,onCancel}){
  const[name,setName]=useState(user.name);const[pwd,setPwd]=useState('');const[role,setRole]=useState(user.role);
  return(
    <div className="edit-row-form">
      <div><label style={{fontSize:'11px',color:'var(--muted)',fontWeight:'700',display:'block',marginBottom:'4px'}}>Имя</label><input style={{width:'100%',padding:'8px 10px',border:'1px solid var(--line)',borderRadius:'9px',fontFamily:'inherit',fontSize:'13px',outline:'none'}} value={name} onChange={e=>setName(e.target.value)}/></div>
      <div><label style={{fontSize:'11px',color:'var(--muted)',fontWeight:'700',display:'block',marginBottom:'4px'}}>Новый пароль</label><input style={{width:'100%',padding:'8px 10px',border:'1px solid var(--line)',borderRadius:'9px',fontFamily:'inherit',fontSize:'13px',outline:'none'}} type="password" value={pwd} onChange={e=>setPwd(e.target.value)} placeholder="оставьте пустым"/></div>
      <div><label style={{fontSize:'11px',color:'var(--muted)',fontWeight:'700',display:'block',marginBottom:'4px'}}>Роль</label><select style={{width:'100%',padding:'8px 10px',border:'1px solid var(--line)',borderRadius:'9px',fontFamily:'inherit',fontSize:'13px',outline:'none',background:'#fff'}} value={role} onChange={e=>setRole(e.target.value)}><option value="manager">Менеджер</option><option value="admin">Админ</option></select></div>
      <div style={{display:'flex',gap:'8px',alignItems:'flex-end',gridColumn:'1/-1'}}>
        <button className="btn-ok" style={{fontSize:'13px',padding:'8px 16px'}} onClick={()=>onSave(login,{name,role,...(pwd?{password:pwd}:{})})}>Сохранить</button>
        <button className="btn-cancel" style={{fontSize:'13px',padding:'8px 14px'}} onClick={onCancel}>Отмена</button>
      </div>
    </div>
  );
}

/* ════════════════ APP ════════════════ */
function App(){
  const saved=loadState();
  const[user,setUser]=useState(saved?.user||null);
  const[page,setPage]=useState(saved?.page||'feed');
  const[projects,setProjects]=useState(saved?.projects||[{id:'proj-1',name:'Контент-план апрель 2026',data:deepClone(BASE_PLAN),createdAt:Date.now()-3600000}]);
  const[knowledgeDocs,setKnowledgeDocs]=useState(saved?.knowledgeDocs||DEFAULT_KB_DOCS);
  const[activeId,setActiveId]=useState(saved?.activeId||'proj-1');
  const[toastMsg,setToastMsg]=useState('');
  const[showNewModal,setShowNewModal]=useState(false);
  const[showAdmin,setShowAdmin]=useState(false);
  const[notifications,setNotifications]=useState(saved?.notifications||[]);
  const toastRef=useRef();

  useEffect(()=>{if(user)saveState({user,page,projects,knowledgeDocs,activeId,notifications});},[user,page,projects,knowledgeDocs,activeId,notifications]);
  useEffect(()=>{const h=e=>setPage(e.detail);window.addEventListener('sp-nav',h);return()=>window.removeEventListener('sp-nav',h);},[]);

  const showToast=useCallback(msg=>{setToastMsg(msg);clearTimeout(toastRef.current);toastRef.current=setTimeout(()=>setToastMsg(''),2800);},[]);
  const addNotif=useCallback((n)=>{setNotifications(prev=>[{...n,ts:Date.now(),read:false},...prev].slice(0,50));},[]);
  const clearNotif=useCallback(()=>{setNotifications([]);},[]);

  const notifCtxValue={addNotif};

  const active=projects.find(p=>p.id===activeId)||projects[0];

  if(!user)return <LoginPage onLogin={u=>setUser(u)}/>;

  const handleCreate=()=>setShowNewModal(true);
  const handleCreateAI=(plan,name)=>{const id='proj-'+Date.now();setProjects(p=>[...p,{id,name:name||'AI-план',data:plan,createdAt:Date.now()}]);setActiveId(id);setPage('content-plan');addNotif({icon:'✨',msg:`Создан новый контент-план: «${name}»`});};
  const handleRename=(id,name)=>{setProjects(p=>p.map(x=>x.id===id?{...x,name}:x));showToast('Переименован');addNotif({icon:'✏️',msg:`Проект переименован в «${name}»`});};
  const handleDelete=id=>{if(projects.length===1){showToast('Нельзя удалить последний проект');return;}const rem=projects.filter(p=>p.id!==id);setProjects(rem);if(activeId===id)setActiveId(rem[0].id);showToast('Удалён');};
  const handleSelect=id=>{setActiveId(id);setPage('content-plan');};
  const handleUpdatePlan=(pid,data)=>{setProjects(p=>p.map(x=>x.id===pid?{...x,data}:x));addNotif({icon:'📅',msg:'Контент-план обновлён'});};

  const renderPage=()=>{
    if(page==='feed')return <FeedPage user={user} onOpen={id=>setPage(id)}/>;
    if(page==='tasks')return <TasksPage user={user} toast={showToast}/>;
    if(page==='knowledge')return <KnowledgeBasePage docs={knowledgeDocs} setDocs={setKnowledgeDocs} toast={showToast}/>;
    return <PlanPage project={active} user={user} onUpdate={handleUpdatePlan} toast={showToast}/>;
  };

  return(
    <NotifContext.Provider value={notifCtxValue}>
      <Header user={user} projects={projects} activeId={activeId} onSelect={handleSelect} onCreate={handleCreate} onRename={handleRename} onDelete={handleDelete} onLogout={()=>{setUser(null);saveState(null);setPage('feed');}} notifications={notifications} onClearNotif={clearNotif} onAdminPanel={()=>setShowAdmin(true)}/>
      {renderPage()}
      {showNewModal&&<NewProjectModal onClose={()=>setShowNewModal(false)} onDone={handleCreateAI} toast={showToast}/>}
      {showAdmin&&<AdminPanel onClose={()=>setShowAdmin(false)} notifications={notifications} toast={showToast}/>}
      <Toast msg={toastMsg}/>
    </NotifContext.Provider>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
