import 'dotenv/config'
import mongoose from 'mongoose'
import app from './app.js'
import { connectDatabase } from './config/database.js'
import { migrateLegacyTaskStatuses } from './migrations/migrateStatus.js'
import { startReminderScheduler, stopReminderScheduler } from './services/reminder.service.js'

const port = Number(process.env.PORT) || 5000
const host = process.env.HOST || '127.0.0.1'

async function startServer() {
  await connectDatabase()

  const migration = await migrateLegacyTaskStatuses()
  if (migration.modifiedCount > 0) {
    console.log(`Migrated ${migration.modifiedCount} legacy 'In Progress' task(s) to 'Pending'.`)
  }

  startReminderScheduler()

  const server = app.listen(port, host, () => {
    console.log(`TaskMate API listening on http://${host}:${port}`)
  })

  async function shutdown(signal) {
    stopReminderScheduler()
    server.close(async () => {
      await mongoose.disconnect()
      console.log(`${signal}: server stopped`)
      process.exit(0)
    })
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

startServer().catch((error) => {
  console.error('Failed to start TaskMate API:', error.message)
  process.exit(1)
})
