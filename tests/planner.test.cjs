"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const M=require("../src/model.js");
const copy=x=>JSON.parse(JSON.stringify(x));
const d=M.demo;
const damaged=fn=>{const a=d();fn(a);assert.throws(()=>M.validate(a));};
test("新档案无人物、库存和战报，三队与七天均为空",()=>{
  const a=M.validate(M.fresh());
  assert.equal(a.heroes.length+a.plan.length+a.battles.length+Object.keys(a.stock).length,0);
  assert.equal(a.teams.length,3);
  assert.ok(a.teams.every(t=>t.ids.length===5&&t.ids.every(v=>!v)&&!t.leader));
  assert.equal(a.boss.length,7);
  assert.ok(a.boss.every(r=>r.score===null&&!r.team));
  assert.equal(M.extraStats.length,19);
  assert.deepEqual(M.validate(copy(a)),a);
});
test("生成演示不改变新档案或参考配方",()=>{
  const fresh=M.fresh(),a=d(),b=d();
  a.heroes[0].name="变化";a.stock.神器晶体=1;
  assert.notEqual(a.heroes[0].name,b.heroes[0].name);
  assert.notEqual(a.stock.神器晶体,b.stock.神器晶体);
  assert.deepEqual(fresh,M.fresh());
  assert.deepEqual(M.validate(copy(b)),b);
});
test("两件神器汇总，先扣库存，单项取整，每包只用一次",()=>{
  const b=M.budget(d());
  assert.deepEqual({...b.items},{神器晶体:1000,星之海:500,时光残骸:500});
  assert.deepEqual(b.lines.map(r=>r.gap),[590,125,250]);
  assert.deepEqual(b.lines.map(r=>r.want),[30,7,13]);
  assert.deepEqual([b.wanted,b.used,b.extra],[50,12,38]);
  assert.deepEqual(b.lines.map(r=>r.left),[350,125,250]);
});
test("切换计价口径和优先材料，不改变库存",()=>{
  const a=d(),before=copy(a.stock);a.prices="text";a.priority.神器进化材料自选包="星之海";
  const b=M.budget(a);assert.deepEqual([b.wanted,b.used,b.extra],[97,12,85]);
  assert.deepEqual(b.lines.map(r=>r.used),[0,12,0]);
  assert.deepEqual(a.stock,before);
});
test("差一单位不能向下取整；库存超量的材料不计开包",()=>{
  const a=d();
  Object.assign(a.stock,{神器晶体:999,时光残骸:501,星之海:501,神器进化材料自选包:0});
  assert.equal(M.budget(a).extra,1);
  a.stock.神器晶体=1000;
  const b=M.budget(a);assert.ok(b.enough);assert.equal(b.extra,0);assert.equal(b.groups.length,0);
});
test("待核、已证实为零、没有来源分别处理",()=>{
  const a=d();delete a.stock.神器晶体;
  const b=M.budget(a);
  assert.equal(b.lines[0].gap,null);assert.equal(b.extra,null);assert.equal(b.unresolved.length,1);
  a.stock.神器晶体=0;assert.equal(M.budget(a).lines[0].gap,1000);
  const c=M.calc(a,{新材料:9});assert.equal(c.extra,null);
  a.stock.新材料=3;
  const e=M.calc(a,{新材料:9});assert.equal(e.lines[0].gap,6);assert.equal(e.lines[0].want,null);
  delete a.stock.神器进化材料自选包;
  assert.equal(M.budget(a).groups[0].extra,null);
  assert.equal(M.budget(a).used,0);
});
test("不同礼包分别核算，并且优先留出直接用于配方的包数",()=>{
  const a=d();
  const c=M.calc(a,{神器晶体:1000,神器进化材料自选包:5,远古残盾:490});
  assert.equal(c.groups.length,2);
  assert.equal(c.lines[0].used,7);
  assert.equal(c.lines[2].used,7);
  assert.equal(c.extra,36);
});
test("同一材料可指定另一个礼包来源，低价栏空白沿用预览",()=>{
  const a=d();a.packs.push({name:"甲",items:{神器晶体:100},low:{}});
  a.stock.甲=6;a.sources.神器晶体="甲";a.prices="text";M.validate(a);
  const row=M.budget(a).lines[0];
  assert.equal(row.box,"甲");assert.equal(row.rate,100);assert.equal(row.want,6);
  assert.equal(row.left,0);assert.equal(row.used,6);
});
test("两段防具路线合并，披风两种分支独立保留",()=>{
  const a=d(),h=a.heroes[0];
  const steps=M.paths(a,h,"护肩");
  assert.equal(steps.length,2);
  assert.deepEqual({...steps[1].items},{远古魂石:480,元能精华:120,元能空气:580});
  h.gear.披风={...h.gear.护肩,stage:"91级装备"};
  const paths=M.paths(a,h,"披风");
  assert.equal(paths.length,2);assert.ok(paths.every(x=>x.steps.length===1));
  assert.deepEqual(paths.map(x=>x.items.泰坦之力),[50,80]);
});
test("装备缺失、入口关闭、缺少中间阶都不推断",()=>{
  const a=d(),h=a.heroes[0];
  assert.deepEqual(M.paths(a,h,"胸甲"),[]);
  h.gear.武器.open=false;assert.deepEqual(M.paths(a,h,"武器"),[]);
  h.gear.武器.open=true;h.gear.武器.stage="神器+1";assert.deepEqual(M.paths(a,h,"武器"),[]);
  assert.equal(M.budget(a).stale.length,1);
});
test("专属配方仅覆盖对应英雄，环路不会无限展开",()=>{
  const a=d(),h=a.heroes[0];
  const rule=copy(M.paths(a,h,"武器")[0].steps[0]);
  a.recipes.push({...rule,id:"r1",hero:h.id,items:{星之海:42}});
  a.recipes.push({...rule,id:"r2",hero:h.id,from:rule.to,to:rule.from});
  M.validate(a);
  const list=M.paths(a,h,"武器");
  assert.equal(list.length,1);assert.equal(list[0].items.星之海,42);
  assert.equal(M.budget(a).stale.length,1);
  const h2=a.heroes[1];h2.gear.武器.stage="神器";
  assert.equal(M.paths(a,h2,"武器")[0].items.星之海,500);
});
test("替换装备时标出失效计划，重复目标拒绝双计",()=>{
  const a=d();a.heroes[0].gear.武器.name="另一件";
  assert.equal(M.budget(a).chosen.length,1);assert.equal(M.budget(a).stale.length,1);
  a.plan.push(copy(a.plan[1]));
  assert.throws(()=>M.validate(a));assert.throws(()=>M.budget(a));
});
test("单卡、并列与严格超过的最小增量",()=>{
  const cards=d().heroes;
  assert.equal(M.ranking(cards,"hp").leaders[0].name,"晨星");
  assert.equal(M.ranking(cards,"atk").gap,800);
  assert.equal(M.above(11200,10400),801);assert.equal(M.above(1,2),0);assert.equal(M.above(2,2),1);
  cards[2].atk=cards[1].atk;
  assert.equal(M.ranking(cards,"atk").leaders.length,2);
  assert.equal(M.ranking([cards[0]],"atk").gap,null);
  cards[2].hp=null;
  assert.equal(M.ranking(cards,"hp"),null);assert.equal(M.ranking([],"atk"),null);
});
test("孔位状态不混计，允许同名英雄，拒绝重复编号",()=>{
  const a=d();
  assert.deepEqual(M.summary(a.heroes[0]),{worn:4,used:2,free:2,locked:0});
  assert.equal(M.summary(a.heroes[2]).locked,1);
  a.heroes[0].name=a.heroes[1].name;M.validate(a);
  damaged(x=>x.heroes[0].id=x.heroes[1].id);
  damaged(x=>x.heroes[0].gear.武器.stones[0].level=0);
  damaged(x=>x.heroes[0].gear.武器.stones.push({},{}));
  damaged(x=>x.heroes[0].stats.未知项目="33");
});
test("拒绝多余字段、危险名称、非法数量与错误引用",()=>{
  damaged(a=>a.format="other");
  damaged(a=>a.unexpected=1);
  damaged(a=>a.stock=JSON.parse('{"__proto__":1}'));
  damaged(a=>a.stock.constructor=1);
  damaged(a=>a.stock.星之海=-1);
  damaged(a=>a.stock.星之海=1.5);
  damaged(a=>a.teams[0].ids[0]=a.teams[0].ids[1]);
  damaged(a=>a.teams[0].leader="missing");
  damaged(a=>a.heroes[0].talents[0].state="没读到");
  damaged(a=>a.battles.push({day:"2025-02-30",rival:"",team:"",damage:1,heal:2,result:"胜",notes:""}));
  damaged(a=>a.packs.push({name:"甲",items:{石头:1},low:{其他:3}}));
});

test("只读摘要与界面预算一致，不附带英雄名和私人笔记",()=>{
  const {report}=require("../scripts/read.cjs");
  const a=d(),before=copy(a),v=report(a,"summary");
  assert.deepEqual(v,{heroes:5,items:13,plans:2,stale:0,unresolved:0,boxesNeeded:50,boxesMissing:38,battles:0});
  assert.equal(report(a,"heroes").length,5);
  assert.equal(report(a,"budget").extra,38);
  assert.equal(report(a,"teams")[0].atk[0].name,"飞羽");
  assert.equal(report(a,"teams")[1].hp,null);
  assert.equal(JSON.stringify(v).includes(a.heroes[0].name),false);
  assert.deepEqual(a,before);
});
