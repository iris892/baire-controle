const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const fn=html.slice(html.indexOf('async function salvarNuvem() {'),html.indexOf('async function sincronizarManual()'));
const helper=html.slice(html.indexOf('async function baireSincronizarSeAlterado('),html.indexOf('async function supaSetOriginal('));
function fixture({fail,changed}={}){
 const db={nfs:[{id:1}],vendas:[{id:2}],defeitos:[{id:3}],nfs_excluidas_v2:[],orc_history:[],cotacoesFornecedor:[],baire_orcamentos_funcionarios:[]};
 const writes=[],local=new Map(),ctx={window:{location:{protocol:'https:'}},orcDadosParaNuvem:()=>({hist:[],num:1,pm:{}}),supaGet:async id=>{if(id===fail)throw Error('timeout');return db[id]},supaSet:async(id,value)=>{writes.push(id);return true},__baireStableStringify:JSON.stringify,baireSaveNfsTombs:x=>x,baireNfsTombs:()=>[],baireFiltrarTombsNfs:x=>x,baireNormalizarNfs:x=>x,baireMergeByStableKey:(a,b)=>b,baireNfKey:x=>x.id,baireVendaKey:x=>x.id,baireDefeitoKey:x=>x.id,nfs:changed?[{id:1},{id:4}]:db.nfs,vendas:db.vendas,defeitos:db.defeitos,importVendas:[],localStorage:{setItem:(k,v)=>local.set(k,v),getItem:k=>local.get(k)},orcMergeHistorico:(l,c)=>l,baireMergeOrcamentosVendedores:(l,c)=>l};vm.createContext(ctx);vm.runInContext(helper+fn,ctx);return {ctx,writes};
}
test('unchanged freshly read collections do not get rewritten',async()=>{const f=fixture();await f.ctx.salvarNuvem();assert.deepEqual(f.writes,['rascunho','orc_num','orc_pm']);});
test('changed stock is saved without rewriting other unchanged collections',async()=>{const f=fixture({changed:true});await f.ctx.salvarNuvem();assert.deepEqual(f.writes,['nfs','rascunho','orc_num','orc_pm']);});
test('failed cloud read cannot be treated as empty and must not trigger any save',async()=>{for(const fail of ['nfs','vendas','defeitos','nfs_excluidas_v2']){const f=fixture({fail});await assert.rejects(f.ctx.salvarNuvem(),/timeout/);assert.deepEqual(f.writes,[]);}});
test('inline script syntax',()=>{for(const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)){if(match[1].trim())new vm.Script(match[1]);}});
