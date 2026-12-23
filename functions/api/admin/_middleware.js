const WINDOW_SECONDS=900;
const MAX_FAILURES=10;
function json(data,status,headers={}){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...headers}})}
async function keyForIp(ip){const bytes=new TextEncoder().encode(ip);const digest=await crypto.subtle.digest("SHA-256",bytes);return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("").slice(0,32)}
export async function onRequest({request,env,next}){
  if(!env.COMICS_IMAGES)return next();
  const ip=request.headers.get("CF-Connecting-IP")||request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim()||"unknown";
  const key="security:admin-auth-fail:"+await keyForIp(ip);
  const count=Number(await env.COMICS_IMAGES.get(key)||0);
  if(count>=MAX_FAILURES)return json({error:"Muitas tentativas de acesso. Aguarde 15 minutos e tente novamente."},429,{"Retry-After":String(WINDOW_SECONDS)});
  const response=await next();
  if(response.status===401){
    const latest=Number(await env.COMICS_IMAGES.get(key)||0);
    await env.COMICS_IMAGES.put(key,String(Math.min(MAX_FAILURES,latest+1)),{expirationTtl:WINDOW_SECONDS}).catch(()=>{});
  }
  return response;
}