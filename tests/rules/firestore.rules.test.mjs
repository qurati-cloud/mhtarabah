// Runs against the local Firestore emulator only (no real project data):
//   npm run test:rules
import test, {before, after, beforeEach} from 'node:test';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment, assertFails, assertSucceeds} from '@firebase/rules-unit-testing';
import {doc, getDoc, setDoc, getDocs, collection, deleteDoc, updateDoc, writeBatch} from 'firebase/firestore';

let env;
const OWNER = 'quraaty@gmail.com';
const verified = (uid, email) => env.authenticatedContext(uid, {email, email_verified: true}).firestore();
const unverified = (uid, email) => env.authenticatedContext(uid, {email, email_verified: false}).firestore();
const seed = fn => env.withSecurityRulesDisabled(ctx => fn(ctx.firestore()));

before(async () => {
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
  env = await initializeTestEnvironment({projectId: 'demo-mhtarabah',
    firestore: {rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host, port: Number(port)}});
});
after(() => env?.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async db => {
    await setDoc(doc(db, 'families/famA'), {email: 'a@x.com'});
    await setDoc(doc(db, 'families/famA/profiles/kid1'), {name: 'سارة'});
    await setDoc(doc(db, 'families/famA/profiles/kid1/progress/mh_math_v1'), {value: {score: 3}});
    await setDoc(doc(db, 'families/famB'), {email: 'b@x.com'});
    await setDoc(doc(db, 'families/famB/profiles/kidB'), {name: 'علي'});
    await setDoc(doc(db, 'families/famB/profiles/kidB/progress/mh_math_v1'), {value: {score: 9}});
    await setDoc(doc(db, 'roles/editor1'), {role: 'editor'});
    await setDoc(doc(db, 'roles/admin1'), {role: 'admin'});
    await setDoc(doc(db, 'siteContent/home-cards'), {value: {}});
  });
});

test('a family reads and writes only its own children', async () => {
  const a = verified('famA', 'a@x.com');
  await assertSucceeds(getDoc(doc(a, 'families/famA/profiles/kid1/progress/mh_math_v1')));
  await assertSucceeds(setDoc(doc(a, 'families/famA/profiles/kid1/progress/mh_math_v1'), {value: {score: 4}}));
  await assertFails(getDoc(doc(a, 'families/famB/profiles/kidB/progress/mh_math_v1')));
  await assertFails(setDoc(doc(a, 'families/famB/profiles/kidB/progress/mh_math_v1'), {value: {score: 0}}));
  await assertFails(getDocs(collection(a, 'families/famB/profiles')));
  await assertFails(setDoc(doc(a, 'families/famB/profiles/evil'), {name: 'x'}));
});

test('signed-out and unverified users cannot touch family data', async () => {
  const anon = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(anon, 'families/famA/profiles/kid1')));
  const u = unverified('famA', 'a@x.com');
  await assertFails(getDoc(doc(u, 'families/famA/profiles/kid1')));
  await assertFails(setDoc(doc(u, 'families/famA/profiles/kid1/progress/mh_math_v1'), {value: {}}));
});

test('progress keys are restricted to known games and value shape', async () => {
  const a = verified('famA', 'a@x.com');
  const p = k => doc(a, 'families/famA/profiles/kid1/progress/' + k);
  for (const k of ['mh-city-save-v1', 'mh_runner_record_v1', 'mh-daily-v1:2026-12-10', 'mh-colors-v1', 'mh-neighborhood-v1', 'mh-neighborhood-stage-1000', 'mh-neighborhood-meta-v1'])
    await assertSucceeds(setDoc(p(k), {value: {ok: 1}}), k);
  await assertFails(setDoc(p('random-key'), {value: {}}));
  await assertFails(setDoc(p('mh-neighborhood-stage-1001'), {value: {}}));
  await assertFails(setDoc(p('mh-neighborhood-stage-01'), {value: {}}));
  await assertFails(setDoc(p('mh_math_v1'), {value: {}, extra: 1}));
  await assertFails(setDoc(p('mh_math_v1'), {value: 'string'}));
  await assertFails(setDoc(doc(a, 'families/famA/profiles/ghost/progress/mh_math_v1'), {value: {}}));
});

test('child profiles: only parent creates valid profiles; admins see but cannot read portraits', async () => {
  const a = verified('famA', 'a@x.com');
  await assertSucceeds(setDoc(doc(a, 'families/famA/profiles/kid2'), {name: 'ليلى'}));
  await assertFails(setDoc(doc(a, 'families/famA/profiles/kid3'), {name: ''}));
  await assertFails(setDoc(doc(a, 'families/famA/profiles/kid3'), {name: 'x', role: 'admin'}));
  await seed(db => setDoc(doc(db, 'families/famA/avatars/kid1'), {name: 'سارة', image: ''}));
  const admin = verified('admin1', 'adm@x.com');
  await assertSucceeds(getDoc(doc(admin, 'families/famA/profiles/kid1')));
  await assertFails(getDoc(doc(admin, 'families/famA/avatars/kid1')));
  await assertFails(getDoc(doc(admin, 'families/famA/profiles/kid1/progress/mh_math_v1')));
});

test('profile deletion requires the deletion marker written in the same batch', async () => {
  const a = verified('famA', 'a@x.com');
  await assertFails(deleteDoc(doc(a, 'families/famA/profiles/kid1')));
  const b = writeBatch(a);
  b.update(doc(a, 'families/famA/profiles/kid1'), {deleting: true});
  b.set(doc(a, 'families/famA/deletedProfiles/kid1'), {deleted: true});
  await assertSucceeds(b.commit());
  await assertSucceeds(deleteDoc(doc(a, 'families/famA/profiles/kid1')));
  await assertFails(setDoc(doc(a, 'families/famA/profiles/kid1'), {name: 'again'}));
});

test('roles: users cannot grant themselves roles; only admins assign valid roles', async () => {
  const a = verified('famA', 'a@x.com');
  await assertFails(setDoc(doc(a, 'roles/famA'), {role: 'admin'}));
  const editor = verified('editor1', 'e@x.com');
  await assertFails(setDoc(doc(editor, 'roles/famA'), {role: 'editor'}));
  await assertFails(updateDoc(doc(editor, 'roles/editor1'), {role: 'admin'}));
  const admin = verified('admin1', 'adm@x.com');
  await assertSucceeds(setDoc(doc(admin, 'roles/famA'), {role: 'editor'}));
  await assertFails(setDoc(doc(admin, 'roles/famB'), {role: 'superuser'}));
  const owner = verified('ownerUid', OWNER);
  await assertSucceeds(setDoc(doc(owner, 'roles/famB'), {role: 'user'}));
  const fakeOwner = unverified('x', OWNER);
  await assertFails(setDoc(doc(fakeOwner, 'roles/famB'), {role: 'admin'}));
});

test('site content: public read, editors edit content but not protected settings, users never', async () => {
  const anon = env.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(anon, 'siteContent/home-cards')));
  await assertFails(setDoc(doc(anon, 'siteContent/home-cards'), {value: {}}));
  await assertFails(setDoc(doc(verified('famA', 'a@x.com'), 'siteContent/home-cards'), {value: {}}));
  const editor = verified('editor1', 'e@x.com');
  await assertSucceeds(setDoc(doc(editor, 'siteContent/home-cards'), {value: {a: 1}}));
  await assertFails(setDoc(doc(editor, 'siteContent/adventure-settings'), {value: {}}));
  await assertFails(setDoc(doc(editor, 'siteContent/library-order-v1'), {value: {}}));
  await assertSucceeds(setDoc(doc(verified('admin1', 'adm@x.com'), 'siteContent/adventure-settings'), {value: {}}));
});

test('account deletion requests: only the fresh owner session, never the site owner', async () => {
  const a = env.authenticatedContext('famA', {email: 'a@x.com', email_verified: true, auth_time: Math.floor(Date.now() / 1000)}).firestore();
  const {serverTimestamp} = await import('firebase/firestore');
  await assertSucceeds(setDoc(doc(a, 'accountDeletionRequests/famA'), {requestedAt: serverTimestamp(), status: 'pending'}));
  await assertFails(setDoc(doc(a, 'accountDeletionRequests/famB'), {requestedAt: serverTimestamp(), status: 'pending'}));
  const stale = env.authenticatedContext('famB', {email: 'b@x.com', email_verified: true, auth_time: Math.floor(Date.now() / 1000) - 3600}).firestore();
  await assertFails(setDoc(doc(stale, 'accountDeletionRequests/famB'), {requestedAt: serverTimestamp(), status: 'pending'}));
  const owner = env.authenticatedContext('ownerUid', {email: OWNER, email_verified: true, auth_time: Math.floor(Date.now() / 1000)}).firestore();
  await assertFails(setDoc(doc(owner, 'accountDeletionRequests/ownerUid'), {requestedAt: serverTimestamp(), status: 'pending'}));
});

test('runner world records only move upward and stay plausible', async () => {
  const anon = env.authenticatedContext('anon1', {firebase: {sign_in_provider: 'anonymous'}}).firestore();
  await assertSucceeds(setDoc(doc(anon, 'runnerWorldRecords/solo'), {distance: 100, stars: 50}));
  await assertFails(setDoc(doc(anon, 'runnerWorldRecords/solo'), {distance: 90, stars: 60}));
  await assertFails(setDoc(doc(anon, 'runnerWorldRecords/solo'), {distance: 200, stars: 9999}));
  await assertFails(setDoc(doc(anon, 'runnerWorldRecords/cheat'), {distance: 1, stars: 0}));
});
