"use strict";
// Optional integration test. A fresh, offline browser context holds synthetic data only.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const root=path.join(__dirname,"..");
const file=path.resolve(process.argv[2]||path.join(root,"index.html"));
const url=pathToFileURL(file).href;
const key="mt-team-planner.public.v1";
(async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL||undefined});
  try{
    const ctx=await browser.newContext({viewport:{width:1440,height:950},locale:"zh-CN",acceptDownloads:true});
    await ctx.setOffline(true);
    const errors=[],network=[];
    ctx.on("request",r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
    ctx.on("page",page=>{
      page.on("pageerror",e=>errors.push(e.message));
      page.on("console",m=>{if(m.type()==="error")errors.push(m.text());});
    });
    const p=await ctx.newPage();p.setDefaultTimeout(5000);
    const $=s=>p.locator(s);
    const action=(a,k)=>$('[data-act="'+a+'"]'+(k!=null?'[data-key="'+k+'"]':'')).first().click();
    const go=k=>$('nav [data-key="'+k+'"]').click();
    const field=n=>$('#editor [name="'+n+'"]');
    const fill=(n,v)=>field(n).fill(String(v));
    const choose=(n,v)=>field(n).selectOption(String(v));
    const cancel=()=>p.keyboard.press("Escape");
    const save=async()=>{
      await $('#editor [type="submit"]').click();
      const message=await $('#editor [role=alert]').textContent();
      assert.ok(!await $('#editor').isVisible(),message||"没有关闭编辑器");
    };
    const raw=()=>p.evaluate(k=>localStorage.getItem(k),key);
    const data=async()=>JSON.parse(await raw());
    const download=async(act)=>{
      const [file]=await Promise.all([p.waitForEvent("download"),action(act)]);
      return fs.readFileSync(await file.path(),"utf8");
    };
    const visit=async page=>{await page.goto(url);await page.waitForSelector("main h1");};
    const jsonFile=s=>({name:"sample.json",mimeType:"application/json",buffer:Buffer.from(s)});
    const importText=async s=>{
      await $('input[type="file"]').setInputFiles(jsonFile(s));
      await p.waitForSelector("#editor [type=submit], #editor [role=alert]:not([hidden])");
    };
    await visit(p);assert.equal(await raw(),null);assert.match(await $("h1").innerText(),/第一支/);
    await action("demo");await go("budget");
    assert.deepEqual(await $(".tile strong").allTextContents(),["2","3","50","38"]);
    await action("prices","text");
    assert.deepEqual(await $(".tile strong").allTextContents(),["2","3","97","85"]);
    await action("prices","preview");await $('[data-change="priority"]').selectOption("星之海");
    const csv=await download("csv");
    assert.ok(csv.includes('"星之海","500","375","125"'));
    assert.ok(csv.includes('"神器进化材料自选包","12","0","50","12","38"'));
    await action("compare");assert.ok(await $("#editor tbody tr").count()>4);await cancel();
    await go("team");await action("tryGem");
    await choose("subject","demo2");await choose("hole","武器0");await fill("addition",801);
    const trial=await $("#trial").innerText();
    assert.match(trial,/11,201/);assert.match(trial,/69,820/);
    assert.ok((await $("#trial tbody tr").nth(1).innerText()).includes("苍岩"));
    await cancel();await action("exit");assert.equal(await raw(),null);
    console.log("PASS  演示隔离、两种单价、CSV、下一阶和换石");
    await action("heroEdit");await fill("name","样例卡");await fill("hp",9900);await fill("atk",4000);await save();
    const id=(await data()).heroes[0].id;
    assert.equal(await $("h1").innerText(),"装备与配宠");
    await action("stats");await fill("stat4","16.7%");await save();
    await action("equipment",id+"/武器");
    await fill("name","试用武器");await fill("stage","金色");await fill("level",35);await fill("required",30);await fill("stats","测试");
    await choose("state0","已镶嵌");await fill("type0","生命");await fill("level0",1);
    await choose("state1","空孔");await choose("state2","未解锁");await save();
    await action("talent");await fill("name","示例天赋");await choose("state","需装备");await fill("effect","<b>文字</b>");await save();
    await action("pet");await fill("name","示例宠物");await fill("family","防御");await fill("level",2);await save();
    const h=(await data()).heroes[0];
    assert.equal(h.gear.武器.stones[0].value,780);assert.equal(h.pet.name,"示例宠物");
    assert.equal(h.talents[0].state,"需装备");assert.equal(h.stats.暴击伤害,"16.7%");
    assert.equal(await $(".talent p b").count(),0);assert.match(await $(".talent p").innerText(),/<b>/);
    await p.reload();await go("gear");assert.match(await $("main").innerText(),/示例宠物/);
    console.log("PASS  手动建档、属性、装备、宝石孔、宠物和重开");
    await action("target",id+"/武器");await save();
    assert.equal(await $("h1").innerText(),"升级预算");
    assert.equal(await $(".tile strong").last().innerText(),"待核");
    await action("stockOne","外域金精");await fill("qty",481);await save();
    await action("stockOne","古战场自选礼盒");await fill("qty",1);await save();
    assert.equal(await $(".tile strong").last().innerText(),"1");
    await action("recipes");await action("rule","base-0");
    await fill("items","外域金精=510");await save();
    await go("budget");assert.equal(await $(".tile strong").last().innerText(),"2");
    await action("packList");await action("pack","");await fill("name","演示单选包");await fill("items","外域金精=50");await save();
    await go("stock");await action("stockTab","materials");await action("stockOne","演示单选包");await fill("qty",1);await save();
    await go("budget");await $('[data-change="source"]').selectOption("演示单选包");
    assert.equal(await $(".tile strong").last().innerText(),"0");
    await action("target","");await choose("path","base-0/base-1");await save();
    assert.equal((await data()).plan.length,1);assert.equal((await data()).plan[0].target,"神器+1");
    assert.equal(await $(".tile strong").last().innerText(),"待核");
    console.log("PASS  库存、配方编辑、礼包切换、目标替换");

    await go("team");await action("teamEdit");await choose("id0",id);await choose("leader",id);await save();
    await go("battle");await action("battleEdit");await fill("rival","练习对手");await fill("damage",25000);await choose("result","负");await save();
    await go("boss");await action("bossEdit","1");await fill("team","演示阵容");await fill("score",3456);await save();
    const record=await data();assert.equal(record.teams[0].leader,id);assert.equal(record.battles[0].damage,25000);assert.equal(record.boss[1].score,3456);
    await go("home");await action("demo");await go("hero");await action("heroEdit","");await fill("name","演示新增");await save();
    await action("exit");assert.deepEqual(await data(),record);
    await action("backup");const backup=await download("export");assert.deepEqual(JSON.parse(backup),record);
    await importText('{"format":"other"}');
    assert.ok(await $("#editor [role=alert]").isVisible());assert.deepEqual(await data(),record);
    await cancel();await action("backup");await importText(backup);await cancel();assert.deepEqual(await data(),record);
    await go("gear");await action("heroDrop");await save();const deleted=await data();
    assert.equal(deleted.heroes.length,0);assert.equal(deleted.teams[0].leader,"");assert.equal(deleted.plan.length,0);
    await action("backup");await action("undo");await save();assert.deepEqual(await data(),record);
    await go("gear");await action("gearDrop",id+"/武器");await save();assert.equal((await data()).plan.length,0);
    await action("backup");await importText(backup);await save();assert.deepEqual(await data(),record);
    console.log("PASS  阵容、对战、首领、演示隔离、备份确认、撤销与恢复");
    const other=await ctx.newPage();await visit(other);
    await go("hero");await action("heroEdit",id);await fill("name","旧窗口");
    await other.locator('[data-act="heroEdit"][data-key=""]').first().click();
    await other.locator('#editor [name="name"]').fill("另一个窗口");
    await other.locator('#editor [type="submit"]').click();
    await $('#editor [type="submit"]').click();assert.match(await $("#editor [role=alert]").innerText(),/更新/);
    await cancel();await action("reload");assert.equal((await data()).heroes.length,2);await other.close();
    await p.evaluate(k=>localStorage.setItem(k,"{error"),key);
    await p.reload();assert.match(await $("main").innerText(),/无法读取/);
    await action("backup");await importText(backup);await save();assert.deepEqual(await data(),record);
    console.log("PASS  双窗口冲突保护、损坏档案恢复");
    await action("demo");
    for(const w of [320,390,768,1024,1440]){
      await p.setViewportSize({width:w,height:880});
      for(const r of ["home","hero","gear","stock","budget","team","battle","boss","book"]){
        await go(r);
        assert.equal(await p.evaluate(()=>document.body.scrollWidth>innerWidth),false,r+" "+w);
      }
    }
    assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
    console.log("PASS  5 种宽度、9 个视图，零外部请求、零脚本错误");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
