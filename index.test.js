"use strict";
// Services Deva Test File
// Copyright ©2000-2026 Quinn Michaels; All rights reserved.  
// Owner Signature Required For Lawful Use.  
// Distributed under VLA:63098259003138199526 LICENSE.md
// Friday, November 27, 2026 - 8:36:24 AM PST

// run with: npm test
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import Deva from '@indra.ai/deva';
import core from '@indra.ai/deva/package.json' with {type:'json'};
import pkg from './package.json' with {type:'json'};
import featureMethods from './feature/methods.js';
import SERVICES from './index.js';

const DIR = dirname(fileURLToPath(import.meta.url));
const STAGES = ['start', 'enter', 'done', 'ready'];
const TIERS = ['md5', 'sha256', 'sha512'];
const PLACEHOLDER = /::[a-z-]+::|\{\{profile\.[a-z]+\}\}/;
const FEATURE_KEYS = ['file'];

const digest = (data, algo) => createHash(algo).update(JSON.stringify(data)).digest('base64');

function assertTiers(stamped, label) {
  const base = {};
  for (const [k, v] of Object.entries(stamped)) {
    if (!TIERS.includes(k)) base[k] = v;
  }
  const walk = {...base};
  for (const t of TIERS) {
    assert.equal(typeof stamped[t], 'string', `${label} has ${t}`);
    assert.equal(stamped[t], digest(walk, t), `${label} ${t} covers the data and the tiers before it`);
    walk[t] = stamped[t];
  }
}

// stub client built in code: the core VLA for the core check and the agent VLA for Services Deva.
// methods, when set, is bound at init from features.services.methods by the feature loader.
const client = (agentVLA = pkg.VLA, methods = false) => ({
  id: '00000000000000000000',
  key: 'client',
  VLA: structuredClone(core.VLA),
  prompt: {
    emoji: '🧪',
    text: 'client',
    colors: {
      label: {R: 2, G: 229, B: 77},
      text: {R: 2, G: 229, B: 77},
    },
  },
  profile: {
    id: '00000000000000000000',
    name: 'Test Client',
    describe: 'Test client for Services Deva',
    lang: 'en',
    locale: 'en-US',
    currency: 'USD',
  },
  features: {
    license: {
      concerns: [],
      global: {},
      devas: {
        services: structuredClone(agentVLA),
      },
    },
    services: {
      concerns: ['a services concern'],
      global: {},
      methods: methods || undefined,
    },
  },
});

let FEATURE = null;

after(async () => {
  if (SERVICES._active) await SERVICES.stop();
  if (FEATURE && FEATURE._active) await FEATURE.stop();
});

test('services builds as a Deva and waits offline before init', async () => {
  assert.ok(SERVICES instanceof Deva, 'the export is a Deva');
  assert.equal(SERVICES.agent().key || SERVICES._agent.key, 'services', 'agent key is services');
  assert.equal(await SERVICES.stop(), SERVICES._messages.offline, 'stop before init answers offline');
});

test('services data has no placeholders left', () => {
  assert.doesNotMatch(JSON.stringify(pkg.data), PLACEHOLDER, 'package.json data');
  assert.doesNotMatch(JSON.stringify(pkg.VLA), PLACEHOLDER, 'package.json VLA');
  assert.doesNotMatch(pkg.copyright, PLACEHOLDER, 'package.json copyright');
});

test('func, methods, and listeners start empty, and onInit, onReady, and onError exist', () => {
  assert.deepEqual(Object.keys(SERVICES.func), [], 'func starts empty');
  assert.deepEqual(Object.keys(SERVICES.methods), [], 'methods starts empty');
  assert.deepEqual(Object.keys(SERVICES.listeners), [], 'listeners starts empty');
  assert.equal(typeof SERVICES.onInit, 'function', 'onInit');
  assert.equal(typeof SERVICES.onReady, 'function', 'onReady');
  assert.equal(typeof SERVICES.onError, 'function', 'onError');
});

test('services comes online and walks to ready', async () => {
  const prompts = [];
  SERVICES.listen('devacore:prompt', packet => prompts.push(packet.text));
  const data = await SERVICES.init(client());
  for (const k of STAGES) assert.equal(typeof data[k], 'number', `${k} timestamp`);
  assert.ok(data.start <= data.enter && data.enter <= data.done && data.done <= data.ready, 'stages in order');
  assert.equal(data.value, 'init');
  assert.equal(typeof data.id.uid, 'string', 'uid');
  assertTiers(data, 'init packet');
  assertTiers(data.id, 'init packet id');
  assert.ok(prompts.includes(`${SERVICES.vars.messages.ready} > VLA:${pkg.VLA.uid}`), 'onReady prompts the ready message');
  assert.ok(SERVICES._active, 'the Deva is active');
});

test('services info matches the package', () => {
  const info = SERVICES.info();
  assert.equal(info.name, '@indra.ai/deva.services');
  assert.equal(info.version, pkg.version);
  assert.equal(info.id, pkg.id);
  assert.equal(info.describe, pkg.description);
  assert.equal(info.url, pkg.homepage);
  assert.equal(info.git, pkg.repository.url);
  assert.equal(info.VLA.uid, pkg.VLA.uid);
  assertTiers(info, 'info()');
});

test('services agent matches the package', () => {
  const agent = SERVICES.agent();
  const profile = pkg.data.agent.profile;
  assert.equal(agent.key, 'services');
  assert.equal(agent.id, pkg.id);
  assert.equal(agent.profile.id, pkg.id);
  assert.equal(agent.profile.name, 'Services Deva');
  assert.equal(agent.profile.describe, profile.describe);
  assert.equal(agent.profile.owner, 'Quinn Michaels');
  assert.equal(agent.profile.creator, 'Quinn Michaels');
  assert.equal(typeof agent.profile.style, 'string', 'style is present');
  assert.ok(agent.profile.style.length > 0, 'style is not empty');
  assertTiers(agent, 'agent()');
});

test('agent profile style matches the corrected provider text', () => {
  const agent = SERVICES.agent();
  assert.equal(agent.profile.style, 'Has the style of a services technical provider.');
});

test('services uid carries hash tiers and a fingerprint of its contents', () => {
  const id = SERVICES.uid();
  assert.equal(typeof id.uid, 'string', 'uid');
  assert.ok(id.uid.length > 0, 'uid is not empty');
  assert.equal(id.license, pkg.VLA.uid, 'license is the package VLA uid');
  assertTiers(id, 'uid()');
  assert.equal(id.fingerprint, digest({
    license: id.license,
    client: id.client,
    agent: id.agent,
    machine: id.machine,
    core_hash: id.core_hash,
  }, 'sha256'), 'fingerprint is the sha256 of license, client, agent, machine, and core_hash');
});

test('services status returns the active-since string', () => {
  const status = SERVICES.status();
  assert.equal(typeof status, 'string', 'status is a string');
  assert.match(status, /^Services Deva active since /, 'status names the Deva and the start time');
});

test('services utils answer with trimmed text', () => {
  const {translate, parse, process} = SERVICES.utils;
  for (const util of [translate, parse, process]) assert.equal(util('  hello  '), 'hello');
});

test('services vars include the ready message, trigger, and empty context', () => {
  assert.equal(SERVICES.vars.messages.ready, '🛠️ Services Deva Ready');
  assert.equal(SERVICES.vars.trigger, '@SERVICES');
  assert.deepEqual(SERVICES.vars.context, {}, 'context starts empty');
  assert.deepEqual(SERVICES.vars.ask.history, [], 'ask history starts empty');
});

test('services help pages match the files and carry the package license', async () => {
  const main = await SERVICES.help('main', DIR);
  assert.match(main, /^# \{\{profile\.name\}\}$/m, 'main help heading as in help/main.feecting');
  assert.match(main, /^#bg = \{\{profile\.background\}\}$/m, 'main help uses profile.background');
  const corpus = await SERVICES.help('corpus', DIR);
  assert.match(corpus, /^# \{\{agent\.name\}\}$/m, 'corpus help heading');
  const license = await SERVICES.help('main:license', DIR);
  assert.match(license, new RegExp(`^\\s*uid: ${pkg.VLA.uid}$`, 'm'), 'license uid');
  for (const t of TIERS) assert.ok(license.includes(`${t}: ${pkg.VLA[t]}`), `${t} hash in the license help`);
});

test('feature/methods.js exports only the current methods', () => {
  assert.deepEqual(Object.keys(featureMethods), FEATURE_KEYS, 'feature export names');
  for (const key of FEATURE_KEYS) assert.equal(typeof featureMethods[key], 'function', `feature.${key}`);
});

test('services stops through the full chain', async () => {
  const data = await SERVICES.stop();
  assert.equal(data.key, 'shutdown', 'the chain ends on shutdown');
  assert.equal(data.value, 'services');
  assert.equal(SERVICES._active, false, 'the Deva is offline after stop');
});

// the feature loader binds client.features.services.methods onto the Deva at init.
// this uses a fresh instance after SERVICES has stopped so only one services Deva is active on the shared event bus.
test('feature methods from feature/methods.js load at runtime', async () => {
  ({default: FEATURE} = await import('./index.js?feature'));
  const data = await FEATURE.init(client(pkg.VLA, featureMethods));
  assert.equal(typeof data.ready, 'number', 'feature instance reaches ready');
  for (const key of FEATURE_KEYS) assert.equal(typeof FEATURE.methods[key], 'function', `the feature loader binds ${key}`);
});

// the refusal check loads a fresh Services Deva instance from the same file, so it starts from a clean state.
test('services refuses to start with a bad agent VLA', async () => {
  if (FEATURE && FEATURE._active) await FEATURE.stop();
  const {default: REFUSE} = await import('./index.js?refuse');
  const prompts = [];
  REFUSE.listen('devacore:prompt', packet => prompts.push(packet.text));
  const result = await REFUSE.init(client({uid: 'bad'}));
  assert.equal(result, REFUSE._messages.checkVLA, 'init answers with the invalid VLA message');
  assert.ok(prompts.includes(REFUSE._messages.checkVLA), 'core prompts the invalid VLA message');
  assert.equal(REFUSE._active, false, 'the Deva stays offline');
});