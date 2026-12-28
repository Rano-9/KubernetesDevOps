import type { get } from "node:http"
import { api } from "./apiClient.js"
import { promiseHooks } from "node:v8"

export type PongEntry = {
  pongs?: number
}
type Check = {
  status: boolean
}

const pongPath = process.env.PONG_PATH || ""

export const readPong = async (): Promise<PongEntry> => {
  try {
    const pongResponse = await api.get<PongEntry>(pongPath)
    const data = pongResponse

    console.log(data)
    return data
  } catch (error) {
    const nodeError = error as NodeJS.ErrnoException

    console.log(error)
    return { pongs: 0 }
  }
}

export const checkPong = async (): Promise<Check> => {
  try {
    const response = await api.get<Check>("/healthz")
    console.log(response)
    return response
  }
  catch { 
    return {status: false} as Check 
  }
}