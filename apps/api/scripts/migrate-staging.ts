import { createHash } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { Pool } from 'pg'
import { runMigrations } from '../src/migrate'

async function main() {
  const reportFile=process.argv[2]
  if(!reportFile)throw new Error('A verified staging backup report is required.')
  const report=JSON.parse(readFileSync(resolve(reportFile),'utf8'))
  if(report.status!=='staging-backup-restored-and-verified'||!report.snapshotConsistent||!Array.isArray(report.cloneMigrations))throw new Error('Backup restore rehearsal has not passed.')
  if(createHash('sha256').update(readFileSync(report.file)).digest('hex')!==report.manifest.sha256)throw new Error('Backup archive checksum mismatch.')
  if(Date.now()-Date.parse(report.manifest.createdAt)>60*60*1000)throw new Error('Create a fresh verified backup before migrating staging.')
  const secretFile=resolve(process.env.STAGING_DATABASE_URL_FILE||'../../.local-backups/staging-database-url.txt')
  if((statSync(secretFile).mode&0o777)!==0o600)throw new Error('Credential file must have mode 600.')
  const databaseUrl=readFileSync(secretFile,'utf8').trim()
  const url=new URL(databaseUrl)
  if(!url.hostname.endsWith('.neon.tech')||url.pathname!=='/neondb'||url.searchParams.get('sslmode')!=='require')throw new Error('Unexpected staging connection.')
  const identity=createHash('sha256').update(`${url.hostname}${url.pathname}`).digest('hex')
  if(identity!==report.sourceIdentity)throw new Error('The verified backup belongs to a different database.')
  const pool=new Pool({connectionString:databaseUrl,max:2,connectionTimeoutMillis:15000,query_timeout:30000,statement_timeout:30000})
  try {
    const known=(await pool.query<{id:string}>('SELECT id FROM schema_migrations ORDER BY id')).rows.map((r)=>r.id)
    for(const name of ['001_initial.sql','002_vocab_and_review.sql','003_textbook_and_grammar.sql'])if(!known.includes(name))throw new Error('Unexpected pre-migration schema; stop and inspect.')
    const applied=await runMigrations(pool)
    console.log(JSON.stringify({status:'staging-migration-complete',applied,backupVerified:true}))
  } finally {await pool.end()}
}
main().catch(()=>{console.error('Staging migration stopped. Check backup report, identity, permissions and schema. Credentials are not logged.');process.exitCode=1})
