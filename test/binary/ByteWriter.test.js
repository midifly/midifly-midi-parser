import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import ByteReader from '../../src/binary/ByteReader.js';
import ByteWriter from '../../src/binary/ByteWriter.js';

describe('ByteWriter', () => {
  test('starts empty and omits unused capacity from the output', () => {
    const writer = new ByteWriter(16);

    assert.equal(writer.position, 0);
    assert.equal(writer.capacity, 16);
    assert.deepEqual(writer.toBytes(), new Uint8Array());
    writer.writeUint8(42);
    assert.deepEqual(writer.toBytes(), Uint8Array.of(42));
  });

  test('rejects invalid initial capacities', () => {
    for (const capacity of [-1, 1.5, NaN, Infinity, '4']) {
      // @ts-expect-error Include a string to verify the constructor rejects non-numeric capacities.
      assert.throws(() => new ByteWriter(capacity), RangeError);
    }
  });

  test('writes successive big-endian integers by default', () => {
    const writer = new ByteWriter();

    writer.writeUint8(0x90);
    writer.writeUint16(480);
    writer.writeUint24(500000);
    writer.writeUint32(0xfedcba98);

    assert.equal(writer.position, 10);
    assert.deepEqual(writer.toBytes(), Uint8Array.of(
      0x90,
      0x01, 0xe0,
      0x07, 0xa1, 0x20,
      0xfe, 0xdc, 0xba, 0x98
    ));
  });

  test('writes little-endian integers', () => {
    const writer = new ByteWriter();

    writer.writeUint16(480, true);
    writer.writeUint24(500000, true);
    writer.writeUint32(0xfedcba98, true);

    assert.deepEqual(writer.toBytes(), Uint8Array.of(
      0xe0, 0x01,
      0x20, 0xa1, 0x07,
      0x98, 0xba, 0xdc, 0xfe
    ));
  });

  for (const bits of [8, 16, 24, 32]) {
    const max = 2 ** bits - 1;
    const limit = 2 ** (bits - 1);

    test(`writes signed ${bits}-bit limits and negative values in both byte orders`, () => {
      const writer = new ByteWriter(0);
      const width = bits / 8;
      const values = [-limit, -7, -1, 0, limit - 1];
      for (const value of values) {
        writer[`writeInt${bits}`](value);
        writer[`writeInt${bits}`](value, true);
      }

      const bytes = Buffer.from(writer.toBytes());
      assert.equal(bytes.length, values.length * width * 2);
      let offset = 0;
      for (const value of values) {
        assert.equal(bytes.readIntBE(offset, width), value);
        assert.equal(bytes.readIntLE(offset + width, width), value);
        offset += width * 2;
      }
    });

    test(`invalid signed ${bits}-bit writes preserve the bytes, position and capacity`, () => {
      const writer = new ByteWriter(1);
      writer.writeInt8(-1);

      for (const value of [-limit - 1, limit, -1.5, NaN, Infinity, '1']) {
        assert.throws(() => writer[`writeInt${bits}`](value), RangeError);
        assert.equal(writer.position, 1);
        assert.equal(writer.capacity, 1);
        assert.deepEqual(writer.toBytes(), Uint8Array.of(0xff));
      }
    });

    test(`writes zero and the maximum unsigned ${bits}-bit value`, () => {
      const writer = new ByteWriter();
      writer[`writeUint${bits}`](0);
      writer[`writeUint${bits}`](max);

      const expected = new Uint8Array(2 * (bits / 8));
      expected.fill(0xff, bits / 8);
      assert.deepEqual(writer.toBytes(), expected);
    });

    test(`invalid ${bits}-bit writes preserve the bytes, position and capacity`, () => {
      const writer = new ByteWriter(1);
      writer.writeUint8(42);

      for (const value of [-1, max + 1, 1.5, NaN, Infinity, '1']) {
        assert.throws(() => writer[`writeUint${bits}`](value), RangeError);
        assert.equal(writer.position, 1);
        assert.equal(writer.capacity, 1);
        assert.deepEqual(writer.toBytes(), Uint8Array.of(42));
      }
    });
  }

  test('grows from zero and preserves previous writes across reallocations', () => {
    const writer = new ByteWriter(0);

    writer.writeUint8(1);
    writer.writeBytes(Uint8Array.of(2, 3, 4, 5));
    writer.writeUint24(0x060708);

    assert.equal(writer.position, 8);
    assert.ok(writer.capacity >= writer.position);
    assert.deepEqual(writer.toBytes(), Uint8Array.of(1, 2, 3, 4, 5, 6, 7, 8));
  });

  test('writeBytes copies only the supplied view', () => {
    const writer = new ByteWriter();
    const bytes = Uint8Array.of(0, 1, 2, 3);

    writer.writeBytes(bytes.subarray(1, 3));
    bytes[1] = 99;

    assert.deepEqual(writer.toBytes(), Uint8Array.of(1, 2));
  });

  test('writeString advances by the encoded UTF-8 byte count', () => {
    const writer = new ByteWriter();
    writer.writeString('Aé');

    assert.equal(writer.position, 3);
    assert.deepEqual(writer.toBytes(), Uint8Array.of(0x41, 0xc3, 0xa9));
  });

  test('empty byte and string writes leave the writer empty', () => {
    const writer = new ByteWriter(0);
    writer.writeBytes(new Uint8Array());
    writer.writeString('');

    assert.equal(writer.position, 0);
    assert.equal(writer.capacity, 0);
  });

  test('rejects unsupported byte and string inputs before writing', () => {
    const writer = new ByteWriter(0);

    // @ts-expect-error Verify writeBytes rejects plain arrays.
    assert.throws(() => writer.writeBytes([1, 2]), TypeError);
    // @ts-expect-error Verify writeBytes rejects typed arrays with wider elements.
    assert.throws(() => writer.writeBytes(new Uint16Array(2)), TypeError);
    // @ts-expect-error Verify writeString rejects numbers.
    assert.throws(() => writer.writeString(42), TypeError);
    assert.equal(writer.position, 0);
    assert.equal(writer.capacity, 0);
  });

  test('toBytes returns an independent copy without resetting the cursor', () => {
    const writer = new ByteWriter();
    writer.writeUint8(1);
    const snapshot = writer.toBytes();
    snapshot[0] = 99;
    writer.writeUint8(2);

    assert.deepEqual(writer.toBytes(), Uint8Array.of(1, 2));
  });

  test('round-trips a MIDI header through ByteReader', () => {
    const writer = new ByteWriter(4);
    writer.writeString('MThd');
    writer.writeUint32(6);
    writer.writeUint16(1);
    writer.writeUint16(2);
    writer.writeUint16(480);

    const reader = ByteReader.from(writer.toBytes());
    assert.equal(reader.readString(4), 'MThd');
    assert.equal(reader.readUint32(), 6);
    assert.equal(reader.readUint16(), 1);
    assert.equal(reader.readUint16(), 2);
    assert.equal(reader.readUint16(), 480);
    assert.equal(reader.eof, true);
  });
});
