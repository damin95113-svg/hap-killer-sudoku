// The owner's traffic page at /stats/: visitors, where they came from, games played, members.
// Data comes from the stats_dashboard() function in supabase/migrations/0004_analytics.sql,
// which only answers to the password set on the first visit here. Korean only: it is for the owner.

export function statsPage(sbUrl: string, anonKey: string): string {
  const cfg = JSON.stringify({ url: sbUrl.replace(/\/$/, ''), key: anonKey });
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="color-scheme" content="light dark">
<title>HAP 통계</title>
<link rel="icon" href="../favicon.svg">
<style>
:root{--bg:#f7f5f1;--card:#ffffff;--ink:#2a2d35;--muted:#6b7080;--line:#e6e3dc;--bar:#4563c4;--bar-soft:#dfe5f6;--good:#2f7d4f;--live:#2f9d5a}
@media (prefers-color-scheme:dark){:root{--bg:#15171c;--card:#1d2027;--ink:#dfe2e8;--muted:#9aa0ae;--line:#2c3039;--bar:#6f88e0;--bar-soft:#2a3250;--good:#7cc79a;--live:#4cc27a}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI','Apple SD Gothic Neo','Noto Sans KR',sans-serif}
main{max-width:1040px;margin:0 auto;padding:24px 18px 60px}
header{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px}
h1{font-size:22px;margin:0;font-weight:700}
.live{display:inline-flex;align-items:center;gap:7px;padding:4px 11px;border-radius:99px;background:var(--card);border:1px solid var(--line);font-size:14px}
.live i{width:8px;height:8px;border-radius:50%;background:var(--live)}
.sp{flex:1}
.muted{color:var(--muted);font-size:13px}
button,.seg button{font:inherit;color:inherit;background:var(--card);border:1px solid var(--line);border-radius:9px;padding:6px 12px;cursor:pointer}
button.primary{background:var(--bar);color:#fff;border-color:var(--bar)}
.seg{display:inline-flex;border:1px solid var(--line);border-radius:9px;overflow:hidden}
.seg button{border:0;border-radius:0;padding:5px 12px}
.seg button.on{background:var(--bar-soft);color:var(--ink);font-weight:600}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}
.tile{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:13px 15px}
.tile .k{font-size:13px;color:var(--muted)}
.tile .v{font-size:28px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.25}
.tile .s{font-size:12.5px;color:var(--muted)}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:15px 16px;margin-bottom:14px}
.card h2{font-size:15px;margin:0 0 10px;font-weight:650;display:flex;align-items:center;gap:10px}
.chart{position:relative;height:200px;display:flex;align-items:flex-end;gap:2px;padding-top:8px;border-bottom:1px solid var(--line)}
.col{flex:1;height:100%;display:flex;align-items:flex-end;cursor:default}
.col b{display:block;width:100%;background:var(--bar);border-radius:4px 4px 0 0;min-height:1px}
.col:hover b,.col.on b{filter:brightness(1.18)}
.axis{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-top:5px}
.ymax{position:absolute;left:0;top:0;font-size:12px;color:var(--muted)}
.tip{position:fixed;pointer-events:none;background:var(--ink);color:var(--bg);border-radius:9px;padding:8px 11px;font-size:13px;line-height:1.55;display:none;z-index:5;white-space:nowrap}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}
.grid .card{margin:0}
.row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;align-items:center;padding:4px 0;font-size:14px}
.row .name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.row .n{font-variant-numeric:tabular-nums;color:var(--muted)}
.row .track{grid-column:1 / -1;height:5px;border-radius:3px;background:var(--bar-soft)}
.row .track i{display:block;height:100%;border-radius:3px;background:var(--bar)}
.empty{color:var(--muted);font-size:14px;padding:6px 0}
table{border-collapse:collapse;width:100%;font-size:13.5px;font-variant-numeric:tabular-nums}
th,td{text-align:right;padding:4px 8px;border-bottom:1px solid var(--line)}
th:first-child,td:first-child{text-align:left}
details summary{cursor:pointer;color:var(--muted);font-size:13.5px;margin-top:10px}
.login{max-width:380px;margin:12vh auto 0;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:22px}
.login h1{margin-bottom:6px}
.login input[type=password]{width:100%;font:inherit;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);margin:12px 0}
.login button{width:100%;padding:10px}
.err{color:#c0392b;font-size:14px;min-height:20px;margin-top:8px}
@media (max-width:600px){header .muted{order:9;width:100%}header button{padding:5px 10px;font-size:14px}h1{font-size:20px}}
label.chk{display:flex;gap:8px;align-items:center;font-size:13.5px;color:var(--muted)}
</style>
</head>
<body>
<main id="app"></main>
<div class="tip" id="tip"></div>
<script>
(function(){
var C=${cfg};
var app=document.getElementById('app'),tip=document.getElementById('tip');
var KEY='hap.statsKey',days=30,timer=null,data=null;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function num(n){return Number(n||0).toLocaleString('ko-KR')}
function rpc(fn,body){return fetch(C.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'Content-Type':'application/json',apikey:C.key,Authorization:'Bearer '+C.key},body:JSON.stringify(body)}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})}
function zone(){try{return Intl.DateTimeFormat().resolvedOptions().timeZone}catch(e){return 'Asia/Seoul'}}

if(!C.url||!C.key){app.innerHTML='<div class="login"><h1>HAP 통계</h1><p class="muted">이 사이트는 Supabase 설정 없이 빌드됐어요. Cloudflare 환경 변수에 VITE_SUPABASE_URL과 VITE_SUPABASE_ANON_KEY를 넣고 다시 배포하면 켜져요.</p></div>';return}

function loginView(first,msg){
  clearInterval(timer);
  app.innerHTML='<form class="login" id="f"><h1>HAP 통계</h1>'+
    '<p class="muted">'+(first?'처음 오셨네요. 이 페이지 전용 비밀번호를 정해 주세요 (8자 이상). 다음부터 이 비밀번호로 들어와요.':'통계 비밀번호를 입력하세요.')+'</p>'+
    '<input type="password" id="pw" autocomplete="'+(first?'new-password':'current-password')+'" minlength="8" required autofocus>'+
    '<label class="chk"><input type="checkbox" id="nt" checked> 이 기기의 내 방문은 통계에서 빼기</label>'+
    '<button class="primary" style="margin-top:14px">'+(first?'비밀번호 정하고 들어가기':'들어가기')+'</button><div class="err" id="err">'+(msg||'')+'</div></form>';
  document.getElementById('f').onsubmit=function(e){
    e.preventDefault();
    var pw=document.getElementById('pw').value,nt=document.getElementById('nt').checked;
    var go=function(){localStorage.setItem(KEY,pw);if(nt)localStorage.setItem('hap.notrack','1');else localStorage.removeItem('hap.notrack');load()};
    if(first)rpc('stats_claim',{key:pw}).then(function(ok){if(ok)go();else loginView(false,'이미 비밀번호가 있어요. 그 비밀번호로 들어와 주세요.')}).catch(function(){loginView(true,'연결에 실패했어요. 잠시 뒤 다시 해 주세요.')});
    else go();
  };
}

function load(){
  var k=localStorage.getItem(KEY);
  rpc('stats_dashboard',{key:k||'',zone:zone(),days:days}).then(function(d){
    if(d.status==='unclaimed')return loginView(true);
    if(d.status==='denied'){localStorage.removeItem(KEY);return loginView(false,k?'비밀번호가 맞지 않아요.':'')}
    data=d;render();
    clearInterval(timer);timer=setInterval(function(){if(!document.hidden)load()},60000);
  }).catch(function(e){
    if(!data)app.innerHTML='<div class="login"><h1>HAP 통계</h1><p class="muted">통계를 불러오지 못했어요. Supabase에서 0004_analytics.sql을 실행했는지 확인해 주세요.</p><div class="err">'+esc(e.message)+'</div><button onclick="location.reload()">다시 시도</button></div>';
  });
}

var LANG={ko:'한국어',en:'영어',ja:'일본어',de:'독일어',fr:'프랑스어',es:'스페인어',zh:'중국어'};
var DEV={m:'휴대폰·태블릿',d:'컴퓨터',n:'스토어 앱'};
var CITY={'Asia/Seoul':'한국','Asia/Tokyo':'일본','America/New_York':'미국 동부','America/Chicago':'미국 중부','America/Denver':'미국 산악','America/Los_Angeles':'미국 서부','Europe/Berlin':'독일','Europe/Paris':'프랑스','Europe/Madrid':'스페인','Europe/London':'영국','Asia/Shanghai':'중국','Asia/Taipei':'대만','Asia/Hong_Kong':'홍콩','Asia/Singapore':'싱가포르','Australia/Sydney':'호주','America/Toronto':'캐나다','America/Sao_Paulo':'브라질','America/Mexico_City':'멕시코'};
function refName(k){
  if(k==='(direct)')return '직접 방문 · 북마크';
  if(k==='share')return '게임 결과 공유 링크';
  if(k==='code')return '퍼즐 코드 공유';
  if(k.indexOf('guide-')===0)return '기법 페이지 → '+k.slice(6);
  return k;
}
function pageName(p){
  if(p==='/'||p==='/index.html')return '게임';
  if(p==='app')return '게임 (스토어 앱)';
  var m=p.match(/^\\/([a-z]{2})\\/(guide\\/)?([^/]*)\\/?$/);
  if(m){var l=LANG[m[1]]||m[1];if(!m[2])return l+' 소개 페이지';return m[3]?l+' 기법: '+m[3]:l+' 기법 목록'}
  return p;
}
function levelName(k){var t={D:'오늘의 퍼즐',L:'레벨',S:'무한 모드'}[k[0]]||k[0];var n=['','입문','쉬움','보통','어려움','하드코어'][+k[1]]||k[1];return t+' · '+n}
function zoneName(z){return CITY[z]||(z.split('/').pop()||z).replace(/_/g,' ')}

function list(title,items,name,extra){
  var max=1;items.forEach(function(x){if(x.n>max)max=x.n});
  var body=items.length?items.map(function(x){return '<div class="row"><span class="name" title="'+esc(x.k)+'">'+esc(name(x.k))+'</span><span class="n">'+num(x.n)+(extra?extra(x):'')+'</span><span class="track"><i style="width:'+(x.n/max*100).toFixed(1)+'%"></i></span></div>'}).join(''):'<div class="empty">아직 기록이 없어요</div>';
  return '<section class="card"><h2>'+title+'</h2>'+body+'</section>';
}
function tile(k,v,s){return '<div class="tile"><div class="k">'+k+'</div><div class="v">'+v+'</div><div class="s">'+(s||'&nbsp;')+'</div></div>'}
function md(d){var p=d.split('-');return (+p[1])+'/'+(+p[2])}

function render(){
  var d=data,v=d.visitors,diff=v.today-v.yesterday;
  var daily=d.daily||[],max=1;daily.forEach(function(x){if(x.visitors>max)max=x.visitors});
  var t=new Date();
  var h='<header><h1>HAP 통계</h1><span class="live"><i></i>지금 접속 중 '+num(d.live)+'명</span><span class="sp"></span>'+
    '<span class="muted">'+t.toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})+' 기준 · 1분마다 새로고침</span>'+
    '<button id="rf">새로고침</button></header>';
  h+='<div class="tiles">'+
    tile('오늘 방문자',num(v.today),'어제 '+num(v.yesterday)+'명 · '+(diff>=0?'+':'')+num(diff))+
    tile('최근 7일 방문자',num(v.week),'페이지뷰 오늘 '+num(d.views_today))+
    tile('최근 '+days+'일 방문자',num(v.period),'전체 누적 '+num(v.all)+'명')+
    tile('오늘 게임',num(d.starts.today)+' <span class="muted" style="font-size:15px;font-weight:500">판</span>','완료 '+num(d.wins.today)+' · 7일 '+num(d.starts.week)+'판 시작')+
    tile('회원',num(d.members.all),'오늘 가입 '+num(d.members.today)+' · 랭킹 참가 '+num(d.ranked.players))+
  '</div>';
  h+='<section class="card"><h2>하루 방문자 <span class="sp"></span><span class="seg" id="seg">'+[7,30,90].map(function(n){return '<button data-d="'+n+'" class="'+(n===days?'on':'')+'">'+n+'일</button>'}).join('')+'</span></h2>'+
    '<div class="chart" id="chart"><span class="ymax">'+num(max)+'</span>'+daily.map(function(x,i){return '<div class="col" data-i="'+i+'"><b style="height:'+(x.visitors/max*100).toFixed(2)+'%"></b></div>'}).join('')+'</div>'+
    '<div class="axis"><span>'+(daily[0]?md(daily[0].day):'')+'</span><span>'+(daily.length?md(daily[Math.floor(daily.length/2)].day):'')+'</span><span>오늘</span></div>'+
    '<details><summary>표로 보기</summary><table><tr><th>날짜</th><th>방문자</th><th>페이지뷰</th><th>게임 시작</th><th>완료</th><th>가입</th></tr>'+
    daily.slice().reverse().map(function(x){return '<tr><td>'+md(x.day)+'</td><td>'+num(x.visitors)+'</td><td>'+num(x.views)+'</td><td>'+num(x.starts)+'</td><td>'+num(x.wins)+'</td><td>'+num(x.signups)+'</td></tr>'}).join('')+'</table></details></section>';
  h+='<div class="grid">'+
    list('어디서 왔나 (최근 '+days+'일, 방문자)',d.refs,refName)+
    list('많이 본 페이지 (페이지뷰)',d.pages,pageName)+
    list('지역 (기기 시간대 기준)',d.zones,zoneName)+
    list('언어',d.langs,function(k){return LANG[k]||LANG[String(k).slice(0,2)]||k})+
    list('기기',d.devices,function(k){return DEV[k]||k})+
    list('어떤 퍼즐을 하나 (시작 · 완료)',(d.levels||[]).map(function(x){return {k:x.k,n:x.s,w:x.w}}),levelName,function(x){return ' · 완료 '+num(x.w)})+
  '</div>';
  h+='<p class="muted" style="margin-top:18px">방문자는 브라우저 하나를 한 명으로 세요. 쿠키나 IP는 쓰지 않아요. 지역은 기기 시간대로 짐작한 값이에요.</p><button id="lo">이 기기에서 나가기</button>';
  app.innerHTML=h;
  document.getElementById('rf').onclick=load;
  document.getElementById('lo').onclick=function(){localStorage.removeItem(KEY);data=null;loginView(false)};
  document.getElementById('seg').onclick=function(e){var n=+e.target.getAttribute('data-d');if(n&&n!==days){days=n;load()}};
  var ch=document.getElementById('chart');
  ch.onmousemove=function(e){
    var c=e.target.closest('.col');if(!c){tip.style.display='none';return}
    var x=daily[+c.getAttribute('data-i')];
    tip.innerHTML='<b>'+md(x.day)+'</b><br>방문자 '+num(x.visitors)+'명<br>페이지뷰 '+num(x.views)+'<br>게임 시작 '+num(x.starts)+' · 완료 '+num(x.wins)+'<br>가입 '+num(x.signups);
    tip.style.display='block';
    var w=tip.offsetWidth,lx=e.clientX+14;if(lx+w>innerWidth-8)lx=e.clientX-w-14;
    tip.style.left=lx+'px';tip.style.top=(e.clientY-tip.offsetHeight-12)+'px';
  };
  ch.onmouseleave=function(){tip.style.display='none'};
}

if(localStorage.getItem(KEY))load();else rpc('stats_dashboard',{key:'',zone:zone(),days:days}).then(function(d){loginView(d.status==='unclaimed')}).catch(function(){loginView(false)});
})();
</script>
</body>
</html>
`;
}
