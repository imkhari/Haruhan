import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
const base='https://haru-staging-api.onrender.com'
const origin='https://haru-staging-web.letuankhai-hk.workers.dev'
async function request(path:string, method='GET', token?:string, data?:unknown, expected=200){
  const response=await fetch(base+path,{method,headers:{origin,...(token?{authorization:`Bearer ${token}`} :{}),...(data!==undefined?{'content-type':'application/json'}:{})},body:data!==undefined?JSON.stringify(data):undefined,signal:AbortSignal.timeout(75000)})
  assert.equal(response.headers.get('access-control-allow-origin'),origin,'CORS must allow the staging Web origin.')
  if(response.status!==expected)throw new Error(`${method} ${path} returned ${response.status}; expected ${expected}.`)
  return response.json()
}
async function main(){
  await request('/health')
  // Check the new deployment before creating any disposable staging data.
  await request('/study/resume','GET',undefined,undefined,401)
  const key=randomUUID()
  const email=`release-${key}@example.test`
  const password=`test-${randomUUID()}`, changedPassword=`test-${randomUUID()}`
  const guest=await request('/auth/guest','POST',undefined,{},201)
  let token=guest.token as string
  let currentPassword=password
  let registered=false
  try{
    const unit=JSON.parse(readFileSync(new URL('../../../packages/content/data/textbook.json',import.meta.url),'utf8')).units[0]
    const draft={schemaVersion:1,module:'textbook',lessonId:unit.id,mode:'flashcard',intent:'studying',positions:{flashcard:{itemId:unit.vocab[1].id,ordinal:1,seed:9,direction:'vi-to-ko'}}}
    await request('/study/checkpoints','PUT',token,{draft,revision:0,mutationId:randomUUID()})
    await request('/preferences','PUT',token,{showRomanization:false,audioSpeed:0.8,textScale:'large',theme:'dark',accentColor:'purple',interfaceFont:'itim'})
    // Older clients must preserve appearance fields they do not send.
    await request('/preferences','PUT',token,{showRomanization:false,audioSpeed:0.8,textScale:'large'})
    const account=await request('/auth/register','POST',token,{email,password},201)
    registered=true;token=account.token
    assert.equal(account.user.id,guest.user.id,'Upgrading guest must retain user_id.')
    assert.equal((await request('/study/resume','GET',token)).checkpoint.positions.flashcard.itemId,unit.vocab[1].id)
    const login=await request('/auth/login','POST',undefined,{email,password})
    assert.equal((await request('/study/resume','GET',login.token)).checkpoint.positions.flashcard.ordinal,1)
    await request('/auth/change-password','POST',token,{currentPassword:password,newPassword:changedPassword});currentPassword=changedPassword
    await request('/auth/me','GET',login.token,undefined,401)
    await request('/auth/login','POST',undefined,{email,password},401)
    const newLogin=await request('/auth/login','POST',undefined,{email,password:changedPassword})
    await request('/auth/logout-others','POST',token,{})
    await request('/auth/me','GET',newLogin.token,undefined,401)
    const preferences=(await request('/preferences','GET',token)).preferences
    assert.equal(preferences.theme,'dark')
    assert.equal(preferences.accentColor,'purple')
    assert.equal(preferences.interfaceFont,'itim')
    assert.equal(preferences.audioSpeed,0.8)
    assert.equal(preferences.showRomanization,false)
    await request('/auth/delete-account','POST',token,{password:currentPassword,confirmation:'XÓA'})
    registered=false
    await request('/auth/me','GET',token,undefined,401)
    await request('/auth/login','POST',undefined,{email,password:currentPassword},401)
    console.log(JSON.stringify({status:'staging-account-smoke-passed',guestProgressPreserved:true,preferencesPreserved:true,appearanceAndLegacyClientVerified:true,passwordChangeAndLogin:true,otherSessionsRevoked:true,checkpointPreserved:true,deletionVerified:true,corsVerified:true,testAccountRemoved:true}))
  }finally{
    if(registered){await request('/auth/delete-account','POST',token,{password:currentPassword,confirmation:'XÓA'}).catch(()=>{console.error('Disposable test account cleanup needs verification; no credentials logged.')})}
  }
}
main().catch((error)=>{console.error(error instanceof Error?error.message:'Staging smoke failed.');process.exitCode=1})
