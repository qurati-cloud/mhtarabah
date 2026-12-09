import assert from 'node:assert/strict';import {jobRank,cleanJobs,beginJob,advanceJob,completeJob} from './jobs.mjs';const j=cleanJobs(null);assert.equal(jobRank(0),0);assert.equal(jobRank(4),1);assert.equal(jobRank(100),3);assert(beginJob(j,'stock',['pickup','milk','pickup','rice'],20,'x'));assert(!beginJob(j,'cash',['a'],15,'y'));assert(!advanceJob(j,'rice'));assert(advanceJob(j,'pickup'));assert(advanceJob(j,'milk'));assert.equal(completeJob(j,'x'),null);assert(advanceJob(j,'pickup'));assert(advanceJob(j,'rice'));assert.equal(completeJob(j,'y'),null);assert.equal(completeJob(j,'x').wage,20);assert.equal(j.counts.stock,1);assert.equal(completeJob(j,'x'),null);assert.equal(cleanJobs(j).counts.stock,1);

import {makeJobPlan,makeSale,validChange,carriedJobItem,jobKinds} from './jobs.mjs';
for(const kind of jobKinds){for(let n=0;n<12;n++)for(let rank=0;rank<4;rank++){const p=makeJobPlan(kind,n,rank),s=cleanJobs(null);assert(beginJob(s,kind,p.steps,20,'test',p.variant));assert(!advanceJob(s,'wrong'));for(const point of p.steps)assert(advanceJob(s,point));assert(!advanceJob(s,undefined));assert.equal(completeJob(s,'test').wage,20);assert.equal(s.counts[kind],1);assert.equal(completeJob(s,'test'),null);}}
for(let rank=0;rank<4;rank++)for(let i=0;i<60;i++){const o=makeSale(i,rank),change=o.paid-o.total;assert(validChange(o,[change/5,0,0]));assert(!validChange(o,[0,0,0]));assert(!validChange(o,[-1,0,0]));}
assert.equal(carriedJobItem({kind:'stock',index:1,steps:['pickup','milk']}),'milk');assert.equal(carriedJobItem({kind:'stock',index:0,steps:['pickup','milk']}),null);assert.equal(carriedJobItem({kind:'post',index:2,steps:['postCollect','postSort','postBlue']}),'parcel');assert.equal(makeJobPlan('post',1).steps.at(-1),'postGreen');assert.equal(makeJobPlan('cash',3,3).steps.length,3);

import {lessonQuestion,workPose,taxiDropReady} from './jobs.mjs';
for(let i=0;i<60;i++){const q=lessonQuestion('العلم نور والعمل أمانة',i);assert(q.choices.includes(q.answer));assert.equal(new Set(q.choices).size,q.choices.length);assert(q.prompt.includes('____'));}
assert.equal(lessonQuestion('العلم'),null);assert.equal(lessonQuestion('عِلْمٌ علم'),null);
for(const k of ['plant','water','harvest','feed','collect','dough','teach','oven'])for(let i=0;i<=20;i++){const pose=workPose(k,i/20);assert(Object.values(pose).every(Number.isFinite));assert(pose.bend>=0&&pose.bend<=1);}
assert(taxiDropReady(2,0));assert(!taxiDropReady(2,2));assert(!taxiDropReady(3,0));assert(!taxiDropReady(NaN,0));

// Persisted shift identity must be accepted by both start and restore paths.
for(const id of ['', '   ', 'x'.repeat(101), 'bad'+String.fromCharCode(0)+'id', 'bad'+String.fromCharCode(127)+'id']){const state=cleanJobs(null);assert.equal(beginJob(state,'stock',['pickup'],10,id),false);assert.equal(cleanJobs({active:{id,kind:'stock',steps:['pickup'],index:0,wage:10}}).active,null);}
for(const id of ['x'.repeat(100),'مهمة-مزرعة-١']){const state=cleanJobs(null);assert(beginJob(state,'stock',['pickup'],10,id));assert.equal(cleanJobs(state).active.id,id);}
assert.equal(beginJob(cleanJobs(null),'stock',[''],10,'valid'),false);
assert.equal(beginJob(cleanJobs(null),'stock',['   '],10,'valid'),false);
assert.equal(cleanJobs({active:{id:'valid',kind:'stock',steps:['   '],index:0,wage:10}}).active,null);
assert.equal(beginJob(cleanJobs(null),'stock',['x'.repeat(41)],10,'valid'),false);
