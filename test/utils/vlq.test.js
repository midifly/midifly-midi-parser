import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import ByteReader from '../../src/binary/ByteReader.js';
import ByteWriter from '../../src/binary/ByteWriter.js';
import { MidiParseError } from '../../src/errors.js';
import { readVLQ, writeVLQ } from '../../src/utils/vlq.js';

const cases = [
    [0,         [0x00]],
    [127,       [0x7f]],
    [128,       [0x81, 0x00]],
    [480,       [0x83, 0x60]],
    [16383,     [0xff, 0x7f]],
    [16384,     [0x81, 0x80, 0x00]],
    [2097151,   [0xff, 0xff, 0x7f]],
    [2097152,   [0x81, 0x80, 0x80, 0x00]],
    [268435455, [0xff, 0xff, 0xff, 0x7f]]
];

describe('readVLQ', () => {
    for (const [value, bytes] of cases) {
        test(`reads ${value}`, () => {
            const reader = ByteReader.from(Uint8Array.from(bytes));

            assert.equal(readVLQ(reader), value);
            assert.equal(reader.eof, true);
        });
    }

    test('rejects a truncated VLQ', () => {
        const reader = ByteReader.from(Uint8Array.of(0x81));

        assert.throws(() => readVLQ(reader), MidiParseError);
    });

    test('rejects a VLQ exceeding four bytes', () => {
        const reader = ByteReader.from(
            Uint8Array.of(0x81, 0x80, 0x80, 0x80, 0x00)
        );

        assert.throws(() => readVLQ(reader), MidiParseError);
        assert.equal(reader.position, 4);
    });

    test('leaves subsequent bytes unread', () => {
        const reader = ByteReader.from(
            Uint8Array.of(0x83, 0x60, 0x90)
        );

        assert.equal(readVLQ(reader), 480);
        assert.equal(reader.readUint8(), 0x90);
    });
});

describe('writeVLQ', () => {
    for (const [value, bytes] of cases) {
        test(`writes ${value}`, () => {
            const writer = new ByteWriter();

            writeVLQ(writer, value);

            assert.deepEqual(writer.toBytes(), Uint8Array.from(bytes));
        });
    }

    for (const value of [-1, 0.5, 0x10000000, NaN, Infinity]) {
        test(`rejects ${value}`, () => {
            const writer = new ByteWriter();

            assert.throws(() => writeVLQ(writer, value), RangeError);
            assert.equal(writer.position, 0);
        });
    }
});