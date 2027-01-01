import BinarySerializable from "../binary/BinarySerializable.js";
import MidiHeader from "./MidiHeader.js";
import MidiTrack from "./MidiTrack.js";

export default class MidiFile extends BinarySerializable {
    header;
    tracks = [];

    static readFrom(reader, options) {
        const midi = new MidiFile();
        midi.header = MidiHeader.readFrom(reader, options);

        while (!reader.eof) {
            midi.tracks.push(MidiTrack.readFrom(reader, options));
        }

        return midi;
    }

    writeTo(writer) {
        this.header.writeTo(writer);
        this.tracks.forEach(track => track.writeTo(writer));
    }
}