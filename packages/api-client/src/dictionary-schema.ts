import { z } from 'zod'
export const dictionaryResponse = z.object({
  query:z.string().max(80),page:z.number().int().min(1).max(100),total:z.number().int().min(0),
  entries:z.array(z.object({
    id:z.string().regex(/^\d+$/),word:z.string().min(1),pronunciation:z.string(),origin:z.string(),partOfSpeech:z.string(),level:z.string(),
    sourceUrl:z.string().url().refine(value=>{const u=new URL(value);return u.protocol==='https:' && u.hostname==='krdict.korean.go.kr' && !u.username && !u.password}),
    senses:z.array(z.object({order:z.number().int().positive(),definitionKo:z.string(),meaningVi:z.string(),definitionVi:z.string()})).max(100),
  })).max(10),
})
