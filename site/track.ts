// Tiny visit counter for the static landing and technique pages (same logic as src/cloud/track.ts).
// No cookies and no IP: a random id in localStorage, the page, where the visit came from,
// language, time zone and phone-or-computer. The owner's own devices opt out from /stats/.

export function trackScript(sbUrl: string, anonKey: string): string {
  if (!sbUrl || !anonKey) return '';
  const js = `(function(){try{
var s=localStorage;if(s.getItem('hap.notrack'))return;
var v=s.getItem('hap.vid');if(!v){v=Math.random().toString(36).slice(2,10)+Date.now().toString(36);s.setItem('hap.vid',v)}
var ss=sessionStorage,r=ss.getItem('hap.ref');
if(r===null){var q=new URLSearchParams(location.search);r=q.get('ref')||q.get('utm_source')||'';
if(!r&&document.referrer){try{var h=new URL(document.referrer).hostname;if(h!==location.hostname)r=h.replace(/^www\\./,'')}catch(e){}}
ss.setItem('hap.ref',r)}
var K=${JSON.stringify(anonKey)};
fetch(${JSON.stringify(sbUrl.replace(/\/$/, '') + '/rest/v1/rpc/track')},{method:'POST',keepalive:true,
headers:{'Content-Type':'application/json',apikey:K,Authorization:'Bearer '+K},
body:JSON.stringify({v:v,k:'view',p:location.pathname,r:r,l:document.documentElement.lang||navigator.language,
z:Intl.DateTimeFormat().resolvedOptions().timeZone,d:matchMedia('(pointer:coarse)').matches?'m':'d'})}).catch(function(){})
}catch(e){}})();`;
  return `<script>${js}</script>`;
}

/** Cloudflare Web Analytics beacon (the token is public by design). */
export function cfBeacon(token: string): string {
  return token ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token })}'></script>` : '';
}

export function withTrack(html: string, script: string): string {
  return script ? html.replace('</body>', `${script}</body>`) : html;
}
