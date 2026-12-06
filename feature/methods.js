"use strict";
// Services Deva Feature Methods
// Copyright ©2000-2026 Quinn Michaels; All rights reserved.  
// Owner Signature Required For Lawful Use.  
// Distributed under VLA:37339291282613485598 LICENSE.md
// Thursday, December 3, 2026 - 11:12:39 AM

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
};
