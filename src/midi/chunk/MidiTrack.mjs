import { Readable } from 'stream';
import { createMetaEvent, createMidiEvent } from '../event/EventFactory.mjs';
import MetaEvent, { EndOfTrackEvent } from '../event/MetaEvent.mjs';
import SystemExclusiveEvent, {
  EscapeEvent
} from '../event/SystemExclusiveEvent.mjs';
import { readVarLenNum } from '../Midi.mjs';

class MidiTrack {
  events = [];

  static type = 'MTrk';
  static parse = buf =>
    new Promise(resolve => {
      const track = new MidiTrack();
      const stream = Readable.from(buf, { objectMode: false });
      stream.on('readable', () => {
        // For MIDI events, when the type is omitted
        let runningStatus;

        while (true) {
          // All events start with a delta time
          const deltaTime = readVarLenNum(stream);

          let eventType;

          // Grab the first byte to determine what the event type is
          let firstByte = stream.read(1).readUInt8();

          // If the left-most bit is set, it's a new type. If not, runningStatus will be used
          if (firstByte >= 0x80) {
            eventType = firstByte;

            // Set running status if it's a MIDI event
            if (eventType < 0xf0) {
              runningStatus = eventType;
              firstByte = stream.read(1).readUInt8();
            }
          } else {
            eventType = runningStatus;
          }

          // Meta events are always 0xff, SysEx are either 0xf0 or 0xf7
          if (eventType >= 0xf0) {
            if (eventType === MetaEvent.type) {
              const metaEvt = createMetaEvent(deltaTime, stream);
              track.events.push(metaEvt);

              // End of track, break out of loop
              if (metaEvt instanceof EndOfTrackEvent) {
                break;
              }
            } else if (eventType === SystemExclusiveEvent.type) {
              track.events.push(
                new SystemExclusiveEvent(
                  deltaTime,
                  stream.read(readVarLenNum(stream))
                )
              );
            } else if (eventType === EscapeEvent.type) {
              track.events.push(
                new EscapeEvent(deltaTime, stream.read(readVarLenNum(stream)))
              );
            } else {
              console.warn(`Unknown meta event ${eventType.toString(16)}`);
              stream.read(readVarLenNum(stream));
              break;
            }
          }
          // If less than 0xf0, it's a MIDI event
          else {
            track.events.push(
              createMidiEvent(deltaTime, eventType, firstByte, stream)
            );
          }
        }
        stream.destroy();

        resolve(track);
      });
    });
}

export default MidiTrack;
