# Services Deva

[![npm](https://img.shields.io/npm/v/@indra.ai/deva.services)](https://www.npmjs.com/package/@indra.ai/deva.services) [![Tests](https://github.com/indraai/deva.services/actions/workflows/test.yml/badge.svg)](https://github.com/indraai/deva.services/actions/workflows/test.yml) [![Publish](https://github.com/indraai/deva.services/actions/workflows/publish.yml/badge.svg)](https://github.com/indraai/deva.services/actions/workflows/publish.yml)

Services Deva handles Services in Deva.world. It manages services for the users and entities to ensure everything is online and running. Its agent key is `services`. The package entry (`index.js`) exports a ready Deva with empty `func`, `methods`, and `listeners`. The `feature` and `file` methods live in `feature/methods.js` and are bound at runtime by the feature loader.

## Requirements

- Node.js with npm. Services Deva's `package.json` sets no `engines`. Deva Core declares `"node": ">=22"` and `"npm": ">=9.5.1"` in its own `package.json`.
- A project with `"type": "module"` in its `package.json`. Services Deva is an ES module.
- `@indra.ai/deva` (Deva Core). Services Deva lists it as a `dependency`.

## Install

```bash
npm install @indra.ai/deva.services --save
```

```js
import ServicesDeva from '@indra.ai/deva.services';
```

## Two licenses

A running Deva carries two separate licenses, and each is checked on its own.

- **The core license** comes through the client data as `client.VLA`. Deva Core checks it against the core package's VLA at the start of `init`.
- **The agent license** comes through the license feature data as `features.license.devas.services`. Deva Core checks it against the VLA in Services Deva's own `package.json` right after the features load and before the start chain. Services Deva also has an `onInit` of its own, which runs `this.license_check(this.license().personal, this.info().VLA)` and then `this.start` or `this.stop`.

The agent check compares the sha256 of the whole VLA object, so every field has to match exactly.

## Configuration

Services Deva reads two features from the client you pass to `init()`. The feature data loader puts them in the client, and Deva Core loads them into the Deva at startup, so both must be there before `init()` runs.

```json
"features": {
	"license": {
		"concerns": [],
		"global": {},
		"devas": {
			"services": {"uid": "37339291282613485598"}
		}
	},
	"services": {
		"concerns": [],
		"global": {}
	}
}
```

- `license.devas.services` is the agent VLA. The short form above only shows where it goes. It must be the full `VLA` object from this package's `package.json`, for example:

```js
import pkg from '@indra.ai/deva.services/package.json' with {type:'json'};

const devas = {services: pkg.VLA}; // goes in features.license.devas
```

- `services.concerns` is an array, and `services.global` is an object. Deva Core stores them on the services feature at init. If they are omitted, Deva Core stores the default no-concerns or no-global message instead.
- `services.methods` is how the feature loader binds `feature/methods.js` at init. Import the file and set it here, as shown under Feature methods. If it is omitted, Services Deva still comes online, and `this.methods` stays empty.

## Load it

```js
import ServicesDeva from '@indra.ai/deva.services';

const services = await ServicesDeva.init(client); // client data provided by your loader
console.log(services.id.uid);
```

When the license checks pass, Services Deva walks start, enter, done and ready. In `onReady` it reads `this.info().VLA` and prompts `🛠️ Services Deva Ready > VLA:37339291282613485598`.

To shut it down:

```js
await ServicesDeva.stop();
```

Services Deva has no `onStop` of its own, so Deva Core runs the default stop chain. A stopped Deva can start again. Call `init()` again with a client that passes the license check.

## When Services Deva refuses to start

If the agent license check fails, Deva Core prompts the message, stops the Deva, and `init()` resolves with that message.

| You see | Why |
| --- | --- |
| `❌ Bad Personal VLA` | `features.license.devas` is there but has no `services` entry. |
| `❌ Invalid VLA Check` | The `services` entry doesn't match this package's VLA, or the license feature has no `devas`. |

## Feature methods

`feature/methods.js` exports `feature` and `file`. The feature loader binds the exported methods at runtime from `client.features.services.methods` onto the Deva's `methods`. `index.js` itself sets `methods: {}`.

```js
import ServicesDeva from '@indra.ai/deva.services';
import featureMethods from '@indra.ai/deva.services/feature/methods.js';
import pkg from '@indra.ai/deva.services/package.json' with {type:'json'};
import core from '@indra.ai/deva/package.json' with {type:'json'};

const client = {
	id: '00000000000000000000',
	key: 'client',
	VLA: core.VLA,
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
			devas: {services: pkg.VLA},
		},
		services: {
			concerns: [],
			global: {},
			methods: featureMethods,
		},
	},
};

await ServicesDeva.init(client);
```

After `init`, call the bound methods on `ServicesDeva.methods`.

| Method | What it does |
| --- | --- |
| `feature(packet)` | Reads `packet.q.meta.params[1]` as the feature name (default `license`, lowercased). It loads that feature with `this[ftr]()`, reads the restricted list from `this.services().global` (an empty list when it is missing), walks the feature's `global` (skipping the `restricted` key itself), masks matching top-level and one-level-nested field names as `*******`, builds an info text with the client, the numbered concerns, and the global blocks, asks Feecting to parse it, and returns `{text, html, data}` where `data` is the feature's concerns. If the parse fails, it returns `this.err(err, packet, reject)`. |

## Help

Help lives in Feecting files. `help/main.feecting` is the main help page, with the heading `{{profile.name}}`, a hidden block that sets `#bg` from `{{profile.background}}`, and the license block. `help/corpus.feecting` is the help corpus, with the heading `{{agent.name}}`.

## Inside Services Deva

| Name | Kind | What it does |
| --- | --- | --- |
| `file` | feature method | The method in `feature/methods.js`, bound at runtime from `client.features.services.methods`. |
| `translate`, `parse`, `process` | utils | Each returns its input trimmed. |
| `onInit` | lifecycle | Runs `this.license_check(this.license().personal, this.info().VLA)`, then `this.start` if the check passes or `this.stop` if it does not. |
| `onReady` | lifecycle | Reads `this.info().VLA` and prompts `🛠️ Services Deva Ready > VLA:37339291282613485598`. |

The `vars` in `package.json` hold the prompt `messages`, the trigger `@SERVICES`, an empty `ask.history` array, and an empty `context` object. `func`, `methods`, and `listeners` in `index.js` start as empty objects.

`uid()`, `info()`, `agent()`, and `status()` are Deva Core methods. `uid()` returns an id with `md5`, `sha256`, and `sha512` hash tiers, and a `fingerprint` that is the sha256 of `license`, `client`, `agent`, `machine`, and `core_hash`. `info()` returns the package info. `agent()` returns the Services Deva agent. `status()` returns the `Services Deva active since <date>` string.

## Testing

```bash
npm test
```

The `test` script is `node --test`. The tests build a stub client in code from the core VLA in `@indra.ai/deva/package.json` and the VLA in this package's `package.json`, so no client file is needed. They cover:

- services builds as a Deva and waits offline before init
- services data has no placeholders left
- `func`, `methods`, and `listeners` start empty, and `onInit` and `onReady` exist
- services comes online and walks to ready
- services info matches the package
- services agent matches the package
- agent profile style matches the corrected provider text
- services uid carries hash tiers and a fingerprint of its contents
- services status returns the active-since string
- services utils answer with trimmed text
- services vars include the ready message, trigger, and empty context
- services help pages match the files and carry the package license
- `feature/methods.js` exports only `feature` and `file`
- feature methods from `feature/methods.js` load at runtime
- services stops through the full chain
- services refuses to start with a bad agent VLA

## Files

| File | What it holds |
| --- | --- |
| `index.js` | The Services Deva: utils, empty `func`, `methods`, and `listeners`, and the `onInit` and `onReady` hooks. |
| `package.json` | Package info, the package VLA, and the agent and vars data under `data`. |
| `feature/methods.js` | The `feature` and `file` feature methods that the feature loader binds at runtime. |
| `help/main.feecting` | The main help page and the license block. |
| `help/corpus.feecting` | The help corpus. |
| `index.test.js` | The tests. |
| `assets/` | The emoji, avatar, background and main images. |
| `LICENSE.md` | The license. |

Copyright ©2000-2026 Quinn Michaels; All rights reserved.  
Owner Signature Required For Lawful Use.  
Distributed under VLA:37339291282613485598 LICENSE.md
Thursday, December 3, 2026 - 11:12:39 AM PST