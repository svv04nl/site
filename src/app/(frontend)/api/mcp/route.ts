import { getPayload } from 'payload'
import config from '@payload-config'
import { handleMcpRequest, methodNotAllowed } from '@/lib/mcp/server'

export async function POST(request: Request) {
  return handleMcpRequest(request, await getPayload({ config }))
}

export const GET = methodNotAllowed
export const DELETE = methodNotAllowed
