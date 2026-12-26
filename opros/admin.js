(function(){
'use strict';

const SUPABASE_URL='https://bbivukxiuyaqfhqlgugk.supabase.co';
const SUPABASE_KEY='sb_publishable_xghNrDUKahApgJhdkiHnJQ_VelE9lWr';
const OPROS_NOTIFY_URL='https://137.22.150.46.sslip.io/hooks/opros';
const OPROS_REPORT_URL='https://137.22.150.46.sslip.io/hooks/opros/report';
let sb=null, root=null, rows=[], loginName='', busy=false;

const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STATUS={new:'новый',in_work:'в работе',done:'готово',spam:'спам'};
function fmt(d){ try{ return new Date(d).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}); }catch(e){ return String(d||''); } }
function objLabel(r){ return (Array.isArray(r.view)&&Array.isArray(r.view[0])&&r.view[0][1]) || 'Объект не указан'; }

function showLogin(msg){
  root.innerHTML='<section class="adm-auth">'+
    '<div class="opros-kicker">JANPRO · ОПРОСНИК</div>'+
    '<h1 class="adm-h1">Ответы на опросник</h1>'+
    '<p>Доступ только для участников проекта. Войдите через GitHub.</p>'+
    '<button type="button" class="opros-btn opros-btn-main" id="admLogin">ВОЙТИ ЧЕРЕЗ GITHUB</button>'+
    (msg?'<p class="adm-err">'+esc(msg)+'</p>':'')+
    '</section>';
  const b=document.getElementById('admLogin');
  if(b) b.addEventListener('click',async()=>{
    try{
      const res=await sb.auth.signInWithOAuth({provider:'github',options:{redirectTo:location.origin+location.pathname}});
      if(res&&res.error) showLogin('Не удалось начать вход: '+res.error.message);
    }catch(e){ showLogin('Не удалось начать вход: '+(e&&e.message||e)); }
  });
}

function showDenied(login){
  root.innerHTML='<section class="adm-auth">'+
    '<div class="opros-kicker">JANPRO · ОПРОСНИК</div>'+
    '<h1 class="adm-h1">Нет доступа</h1>'+
    '<p>Вы вошли как <b>'+esc(login||'без логина')+'</b>, но этого логина нет в списке допущенных. Попросите администратора добавить его.</p>'+
    '<button type="button" class="opros-btn" id="admLogout">ВЫЙТИ</button>'+
    '</section>';
  const b=document.getElementById('admLogout');
  if(b) b.addEventListener('click',()=>sb.auth.signOut());
}

function render(){
  const total=rows.length;
  const fresh=rows.filter(r=>r.status==='new').length;
  let list='';
  rows.forEach(r=>{
    const c=r.contact||{};
    const id=String(r.id);
    const files=Array.isArray(r.files)?r.files:[];
    const fileHtml=files.length?'<div class="adm-files"><b>Файлы ('+files.length+'):</b> '+files.map((f,i)=>'<button type="button" class="adm-file" data-file="'+esc(id+':'+i)+'">'+esc(f.name||('файл '+(i+1)))+'</button>').join(' ')+'</div>':'';
    const pdfLink=r.response_id?' <a class="adm-pdf" href="'+esc(OPROS_REPORT_URL+'/'+encodeURIComponent(r.response_id))+'" target="_blank" rel="noopener noreferrer">открыть PDF</a>':'';
    const pdfHtml=(r.pdf_sent_at?'<span class="adm-pdf ok">PDF в MAX: отправлен '+esc(fmt(r.pdf_sent_at))+'</span>':(r.pdf_error?'<span class="adm-pdf err">PDF не отправлен: '+esc(String(r.pdf_error).slice(0,180))+'</span>':'<span class="adm-pdf">PDF ещё не отправлен</span>'))+pdfLink;
    const pdfBtn=(!r.pdf_sent_at)?'<button type="button" class="opros-btn opros-btn-small" data-send-pdf="'+esc(id)+'">ОТПРАВИТЬ PDF В MAX</button>':'';
    const v=Array.isArray(r.view)?r.view:[];
    const vhtml=v.length?'<details class="adm-view"><summary>Ответы по пунктам ('+v.length+')</summary><table><tbody>'+v.map(x=>'<tr><th>'+esc(Array.isArray(x)?x[0]:'')+'</th><td>'+esc(Array.isArray(x)?x[1]:'')+'</td></tr>').join('')+'</tbody></table></details>':'';
    list+='<details class="adm-item" data-id="'+esc(id)+'">'+
      '<summary class="adm-sum">'+
        '<span class="adm-no">№ '+String(r.id).padStart(4,'0')+'</span>'+
        '<span class="adm-who">'+esc(c.name||'Без имени')+'</span>'+
        '<span class="adm-what">'+esc(objLabel(r))+'</span>'+
        '<span class="adm-dt">'+esc(fmt(r.created_at))+'</span>'+
        '<span class="adm-status st-'+esc(r.status||'new')+'">'+esc(STATUS[r.status]||r.status||'новый')+'</span>'+
      '</summary>'+
      '<div class="adm-body">'+
        '<div class="adm-contacts">'+
          '<span><b>Телефон:</b> '+esc(c.phone||'—')+'</span>'+
          '<span><b>Связь:</b> '+esc(c.how||'—')+'</span>'+
          ((c.email||c.nomail)?'<span><b>Почта:</b> '+esc(c.nomail?'— (нет почты)':(c.email||'—'))+'</span>':'')+
          (c.city?'<span><b>Город:</b> '+esc(c.city)+'</span>':'')+
          (c.comment?'<span><b>Комментарий:</b> '+esc(c.comment)+'</span>':'')+
        '</div>'+
        vhtml+
        '<div class="adm-pdfrow">'+pdfHtml+'</div>'+
        '<pre class="adm-summary">'+esc(r.summary||'')+'</pre>'+
        fileHtml+
        '<div class="adm-row-actions">'+
          '<label class="adm-statuslabel">Статус: <select data-status="'+esc(id)+'">'+
            ['new','in_work','done','spam'].map(s=>'<option value="'+s+'"'+(r.status===s?' selected':'')+'>'+STATUS[s]+'</option>').join('')+
          '</select></label>'+
          '<button type="button" class="opros-btn opros-btn-small" data-download-one="'+esc(id)+'">СКАЧАТЬ TXT</button>'+pdfBtn+
        '</div>'+
      '</div>'+
    '</details>';
  });
  root.innerHTML='<section class="adm-top">'+
    '<div>'+
      '<div class="opros-kicker">JANPRO · ОПРОСНИК</div>'+
      '<h1 class="adm-h1">Ответы на опросник</h1>'+
      '<p class="adm-sub">Вы вошли как <b>'+esc(loginName)+'</b> · всего заявок: '+total+(fresh?' · новых: '+fresh:'')+'</p>'+
    '</div>'+
    '<div class="adm-top-actions">'+
      '<button type="button" class="opros-btn opros-btn-small" data-refresh>ОБНОВИТЬ</button>'+
      '<button type="button" class="opros-btn opros-btn-small" data-download-all>СКАЧАТЬ ВСЁ JSON</button>'+
      '<button type="button" class="opros-btn opros-btn-small" data-logout>ВЫЙТИ</button>'+
    '</div>'+
    '</section>'+
    (total?list:'<p class="adm-empty">Ответов пока нет. Как только кто-то заполнит опросник — заявка появится здесь.</p>');
}

async function loadRows(){
  root.innerHTML='<div class="opros-loading">Загружаю ответы…</div>';
  const res=await sb.from('opros_responses').select('*').order('created_at',{ascending:false}).limit(300);
  if(res.error){ root.innerHTML='<p class="adm-err">Не удалось загрузить ответы: '+esc(res.error.message)+'</p>'; return; }
  rows=res.data||[]; render();
}

async function afterLogin(session){
  const user=session&&session.user;
  loginName=(user&&user.user_metadata&&(user.user_metadata.user_name||user.user_metadata.preferred_username))||(user&&user.email)||'';
  root.innerHTML='<div class="opros-loading">Проверяю доступ…</div>';
  const res=await sb.from('allowed_users').select('login');
  if(res.error){ showLogin('Не удалось проверить доступ: '+res.error.message); return; }
  const arr=res.data||[];
  if(!arr.some(x=>String(x.login).toLowerCase()===loginName.toLowerCase())){ showDenied(loginName); return; }
  await loadRows();
}

function download(name,text,type){
  const b=new Blob([text],{type:type||'text/plain;charset=utf-8'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}

function bind(){
  root.addEventListener('click',async e=>{
    const t=e.target;
    if(!(t instanceof Element))return;
    if(t.closest('[data-refresh]')){ loadRows(); return; }
    if(t.closest('[data-logout]')){ sb.auth.signOut(); return; }
    if(t.closest('[data-download-all]')){
      download('opros-answers-'+new Date().toISOString().slice(0,10)+'.json', JSON.stringify(rows,null,2), 'application/json;charset=utf-8');
      return;
    }
    const one=t.closest('[data-download-one]');
    if(one){
      const id=one.getAttribute('data-download-one'); const r=rows.find(x=>String(x.id)===id); if(!r)return;
      const c=r.contact||{};
      const txt='ЗАЯВКА № '+r.id+'\nДата: '+fmt(r.created_at)+'\nИмя: '+(c.name||'')+'\nТелефон: '+(c.phone||'')+'\nПочта: '+(c.email||'')+'\n\n'+(r.summary||'');
      download('opros-'+id+'.txt', txt);
      return;
    }
    const pdfb=t.closest('[data-send-pdf]');
    if(pdfb){
      const id=pdfb.getAttribute('data-send-pdf'); const r=rows.find(x=>String(x.id)===id); if(!r||!r.response_id)return;
      pdfb.disabled=true; const oldtxt=pdfb.textContent; pdfb.textContent='ОТПРАВЛЯЮ…';
      try{
        const res=await fetch(OPROS_NOTIFY_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({response_id:r.response_id})});
        const j=await res.json().catch(()=>null);
        if(!res.ok||!j||!j.ok) throw new Error((j&&(j.detail||j.error))||('HTTP '+res.status));
        await loadRows();
      }catch(err){ pdfb.disabled=false; pdfb.textContent=oldtxt; alert('Не удалось отправить PDF: '+((err&&err.message)||err)); }
      return;
    }
    const fb=t.closest('[data-file]');
    if(fb){
      const [id,i]=fb.getAttribute('data-file').split(':'); const r=rows.find(x=>String(x.id)===id); const f=r&&Array.isArray(r.files)?r.files[+i]:null;
      if(!f||!f.path)return;
      fb.disabled=true; const old=fb.textContent;
      try{
        const res=await sb.storage.from('opros-files').createSignedUrl(f.path,3600);
        if(res.error) throw res.error;
        window.open(res.data.signedUrl,'_blank','noopener');
      }catch(err){ fb.textContent='Ошибка'; setTimeout(()=>{fb.textContent=old;fb.disabled=false},1500); }
      return;
    }
  });
  root.addEventListener('change',async e=>{
    const sel=e.target.closest?e.target.closest('select[data-status]'):null;
    if(!sel)return;
    const id=sel.getAttribute('data-status'); const val=sel.value;
    const r=rows.find(x=>String(x.id)===id); if(!r)return;
    const old=r.status; r.status=val;
    const res=await sb.from('opros_responses').update({status:val,updated_at:new Date().toISOString()}).eq('id',+id);
    if(res.error){ r.status=old; showToast('Не удалось изменить статус: '+res.error.message); sel.value=old; }
    else { render(); }
  });
}

function showToast(msg){ alert(msg); }

async function boot(){
  root=document.getElementById('adminApp');
  if(!window.supabase){ root.innerHTML='<p class="adm-err">Не загрузилась библиотека Supabase.</p>'; return; }
  sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
  bind();
  root.innerHTML='<div class="opros-loading">Проверяю вход…</div>';
  try{
    const s=await sb.auth.getSession();
    if(s&&s.data&&s.data.session) await afterLogin(s.data.session);
    else showLogin('');
  }catch(e){ showLogin('Ошибка проверки входа: '+(e&&e.message||e)); }
  sb.auth.onAuthStateChange((event,session)=>{
    if(event==='SIGNED_IN'&&session) afterLogin(session);
    if(event==='SIGNED_OUT') showLogin('');
  });
}
window.__adminInit=boot;
})();
