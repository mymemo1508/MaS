import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing'
import { readFile } from 'node:fs/promises'
import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  getDocs,
  collection,
  setLogLevel,
} from 'firebase/firestore'
setLogLevel('silent')

const env = await initializeTestEnvironment({
  projectId: 'demo-mas',
  firestore: { host: '127.0.0.1', port: 8088, rules: await readFile('firestore.rules', 'utf8') },
})
try {
  const owner = 'test-owner-' + Date.now()
  const session = (id) =>
    env.authenticatedContext(id, { firebase: { sign_in_provider: 'google.com' } }).firestore()
  const root = 'users/' + owner + '/boards'
  const at = (db) => doc(db, root, 'test')
  const mine = session(owner)
  const board = { payload: '{}', position: 0, version: 1 }
  await assertSucceeds(setDoc(at(mine), board))
  await assertSucceeds(getDocs(collection(mine, root)))
  for (const stranger of [
    env.unauthenticatedContext().firestore(),
    session('another-user'),
    env.authenticatedContext(owner, { firebase: { sign_in_provider: 'anonymous' } }).firestore(),
  ]) {
    await assertFails(getDoc(at(stranger)))
    await assertFails(getDocs(collection(stranger, root)))
    await assertFails(setDoc(at(stranger), { ...board, version: 2 }))
    await assertFails(deleteDoc(at(stranger)))
  }
  await assertFails(setDoc(at(mine), board))
  await assertFails(setDoc(at(mine), { ...board, version: 2, other: 1 }))
  await assertSucceeds(setDoc(at(mine), { ...board, version: 2 }))
  await assertSucceeds(deleteDoc(at(mine)))
  console.log('OK owner, foreign account, signed-out, wrong provider, version and field rules')
} finally {
  await env.cleanup()
}
