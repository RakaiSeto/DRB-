import axios from "axios"
import { ENV } from "@/lib/env"

function getDefaultApiBaseUrl() {
  const baseUrl = import.meta.env.BASE_URL || "/"
  if (baseUrl === "/") return ""
  return baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl
}

export const api = axios.create({
  baseURL: ENV.API_BASE_URL || getDefaultApiBaseUrl(),
  withCredentials: true,
})
