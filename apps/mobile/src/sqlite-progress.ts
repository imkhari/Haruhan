import * as SQLite from 'expo-sqlite'
import { createSqliteProgressRepository } from './progress'

const DB_NAME = 'haru_learning.db'

export function createExpoSqliteProgressRepository() {
  return createSqliteProgressRepository(() => SQLite.openDatabaseAsync(DB_NAME))
}
