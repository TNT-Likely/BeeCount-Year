const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const source = readFileSync(require.resolve('../campaign/postcard.js'), 'utf8');
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';
const dataURL = 'data:image/png;base64,' + png;
const filename = 'BeeCount-2027-pair.png';
const title = '2027 · 双星之约';

function postcard(navigator, globals) {
  return vm.runInNewContext(source + '\nOrbitPostcard', { atob, File, navigator, ...globals });
}

test('the click sends exactly the selected PNG and title before the first await', async () => {
  let checked, shared;
  const card = postcard({
    canShare(data) {
      checked = data;
      return true;
    },
    async share(data) {
      shared = data;
    },
  });
  const result = card.send(dataURL, filename, title);
  assert.ok(shared, 'share must run synchronously within the click handler');
  assert.deepEqual(Object.keys(checked), ['files']);
  assert.deepEqual(Object.keys(shared).sort(), ['files', 'title']);
  assert.equal(shared.title, title);
  assert.equal(shared.files.length, 1);
  const file = shared.files[0];
  assert.equal(file, checked.files[0]);
  assert.ok(file instanceof File);
  assert.equal(file.name, filename);
  assert.equal(file.type, 'image/png');
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), Buffer.from(png, 'base64'));
  assert.equal(await result, 'shared');
});

test('unsupported devices and blocked file checks fall back without opening the share sheet', async () => {
  let attempts = 0;
  const share = () => attempts++;
  const canShare = () => true;
  const blocked = () => {
    throw new DOMException('Sharing disabled', 'SecurityError');
  };
  for (const card of [
    postcard(undefined),
    postcard({ share }),
    postcard({ canShare }),
    postcard({ canShare, share }, { File: undefined }),
    postcard({ canShare: () => false, share }),
    postcard({ canShare: blocked, share }),
  ]) {
    assert.equal(await card.send(dataURL, filename, title), 'download');
  }
  assert.equal(attempts, 0);
});

test('cancellation stays silent and other sharing failures allow a download', async () => {
  for (const name of ['AbortError', 'NotAllowedError', 'SecurityError', 'DataError']) {
    const error = new DOMException('Share closed', name);
    const expected = name === 'AbortError' ? 'cancelled' : 'download';
    const fail = () => {
      throw error;
    };
    for (const share of [fail, async () => fail()]) {
      const card = postcard({ canShare: () => true, share });
      assert.equal(await card.send(dataURL, filename, title), expected, name);
    }
  }
});

test('missing artwork, foreign URLs and malformed PNG input never reach sharing or download', async () => {
  const card = postcard({ canShare: () => true, share: async () => {} });
  for (const invalid of [
    null,
    '',
    'https://year.beejz.com/?lang=zh-CN#pair=0',
    'data:text/plain;base64,' + png,
    'data:image/png;base64,%%%!',
    'data:image/png;base64,iVBORw0KGgo=',
    'data:image/png;base64,UFJJVkFURQ==',
  ]) {
    assert.equal(await card.send(invalid, filename, title), 'invalid');
  }
});
