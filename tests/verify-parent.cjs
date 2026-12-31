'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
// SHA-256 of the self-contained worker from each frozen parent.
const known=new Map([
 ['۲۵٫۲','2c87c3cdaf4ef85de484f4b9065a0a605c8bad94e57f7e34af908754a32e3b71'],
 ['۲۵٫۱','47acbfc7dcb3f99c031fb549c9830b2031055dc1e67f3d06e3299fe0c4cd9486'],
 ['۲۵٫۰','e789253e4dc4c61aa6ec499722a6d4b0be318f1bed4aa98e368979e826af5f7d'],
 ['۲۴٫۹','265b9d065879808ab53059f2bc9b3f7df6a5ec16850dd936a23b9a0be25776bb'],
 ['۲۴٫۸','003aaede2186374514b2a127473e2e0fcabc4a5b4b9334b8f3d3e377b8dcced9'],
 ['۲۴٫۷','0c3326a0318b1ea884afdb1f3b1ce8bc7d26389460a605cfb44b9349091168fd'],
 ['۲۴٫۶','8a3375737cfd925d13d3a4223f7dca1618924060a2f3c4632ac1296a4203c0e5'],
 ['۲۴٫۵','6b03f111a96380818b0e065847b232e2ace9cf73b474ad1c058c2275958cf4e4'],
 ['۲۴٫۴','7bfd5f0b566a482b33e0bf2ce82e951eb4180b7bd02c9b4feecefa02ea901062'],
 ['۲۴٫۳','cd845f8968f9f73abd7b4720af9c5535a8e12a92d81c37ec4c0f969c65377c69'],
 ['۲۴٫۲','f89079036ab3a03461373008c7b9cc3f66e33e8cc6074118503b9b48af85eb87'],
 ['۲۴٫۱','660f48fe53e4d3ea85d7832ca7a6e868ef86bae927630c2d65e94920cf943726'],
 ['۲۴٫۰','8e67b8f70cdf69070d110fc8b2dc6ede2a32d8aebd290d8d671d74240f270c57'],
 ['۲۳٫۲','345af8bb3b616d7f19e75fcad08668030f5e2e8c5fd7913d65966fc41343462a'],
 ['۲۳٫۱','dd62693512b295164d9bd0afe96d553aeb19cfd29b3c23830e7f4fb103817b67'],
 ['۲۳٫۰','db1ba91266ce3bebc3bdbd4280cac47e173f93e4660c5d837e6cea5e35418e1f'],
 ['۲۲٫۰','43ba628988eeb7616f80d29d0cabda319403be3251e29ff6f917103fc61bd0fc'],
 ['۲۱٫۸','71719ada678f52e0f7583083298e7c7382ee4a9e13f5304b9755daa2830f3b8c'],
 ['۲۱٫۹','ade36f273a90a82c6d594d2916d16facbf4132ef539acb48034ae6256aad984e'],
 ['۲۱٫۹٫۱','f52df9f5297d47493102fb0ec2914fa1bc8dfdb93e9b18b7ed12d1227af6d047']
]);
module.exports=function verifyParent(dir,title){
 const read=name=>fs.readFileSync(path.join(dir,name));
 const expected=known.get(title.split(' ').at(-1))||process.env.PREVIOUS_WORKER_SHA256;
 assert.ok(expected,'Provide a trusted PREVIOUS_WORKER_SHA256 for this older parent');
 const worker=read('sw.js');
 assert.equal(crypto.createHash('sha256').update(worker).digest('hex'),expected,'Unexpected parent worker');
 const assets=JSON.parse(worker.toString().match(/const ASSETS=(\{[\s\S]*?\});\r?\n\/\/ Self-contained/)[1]);
 assert.ok(assets['index.html']);
 for(const [name,item] of Object.entries(assets)){
  assert.match(name,/^[a-zA-Z0-9.-]+$/);
  assert.ok(read(name).equals(Buffer.from(item.body,'base64')),'Parent asset mismatch '+name);
 }
 assert.equal(read('index.html').toString().match(/<title>(.+?)<\/title>/)[1],title);
 return new Set([...Object.keys(assets),'sw.js']);
};
