import 'dotenv/config'
import mongoose from 'mongoose'
import app from './app.js'
import { connectDatabase } from './config/database.js'

const port = Number(process.env.PORT) || 5000

async function startServer() {
  await connectDatabase()
  const server = app.listen(port, '127.0.0.1', () => {
    console.log(`TaskMate API listening on http://127.0.0.1:${port}`)
  })

  async function shutdown(signal) {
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
