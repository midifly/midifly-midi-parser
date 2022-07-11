import TrackEvent from './TrackEvent.mjs';

export default class SystemExclusiveEvent extends TrackEvent {
  buf;

  constructor(deltaTime, buf) {
    super(deltaTime);
    this.buf = buf;
  }

  static type = 0xf0;
}

export class EscapeEvent extends SystemExclusiveEvent {
  constructor(deltaTime, buf) {
    super(deltaTime, buf);
  }

  static type = 0xf7;
}
