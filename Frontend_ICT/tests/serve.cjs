// Only generated database names on a loopback server can be used here.
const crypto = require('node:crypto')
const assert = require('node:assert/strict')
const mongoose = require('../../Backend_ICT/node_modules/mongoose')
const mongo = process.env.TEST_MONGO || 'mongodb://127.0.0.1:27017'
assert.match(mongo, /^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/)
Object.assign(process.env, {
  MONGODB_URL: mongo + '/ictak_e2e_' + crypto.randomBytes(6).toString('hex'),
  JWT_SECRET: crypto.randomUUID(),
  NODE_ENV: 'test',
  SMTP_URL: '',
  GMAIL_APP_PASSWORD: '',
  UPLOAD_MB: '10',
  CROSS_SITE: 'false',
  FRONTEND_URL: 'http://127.0.0.1:31901',
  API_PROXY: 'http://127.0.0.1:31902',
})
const app = require('../../Backend_ICT/app')
const seed = require('../../Backend_ICT/scripts/seed')

async function serve() {
  await mongoose.connect(process.env.MONGODB_URL)
  await seed(process.env.ICTAK_TEST_PASSWORD)
  const api = app.listen(31902, '127.0.0.1')
  const { preview } = await import('vite')
  const site = await preview({ preview: { host: '127.0.0.1', port: 31901, strictPort: true } })
  async function close() {
    site.httpServer.close()
    api.close()
    await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
    process.exit()
  }
  process.once('SIGINT', close)
  process.once('SIGTERM', close)
}
serve().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
