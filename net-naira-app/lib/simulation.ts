export type EventRecord={id:string;date:string;description:string;category:'Activity'|'Learning'|'System';points:number;detail:string};
export type ResponseRecord={scenario:number;choice:number;date:string};
export type Session={name:string;created:string;responses:ResponseRecord[];events:EventRecord[];consent:boolean;tier?:string;accountId?:string;learningPath?:string};
export const scenarios=[
  {title:'Attractive claims',topic:'Unrealistic returns',intro:'A fictional online offer promises unusually high returns over a short period.',claim:'The offer says every participant will receive the same large return.',options:['Accept the claim at face value','Ask how the returns are generated','Share the claim immediately'],best:1,feedback:'Guaranteed high returns deserve scrutiny. Ask for an explanation of the underlying activity and its risks.'},
  {title:'Social proof',topic:'Suspicious evidence',intro:'A group chat shares screenshots that appear to show successful payouts.',claim:'Several accounts repeat the same enthusiastic recommendation.',options:['Treat screenshots as independent proof','Look for independent verification','Forward the screenshots'],best:1,feedback:'Screenshots and repeated praise can be misleading. Look for independent, verifiable evidence.'},
  {title:'Referral pressure',topic:'Recruitment incentives',intro:'A fictional platform says inviting friends unlocks a higher simulation tier.',claim:'The offer emphasises recruitment as the route to more rewards.',options:['Invite friends immediately','Ask what funds the rewards','Assume the tier proves legitimacy'],best:1,feedback:'When rewards depend on recruitment, examine where the value comes from and who bears the risk.'},
  {title:'Exit conditions',topic:'Withdrawal terms',intro:'A fictional service adds a new condition before participants can exit.',claim:'The terms now require another invitation before access to a reward.',options:['Accept the new condition','Pause and review the terms','Invite someone to proceed'],best:1,feedback:'Changing exit conditions can be a warning sign. Review the terms and seek independent guidance.'}
];
export const storageKey='net-naira-workspace-v1';
export const disclosure='NET NAIRA is an educational simulation. All balances and points are fictional, have no cash value and cannot be withdrawn, transferred or redeemed.';
export function newSession(name='Participant'):Session {
  return {name,created:new Date().toISOString(),responses:[],events:[],consent:true};
}
export function completeScenario(s:Session,scenario:number,choice:number):Session{
  if(!scenarios[scenario]||!Number.isInteger(choice)||choice<0||choice>=scenarios[scenario].options.length||s.responses.some(r=>r.scenario===scenario))return s;
  const date=new Date().toISOString();
  return {...s,responses:[...s.responses,{scenario,choice,date}],events:[{id:crypto.randomUUID(),date,description:scenarios[scenario].title+' completed',category:'Activity',points:100,detail:scenarios[scenario].feedback},...s.events]};
}
export const balance=(s:Session)=>s.events.reduce((n,e)=>n+e.points,0);
export const recognised=(s:Session)=>s.responses.filter(r=>scenarios[r.scenario]?.best===r.choice).length;
export const formatDate=(d:string)=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
export function sampleSession():Session{
  return {...newSession('Demo participant'),created:'2026-12-18T09:00:00Z',responses:[{scenario:0,choice:1,date:'2026-12-19T10:00:00Z'},{scenario:1,choice:1,date:'2026-12-20T10:00:00Z'}],events:[
    {id:'demo-2',date:'2026-12-20T10:00:00Z',description:'Social proof completed',category:'Activity',points:100,detail:scenarios[1].feedback},
    {id:'demo-1',date:'2026-12-19T10:00:00Z',description:'Attractive claims completed',category:'Activity',points:100,detail:scenarios[0].feedback}
  ]};
}


