import { MidiParseError } from "../errors.js";

const MAX_BYTES = 4;
const MAX_VALUE = 0x0fffffff;

/**
 * Reads a MIDI variable-length quantity (VLQ) from one to four bytes.
 * If decoding fails, the cursor remains just after the last byte read.
 *
 * @param {import('../binary/ByteReader.js').default} reader The reader positioned at the first VLQ byte.
 * @returns {number} The decoded unsigned integer from 0 to 0x0fffffff.
 * @throws {MidiParseError} If the VLQ is truncated or exceeds four bytes.
 */
export function readVLQ(reader) {
    let vlq = 0;

    // Read up to four bytes, most significant group first
    for (let i = 0; i < MAX_BYTES; i++) {
        if (reader.eof) {
            throw new MidiParseError('Truncated VLQ');
        }

        // Append the lower 7 bits to vlq
        const byte = reader.readUint8();
        vlq = (vlq << 7) | (byte & 0x7f);

        // Stop when the continuation bit is clear
        if (byte < 0x80) {
            return vlq;
        }
    }

    throw new MidiParseError('VLQ exceeds four bytes');
}

/**
 * Writes a MIDI variable-length quantity (VLQ) using the fewest possible
 * bytes (one to four). Invalid values leave the writer unchanged.
 *
 * @param {import('../binary/ByteWriter.js').default} writer Destination for the encoded bytes.
 * @param {number} vlq An integer from 0 to 0x0fffffff, inclusive.
 * @throws {RangeError} If the value is outside this range or is not an integer.
 */
export function writeVLQ(writer, vlq) {
    if (!Number.isInteger(vlq) || vlq < 0 || vlq > MAX_VALUE) {
        throw new RangeError('Expected an integer between 0 and 0x0fffffff');
    }

    // Find most significant group of 7 bits
    let shift = 0;
    while ((vlq >>> shift) > 0x7f) {
        shift += 7;
    }

    // Write continuation bytes
    while (shift > 0) {
        writer.writeUint8(((vlq >>> shift) & 0x7f) | 0x80);
        shift -= 7;
    }

    // Terminator
    writer.writeUint8(vlq & 0x7f);
}
