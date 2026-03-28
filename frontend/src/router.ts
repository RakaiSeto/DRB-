import { createRouter } from "@tanstack/react-router"
import { routeTree } from "./routeTree.gen"
import { queryClient } from "@/lib/query-client"

function normalizeRouterBasePath(baseUrl: string) {
  if (!baseUrl || baseUrl === "/") return "/"
  const withoutTrailingSlash = baseUrl.endsWith("/")
    ? baseUrl.slice(0, -1)
    : baseUrl
  return withoutTrailingSlash || "/"
}

const routerBasePath = normalizeRouterBasePath(import.meta.env.BASE_URL)

export const router = createRouter({
  routeTree,
  basepath: routerBasePath,
  context: {
    queryClient,
  },
})
