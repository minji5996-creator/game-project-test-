const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TOKEN=/^[0-9a-f]{64}$/;
export function validateRequest(body){
 if(!body||typeof body!=='object')throw Error('요청 형식이 올바르지 않습니다.');
 if(body.action==='leaderboard')return {rpc:'lumia_leaderboard',params:{}};
 if(!UUID.test(body.runId)||!TOKEN.test(body.token))throw Error('모험 등록 정보가 올바르지 않습니다.');
 if(body.action==='register'){
  const name=String(body.name??'').normalize('NFC').trim();
  if(!/^[\p{L}\p{N} _-]{2,12}$/u.test(name))throw Error('이름은 한글·영문·숫자 등 2~12자로 입력해 주세요.');
  if(!['fire','water','earth'].includes(body.element))throw Error('원소를 선택해 주세요.');
  return {rpc:'lumia_register_run',params:{p_run_id:body.runId,p_token:body.token,p_name:name,p_element:body.element}};
 }
 if(body.action==='submit'){
  const s=body.report;
  if(!s||s.stage!==6||!Array.isArray(s.defeated)||s.defeated.length!==4||!['moss','tide','ember','astral'].every(id=>s.defeated.includes(id)))throw Error('이야기를 완료한 뒤 점수를 등록할 수 있어요.');
  if(!Number.isInteger(s.turns)||s.turns<1||s.turns>10000||!Number.isInteger(s.rescues)||s.rescues<0||s.rescues>1000||!Number.isInteger(s.herbs)||s.herbs<0||s.herbs>3||typeof s.sideDone!=='boolean')throw Error('모험 기록을 확인해 주세요.');
  return {rpc:'lumia_submit_score',params:{p_run_id:body.runId,p_token:body.token,p_report:{stage:6,defeated:s.defeated,turns:s.turns,rescues:s.rescues,herbs:s.herbs,sideDone:s.sideDone}}};
 }
 throw Error('지원하지 않는 요청입니다.');
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'POST 요청만 사용할 수 있습니다.'});}
 if(!req.headers['content-type']?.startsWith('application/json'))return res.status(415).json({error:'JSON 형식으로 요청해 주세요.'});
 let body;
 try{body=typeof req.body==='string'?JSON.parse(req.body):req.body;if(JSON.stringify(body).length>4096)return res.status(413).json({error:'요청이 너무 큽니다.'});}catch{return res.status(400).json({error:'요청을 읽을 수 없습니다.'});}
 let input;try{input=validateRequest(body);}catch(e){return res.status(400).json({error:e.message});}
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)return res.status(503).json({error:'온라인 기록실 연결을 준비하고 있어요. 잠시 후 다시 시도해 주세요.'});
 try{
  const response=await fetch(`${url}/rest/v1/rpc/${input.rpc}`,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(input.params),signal:AbortSignal.timeout(10000)});
  const data=await response.json();
  if(!response.ok){const conflict=data.message==='RUN_TOKEN_INVALID';return res.status(conflict?403:400).json({error:conflict?'이 모험의 등록 정보가 일치하지 않습니다.':'기록을 저장하지 못했어요. 등록 정보를 확인하고 다시 시도해 주세요.'});}
  return res.status(200).json(data);
 }catch{return res.status(503).json({error:'기록실 연결이 지연되고 있어요. 잠시 후 다시 시도해 주세요.'});}
}
