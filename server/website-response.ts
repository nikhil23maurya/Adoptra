import {Readable,Transform,Writable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {createGunzip,createBrotliDecompress,createInflate} from 'node:zlib';

export const WEBSITE_HTML_LIMIT=2*1024*1024;
export const WEBSITE_COMPRESSED_LIMIT=1024*1024;

// Bound transferred and decoded bytes independently; never buffer an unbounded decompression.
export async function readWebsiteBody(source:Readable,encoding:string,signal:AbortSignal,limit=WEBSITE_HTML_LIMIT):Promise<string>{
  const kind=encoding.trim().toLowerCase();
  const decoder=kind==='gzip'?createGunzip():kind==='br'?createBrotliDecompress():kind==='deflate'?createInflate():undefined;
  if(kind&&kind!=='identity'&&!decoder){source.destroy();throw Error('Unsupported website page encoding.');}
  const wireLimit=decoder?Math.min(WEBSITE_COMPRESSED_LIMIT,limit):limit,chunks:Buffer[]=[];let transferred=0,decoded=0;
  const transfer=new Transform({transform(chunk:Buffer,_encoding,done){transferred+=chunk.length;done(transferred>wireLimit?Error('This website page is too large to read safely.'):null,chunk);}});
  const collect=new Writable({write(chunk:Buffer,_encoding,done){decoded+=chunk.length;if(decoded>limit){done(Error('This website page is too large to read safely.'));return;}chunks.push(chunk);done();}});
  await pipeline([source,transfer,...(decoder?[decoder]:[]),collect],{signal});
  return Buffer.concat(chunks).toString('utf8');
}
