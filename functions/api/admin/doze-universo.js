// Universo de Doze Segundos: fica só no armazenamento privado e sai apenas para o editor.
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow"}})}
export async function onRequestGet({request,env}){
  const supplied=request.headers.get("Authorization")||"";
  if(!env.EDITOR_PASSWORD||supplied!=="Bearer "+env.EDITOR_PASSWORD)return json({error:"Acesso não autorizado."},401);
  if(!env.COMICS_IMAGES)return json({error:"Armazenamento indisponível."},503);
  const universe=await env.COMICS_IMAGES.get("draft:doze-segundos:universe","json").catch(()=>null);
  if(!universe)return json({error:"O universo ainda não foi cadastrado."},404);
  return json({universe});
}
