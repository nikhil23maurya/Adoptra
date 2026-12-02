import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {gzipSync,brotliCompressSync,deflateSync} from 'node:zlib';
import {randomBytes} from 'node:crypto';
import {readWebsiteBody,WEBSITE_HTML_LIMIT,WEBSITE_COMPRESSED_LIMIT} from '../server/website-response.ts';
import {htmlText,publicLinks} from '../server/website-fetch.ts';

test('modern large HTML is read in plain, gzip, Brotli and deflate form without losing business evidence',async()=>{
  const body='<html><title>Large business website</title><script>'+('hydration-data'.repeat(35000))+'</script><body><h1>Acme accounting software</h1><p>Accounting software for businesses and CA firms.</p><a href="/features">Features</a></body></html>';
  assert(Buffer.byteLength(body)>300000);
  for(const [encoding,bytes]of [['identity',Buffer.from(body)],['gzip',gzipSync(body)],['br',brotliCompressSync(body)],['deflate',deflateSync(body)]] as const){const text=await readWebsiteBody(Readable.from([bytes]),encoding,AbortSignal.timeout(5000));assert.equal(text,body);assert(htmlText(text).includes('Accounting software for businesses'));assert(!htmlText(text).includes('hydration-data'));assert.deepEqual(publicLinks(text,'https://business.example.com'),['https://business.example.com/features']);}
});

test('oversized plain pages, compressed transfers and decompression bombs remain bounded',async()=>{
  const oversized=Buffer.alloc(WEBSITE_HTML_LIMIT+1,65);
  await assert.rejects(readWebsiteBody(Readable.from([oversized]),'identity',AbortSignal.timeout(5000)),/too large/);
  for(const [encoding,compress]of [['gzip',gzipSync],['br',brotliCompressSync],['deflate',deflateSync]] as const)await assert.rejects(readWebsiteBody(Readable.from([compress(oversized)]),encoding,AbortSignal.timeout(5000)),/too large/);
  const noisy=gzipSync(randomBytes(WEBSITE_COMPRESSED_LIMIT+1000));assert(noisy.length>WEBSITE_COMPRESSED_LIMIT);await assert.rejects(readWebsiteBody(Readable.from([noisy]),'gzip',AbortSignal.timeout(5000)),/too large/);
});

test('cancelled, malformed and unsupported encodings fail without returning partial evidence',async()=>{
  await assert.rejects(readWebsiteBody(Readable.from(['public text']),'identity',AbortSignal.abort()),/abort/i);
  await assert.rejects(readWebsiteBody(Readable.from(['not gzip']),'gzip',AbortSignal.timeout(5000)));
  await assert.rejects(readWebsiteBody(Readable.from(['public text']),'compress',AbortSignal.timeout(5000)),/encoding/);
});
