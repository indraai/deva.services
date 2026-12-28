"use strict";
// Services Deva Feature Methods
// Copyright ©2000-2026 Quinn Michaels; All rights reserved.  
// Owner Signature Required For Lawful Use.  
// Distributed under VLA:37339291282613485598 LICENSE.md
// Thursday, December 3, 2026 - 11:12:39 AM

function buildProfile(entity, type='assistant') {
	const {profile, prompt} = entity
	return [
		`::begin:${type}:${profile.id}`,
		`id: ${profile.id}`,
		`key: ${profile.key}`,
		`vector: ${profile.vector}`,
		`emoji: ${prompt.emoji}`,
		`name: ${profile.name}`,
		`gender: ${profile.gender}`,
		`pronouns: ${profile.pronouns}`,
		`describe: ${profile.describe}`,
		`copyright: ${profile.copyright}`,
		`::end:${type}:${profile.id}`,
	].join('\n');
}


export default {
	/**************
	method: feature
	params: packet
	describe: The global feature that installs with every agent
	***************/
	feature(packet) {
		return new Promise((resolve, reject) => {
			const {id, q} = packet;
			const {params} = q.meta;
			const ftr = (params[1] || 'license').toLowerCase();
			const ftrUP = ftr.toUpperCase();
			const ftrCall = this[ftr]();
			
			const services = this.services();
			const {restricted = []} = services.global || {};

			const agent = this.agent();
	
			const global = [];
			
			for (let key in ftrCall.global) {
				if (key === 'restricted') continue; // continue if key restricted.
				
				const item = ftrCall.global[key];
				if (item && typeof item === 'object') {
					const blockId = item.id || key;
					global.push(`::begin:global:${key}:${blockId}`);
					for (let x in item) {
						const val = restricted.find(r => r === x.toLowerCase()) ? '*******' : item[x];
						global.push(`${x}: ${val}`);
					}
					global.push(`::end:global:${key}:${blockId}`);
				} else {
					const val = restricted.find(r => r === key.toLowerCase()) ? '*******' : item;
					global.push(`${key}: ${val}`);
				}
			}
	
			const concerns = [];
			ftrCall.concerns.forEach((item, index) => {
				concerns.push(`${index + 1}. ${item}`);
			})
	
			const info = [
				`${this.container.begin}:${ftrUP}`,
				'### Client',
				`${this.box.begin}:client:${ftrCall.client_id}`,
				`id: ${ftrCall.client_id}`,
				`client: ${ftrCall.client_name}`,
				'**concerns**',
				concerns.join('\n'),
				`${this.box.end}:client:${ftrCall.client_id}`,
				'### Global',
				global.join('\n'),
				`${this.container.end}:${ftrUP}`,
			].join('\n');
			this.question(`${this.askChr}feecting parse ${info}`).then(feecting => {
				return resolve({
					text: feecting.a.text,
					html: feecting.a.html,
					data: ftrCall.concerns,
				});
			}).catch(err => {
				return this.err(err, packet, reject);
			})
		});
	},
	
	/**************
	method: file
	params: packet
	describe: The view method replays the request to the view function to return
	a document from the text parameter.
	***************/
	file(packet) {      
		const {id,q} = packet;
		const {text, meta} = q;
		const agent = this.agent();
		this.zone('services', `file:${id.uid}`);
		this.feature('services', `file:${id.uid}`);
		this.action('method', `file:${id.uid}`);

		return new Promise((resolve, reject) => {
			
			const splitText = text.split(':');
			const area = meta.params[1] ? meta.params[1] : 'public';
			const part = splitText[1] ? splitText[1].toUpperCase() : 'MAIN';
			const docName = splitText[0].length ? splitText[0] + '.feecting' : 'main.feecting';
			const docPath = this.lib.path.join(this.config.dir, area, agent.key, docName);
			let doc = false;
			try {
				const doc_file = this.lib.fs.readFileSync(docPath, 'utf8');
				const doc_content = doc_file.split(`::BEGIN:${part}`)[1].split(`::END:${part}`)[0];
				doc = [
					`${this.container.begin}:FILE:${part.toUpperCase()}:${id.uid}`,
					doc_content,
					`${this.container.end}:FILE:${part.toUpperCase()}:${id.uid}`,
				].join('\n');
			} catch (err) {
				return this.err(err, packet, reject);
			}

			this.question(`${this.askChr}feecting parse ${doc}`, {vars:this.vars}).then(feecting => {
				this.state('resolve', `file:${id.uid}`);
				return resolve({
					text: feecting.a.text,
					html: feecting.a.html,
					data: feecting.a.data,
				});
			}).catch(err => {
				return this.err(err, packet, reject);
			})
		});
	},
	
	/**************
	method: ask
	params: packet
	describe: this method provides a global ask method to all agents.
	***************/
	async ask(packet) {
		this.zone('services', packet.id.uid);
		this.feature('services', packet.id.uid);
		this.action('services', `ask:${packet.id.uid}`);
		this.state('services', `ask:${packet.id.uid}`);
		const data = {};
		const agent = this.agent();
		const client = this.client();
		const info = this.info();
	
		this.state('get', `corpus:${packet.id.uid}`);
		const _corpus = await this.help('corpus', info.dir);
		const corpus = await this.question(`${this.askChr}feecting parse ${_corpus}`);
	
		return new Promise((resolve, reject) => {
			// check for the ask variable that stores the ask history to the local vars for the Deva. Places after the setup so services returns if no ask variable right after promise.
			if (!this.vars.ask) return resolve('Ask not configured.');
	
			data.corpus = corpus.a.text;
	
			this.state('set', `history:${packet.id.uid}`);
			this.vars.ask.history.push({
				role: 'user',
				content: packet.q.text,
			});
	    
			this.state('get', `ask:chat:${packet.id.uid}`);
			this.question(`${this.askChr}chat relay:${agent.profile.voice} ${decodeURIComponent(packet.q.text)}`, {
				client: buildProfile(client, 'client'),
				agent: buildProfile(agent, 'agent'),
				corpus: corpus.a.text,
				max_tokens: this.vars.ask.max_tokens,
				history: this.vars.ask.history.slice(-10),
				memory: agent.key,
			}).then(answer => {
	
				data.chat = answer.a.data.chat;  
				const text = [
					`${this.box.begin}:${agent.key}:ask:${data.chat.id.uid}`,
					answer.a.text,
					`${this.box.end}:${agent.key}:ask:${data.chat.id.uid}`,
					`${this.box.begin}:${agent.key}:metadata:${data.chat.id.uid}`,
					`uid: ${data.chat.id.uid}`,
					`chatid: ${data.chat.chatid}`,
					`model: ${data.chat.model}`,
					`tokens: ${data.chat.usage.total_tokens}`,
					`date: ${data.chat.id.date}`,
					`time: ${data.chat.id.time}`,
					`license: ${data.chat.id.license}`,
					`fingerprint: ${data.chat.id.fingerprint}`,
					`md5: ${data.chat.md5}`,
					`sha256: ${data.chat.sha256}`,
					`sha512: ${data.chat.sha512}`,
					`copyright: ${data.chat.id.copyright}`,          
					`${this.box.end}:${agent.key}:metadata:${data.chat.id.uid}`
				];
				this.state('set', `history:a:${packet.id.uid}`);
				this.vars.ask.history.push({
					role: answer.a.data.chat.role,
					content: answer.a.data.chat.text,
				});
	
				this.state('parse', `ask:${packet.id.uid}`);
				return this.question(`${this.askChr}feecting parse ${text.join('\n')}`);
			}).then(feecting => {
				data.feecting = feecting.a.data;
				this.action('resolve', `ask:${packet.id.uid}`);
				this.state('valid', `ask:${packet.id.uid}`);
				this.intent('good', `ask:${packet.id.uid}`);
				return resolve({
					text: feecting.a.text,
					html: feecting.a.html,
					data,
				});
			}).catch(err => {
				this.action('reject', 'chat');
				this.state('invalid', 'chat');
				this.intent('bad', 'chat');
				return this.err(err, packet, reject);
			});
		});
	},
};
