import { MidiParseError } from "../../errors.js";
import { readVLQ, writeVLQ } from "../../utils/vlq.js";
import MidiEvent from "./MidiEvent.js";

export default class SysExEvent extends MidiEvent {
    static TYPE = Object.freeze({
        START: 0xf0,
        CONTINUATION_OR_ESCAPE: 0xf7
    });

    #status;
    data;

    constructor(status, data) {
        super();

        if (!SysExEvent.supportsStatus(status)) {
            throw new RangeError(`Invalid SysEx status: ${status}`);
        }

        this.#status = status;
        this.data = data;
    }

    get status() {
        return this.#status;
    }

    static supportsStatus(status) {
        return status === this.TYPE.START || status === this.TYPE.CONTINUATION_OR_ESCAPE;
    }

    static readBody(reader, status) {
        const length = readVLQ(reader);

        if (length > reader.remaining) {
            throw new MidiParseError(`Truncated SysEx event. Expected ${length} bytes, only ${reader.remaining} available`);
        }

        return new this(status, reader.readBytes(length));
    }

    writeBody(writer) {
        writeVLQ(writer, this.data.byteLength);
        writer.writeBytes(this.data);
    }
}