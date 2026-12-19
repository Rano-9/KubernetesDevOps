import http from "node:http"
import { Client } from 'pg'

const port = Number(process.env.PORT) || 3001
const client = new Client()
await client.connect()
let data = null
let count = 0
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
const updateCounter = (currentCounter: number) => {
  count = currentCounter + 1
  return count
}

const server = http.createServer(async (req, res) => {

  if (req.url === "/pings") {
    res.writeHead(200, { "Content-Type": "application/json" })
    res.end(JSON.stringify({ pongs: count }))
    return
  }
  if (req.url === "/pingpong") {
    const updater = new Client()
    try{
      await updater.connect()
      const counter = updateCounter(count)
      const query = 'INSERT INTO counters(counter) VALUES($1) RETURNING *'
      const values = [String(counter)]
      const aft = await updater.query(query, values)
      
      res.writeHead(200, { "Content-Type": "application/json" })
      res.end(JSON.stringify({ message: `Pong ${counter}` }))
      console.log(aft.rows[0])
    }
    catch (err) {
      console.log(err)
    }
    finally {
      await updater.end()
    }
      
    return
  }

  res.writeHead(404, { "Content-Type": "application/json" })
  res.end(JSON.stringify({ error: "Not Found" }))
})

server.listen(port, "0.0.0.0", () => {
  console.log(`HTTP server listening on port ${port}`)
})
