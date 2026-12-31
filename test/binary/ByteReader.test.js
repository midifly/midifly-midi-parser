import ByteReader from '#/binary/ByteReader.js';
import assert from 'node:assert';
import { test, describe } from 'node:test';

describe('ByteReader', () => {
  test('reads a big-endian unsigned 24-bit integer', () => {
    const reader = new ByteReader(Uint8Array.of(0x07, 0xa1, 0x20).buffer);

    assert.equal(reader.readUint24(), 500000);
    assert.equal(reader.position, 3);
    assert.equal(reader.eof, true);
  });

  test('reads a little-endian unsigned 24-bit integer', () => {
    const reader = new ByteReader(Uint8Array.of(0x20, 0xa1, 0x07).buffer);

    assert.equal(reader.readUint24(true), 500000);
  });

  test('reads the maximum unsigned 24-bit integer', () => {
    const reader = new ByteReader(Uint8Array.of(0xff, 0xff, 0xff).buffer);

    assert.equal(reader.readUint24(), 16777215);
  });

  test('getUint24 preserves the cursor position', () => {
    const reader = new ByteReader(Uint8Array.of(0x07, 0xa1, 0x20).buffer);

    assert.equal(reader.getUint24(0), 500000);
    assert.equal(reader.position, 0);
  });

  test('failed 24-bit reads preserve the cursor position', () => {
    const reader = new ByteReader(new ArrayBuffer(2));

    assert.throws(() => reader.readUint24(), RangeError);
    assert.equal(reader.position, 0);
  });
});
