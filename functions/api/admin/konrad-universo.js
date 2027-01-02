// Textos do universo de Konrad Weiss: ficam só no armazenamento privado e saem apenas com a senha do editor.
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow"}})}
function authorized(request,env){
  const supplied=request.headers.get("Authorization")||"";
  const actual=supplied.startsWith("Bearer ")?supplied.slice(7):"";
  return !!env.EDITOR_PASSWORD&&actual===env.EDITOR_PASSWORD;
}
const AUDIO="draft:konrad-weiss:universe-audio-";
function numeroDaFita(request){const v=new URL(request.url).searchParams.get("fita");return v!==null&&/^[0-9]$/.test(v)?v:null}
export async function onRequestGet({request,env}){
  if(!authorized(request,env))return json({error:"Acesso não autorizado."},401);
  if(!env.COMICS_IMAGES)return json({error:"Armazenamento indisponível."},503);
  const fita=numeroDaFita(request);
  if(fita!==null){
    const audio=await env.COMICS_IMAGES.get(AUDIO+fita,"arrayBuffer");
    if(!audio)return json({error:"Sem gravação."},404);
    return new Response(audio,{headers:{"Content-Type":"application/octet-stream","Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow"}});
  }
  const universe=await env.COMICS_IMAGES.get("draft:konrad-weiss:universe","json").catch(()=>null);
  if(!universe)return json({error:"O universo ainda não foi cadastrado."},404);
  const lista=await env.COMICS_IMAGES.list({prefix:AUDIO}).catch(()=>({keys:[]}));
  universe.cameras=await env.COMICS_IMAGES.get("draft:konrad-weiss:cameras","json").catch(()=>null);
  return json({universe,gravacoes:lista.keys.map(k=>k.name.slice(AUDIO.length))});
}
export async function onRequestPut({request,env}){
  if(!authorized(request,env))return json({error:"Acesso não autorizado."},401);
  if(!env.COMICS_IMAGES)return json({error:"Armazenamento indisponível."},503);
  const fita=numeroDaFita(request);
  if(fita===null)return json({error:"Fita inválida."},400);
  if(!/^(audio\/|video\/(mp4|quicktime|webm))/.test(request.headers.get("Content-Type")||""))return json({error:"Envie um arquivo de áudio."},415);
  const audio=await request.arrayBuffer();
  if(!audio.byteLength||audio.byteLength>8*1024*1024)return json({error:"O áudio precisa ter até 8 MB."},413);
  await env.COMICS_IMAGES.put(AUDIO+fita,audio);
  return json({ok:true});
}
export async function onRequestDelete({request,env}){
  if(!authorized(request,env))return json({error:"Acesso não autorizado."},401);
  if(!env.COMICS_IMAGES)return json({error:"Armazenamento indisponível."},503);
  const fita=numeroDaFita(request);
  if(fita===null)return json({error:"Fita inválida."},400);
  await env.COMICS_IMAGES.delete(AUDIO+fita);
  return json({ok:true});
}
