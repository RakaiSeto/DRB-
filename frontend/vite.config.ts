import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import path from "path"

function normalizeBasePath(rawBasePath?: string) {
  if (!rawBasePath) return "/"

  const trimmed = rawBasePath.trim()
  if (!trimmed) return "/"

  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`
  return withLeadingSlash.endsWith("/")
    ? withLeadingSlash
    : `${withLeadingSlash}/`
}

const defaultBuildBasePath = "/pesangon_calculator/"
const appBasePath = normalizeBasePath(
  process.env.VITE_APP_BASE_PATH ?? defaultBuildBasePath
)

export default defineConfig(({ command }) => ({
  base: command === "build" ? appBasePath : "/",
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      "/api": {
        target: process.env.VITE_API_BASE_URL,
        changeOrigin: true,
      },
      "/media": {
        target: process.env.VITE_API_BASE_URL,
        changeOrigin: true,
      },
    },
  },
}))
