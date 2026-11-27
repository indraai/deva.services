"use strict";
// Services Deva Feature Methods
// Copyright ©2000-2026 Quinn Michaels; All rights reserved.  
// Owner Signature Required For Lawful Use.  
// Distributed under VLA:63098259003138199526 LICENSE.md
// Friday, November 27, 2026 - 8:36:24 AM PST

export default {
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
