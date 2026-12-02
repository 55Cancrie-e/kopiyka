import { beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../app'
import { asGuest, asVisitor } from '../test/client'
import { createTestDb } from '../test/db'

const PASSWORD = 'correct horse'
let app: ReturnType<typeof createApp>
let emails = 0

beforeAll(async () => {
  const db = await createTestDb()
  app = createApp(async () => db)
})

const newEmail = () => `route${++emails}@example.com`

/** A browser signed up as a member with a fresh email. */
async function asMember() {
  const browser = await asGuest(app)
  const email = newEmail()
  const res = await browser.call('POST', '/api/auth/sign-up', { email, password: PASSWORD })
  expect(res.status).toBe(200)
  return { browser, email }
}

const withCookie = (cookie: string) => ({ headers: { cookie } })

describe('auth routes', () => {
  it('signs up and sends a new cookie', async () => {
    const guest = await asGuest(app)
    const old = guest.cookie

    const res = await guest.call('POST', '/api/auth/sign-up', {
      email: 'Ann.Route@Example.com',
      password: PASSWORD,
    })

    expect(res.status).toBe(200)
    expect(res.body.user).toEqual({
      id: guest.user.id,
      kind: 'member',
      email: 'ann.route@example.com',
    })
    expect(guest.cookie).not.toBe(old)
    expect((await app.request('/api/categories', withCookie(old))).status).toBe(401)
    expect((await guest.call('GET', '/api/categories')).status).toBe(200)
  })

  it('answers the session with the email', async () => {
    const guest = await asGuest(app)
    const { browser, email } = await asMember()

    expect(guest.user.email).toBeNull()
    expect((await browser.call('POST', '/api/session', {})).body.user).toMatchObject({
      kind: 'member',
      email,
    })
  })

  it('explains a short password', async () => {
    const guest = await asGuest(app)

    const res = await guest.call('POST', '/api/auth/sign-up', {
      email: newEmail(),
      password: 'short',
    })

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('validation_error')
    expect(res.body.error.message).toContain('Use at least 8 characters.')
  })

  it('signs in without a session', async () => {
    const { email } = await asMember()
    const visitor = asVisitor(app)

    const res = await visitor.call('POST', '/api/auth/sign-in', { email, password: PASSWORD })

    expect(res.status).toBe(200)
    expect(res.body.user).toMatchObject({ kind: 'member', email })
    expect(visitor.cookie).not.toBe('')
    expect((await visitor.call('GET', '/api/categories')).status).toBe(200)
  })

  it('matches the email however it is typed', async () => {
    const { email } = await asMember()
    const shouted = ` ${email.toUpperCase()} `

    const signIn = await asVisitor(app).call('POST', '/api/auth/sign-in', {
      email: shouted,
      password: PASSWORD,
    })
    const signUp = await (
      await asGuest(app)
    ).call('POST', '/api/auth/sign-up', {
      email: shouted,
      password: PASSWORD,
    })

    expect(signIn.status).toBe(200)
    expect(signUp.status).toBe(409)
    expect(signUp.body.error.code).toBe('email_taken')
  })

  it('replaces the guest of the browser on sign-in', async () => {
    const { email } = await asMember()
    const guest = await asGuest(app)
    const old = guest.cookie
    await guest.call('POST', '/api/categories', {
      name: 'Mine',
      type: 'expense',
      color: '#2f7d5b',
      budget: null,
    })

    const res = await guest.call('POST', '/api/auth/sign-in', { email, password: PASSWORD })

    expect(res.status).toBe(200)
    const names = (await guest.call('GET', '/api/categories')).body.map(
      (category: { name: string }) => category.name,
    )
    expect(names).not.toContain('Mine')
    expect((await app.request('/api/categories', withCookie(old))).status).toBe(401)
  })

  it('signs out and clears the cookie', async () => {
    const { browser } = await asMember()
    const old = browser.cookie

    const res = await browser.call('POST', '/api/auth/sign-out', {})

    expect(res.status).toBe(204)
    expect(res.headers.get('set-cookie')).toMatch(/^kopiyka_session=;/)
    expect(res.headers.get('set-cookie')).toMatch(/Max-Age=0/)
    expect(res.headers.get('set-cookie')).toMatch(/Path=\/api/)
    expect(browser.cookie).toBe('')
    expect((await app.request('/api/categories', withCookie(old))).status).toBe(401)
  })

  it('signs out a browser without a session', async () => {
    expect((await asVisitor(app).call('POST', '/api/auth/sign-out', {})).status).toBe(204)
  })

  it('changes the password', async () => {
    const { browser, email } = await asMember()

    const res = await browser.call('PUT', '/api/account/password', {
      current: PASSWORD,
      next: 'new horse 2',
    })

    expect(res.status).toBe(204)
    expect((await browser.call('GET', '/api/categories')).status).toBe(200)
    const again = await asVisitor(app).call('POST', '/api/auth/sign-in', {
      email,
      password: 'new horse 2',
    })
    expect(again.status).toBe(200)
  })

  it('deletes the account', async () => {
    const { browser, email } = await asMember()

    const res = await browser.call('DELETE', '/api/account', { password: PASSWORD })

    expect(res.status).toBe(204)
    expect(res.headers.get('set-cookie')).toMatch(/Max-Age=0/)
    const again = await asVisitor(app).call('POST', '/api/auth/sign-in', {
      email,
      password: PASSWORD,
    })
    expect(again.status).toBe(401)
    expect(again.body.error.code).toBe('invalid_credentials')
  })

  it('keeps the account routes for members', async () => {
    const guest = await asGuest(app)

    const res = await guest.call('PUT', '/api/account/password', {
      current: PASSWORD,
      next: 'new horse 2',
    })

    expect(res.status).toBe(403)
    expect(res.body.error.code).toBe('not_member')
  })
})
