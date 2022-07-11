import { readVarLenNum } from '../Midi.mjs';
import { eventMap as metaEventMap } from './MetaEvent.mjs';
import { eventMap as midiEventMap } from './MidiEvent.mjs';

export function createMetaEvent(deltaTime, stream) {
  const type = stream.read(1).readUInt8();
  const size = readVarLenNum(stream);
  const buf = stream.read(size);

  const evt = metaEventMap[type];
  if (!evt) {
    console.warn(`Unknown event type ${type.toString(16)}`);
  } else {
    return new evt(deltaTime, buf);
  }
}

export function createMidiEvent(deltaTime, eventType, data, stream) {
  // Left 4 bits are the midi event type
  const type = eventType >> 4;
  // Right 4 bits are the channel
  const channel = eventType & 0x0f;
  const evt = midiEventMap[type];
  // console.log({
  //   deltaTime,
  //   eventType,
  //   data,
  //   type,
  //   channel,
  //   evt
  // });

  return new evt(deltaTime, channel, data, stream);
}
