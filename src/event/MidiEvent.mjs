import TrackEvent from './TrackEvent.mjs';

export default class MidiEvent extends TrackEvent {
  channel;

  constructor(deltaTime, channel) {
    super(deltaTime);
    this.channel = channel;
  }
}

export class NoteOffEvent extends MidiEvent {
  key;
  velocity;

  constructor(deltaTime, channel, key, stream) {
    super(deltaTime, channel);
    this.key = key;
    this.velocity = stream.read(1).readUInt8();
  }
}

export class NoteOnEvent extends MidiEvent {
  key;
  velocity;

  constructor(deltaTime, channel, key, stream) {
    super(deltaTime, channel);
    this.key = key;
    this.velocity = stream.read(1).readUInt8();
  }
}

export class PolyKeyPressureEvent extends MidiEvent {
  key;
  pressure;

  constructor(deltaTime, channel, key, stream) {
    super(deltaTime, channel);
    this.key = key;
    this.pressure = stream.read(1).readUInt8();
  }
}

export class ControllerChangeEvent extends MidiEvent {
  controller;
  value;

  constructor(deltaTime, channel, controller, stream) {
    super(deltaTime, channel);
    this.controller = controller;
    this.value = stream.read(1).readUInt8();
  }
}

export class ProgramChangeEvent extends MidiEvent {
  preset;

  constructor(deltaTime, channel, preset) {
    super(deltaTime, channel);
    this.preset = preset;
  }
}

export class ChannelPressureEvent extends MidiEvent {
  pressure;

  constructor(deltaTime, channel, pressure) {
    super(deltaTime, channel);
    this.pressure = pressure;
  }
}

export class PitchBendEvent extends MidiEvent {
  pitch;

  constructor(deltaTime, channel, fine, stream) {
    super(deltaTime, channel);
    const course = stream.read(1).readUInt8();
    this.pitch = (course << 7) + fine;
  }
}

const eventMap = {
  0x8: NoteOffEvent,
  0x9: NoteOnEvent,
  0xa: PolyKeyPressureEvent,
  0xb: ControllerChangeEvent,
  0xc: ProgramChangeEvent,
  0xd: ChannelPressureEvent,
  0xe: PitchBendEvent
};
export { eventMap };
