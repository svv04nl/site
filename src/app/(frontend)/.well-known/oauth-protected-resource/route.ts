import { protectedResourceMetadata } from '@/lib/mcp/metadata'

export const GET = protectedResourceMetadata

// Per request: the resource is the address the client used (svv04.nl, a preview, localhost).
export const dynamic = 'force-dynamic'
