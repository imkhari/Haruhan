import { createContext, createElement, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { normalizeDictionaryQuery, type DictionaryResults } from '@haru/learning'
import { useSession } from './session-context'
function useDictionaryState() {
  const { apiClient }=useSession()
  const [query,setQuery]=useState('')
  const [data,setData]=useState<DictionaryResults|null>(null)
  const [recent,setRecent]=useState<string[]>([])
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState('')
  const sequence=useRef(0)
  useEffect(()=>()=>{sequence.current++},[])
  function edit(value:string){sequence.current++;setQuery(value);setData(null);setLoading(false);setError('')}
  async function search(value=query,page=1) {
    const q=normalizeDictionaryQuery(value), attempt=++sequence.current
    setQuery(q);setError('');setData(null)
    if(!q || q.length>80 || !/^[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af\s-]+$/.test(q)){setError('Nhập từ tiếng Hàn từ 1 đến 80 ký tự để tra cứu.');setLoading(false);return}
    setLoading(true)
    try {
      const result=await apiClient.searchDictionary(q,page)
      if(attempt!==sequence.current)return
      setData(result)
      if(result.entries.length)setRecent(previous=>[q,...previous.filter(item=>item!==q)].slice(0,6))
    } catch(cause){if(attempt===sequence.current)setError(cause instanceof Error?cause.message:'Không kết nối được từ điển. Vui lòng thử lại.')}
    finally {if(attempt===sequence.current)setLoading(false)}
  }
  return {query,edit,search,data,recent,loading,error}
}

// Public lookup state survives session bootstrap and preference-provider remounts.
const DictionaryContext=createContext<ReturnType<typeof useDictionaryState>|null>(null)
export function DictionaryProvider({children}:{children:ReactNode}) {
  return createElement(DictionaryContext.Provider,{value:useDictionaryState()},children)
}
export function useDictionary() {
  const value=useContext(DictionaryContext)
  if(!value)throw new Error('DictionaryProvider is required')
  return value
}
