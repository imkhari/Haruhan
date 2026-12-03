import Fastify from 'fastify'
import { describe,expect,it } from 'vitest'
import { parseDictionaryXml,registerDictionaryRoutes } from '../src/dictionary'
const xml=`<?xml version="1.0"?><channel><total>1</total><item><target_code>123</target_code><word>테스트</word><pronunciation>테스트</pronunciation><pos>명사</pos><word_grade>초급</word_grade><sense><sense_order>1</sense_order><definition><![CDATA[확인 & 검사]]></definition><translation><trans_lang>영어</trans_lang><trans_word>test</trans_word></translation><translation><trans_lang>베트남어</trans_lang><trans_word>kiểm tra</trans_word><trans_dfn>Thử &amp; kiểm tra.</trans_dfn></translation></sense></item></channel>`
describe('Korean Learners Dictionary boundary',()=>{
 it('normalizes singleton XML, selects Vietnamese and builds a trusted source link',async()=>{
  const result=await parseDictionaryXml(xml,'테스트',1)
  expect(result.total).toBe(1)
  expect(result.entries[0]?.senses[0]).toEqual({order:1,definitionKo:'확인 & 검사',meaningVi:'kiểm tra',definitionVi:'Thử & kiểm tra.'})
  expect(result.entries[0]?.sourceUrl).toBe('https://krdict.korean.go.kr/vie/dicSearch/SearchView?ParaWordNo=123')
  expect((await parseDictionaryXml('<channel><total>0</total></channel>','없다',1)).entries).toEqual([])
 })
 it('rejects DTD, malformed XML and missing required source IDs',async()=>{
  for(const bad of ['<!DOCTYPE a><channel/>','<channel>','<channel><total>1</total><item><word>가</word></item></channel>']) await expect(parseDictionaryXml(bad,'가',1)).rejects.toThrow()
 })
 it('allows guests and bounds inputs without sending invalid or unconfigured requests upstream',async()=>{
  const app=Fastify();let calls=0
  registerDictionaryRoutes(app,{fetchImpl:async()=>{calls++;return new Response(xml)}})
  try {
   expect((await app.inject('/dictionary?q=시간')).statusCode).toBe(503)
   for(const q of ['','hello','a'.repeat(81)])expect((await app.inject(`/dictionary?q=${q}`)).statusCode).toBe(400)
   expect((await app.inject('/dictionary?q=시간&page=101')).statusCode).toBe(400)
   expect(calls).toBe(0)
  }finally{await app.close()}
 })
 it('keeps key server-side, uses Vietnamese translations and caps request rate',async()=>{
  const app=Fastify();let calls=0
  registerDictionaryRoutes(app,{apiKey:'test-key-never-echo',fetchImpl:async(input,init)=>{
   const u=new URL(String(input));expect(u.hostname).toBe('krdict.korean.go.kr');expect(u.searchParams.get('trans_lang')).toBe('7');expect(init?.redirect).toBe('error');calls++;return new Response(xml)
  }})
  try {
   const response=await app.inject('/dictionary?q=테스트')
   expect(response.statusCode).toBe(200);expect(response.body).not.toContain('test-key-never-echo')
   for(let i=1;i<15;i++)await app.inject('/dictionary?q=테스트')
   const limited=await app.inject('/dictionary?q=테스트');expect(limited.statusCode).toBe(429);expect(limited.headers['retry-after']).toBeDefined();expect(calls).toBe(15)
  }finally{await app.close()}
 })
 it('sanitizes provider and network errors instead of exposing key-bearing URLs',async()=>{
  for(const [body,status] of [['<error><error_code>010</error_code></error>',429],['<error><error_code>020</error_code></error>',503],['<channel>invalid',502]] as const){
   const app=Fastify();registerDictionaryRoutes(app,{apiKey:'hidden',fetchImpl:async()=>new Response(body)})
   try{const r=await app.inject('/dictionary?q=가');expect(r.statusCode).toBe(status);expect(r.body).not.toContain('hidden')}finally{await app.close()}
  }
 })
})
