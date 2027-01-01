import BinarySerializable from "../../binary/BinarySerializable.js";
import { MidiParseError } from "../../errors.js";

export default class MidiEvent extends BinarySerializable {
    static supportsRunningStatus = false;

    tick = 0;
    
    /**
     * Returns the MIDI status byte.
     * @abstract
     * @returns {number}
     */
    get status() {
        throw new Error('Subclasses must implement status');
    }

    /**
     * @param {import('../../binary/ByteReader.js').default} reader
     * @param {{ status?: number, strict?: boolean }} [options]
     */
    static readFrom(reader, { status, ...options } = {}) {
        // Try to read the status if it hasn't already been consumed
        if (status === undefined) {
            if (reader.eof) {
                throw new MidiParseError('Missing event status');
            }

            status = reader.readUint8();
        }

        // Validate status
        if (!this.supportsStatus(status)) {
            throw new MidiParseError(`Invalid status for ${this.name}: 0x${status.toString(16)}`);
        }

        return this.readBody(reader, status, options);
    }

    writeTo(writer, { omitStatus = false } = {}) {
        const Class = /** @type {typeof MidiEvent} */ (this.constructor);

        if (!Class.supportsStatus(this.status)) {
            throw new RangeError(`Invalid status for ${Class.name}`);
        }

        if (!omitStatus || !Class.supportsRunningStatus) {
            writer.writeUint8(this.status);
        }

        this.writeBody(writer);
    }
    
    /**
     * Determines whether this event class supports the supplied status.
     * @abstract
     * @param {number} status
     * @returns {boolean}
     */
    static supportsStatus(status) {
        throw new Error('Subclasses must implement supportsStatus()');
    }

    /**
     * Reads the event payload.
     * @abstract
     * @param {import('../../binary/ByteReader.js').default} reader
     * @param {number} status
     * @param {object} [options]
     * @returns {MidiEvent}
     */
    static readBody(reader, status, options) {
        throw new Error('Subclasses must implement readBody()');
    }

    /**
     * Writes the event payload.
     * @abstract
     * @param {import('../../binary/ByteWriter.js').default} writer
     */
    writeBody(writer) {
        throw new Error('Subclasses must implement writeBody()');
    }
}

const originalText = Symbol('originalText');
const textDecoder = new TextDecoder();
export const eventHandlers = Object.freeze({
    text: {
        read: reader => {
            const bytes = reader.readBytes(reader.remaining);
            const value = textDecoder.decode(bytes);

            return {
                value,
                // Preserve original text encoding
                [originalText]: { value, bytes }
            };
        },
        write(writer, { value, [originalText]: original }) {
            // If value didn't change, write back with original encoding
            if (original && value === original.value) {
                writer.writeBytes(original.bytes);
            } else {
                writer.writeString(value);
            }
        }
    },
    uint: byteLength => ({
        byteLength,
        read: reader => ({ value: reader[`readUint${byteLength * 8}`]() }),
        write(writer, { value }) {
            writer[`writeUint${byteLength * 8}`](value);
        }
    }),
    uint8Fields: (fields, max = 0xff) => ({
        byteLength: fields.length,
        read: reader => Object.fromEntries(fields.map(field => {
            const val = reader.readUint8();
            if (val > max) {
                throw new MidiParseError(`Invalid ${field} value: ${val}`)
            }
            return [field, val];
        })),
        write(writer, event) {
            fields.forEach(field => {
                const value = event[field];
                if (value > max) {
                    throw new RangeError(`Invalid ${field} value: ${value}`);
                }
                writer.writeUint8(value);
            });
        }
    }),
    uint7Fields: fields => eventHandlers.uint8Fields(fields, 0x7f),
    bytes: {
        read: reader => ({ value: reader.readBytes(reader.remaining) }),
        write(writer, { value }) {
            writer.writeBytes(value)
        }
    },
    empty: {
        byteLength: 0,
        read: () => ({}),
        write() {}
    }
});