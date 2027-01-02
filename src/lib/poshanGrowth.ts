// Independently implemented mathematical LMS method using unchanged WHO reference tables.
// https://www.who.int/tools/child-growth-standards/software
export type Sex = '1'|'2';
export type Reference = [number,number,number];
export type Table = Map<string, Reference>;
export type GrowthTables = {wei:Table;len:Table;wfl:Table;wfh:Table};
export type Input = {sex:Sex;dob:string;measured:string;cm:number;kg:number;position:'l'|'h';swelling:'no'|'yes'|'unknown'};
export type Indicator={name:string;score:number|null;label:string;tone:'neutral'|'warn'|'danger';detail:string};
export const tableNames=['wei','len','wfl','wfh'] as const;
export function parseTable(text:string, keyType:'age'|'length'):Table {
 const rows=text.trim().split(/\r?\n/); const output:Table=new Map();
 for(const row of rows.slice(1)){const [sex,x,l,m,s]=row.split('\t');const k=Number(x),v=[Number(l),Number(m),Number(s)] as Reference;
  if(!['1','2'].includes(sex)||!Number.isFinite(k)||!v.every(Number.isFinite)||v[1]<=0||v[2]<=0||output.has(sex+':'+(keyType==='age'?k:Math.round(k*10))))throw Error('Invalid WHO reference table.');
  output.set(sex+':'+(keyType==='age'?k:Math.round(k*10)),v);
 }
 const n=keyType==='age'?3654:0;
 if(n&&output.size!==n)throw Error('Incomplete WHO daily reference table.');
 return output;
}
export function dateDays(value:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('Enter a valid date.');const d=new Date(value+'T00:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==value)throw Error('Enter a valid date.');return +d/86400000;}
export function localDate(){const n=new Date();return [n.getFullYear(),String(n.getMonth()+1).padStart(2,'0'),String(n.getDate()).padStart(2,'0')].join('-');}
export function lmsScore(value:number,[l,m,s]:Reference,weightBased:boolean){
 const z=Math.abs(l)<1e-10?Math.log(value/m)/s:Math.expm1(l*Math.log(value/m))/(l*s);
 if(!weightBased||Math.abs(z)<=3)return z;
 const at=(score:number)=>Math.abs(l)<1e-10?m*Math.exp(s*score):m*Math.pow(1+l*s*score,1/l);
 return z>3?3+(value-at(3))/(at(3)-at(2)):-3+(value-at(-3))/(at(-2)-at(-3));
}
function lookup(table:Table,sex:Sex,index:number){return table.get(sex+':'+index);}
function interpolate(table:Table,sex:Sex,cm:number):Reference|undefined {
 const scaled=Math.round(cm*1e8)/1e7,lo=Math.floor(scaled),hi=Math.ceil(scaled),a=lookup(table,sex,lo),b=lookup(table,sex,hi);
 if(!a||!b)return undefined;
 return a.map((v,i)=>v+(b[i]-v)*(scaled-lo)) as Reference;
}
function indicator(name:string,z:number|null,kind:'hfa'|'wfa'|'wfh',reason?:string):Indicator {
 if(z===null||!Number.isFinite(z))return {name,score:null,label:'Not calculated',tone:'warn',detail:reason||'Outside the reference table range.'};
 const bounds=kind==='hfa'?[-6,6]:kind==='wfa'?[-6,5]:[-5,5];
 if(z<bounds[0]||z>bounds[1])return {name,score:null,label:'Check measurement',tone:'warn',detail:'Outside WHO plausibility limits. Recheck measurements with a trained health worker; do not interpret this score.'};
 const label=kind==='hfa'?'low length/height-for-age':kind==='wfa'?'low weight-for-age':'low weight-for-length/height';
 if(z< -3)return {name,score:z,label:'Severely '+label,tone:'danger',detail:'Below −3 SD. Seek prompt assessment by a trained health worker.'};
 if(z< -2)return {name,score:z,label:label[0].toUpperCase()+label.slice(1),tone:'warn',detail:'Below −2 SD. Discuss these measurements with a health worker.'};
 if(kind==='wfh'&&z>3)return {name,score:z,label:'Very high weight-for-length/height',tone:'warn',detail:'Above +3 SD. Discuss with a health worker.'};
 if(kind==='wfh'&&z>2)return {name,score:z,label:'High weight-for-length/height',tone:'warn',detail:'Above +2 SD. Discuss with a health worker.'};
 return {name,score:z,label:'Not below −2 SD',tone:'neutral',detail:kind==='wfa'?'This indicator alone cannot assess wasting or overweight.':'This single measurement does not rule out health or nutrition problems.'};
}
export function calculateGrowth(tables:GrowthTables,input:Input){
 const {sex,dob,measured,cm,kg,position,swelling}=input;
 if(!['1','2'].includes(sex)||!['l','h'].includes(position)||!['no','yes','unknown'].includes(swelling))throw Error('Choose sex, measurement position and swelling status.');
 const age=dateDays(measured)-dateDays(dob);
 if(dateDays(measured)>dateDays(localDate()))throw Error('Measurement date cannot be in the future.');
 const fifth=String(Number(dob.slice(0,4))+5).padStart(4,'0')+dob.slice(4);
 if(age<0||age>1826||measured>=fifth||age/30.4375>=60)throw Error('Supported ages: birth to under 60 months (measurement must follow birth).');
 if(!Number.isFinite(cm)||cm<=0||!Number.isFinite(kg)||kg<=0||cm>200||kg>100)throw Error('Enter positive, realistic centimetres and kilograms; recheck the units.');
 if(age/30.4375<9&&position==='h')throw Error('For infants under 9 months use measured lying-down length, not standing height.');
 const isLength=age<731;const adjusted=Math.round((cm+(isLength&&position==='h'?.7:!isLength&&position==='l'?-.7:0))*1e8)/1e8;
 const h=lookup(tables.len,sex,age),w=lookup(tables.wei,sex,age),wh=interpolate(isLength?tables.wfl:tables.wfh,sex,adjusted);
 const omit=swelling!=='no';const reason='Weight-based screening withheld because swelling was reported or not ruled out. Seek professional assessment.';
 const scores=[
 indicator('Length/height-for-age (HAZ)',h?lmsScore(adjusted,h,false):null,'hfa'),
 indicator('Weight-for-age (WAZ)',!omit&&w?lmsScore(kg,w,true):null,'wfa',omit?reason:undefined),
 indicator('Weight-for-length/height (WHZ)',!omit&&wh?lmsScore(kg,wh,true):null,'wfh',omit?reason:undefined)
 ];
 return {ageDays:age,ageMonths:age/30.4375,adjustedCm:adjusted,measurement:isLength?'Length':'Height',scores,bmi:omit?null:kg/((adjusted/100)**2)};
}
