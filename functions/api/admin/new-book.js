function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}})}
function authorized(request,env){const supplied=request.headers.get("Authorization")||"";const actual=supplied.startsWith("Bearer ")?supplied.slice(7):"";return !!env.EDITOR_PASSWORD&&actual===env.EDITOR_PASSWORD}
const key="draft:next-book:newspaper";
const defaults={masthead:"A GAZETA",edition:"EDIÇÃO ESPECIAL · SELO CAVALCANTI",headline:"UMA NOVA HISTÓRIA ESTÁ A CAMINHO",deck:"Uma nova publicação começa a tomar forma. Os primeiros registros serão apresentados nesta edição.",articleTitle:"OS PRIMEIROS REGISTROS",articleText:"Esta página será construída à medida que o próximo livro ganhar forma. Os retratos abaixo serão enviados diretamente pelo editor da Selo Cavalcanti e apresentados como fotografias impressas em um jornal antigo.",quote:"Toda história começa com algo que merece ser lembrado.",portraitTitle:"PERSONAGENS EM DESTAQUE",footer:"PRÉVIA EDITORIAL · CONTEÚDO EM DESENVOLVIMENTO",portraits:Array.from({length:6},()=>({name:"",caption:"",imageUrl:""}))};
function clean(value,max){return String(value??"").trim().slice(0,max)}
function normalize(input={}){
 const source=Array.isArray(input.portraits)?input.portraits:[];
 const portraits=Array.from({length:6},(_,i)=>{
  const p=source[i]||{};
  const url=String(p.imageUrl||"");
  return {name:clean(p.name,80),caption:clean(p.caption,150),imageUrl:/^\/api\/comic-image\/[0-9a-f-]{36}$/i.test(url)?url:""};
 });
 return {
  masthead:clean(input.masthead,70)||defaults.masthead,
  edition:clean(input.edition,100)||defaults.edition,
  headline:clean(input.headline,180)||defaults.headline,
  deck:clean(input.deck,360)||defaults.deck,
  articleTitle:clean(input.articleTitle,110)||defaults.articleTitle,
  articleText:clean(input.articleText,1800)||defaults.articleText,
  quote:clean(input.quote,240)||defaults.quote,
  portraitTitle:clean(input.portraitTitle,100)||defaults.portraitTitle,
  footer:clean(input.footer,180)||defaults.footer,
  portraits
 };
}
async function getProject(env){
 let saved=null;
 try{const raw=await env.COMICS_IMAGES.get(key);if(raw)saved=JSON.parse(raw)}catch{}
 return normalize(saved||defaults);
}
export async function onRequestGet({request,env}){
 if(!authorized(request,env))return json({error:"Acesso restrito ao editor."},401);
 return json({project:await getProject(env)});
}
export async function onRequestPut({request,env}){
 if(!authorized(request,env))return json({error:"Senha incorreta ou acesso não configurado."},401);
 let body={};try{body=await request.json()}catch{return json({error:"Conteúdo inválido."},400)}
 const project=normalize(body);
 await env.COMICS_IMAGES.put(key,JSON.stringify(project));
 return json({ok:true,project});
}