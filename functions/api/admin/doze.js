function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}})}
function authorized(request,env){
  const supplied=request.headers.get("Authorization")||"";
  const actual=supplied.startsWith("Bearer ")?supplied.slice(7):"";
  return !!env.EDITOR_PASSWORD&&actual===env.EDITOR_PASSWORD;
}
function clean(value,max=6000){return String(value??"").trim().slice(0,max)}
const KEY="draft:doze-segundos:project";
// Os textos da história ficam só no armazenamento privado, nunca no código.
const INITIAL={status:"private-draft",title:"DOZE SEGUNDOS",genre:"Suspense psicológico · mistério",targetLength:"",premise:"",editorialNotes:"",chapters:[],updatedAt:null};
export async function onRequestGet({request,env}){
  if(!authorized(request,env))return json({error:"Acesso não autorizado."},401);
  if(!env.COMICS_IMAGES)return json({error:"Armazenamento indisponível."},503);
  const raw=await env.COMICS_IMAGES.get(KEY);
  if(!raw)return json({project:INITIAL});
  try{
    const project=JSON.parse(raw);
    return json({project:{...INITIAL,...project,chapters:Array.isArray(project.chapters)?project.chapters:[]}});
  }catch{
    return json({error:"Não foi possível ler o manuscrito salvo."},500);
  }
}
export async function onRequestPut({request,env}){
  if(!authorized(request,env))return json({error:"Acesso não autorizado."},401);
  if(!env.COMICS_IMAGES)return json({error:"Armazenamento indisponível."},503);
  let body;
  try{body=await request.json()}catch{return json({error:"Dados inválidos."},400)}
  if(!body||typeof body!=="object")return json({error:"Dados inválidos."},400);
  const chapters=Array.isArray(body.chapters)?body.chapters.slice(0,120).map((chapter,index)=>({
    id:clean(chapter?.id,80)||"chapter-"+(index+1),
    title:clean(chapter?.title,140)||"Capítulo "+(index+1),
    text:String(chapter?.text??"").slice(0,24000)
  })):[];
  const total=chapters.reduce((sum,chapter)=>sum+chapter.text.length,0);
  if(total>1800000)return json({error:"O manuscrito excede o limite seguro de armazenamento. Divida o conteúdo em mais capítulos."},413);
  const project={
    status:"private-draft",
    title:INITIAL.title,
    genre:INITIAL.genre,
    targetLength:INITIAL.targetLength,
    premise:clean(body.premise??INITIAL.premise,10000),
    editorialNotes:clean(body.editorialNotes??INITIAL.editorialNotes,12000),
    chapters,
    updatedAt:new Date().toISOString()
  };
  await env.COMICS_IMAGES.put(KEY,JSON.stringify(project));
  return json({ok:true,project});
}
