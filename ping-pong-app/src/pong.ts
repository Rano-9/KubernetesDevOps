import { accessSync } from "node:fs"
import { readFile, writeFile } from "node:fs/promises"
import http from "node:http"
import { resourceUsage } from "node:process"
import { Client } from 'pg'

export type LogEntry = {
  timestamp: string[]
  pongs?: number
}

const port = Number(process.env.PORT) || 3001
const logPath = String(process.env.LOG_PATH) || null
const client = new Client()
let db = false
let count = 0

const get_db = async () => {
  if (db) return
  else {
    try {
      await client.connect()
      db = true
      let data = null

      try {
        data = await client.query("SELECT counter FROM Counters")

      } catch (err: any) {
        if (err.code == "42P01") {
          try {
            await client.query('CREATE TABLE Counters ( counter integer )')
            await client.query('INSERT INTO Counters(counter) VALUES(0)')
            console.log("Created new table")
            data = await client.query("SELECT counter FROM Counters")
          }
          catch (err: any) {
            console.log(err)
          }
        }
        else {
          console.log(err)
        }
      } finally {
        await client.end()
      }
      console.log(data?.rows)
      if (data?.rows) {
        count = data.rows.at(-1).counter
      }
      console.log("LOADED COUNTER NUMBER")
      console.log(count)
      console.log("CONNECTION ESTABLISHED")
    }
    catch (err) {
      client.end()
      count = 0
    }
  }
}
const updateCounter = (currentCounter: number) => {
  count = currentCounter + 1
  return count
}

const server = http.createServer(async (req, res) => {

  console.log("CONNECTION HAPPENING")
  console.log(req.url)
  if (req.url === "/healthz") {
    try {
      await get_db()
      console.log("HEALTHZ SUCCESS")
      return res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ status: true }))
    }
    catch {
      console.log("HEALTHZ FAILED")
      return res.writeHead(500, { "Content-Type": "application/json" }).end(JSON.stringify({ status: false }))
    }
  }
  if (req.url === "/pings") {
    return res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ pongs: count }))
  }
  if (req.url === "/") {

    if (db) {
      const updater = new Client()
      try {
        await updater.connect()
        const counter = updateCounter(count)
        const query = 'INSERT INTO counters(counter) VALUES($1) RETURNING *'
        const values = [String(counter)]
        const aft = await updater.query(query, values)

        console.log(aft.rows[0])
      }
      catch (err) {
        console.log(err)
      }
      finally {
        await updater.end()
      }
      return res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ message: `Pong ${count}` }))

    } else {
      if (logPath) {
        try {
          const rawData = await readFile(logPath, "utf8")
          const parsedData = JSON.parse(rawData) as Partial<LogEntry>
          count = parsedData.pongs!
          const counter = updateCounter(count)
          const newData = {
            pongs: counter,
            timestamp: Array.isArray(parsedData.timestamp)
              ? parsedData.timestamp.filter((entry): entry is string => typeof entry === "string")
              : [],
          } as LogEntry
          await writeFile(logPath, JSON.stringify(newData), { encoding: "utf-8" })
        } catch (error) {
          const nodeError = error as NodeJS.ErrnoException

          if (nodeError.code === "ENOENT") {

            const defaultLog: LogEntry = { timestamp: [], pongs: 0 }

            await writeFile(logPath, JSON.stringify(defaultLog), { encoding: "utf-8", flag: "wx" })
          } else {
            if (!res.headersSent) {
              return res.end()
            }
          }

          console.log(error)
        }
      }
      return res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ message: `Pong ${count}` }))

    }
  }
  return res.writeHead(200).end()

}
)


server.listen(port, "0.0.0.0", () => {
  console.log(`HTTP server listening on port ${port}`)
})