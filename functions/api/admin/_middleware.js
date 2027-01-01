const WINDOW_SECONDS=900;
const MAX_FAILURES=10;
// A conta Google da autoria entra no editor sem senha. A área de assinaturas continua exigindo a senha.
const SUPABASE_URL="https://ezehejcnkhrwaraknkpe.supabase.co";
const SUPABASE_KEY="sb_publishable_NwLzgG1KJcAatmghPI25cA_PgsIVXX3";
const AUTORIA="og.cavalcanti@gmail.com";
const SO_COM_SENHA=["/api/admin/plans","/api/admin/creator-codes"];
async function contaDaAutoria(token){
  const r=await fetch(SUPABASE_URL+"/auth/v1/user",{headers:{apikey:SUPABASE_KEY,Authorization:"Bearer "+token}}).catch(()=>null);
  if(!r||!r.ok)return false;
  const u=await r.json().catch(()=>null);
  const provedores=[].concat(u?.app_metadata?.providers||[],u?.app_metadata?.provider||[]);
  return String(u?.email||"").trim().toLowerCase()===AUTORIA&&!!u.email_confirmed_at&&provedores.includes("google");
}
async function comSessao(request,env){
  const path=new URL(request.url).pathname.replace(/\/+$/,"");
  if(SO_COM_SENHA.includes(path)||!env.EDITOR_PASSWORD)return null;
  const token=(request.headers.get("Authorization")||"").match(/^Bearer (eyJ[\w-]+\.[\w-]+\.[\w-]+)$/)?.[1];
  if(!token||!(await contaDaAutoria(token)))return null;
  const headers=new Headers(request.headers);
  headers.set("Authorization","Bearer "+env.EDITOR_PASSWORD); // fica só dentro do servidor
  return new Request(request,{headers});
}
function json(data,status,headers={}){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...headers}})}
async function keyForIp(ip){const bytes=new TextEncoder().encode(ip);const digest=await crypto.subtle.digest("SHA-256",bytes);return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("").slice(0,32)}
export async function onRequest({request,env,next}){
  if(!env.COMICS_IMAGES)return next();
  const ip=request.headers.get("CF-Connecting-IP")||request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim()||"unknown";
  const key="security:admin-auth-fail:"+await keyForIp(ip);
  const count=Number(await env.COMICS_IMAGES.get(key)||0);
  if(count>=MAX_FAILURES)return json({error:"Muitas tentativas de acesso. Aguarde 15 minutos e tente novamente."},429,{"Retry-After":String(WINDOW_SECONDS)});
  const sessao=await comSessao(request,env);
  const response=sessao?await next(sessao):await next();
  if(response.status===401){
    const latest=Number(await env.COMICS_IMAGES.get(key)||0);
    await env.COMICS_IMAGES.put(key,String(Math.min(MAX_FAILURES,latest+1)),{expirationTtl:WINDOW_SECONDS}).catch(()=>{});
  }
  return response;
}