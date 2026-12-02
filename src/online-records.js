import {normalizeRecord} from './record-data.js';
import './online-records.css';
const $=id=>document.getElementById(id);
const NAME=/^[\p{L}\p{N} _-]{2,12}$/u;
export function validateName(value){const name=String(value??'').normalize('NFC').trim();if(!NAME.test(name))throw Error('이름을 2~12자로 입력해 주세요. 한글·영문·숫자·공백·_·-를 사용할 수 있어요.');return name;}

async function request(body){const response=await fetch('/api/academy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});const data=await response.json();if(!response.ok)throw Error(data.error||'기록을 불러오지 못했어요.');return data;}
export function createOnlineRecords({getState,save}){
 const offline=location.protocol==='file:';let pending=null,busy=false,rankingRequest=0;
 const note=document.createElement('p');note.className='online-enrollment-note';note.textContent=offline?'오프라인 모험 · 온라인 점수 등록은 웹사이트에서 이용할 수 있어요.':'입학할 이름을 입력해 주세요. 등록하면 이름·점수·원소가 순위표에 공개됩니다. 같은 이름도 사용할 수 있어요.';
 document.querySelector('.creation-enrollment').append(note);
 const input=$('wizardName');input.value=input.value==='작은 여행자'?'':input.value;input.placeholder='내 이름 또는 별명 (2~12자)';input.required=true;
 const open=document.createElement('button');open.id='viewRankings';open.className='rankings-link';open.textContent='✧ 마법사 순위표';document.querySelector('.creation-actions').append(open);
 document.querySelector('#endingStats').insertAdjacentHTML('afterend','<section class="ending-records" aria-label="온라인 점수 등록"><h2>별빛 명예의 전당</h2><p id="scoreDescription">완주 · 약초와 보조 의뢰 · 전투 효율 · 소요 시간으로 점수를 계산해요.</p><p id="scoreStatus" role="status" aria-live="polite"></p><button id="submitScore" class="gold-button">내 이름으로 점수 등록하기</button><button id="endingRankings">전체 순위 보기 ↗</button><ol id="endingLeaderboard" class="score-list"></ol></section>');
 const modal=document.createElement('section');modal.id='rankingModal';modal.className='rankings-modal';modal.hidden=true;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','마법사 순위표');modal.innerHTML='<div class="rankings-paper"><button id="closeRankings" class="close-button" aria-label="순위표 닫기">×</button><span class="eyebrow">LUMIA · HALL OF STARS</span><h2>별이 된 마법사들</h2><p>완주한 모험별 상위 20개 기록 · 동점은 먼저 등록한 순서</p><p id="rankingStatus" role="status"></p><ol id="rankingList" class="score-list"></ol><button id="refreshRankings">새로고침</button></div>';document.body.append(modal);
 function paintList(id,rows){const list=$(id);list.replaceChildren();for(const [i,row] of rows.entries()){const item=document.createElement('li'),name=document.createElement('span'),score=document.createElement('b');name.textContent=`${i+1}. ${row.name} · ${{fire:'불꽃',water:'물결',earth:'숲결'}[row.element]||'마법사'}`;score.textContent=`${Number(row.score).toLocaleString('ko-KR')}점`;item.append(name,score);list.append(item);}}
 async function leaderboard(){const current=++rankingRequest;$('rankingStatus').textContent='별빛 기록을 불러오는 중…';$('rankingList').replaceChildren();try{if(offline)throw Error('오프라인에서는 순위표를 볼 수 없어요.');const data=await request({action:'leaderboard'});if(current!==rankingRequest)return;paintList('rankingList',data);$('rankingStatus').textContent=data.length?'':'아직 등록된 기록이 없어요. 첫 번째 별이 되어 주세요.';}catch(e){if(current===rankingRequest)$('rankingStatus').textContent=e.message;}}
 let returnFocus=null;function showRankings(){returnFocus=document.activeElement;modal.hidden=false;$('closeRankings').focus();leaderboard();}function close(){modal.hidden=true;rankingRequest++;returnFocus?.focus();}
 open.onclick=showRankings;$('endingRankings').onclick=showRankings;$('closeRankings').onclick=close;$('refreshRankings').onclick=leaderboard;
 modal.addEventListener('click',e=>{if(e.target===modal)close();});document.addEventListener('keydown',e=>{if(modal.hidden)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}if(e.key==='Tab'){const items=[...modal.querySelectorAll('button')];const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}},true);
 async function enroll(name,element,resumeRecord){name=validateName(name);if(offline)return null;if(resumeRecord?.registered)return resumeRecord;
  if(!pending||pending.name!==name||pending.element!==element){const bytes=crypto.getRandomValues(new Uint8Array(32));pending={runId:crypto.randomUUID(),token:[...bytes].map(v=>v.toString(16).padStart(2,'0')).join(''),name,element};}
  const result=await request({action:'register',...pending});const record={runId:pending.runId,token:pending.token,name:result.name,registered:true,submitted:false,report:null};pending=null;return record;
 }
 function prepareEnding(){const state=getState(),record=state.record;$('submitScore').disabled=offline||!record?.registered||!!record?.submitted;$('submitScore').textContent=record?.submitted?'등록된 점수 확인하기':'내 이름으로 점수 등록하기';
  $('scoreStatus').textContent=offline?'오프라인 모험입니다.':!record?.registered?'이전 버전의 모험은 순위에 등록할 수 없어요. 새 모험에서 이름을 등록해 주세요.':record.submitted?'이 모험의 점수는 이미 등록되어 있어요.':'완주를 축하해요! 이름과 점수를 순위표에 남겨 보세요.';
  if(record?.registered){if(!record.report){record.report={stage:state.stage,defeated:[...state.defeated],herbs:state.collected.length,sideDone:state.sideDone,turns:state.stats?.turns||1,rescues:state.stats?.rescues||0};save();}if(record.submitted)showSaved();}
 }
 async function showSaved(){try{const rows=await request({action:'leaderboard'});paintList('endingLeaderboard',rows.slice(0,5));}catch{}}
 $('submitScore').onclick=async()=>{const state=getState(),record=state.record;if(busy||!record?.registered||state.stage!==6)return;busy=true;$('submitScore').disabled=true;$('scoreStatus').textContent='점수를 등록하는 중…';try{const result=await request({action:'submit',runId:record.runId,token:record.token,report:record.report});record.submitted=true;save();$('scoreStatus').textContent=`${record.name} · ${result.score.toLocaleString('ko-KR')}점 등록 완료!`;await showSaved();}catch(e){$('scoreStatus').textContent=e.message;$('submitScore').disabled=false;}finally{busy=false;}};
 return{enroll,prepareEnding,isModalOpen:()=>!modal.hidden};
}
