import BinarySerializable from "../binary/BinarySerializable.js";
import { FRAME_CODES_TO_FPS } from "../constants.js";
import { MidiParseError } from "../errors.js";

/**
 * @typedef {object} PPQNDivision
 * @property {number} ticksPerQuarterNote
 */

/**
 * @typedef {object} SMPTEDivision
 * @property {number} frameCode
 * @property {number} ticksPerFrame
 */

/**
 * @typedef {PPQNDivision | SMPTEDivision} MidiDivision
 */

export default class MidiHeader extends BinarySerializable {
    static chunkId = 'MThd';
    static minLength = 6;

    format = 1;
    trackCount = 0;
    /** @type {MidiDivision} */
    division = {
        ticksPerQuarterNote: 480
    }
    extraData;

    static readFrom(reader, {strict = false} = {}) {
        const header = new MidiHeader();

        // Read marker and length
        const chunkId = reader.readString(4);
        const length = reader.readUint32();

        // Validate marker and length
        if (chunkId !== MidiHeader.chunkId) {
            throw new MidiParseError(`Expected header chunk '${MidiHeader.chunkId}', found '${chunkId}'`)
        }
        if (length < MidiHeader.minLength) {
            throw new MidiParseError(`Invalid MIDI header length. Expected at least ${MidiHeader.minLength} bytes, found ${length}`);
        }
        if (length > reader.remaining) {
            throw new MidiParseError(`Truncated MIDI header. Expected ${length} bytes, only ${reader.remaining} available`);
        }

        // Read format and track count
        header.format = reader.readUint16();
        header.trackCount = reader.readUint16();

        // Validate type and format
        if (strict) {
            if (header.format > 2) {
                throw new MidiParseError(`Unsupported MIDI format: ${header.format}`);
            }
            if (header.trackCount === 0) {
                throw new MidiParseError('MIDI file must contain at least one track');
            }
            if (header.format === 0 && header.trackCount !== 1) {
                throw new MidiParseError(`MIDI format 0 requires exactly one track, found ${header.trackCount}`);
            }
        }

        // Read note division scheme
        const div = reader.readUint16();
        
        // Pulses Per Quarter Note (most common)
        if (div < 0x8000) {
            if (strict && div === 0) {
                throw new MidiParseError('Ticks per quarter note must be positive');
            }

            header.division = {
                ticksPerQuarterNote: div
            };
        }
        // Ticks per frame (SMPTE standard)
        else {
            const frameCode = (div >>> 8) - 256;
            const ticksPerFrame = div & 0xff;

            if (strict) {
                if (!Object.hasOwn(FRAME_CODES_TO_FPS, frameCode)) {
                    throw new MidiParseError(`Invalid SMPTE frame code: ${frameCode}`);
                }
                if (ticksPerFrame === 0) {
                    throw new MidiParseError('Ticks per frame must be positive');
                }
            }
            
            header.division = {
                frameCode,
                ticksPerFrame
            };
        }

        // Anything else that might be in the header
        header.extraData = reader.readBytes(length - MidiHeader.minLength);

        return header;
    }
}