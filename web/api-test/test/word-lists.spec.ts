import { expect, test } from 'vitest'
import { adminAuthHeader, AppDbResetService, testagent, userAuthHeader } from './helpers'
import { testConfig } from './test.config'

test('built-ins are playable without a login and can be copied', async () => {
  await new AppDbResetService(testConfig.get('apiTestHelperUrl')).resetDb()
  const api = testagent(testConfig.get('apiUrl'))
  const path = '/api/word-lists'
  const owner = { Authorization: userAuthHeader('2213d9fc-3693-47ed-a495-cd5e7fc6dd0e') }
  const other = { Authorization: adminAuthHeader() }
  const { body: lists } = await api.get(path + '/builtins').expect(200)
  expect(lists.map((l: { name: string }) => l.name)).toEqual([
    'TOCFL Novice 1',
    'TOCFL Novice 2',
    'TOCFL Level 1',
    'TOCFL Level 2',
    'TOCFL Level 3',
    'TOCFL Level 4',
    'TOCFL Level 5',
    'Numbers',
    'Food & drink',
    'Family & friends',
    'HSK 1',
  ])
  const builtin = async (name: string) => {
    const { body: words } = await api
      .get(path + '/builtins/' + encodeURIComponent(name))
      .expect(200)
    expect(lists).toContainEqual({ name, count: words.length })
    return { name, words, public: true }
  }
  await api.get(path + '/builtins/unknown').expect(404)
  const list = { ...(await builtin('TOCFL Level 5')), public: false }
  const shared = await builtin('Food & drink')
  await api.get(path).expect(401)
  await api.post(path).send(list).expect(401)
  for (const words of [
    [],
    [list.words[0], list.words[0]],
    [{ word: '好', reading: 'hao' }],
  ]) {
    await api
      .post(path)
      .set(owner)
      .send({ ...list, words })
      .expect(400)
  }
  const { body: id } = await api.post(path).set(owner).send(list).expect(200)
  const url = path + '/' + id
  await api.get(url).set(owner).expect(200, list.words)
  await api.get(url).set(other).expect(404)
  await api.get(path).set(other).expect(200, [])
  await api.put(url).set(owner).send(shared).expect(200)
  await api.get(url).expect(401)
  await api.get(url).set(other).expect(200, shared.words)
  expect((await api.get(path).set(other)).body[0]).toMatchObject({
    id,
    mine: false,
    public: true,
  })
  await api.put(url).set(other).send(list).expect(404)
  await api.delete(url).set(other).expect(404)
  await api.delete(url).set(owner).expect(200)
  await api.get(url).set(owner).expect(404)
})
