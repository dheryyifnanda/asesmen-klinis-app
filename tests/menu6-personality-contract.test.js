const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");

const bankSource=fs.readFileSync("personality-assessments.js","utf8");
const worker=fs.readFileSync("worker.js","utf8");
const client=fs.readFileSync("personality-assessment-client.js","utf8");
const page=fs.readFileSync("personality-assessment.html","utf8");
const workflow=fs.readFileSync("psych-tools-workflow.js","utf8");
const app=fs.readFileSync("app.js","utf8");
const html=fs.readFileSync("index.html","utf8");
const sw=fs.readFileSync("sw-v11.js","utf8");

const bankContext={window:{}};
vm.runInNewContext(bankSource,bankContext);
const bank=bankContext.window.PERSONALITY_ASSESSMENTS;
const configStart=worker.indexOf("const PERSONALITY_EXPLORATORY_CONFIGS = Object.freeze({");
const configEnd=worker.indexOf("\nconst PERSONALITY_MODULE_IDS",configStart);
assert.notEqual(configStart,-1,"Worker exploratory scoring configuration must exist");
assert.notEqual(configEnd,-1,"Worker module registry must follow exploratory scoring configuration");
const configContext={};
vm.runInNewContext(worker.slice(configStart,configEnd)+"\nglobalThis.__configs=PERSONALITY_EXPLORATORY_CONFIGS;",configContext);
const configs=configContext.__configs;

test("Menu 6 frontend banks and Worker scoring configs have identical instrument and item contracts",()=>{
  assert.deepEqual(Object.keys(bank).sort(),Object.keys(configs).sort());
  for(const id of Object.keys(bank)){
    const instrument=bank[id],config=configs[id];
    assert.equal(config.moduleId,"personality-"+id);
    assert.equal(instrument.itemCount,config.itemCount,id+" item count");
    assert.equal(instrument.items.length,config.itemCount,id+" item bank length");
    const dimensionIds=instrument.dimensions.map(d=>d.id);
    assert.deepEqual(JSON.parse(JSON.stringify(dimensionIds)),JSON.parse(JSON.stringify(config.dimensions.map(d=>d.id))),id+" dimension ids");
    assert.ok(instrument.items.every(item=>dimensionIds.includes(item.dimension)),id+" every item maps to a declared dimension");
    for(const dimension of config.dimensions){
      const indices=instrument.items.map((item,index)=>item.dimension===dimension.id?index:-1).filter(index=>index>=0);
      assert.deepEqual(JSON.parse(JSON.stringify(indices)),JSON.parse(JSON.stringify(Array.from({length:dimension.count},(_,i)=>dimension.start+i))),id+" "+dimension.id+" contiguous item positions");
      const reverse=indices.filter(index=>instrument.items[index].reverse===true).map(index=>index-dimension.start);
      assert.deepEqual(JSON.parse(JSON.stringify(reverse)),JSON.parse(JSON.stringify(dimension.reverse||[])),id+" "+dimension.id+" reverse-keyed items");
    }
  }
});

test("Frontend and Worker exploratory scores agree for every dimension",()=>{
  for(const id of Object.keys(bank)){
    const instrument=bank[id],config=configs[id];
    const answers=Array.from({length:config.itemCount},(_,i)=>(i%5)+1);
    const frontend=bankContext.window.scorePersonalityAssessment(id,answers);
    const backend=config.dimensions.map(dimension=>{
      const values=answers.slice(dimension.start,dimension.start+dimension.count)
        .map((value,index)=>(dimension.reverse||[]).includes(index)?6-value:value);
      const mean=values.reduce((sum,value)=>sum+value,0)/values.length;
      return {id:dimension.id,label:dimension.label,itemCount:values.length,mean:Number(mean.toFixed(2)),scorePercent:Math.round(((mean-1)/4)*100)};
    });
    assert.deepEqual(JSON.parse(JSON.stringify(frontend.scores)),JSON.parse(JSON.stringify(backend)),id+" frontend/server score parity");
  }
});

test("Exploratory signed-link flow binds client, instrument, and module and requires a drawn stroke",()=>{
  assert.match(app,/url\.searchParams\.set\("module", expectedModule\)/);
  assert.match(app,/url\.searchParams\.set\("instrument", type\.slice\("personality-"\.length\)\)/);
  assert.match(client,/data\.module!==moduleId/);
  assert.match(client,/data\.type!==moduleId/);
  assert.match(client,/declaredModule!==moduleId/);
  const down=client.match(/canvas\.addEventListener\("pointerdown",function\(event\)\{([\s\S]*?)\}\);/);
  const move=client.match(/canvas\.addEventListener\("pointermove",function\(event\)\{([\s\S]*?)\}\);/);
  assert.ok(down&&move,"signature pointer handlers must exist");
  assert.doesNotMatch(down[1],/signed\s*=\s*true/,"a tap must not count as a signature");
  assert.match(move[1],/signed\s*=\s*true/,"a pointer stroke must mark the signature as present");
  assert.match(client,/ctx\.clearRect\([\s\S]*?signed=false/);
  assert.match(worker,/signatureDataUrl\.length>120000/);
});

test("Menu 6 standalone assets are referenced by the page and PWA shell",()=>{
  assert.match(page,/personality-assessments\.js\?v=menu6-assessments-v1/);
  assert.match(page,/personality-assessment-client\.js\?v=menu6-assessments-v2/);
  assert.match(sw,/\/personality-assessment\.html/);
  assert.match(sw,/\/personality-assessments\.js\?v=menu6-assessments-v1/);
  assert.match(sw,/\/personality-assessment-client\.js\?v=menu6-assessments-v2/);
  for(const id of ["personality-mbti40","personality-big5","personality-hexaco","personality-via","personality-attachment","personality-love-language","personality-disc"])
    assert.ok(workflow.includes("module:\""+id+"\""),id+" must be available in counselor Menu 6");
});

test("Menu 6 workflow styles use only the approved white, purple, and blue palette",()=>{
  const block=workflow.match(/style\.textContent = \[([\s\S]*?)\]\.join\("\"\);/);
  assert.ok(block,"Menu 6 style block must exist");
  const colors=[...block[1].matchAll(/#([0-9a-fA-F]{3,8})\b/g)].map(match=>"#"+match[1].toLowerCase());
  const allowed=new Set(["#ffffff","#53275f","#445eb3"]);
  assert.ok(colors.length>0,"palette declarations must be present");
  assert.deepEqual([...new Set(colors.filter(color=>!allowed.has(color)))],[]);
});
