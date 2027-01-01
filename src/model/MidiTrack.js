import BinarySerializable from "../binary/BinarySerializable.js";
import ByteReader from "../binary/ByteReader.js";
import ByteWriter from "../binary/ByteWriter.js";
import { MidiParseError } from "../errors.js";
import { pairNotes } from "../utils/notes.js";
import { readVLQ, writeVLQ } from "../utils/vlq.js";
import ChannelEvent from "./event/ChannelEvent.js";
import MetaEvent from "./event/MetaEvent.js";
import SysExEvent from "./event/SysExEvent.js";

const eventClasses = [ChannelEvent, MetaEvent, SysExEvent];

export default class MidiTrack extends BinarySerializable {
    static chunkId = 'MTrk';

    events = [];
    extraData;

    get notes() {
        return pairNotes(this.events);
    }

    static readFrom(reader, options = {}) {
        const track = new MidiTrack();

        // Read marker and length
        const chunkId = reader.readString(4);
        const length = reader.readUint32();

        // Validate marker and length
        if (chunkId !== MidiTrack.chunkId) {
            throw new MidiParseError(`Expected track chunk '${MidiTrack.chunkId}', found '${chunkId}'`);
        }
        if (length > reader.remaining) {
            throw new MidiParseError(`Truncated MIDI track. Expected ${length} bytes, only ${reader.remaining} available`);
        }

        // Set up a sub-reader for the remaining bytes
        const trackReader = ByteReader.from(reader.readBytes(length));

        let tick = 0;
        let runningStatus;

        while (!trackReader.eof) {
            const deltaTime = readVLQ(trackReader);

            tick += deltaTime;

            let status;

            // If the left-most bit is set, it's a new status. If not, runningStatus will be used
            if (trackReader.getUint8(trackReader.position) >= 0x80) {
                status = trackReader.readUint8();
                runningStatus = status < 0xf0 ? status : undefined;
            } else {
                if (runningStatus === undefined) {
                    throw new MidiParseError('Missing running status');
                }

                status = runningStatus;
            }

            // Parse the event based on its status
            const event = eventClasses
                .find(Event => Event.supportsStatus(status))
                ?.readBody(trackReader, status, options);

            if (!event) {
                throw new MidiParseError(`Unsupported event status: 0x${status.toString(16)}`);
            }

            event.tick = tick;
            track.events.push(event);

            // Reached the end of the track
            if (event instanceof MetaEvent && event.type === MetaEvent.TYPE.END_OF_TRACK) {
                // Still some stuff left over
                if (options.strict && !trackReader.eof) {
                    throw new MidiParseError('Unexpected data after end-of-track event');
                }
                
                track.extraData = trackReader.readBytes(trackReader.remaining);

                break;
            }
        }

        // Got to the end of the track without an END_OF_TRACK
        const lastEvent = track.events.at(-1);
        if (options.strict && !(lastEvent instanceof MetaEvent && lastEvent.type === MetaEvent.TYPE.END_OF_TRACK)) {
            throw new MidiParseError('Missing end-of-track event');
        }

        return track;
    }

    writeTo(writer) {
        const trackWriter = new ByteWriter();

        // Write events
        let runningStatus;
        let prevTick = 0;
        let done = false;
        this.events.forEach(e => {
            // Validate
            if (done) {
                throw new RangeError('Unexpected event after end-of-track');
            }
            if (!Number.isSafeInteger(e.tick) || e.tick < prevTick) {
                throw new RangeError('Event ticks must be non-negative integers in chronological order');
            }

            // Write delta time
            writeVLQ(trackWriter, e.tick - prevTick);
            prevTick = e.tick;

            // Write event
            e.writeTo(trackWriter, { omitStatus: e.status === runningStatus });

            // Update running status
            runningStatus = e instanceof ChannelEvent ? e.status : undefined;

            done = e instanceof MetaEvent && e.type === MetaEvent.TYPE.END_OF_TRACK;

        });

        // Add end-of-track if it was missing
        if (!done) {
            writeVLQ(trackWriter, 0);
            new MetaEvent(MetaEvent.TYPE.END_OF_TRACK).writeTo(trackWriter);
        }

        // Add any extra stuff
        if (this.extraData) {
            trackWriter.writeBytes(this.extraData);
        }

        // Write marker
        writer.writeString(MidiTrack.chunkId);
        writer.writeUint32(trackWriter.position);
        writer.writeBytes(trackWriter.toBytes());
    }
}