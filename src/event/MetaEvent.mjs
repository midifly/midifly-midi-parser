import { readVarLenNum } from '../Midi.mjs';
import TrackEvent from './TrackEvent.mjs';

export default class MetaEvent extends TrackEvent {
  constructor(deltaTime) {
    super(deltaTime);
  }

  static type = 0xff;
}

export class SequenceNumberEvent extends MetaEvent {
  sequenceNumber;

  constructor(deltaTime, buf) {
    super(deltaTime);
    this.sequenceNumber = buf.readUInt16BE();
  }
}

export class TextEvent extends MetaEvent {
  text;

  constructor(deltaTime, buf) {
    super(deltaTime);
    this.text = buf.toString();
  }
}

export class CopyrightNoticeEvent extends MetaEvent {
  copyrightNotice;

  constructor(deltaTime, buf) {
    super(deltaTime);
    this.copyrightNotice = buf.toString();
  }
}

export class NameEvent extends MetaEvent {
  name;

  constructor(deltaTime, buf) {
    super(deltaTime);
    this.name = buf.toString();
  }
}

export class InstrumentNameEvent extends MetaEvent {
  instrumentName;

  constructor(deltaTime, buf) {
    super(deltaTime);
    this.instrumentName = buf.toString();
  }
}

export class LyricEvent extends MetaEvent {
  lyric;

  constructor(deltaTime, buf) {
    super(deltaTime);
    this.lyric = buf.toString();
  }
}

export class MarkerEvent extends MetaEvent {
  marker;

  constructor(deltaTime, buf) {
    super(deltaTime);
    this.marker = buf.toString();
  }
}

export class CuePointEvent extends MetaEvent {
  cuePoint;

  constructor(deltaTime, buf) {
    super(deltaTime);
    this.cuePoint = buf.toString();
  }
}

export class ProgramNameEvent extends MetaEvent {
  name;

  constructor(deltaTime, buf) {
    super(deltaTime);
    this.name = buf.toString();
  }
}

export class DeviceNameEvent extends MetaEvent {
  name;

  constructor(deltaTime, buf) {
    super(deltaTime);
    this.name = buf.toString();
  }
}

export class ChannelPrefixEvent extends MetaEvent {
  channel;

  constructor(deltaTime, buf) {
    super(deltaTime);
    this.cuePoint = buf.readUInt8();
  }
}

export class EndOfTrackEvent extends MetaEvent {
  constructor(deltaTime) {
    super(deltaTime);
  }
}

export class TempoEvent extends MetaEvent {
  microsPerQuarter;
  tempo;

  constructor(deltaTime, buf) {
    super(deltaTime);
    this.microsPerQuarter = Buffer.from([0, ...buf]).readUInt32BE();

    // Because microsPerQuarter is represented by an integer, we'll only get precision up to 1/1000th, which also
    // cause some floating-point issues as well, e.g. 130 bpm would have been calculated as 130.00013000013
    this.tempo = Math.round((60_000_000 / this.microsPerQuarter) * 1000) / 1000;
  }
}

export class SMPTEOffsetEvent extends MetaEvent {
  hours;
  minutes;
  seconds;
  frames;
  frameFractions;

  constructor(deltaTime, buf) {
    super(deltaTime);

    this.hours = buf.readUInt8(0);
    this.minutes = buf.readUInt8(1);
    this.seconds = buf.readUInt8(2);
    this.frames = buf.readUInt8(3);
    this.frameFractions = buf.readUInt8(4);
  }
}

export class TimeSignatureEvent extends MetaEvent {
  numerator;
  denominator;
  clocks;
  clocksPerQuarter;

  constructor(deltaTime, buf) {
    super(deltaTime);

    this.numerator = buf.readUInt8(0);
    this.denominator = buf.readUInt8(1);
    this.clocks = buf.readUInt8(2);
    this.clocksPerQuarter = buf.readUInt8(3);
  }
}

export class KeySignatureEvent extends MetaEvent {
  sharpsFlats;
  minor;

  constructor(deltaTime, buf) {
    super(deltaTime);

    this.sharpsFlats = buf.readInt8(0);
    this.minor = buf.readUInt8(1);
  }
}

export class SequencerSpecificMetaEvent extends MetaEvent {
  buf;

  constructor(deltaTime, buf) {
    super(deltaTime);

    this.buf = buf;
  }
}

const eventMap = {
  0x00: SequenceNumberEvent,
  0x01: TextEvent,
  0x02: CopyrightNoticeEvent,
  0x03: NameEvent,
  0x04: InstrumentNameEvent,
  0x05: LyricEvent,
  0x06: MarkerEvent,
  0x07: CuePointEvent,
  0x08: ProgramNameEvent,
  0x08: DeviceNameEvent,
  0x20: ChannelPrefixEvent,
  0x2f: EndOfTrackEvent,
  0x51: TempoEvent,
  0x54: SMPTEOffsetEvent,
  0x58: TimeSignatureEvent,
  0x59: KeySignatureEvent,
  0x7f: SequencerSpecificMetaEvent
};
export { eventMap };
