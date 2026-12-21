import 'server-only';
export function sameOrigin(origin:string|null,url:string){
 if(!origin)return false;
 try{
  const expected=new URL(process.env.APP_URL||url).origin;
  return origin===expected;
 }catch{return false}
}
