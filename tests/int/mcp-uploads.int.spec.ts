// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

const payload = {
  findByID: vi.fn(async () => ({ id: 7, role: 'editor' })),
  create: vi.fn(async (args: any) => ({ id: 55, url: '/media/x.png', alt: args.data.alt })),
  logger: { error: vi.fn() },
}
vi.mock('payload', () => ({ getPayload: async () => payload }))
vi.mock('@payload-config', () => ({ default: {} }))

const { signUploadToken, verifyUploadToken, checkImage, checkImageUrl, safeFilename } =
  await import('@/lib/mcp/uploads')
const { POST } = await import('@/app/(frontend)/api/mcp-upload/[token]/route')

beforeEach(() => vi.clearAllMocks())

describe('upload token', () => {
  it('round-trips user, batch and purpose', async () => {
    const { token, batch } = await signUploadToken(7, 'Foto')
    expect(await verifyUploadToken(token)).toMatchObject({ u: 7, b: batch, p: 'Foto' })
  })

  it('rejects a tampered or expired token', async () => {
    const { token } = await signUploadToken(7)
    const [data, sig] = token.split('.')
    const forged = Buffer.from(JSON.stringify({ u: 1, b: 'x', e: Date.now() + 1e6 })).toString(
      'base64url',
    )
    expect(await verifyUploadToken(`${forged}.${sig}`)).toBeNull()
    expect(await verifyUploadToken(`${data}.x${sig}`)).toBeNull()
    expect(await verifyUploadToken(token, Date.now() + 61 * 60_000)).toBeNull()
    expect(await verifyUploadToken(undefined)).toBeNull()
  })
})

describe('checks', () => {
  it('accepts images and refuses other types, names and sizes', () => {
    expect(checkImage('image/png', 100, 'a.png')).toBeNull()
    expect(checkImage('application/pdf', 100, 'a.pdf')?.status).toBe(415)
    expect(checkImage('image/png', 100, 'a.exe')?.status).toBe(415)
    expect(checkImage('image/png', 11 * 1024 * 1024, 'a.png')?.status).toBe(413)
    expect(checkImage('image/png', 0, 'a.png')?.status).toBe(400)
  })

  it('refuses non-https and local URLs', () => {
    expect(checkImageUrl('https://svv04.nl/a.png')).toBeNull()
    for (const url of [
      'http://svv04.nl/a.png',
      'https://localhost/a.png',
      'https://foo.local/a.png',
      'https://127.0.0.1/a.png',
      'https://10.1.2.3/a.png',
      'https://192.168.1.1/a.png',
      'https://172.20.0.1/a.png',
      'https://169.254.169.254/a.png',
      'https://[::1]/a.png',
      'nonsense',
    ]) {
      expect(checkImageUrl(url), url).toBeTruthy()
    }
  })

  it('sanitises file names', () => {
    expect(safeFilename('../Foto één.PNG')).toBe('Foto-een.PNG')
  })
})

describe('POST /api/mcp-upload/[token]', () => {
  const send = async (token: string, fields: Record<string, string | File>) => {
    const form = new FormData()
    for (const [k, v] of Object.entries(fields)) {
      form.set(k, v)
    }
    return POST(new Request('http://x/api/mcp-upload/t', { method: 'POST', body: form }), {
      params: Promise.resolve({ token }),
    })
  }
  const png = new File([new Uint8Array([1, 2, 3])], 'a.png', { type: 'image/png' })

  it('answers 401 for a bad token', async () => {
    expect((await send('nep.token', { file: png, alt: 'a' })).status).toBe(401)
  })

  it('answers 400 without file or alt, 415 for a non-image', async () => {
    const { token } = await signUploadToken(7)
    expect((await send(token, { file: png })).status).toBe(400)
    const pdf = new File(['x'], 'a.pdf', { type: 'application/pdf' })
    expect((await send(token, { file: pdf, alt: 'a' })).status).toBe(415)
    expect(payload.create).not.toHaveBeenCalled()
  })

  it('stores the image as the token user with the batch id', async () => {
    const { token, batch } = await signUploadToken(7)
    const res = await send(token, { file: png, alt: 'Een foto' })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ id: 55, url: '/media/x.png', alt: 'Een foto' })
    expect(payload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'media',
        data: { alt: 'Een foto', mcpUploadBatch: batch },
        overrideAccess: false,
        user: expect.objectContaining({ id: 7, collection: 'users' }),
      }),
    )
  })
})
