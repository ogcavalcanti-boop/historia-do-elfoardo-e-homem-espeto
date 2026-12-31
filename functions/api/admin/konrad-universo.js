// Textos do universo de Konrad Weiss: ficam só no armazenamento privado e saem apenas com a senha do editor.
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow"}})}
function authorized(request,env){
  const supplied=request.headers.get("Authorization")||"";
  const actual=supplied.startsWith("Bearer ")?supplied.slice(7):"";
  return !!env.EDITOR_PASSWORD&&actual===env.EDITOR_PASSWORD;
}
export async function onRequestGet({request,env}){
  if(!authorized(request,env))return json({error:"Acesso não autorizado."},401);
  if(!env.COMICS_IMAGES)return json({error:"Armazenamento indisponível."},503);
  const universe=await env.COMICS_IMAGES.get("draft:konrad-weiss:universe","json").catch(()=>null);
  if(!universe)return json({error:"O universo ainda não foi cadastrado."},404);
  return json({universe});
}
