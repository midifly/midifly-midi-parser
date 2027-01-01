import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import ByteReader from '../../src/binary/ByteReader.js';

describe('ByteReader', () => {
  test('reads successive big-endian integers and tracks remaining bytes', () => {
    const reader = ByteReader.from(Uint8Array.of(
      0x90,
      0x01, 0xe0,
      0x07, 0xa1, 0x20,
      0xfe, 0xdc, 0xba, 0x98
    ).buffer);

    assert.equal(reader.position, 0);
    assert.equal(reader.remaining, 10);
    assert.equal(reader.eof, false);
    assert.equal(reader.readUint8(), 0x90);
    assert.equal(reader.readUint16(), 480);
    assert.equal(reader.readUint24(), 500000);
    assert.equal(reader.remaining, 4);
    assert.equal(reader.readUint32(), 0xfedcba98);
    assert.equal(reader.position, 10);
    assert.equal(reader.remaining, 0);
    assert.equal(reader.eof, true);
  });

  test('reads little-endian integers', () => {
    const reader = ByteReader.from(Uint8Array.of(
      0xe0, 0x01,
      0x20, 0xa1, 0x07,
      0x98, 0xba, 0xdc, 0xfe
    ));

    assert.equal(reader.readUint16(true), 480);
    assert.equal(reader.readUint24(true), 500000);
    assert.equal(reader.readUint32(true), 0xfedcba98);
    assert.equal(reader.eof, true);
  });

  for (const bits of [8, 16, 24, 32]) {
    test(`reads signed ${bits}-bit limits and negative values in both byte orders`, () => {
      const width = bits / 8;
      const limit = 2 ** (bits - 1);
      const values = [-limit, -7, -1, 0, limit - 1];
      const bytes = Buffer.alloc(values.length * width * 2);
      let offset = 0;
      for (const value of values) {
        offset = bytes.writeIntBE(value, offset, width);
        offset = bytes.writeIntLE(value, offset, width);
      }

      const reader = ByteReader.from(bytes);
      for (const value of values) {
        assert.equal(reader[`readInt${bits}`](), value);
        assert.equal(reader[`readInt${bits}`](true), value);
      }
      assert.equal(reader.eof, true);
    });

    test(`reads zero and the maximum unsigned ${bits}-bit value`, () => {
      const bytes = new Uint8Array(2 * (bits / 8));
      bytes.fill(0xff, bits / 8);
      const reader = ByteReader.from(bytes);

      assert.equal(reader[`readUint${bits}`](), 0);
      assert.equal(reader[`readUint${bits}`](), 2 ** bits - 1);
      assert.equal(reader.eof, true);
    });

    test(`a truncated ${bits}-bit read preserves the cursor`, () => {
      const reader = new ByteReader(new ArrayBuffer(bits / 8));
      reader.readUint8();

      assert.throws(() => reader[`readUint${bits}`](), RangeError);
      assert.throws(() => reader[`readInt${bits}`](), RangeError);
      assert.equal(reader.position, 1);
    });
  }

  test('getInt24 sign-extends the high byte without moving the cursor', () => {
    const reader = ByteReader.from(Uint8Array.of(0, 0xff, 0xff, 0x80));

    assert.equal(reader.getInt24(1), -128);
    assert.equal(reader.getInt24(1, true), -0x7f0001);
    assert.throws(() => reader.getInt24(2), RangeError);
    assert.equal(reader.position, 0);
  });

  test('getUint24 reads at a relative offset without moving the cursor', () => {
    const reader = ByteReader.from(Uint8Array.of(0, 0x07, 0xa1, 0x20));

    assert.equal(reader.getUint24(1), 500000);
    assert.equal(reader.getUint24(1, true), 0x20a107);
    assert.throws(() => reader.getUint24(2), RangeError);
    assert.equal(reader.position, 0);
  });

  test('from creates an independent cursor over the same bounded view', () => {
    const bytes = Uint8Array.of(0, 1, 2, 3);
    const first = ByteReader.from(new DataView(bytes.buffer, 1, 2));
    first.readUint8();
    const second = ByteReader.from(first);

    assert.equal(second.position, 0);
    assert.equal(second.readUint16(), 0x0102);
    assert.equal(second.eof, true);
    assert.equal(first.position, 1);
  });

  test('from rejects unsupported inputs', () => {
    for (const source of [null, undefined, [1, 2], 'abc']) {
      // @ts-expect-error Intentionally pass unsupported inputs to test runtime validation.
      assert.throws(() => ByteReader.from(source), TypeError);
    }
  });

  test('readBytes shares the original buffer and respects the view and cursor', () => {
    const bytes = Buffer.from([0, 1, 2, 3, 4]);
    const reader = ByteReader.from(bytes.subarray(1, 4));
    assert.equal(reader.readUint8(), 1);

    assert.throws(() => reader.readBytes(3), RangeError);
    const result = reader.readBytes(2);
    assert.equal(result.buffer, bytes.buffer);
    assert.deepEqual(result, Uint8Array.of(2, 3));
    assert.equal(reader.eof, true);
  });

  test('readString consumes the specified number of UTF-8 bytes', () => {
    const reader = ByteReader.from(Uint8Array.of(0x4d, 0x54, 0x68, 0x64, 0xc3, 0xa9));

    assert.equal(reader.readString(4), 'MThd');
    assert.equal(reader.readString(2), 'é');
    assert.equal(reader.position, 6);
  });

  test('empty reads are valid at the end of the view', () => {
    const reader = new ByteReader(new ArrayBuffer(0));

    assert.deepEqual(reader.readBytes(0), new Uint8Array());
    assert.equal(reader.readString(0), '');
    assert.equal(reader.position, 0);
    assert.equal(reader.eof, true);
  });

  test('invalid byte and string lengths leave the next byte available', () => {
    const reader = ByteReader.from(Uint8Array.of(1, 2));
    reader.readUint8();

    for (const length of [-1, 0.5, NaN, '1', 2]) {
      // @ts-expect-error Include a string to verify readBytes rejects non-numeric lengths.
      assert.throws(() => reader.readBytes(length), RangeError);
      // @ts-expect-error Include a string to verify readString rejects non-numeric lengths.
      assert.throws(() => reader.readString(length), RangeError);
      assert.equal(reader.position, 1);
    }
    assert.equal(reader.readUint8(), 2);
  });
});
