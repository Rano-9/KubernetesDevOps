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
let db = false
let count = 0

const get_db = async () => {
  const client = new Client()
  try {
    await client.connect()
    if (db) { await client.end(); }
    else {
      try {
        db = true
        console.log("switched db -> True")
        try {
          await client.query("SELECT counter FROM Counters")

        } catch (err: any) {
          if (err.code == "42P01") {
            try {
              await client.query('CREATE TABLE Counters ( counter integer )')
              await client.query('INSERT INTO Counters(counter) VALUES(0)')
              console.log("Created new table")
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
      }
      catch (err) {
        await client.end()
        db = false
        console.log("Switched db -> false on second catch")
      }
    }
  }
  catch (err) {
    await client.end()
    db = false
    console.log("Swithed db -> false on first catch")
    console.log(err)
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
      if (db) {
        console.log("DB available")
        return res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ status: true }))
      }
      console.log("DB unavailable")
      return res.writeHead(500, { "Content-Type": "application/json" }).end(JSON.stringify({ status: false }))
    }
    catch {
      console.log("DB unavailable")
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