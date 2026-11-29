import { getDb } from './connection.ts'
import { getCatalogSummary } from './catalog.ts'
import { seedDatabase } from './seed.ts'

const db = getDb()
db.exec("DELETE FROM meta WHERE key = 'seed_version'")
seedDatabase(db)

const summary = getCatalogSummary()
console.log('[DeltaLab] Base SQLite re-seedée :', JSON.stringify(summary))
