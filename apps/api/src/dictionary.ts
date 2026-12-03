import { parseStringPromise } from 'xml2js'
import { z } from 'zod'
import { normalizeDictionaryQuery, type DictionaryResults } from '@haru/learning'
import type { FastifyInstance } from 'fastify'
import { createSlidingWindowRateLimiter } from './rate-limit'

const text = z.union([z.string(), z.number()]).transform(String).default('')
const arrayOf = <T extends z.ZodType>(schema: T) => z.preprocess(value => value === undefined ? [] : Array.isArray(value) ? value : [value], z.array(schema).max(100))
const translation = z.object({ trans_lang: text, trans_word: text, trans_dfn: text })
const sense = z.object({ sense_order: text, definition: text, translation: arrayOf(translation) })
const item = z.object({ target_code: z.union([z.string(),z.number()]).transform(String).pipe(z.string().regex(/^\d+$/)), word: z.string().min(1), pronunciation: text, origin: text, pos: text, word_grade: text, sense: arrayOf(sense) })
const responseSchema = z.object({ channel: z.object({ total: z.coerce.number().int().min(0), item: arrayOf(item) }) })
class DictionaryFailure extends Error {
  constructor(readonly code: string, readonly status: number, message: string) { super(message) }
}
export async function parseDictionaryXml(xml: string, query: string, page: number): Promise<DictionaryResults> {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('Unsupported XML declarations')
  const parsed = await parseStringPromise(xml, { explicitArray: false, trim: true })
  const failure = z.object({ error: z.object({ error_code: text }) }).safeParse(parsed)
  if (failure.success) {
    if (failure.data.error.error_code === '010') throw new DictionaryFailure('DICTIONARY_LIMIT',429,'Từ điển đã đạt giới hạn tra cứu. Vui lòng thử lại sau.')
    throw new DictionaryFailure('DICTIONARY_UNAVAILABLE',503,'Dịch vụ từ điển tạm thời chưa sẵn sàng. Vui lòng thử lại sau.')
  }
  const { channel } = responseSchema.parse(parsed)
  return { query, page, total: channel.total, entries: channel.item.map(entry => ({
    id: entry.target_code, word: entry.word, pronunciation: entry.pronunciation,
    origin: entry.origin, partOfSpeech: entry.pos, level: entry.word_grade,
    sourceUrl: `https://krdict.korean.go.kr/vie/dicSearch/SearchView?ParaWordNo=${entry.target_code}`,
    senses: entry.sense.map((s, index) => {
      const vi = s.translation.find(t => t.trans_lang === '베트남어')
      return { order: Number(s.sense_order) || index+1, definitionKo:s.definition, meaningVi:vi?.trans_word ?? '', definitionVi:vi?.trans_dfn ?? '' }
    }),
  })) }
}
async function readXml(response: Response): Promise<string> {
  if (!response.ok || !response.body) throw new Error('Upstream unavailable')
  const reader=response.body.getReader(); const chunks:Uint8Array[]=[]; let size=0
  try {
    while(true) { const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024*1024)throw new Error('Response too large');chunks.push(value) }
  } finally {await reader.cancel().catch(()=>{});reader.releaseLock()}
  return Buffer.concat(chunks).toString('utf8')
}
export function registerDictionaryRoutes(app: FastifyInstance, options: { apiKey?: string; fetchImpl?: typeof fetch } = {}) {
  const ipLimit=createSlidingWindowRateLimiter({maxRequests:15,windowMs:60_000})
  const globalLimit=createSlidingWindowRateLimiter({maxRequests:300,windowMs:60*60_000})
  const querySchema=z.object({q:z.string().transform(normalizeDictionaryQuery).pipe(z.string().min(1).max(80).regex(/^[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af\s-]+$/)),page:z.coerce.number().int().min(1).max(100).default(1)}).strict()
  app.get('/dictionary',async(request,reply)=>{
    reply.header('Cache-Control','no-store')
    const parsed=querySchema.safeParse(request.query)
    if(!parsed.success)return reply.code(400).send({error:'INVALID_DICTIONARY_QUERY',message:'Nhập từ tiếng Hàn từ 1 đến 80 ký tự để tra cứu.'})
    if(!options.apiKey)return reply.code(503).send({error:'DICTIONARY_NOT_CONFIGURED',message:'Từ điển đang được chuẩn bị. Bạn có thể tra cứu tại trang nguồn trong thời gian chờ.'})
    const perIp=ipLimit.consume(request.ip)
    const global=perIp.allowed ? globalLimit.consume('all') : perIp
    if(!global.allowed)return reply.header('Retry-After',global.retryAfterSeconds).code(429).send({error:'DICTIONARY_LIMIT',message:'Đã đạt giới hạn tra cứu tạm thời. Vui lòng thử lại sau.'})
    const {q,page}=parsed.data
    const url=new URL('https://krdict.korean.go.kr/api/search')
    url.search=new URLSearchParams({key:options.apiKey,q,translated:'y',trans_lang:'7',num:'10',start:String((page-1)*10+1),advanced:'y',method:'include',part:'word',sort:'dict'}).toString()
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),10_000)
    try {
      const response=await(options.fetchImpl ?? fetch)(url,{signal:controller.signal,redirect:'error'})
      return await parseDictionaryXml(await readXml(response),q,page)
    } catch(error) {
      // Never log the upstream URL or raw errors: URLs contain the API key.
      const known=error instanceof DictionaryFailure
      return reply.code(known?error.status:502).send({error:known?error.code:'DICTIONARY_UNAVAILABLE',message:known?error.message:'Không kết nối được từ điển. Vui lòng thử lại.'})
    } finally {clearTimeout(timer)}
  })
}
