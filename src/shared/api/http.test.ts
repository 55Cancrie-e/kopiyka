import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { apiServer } from '@/test/api'
import { ApiError } from './errors'
import { useSettings } from '@/shared/preferences'
import { apiClient } from './client'
import { onSessionRenewed, request, startSession } from './http'

const thing = z.object({ ok: z.boolean() })

describe('request', () => {
  it('refuses an answer that does not match the expected shape', async () => {
    apiServer.use(http.get('*/api/things', () => HttpResponse.json({ ok: 'yes' })))

    await expect(request('GET', '/things', thing)).rejects.toMatchObject({
      status: 200,
      code: 'internal_error',
      message: 'The server sent an unexpected answer.',
    })
  })

  it('turns an error body into ApiError', async () => {
    apiServer.use(
      http.get('*/api/things', () =>
        HttpResponse.json({ error: { code: 'not_found', message: 'Nope.' } }, { status: 404 }),
      ),
    )

    const error = await request('GET', '/things', thing).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, code: 'not_found', message: 'Nope.' })
  })

  it('reports a network failure in plain words', async () => {
    apiServer.use(http.get('*/api/things', () => HttpResponse.error()))

    await expect(request('GET', '/things', thing)).rejects.toMatchObject({
      status: 0,
      code: 'network_error',
      message: "Can't reach the server. Check your connection and try again.",
    })
  })

  it('renews the session once on no_session and retries', async () => {
    let sessions = 0
    let calls = 0
    apiServer.use(
      http.post('*/api/session', () => {
        sessions += 1
        return HttpResponse.json({ user: { id: 'u', kind: 'guest', email: null } })
      }),
      http.get('*/api/things', () => {
        calls += 1
        return calls === 1
          ? HttpResponse.json({ error: { code: 'no_session', message: 'Gone.' } }, { status: 401 })
          : HttpResponse.json({ ok: true })
      }),
    )

    expect(await request('GET', '/things', thing)).toEqual({ ok: true })
    expect(sessions).toBe(1)
    expect(calls).toBe(2)
  })

  it('gives up after one renewal', async () => {
    apiServer.use(
      http.post('*/api/session', () =>
        HttpResponse.json({ user: { id: 'u', kind: 'guest', email: null } }),
      ),
      http.get('*/api/things', () =>
        HttpResponse.json({ error: { code: 'no_session', message: 'Gone.' } }, { status: 401 }),
      ),
    )

    await expect(request('GET', '/things', thing)).rejects.toMatchObject({ code: 'no_session' })
  })

  it('shares one session renewal between parallel requests', async () => {
    let sessions = 0
    const seen = new Set<string>()
    apiServer.use(
      http.post('*/api/session', async () => {
        sessions += 1
        await new Promise((resolve) => setTimeout(resolve, 20))
        return HttpResponse.json({ user: { id: 'u', kind: 'guest', email: null } })
      }),
      http.get('*/api/things/:name', ({ params }) => {
        const name = String(params.name)
        if (!seen.has(name)) {
          seen.add(name)
          return HttpResponse.json(
            { error: { code: 'no_session', message: 'Gone.' } },
            { status: 401 },
          )
        }
        return HttpResponse.json({ name })
      }),
    )
    let renewed = 0
    const stop = onSessionRenewed(() => (renewed += 1))

    const results = await Promise.all(
      ['a', 'b', 'c'].map((name) =>
        request('GET', `/things/${name}`, z.object({ name: z.string() })),
      ),
    )

    stop()
    expect(results).toEqual([{ name: 'a' }, { name: 'b' }, { name: 'c' }])
    expect(sessions).toBe(1)
    expect(renewed).toBe(1)
  })

  it('hands listeners the new session', async () => {
    const fresh = { user: { id: 'new', kind: 'guest', email: null } }
    let ended = true
    apiServer.use(
      http.post('*/api/session', () => {
        ended = false
        return HttpResponse.json(fresh)
      }),
      http.get('*/api/things', () =>
        ended
          ? HttpResponse.json({ error: { code: 'no_session', message: 'Gone.' } }, { status: 401 })
          : HttpResponse.json({ ok: true }),
      ),
    )
    const seen: unknown[] = []
    const stop = onSessionRenewed((session) => seen.push(session))

    await request('GET', '/things', thing)

    stop()
    expect(seen).toEqual([fresh])
  })

  it('does not repeat a write after renewing the session', async () => {
    let sessions = 0
    let writes = 0
    apiServer.use(
      http.post('*/api/session', () => {
        sessions += 1
        return HttpResponse.json({ user: { id: 'new', kind: 'guest', email: null } })
      }),
      http.post('*/api/things', () => {
        writes += 1
        return HttpResponse.json(
          { error: { code: 'no_session', message: 'Gone.' } },
          { status: 401 },
        )
      }),
    )

    await expect(request('POST', '/things', thing, { body: { ok: true } })).rejects.toMatchObject({
      status: 401,
      code: 'no_session',
      message: "Your session ended, so this wasn't saved.",
    })
    expect(sessions).toBe(1)
    expect(writes).toBe(1)
  })
})

describe('the language sent to the server', () => {
  /** The JSON body of the next request to `path`. */
  function nextBody(path: string) {
    return new Promise<unknown>((resolve) => {
      apiServer.events.on('request:start', ({ request }) => {
        if (new URL(request.url).pathname === path) void request.clone().json().then(resolve)
      })
    })
  }

  it('asks for a new workspace in the chosen language', async () => {
    useSettings.getState().setLanguage('uk')
    const body = nextBody('/api/session')

    await startSession()

    expect(await body).toMatchObject({ language: 'uk' })
  })

  it('resets the data in the chosen language', async () => {
    useSettings.getState().setLanguage('uk')
    const body = nextBody('/api/data/reset')

    await apiClient.data.reset({ withDemo: false })

    expect(await body).toMatchObject({ withDemo: false, language: 'uk' })
  })
})
