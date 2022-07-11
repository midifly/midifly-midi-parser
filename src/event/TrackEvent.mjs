class TrackEvent {
  deltaTime;

  constructor(deltaTime) {
    this.deltaTime = deltaTime;
  }

  get event() {
    return this.constructor.name.slice(0, -5);
  }

  toJSON() {
    return {
      ...this,
      event: this.event
    };
  }
}

export default TrackEvent;
