export default class ByteWriter {
  static #textEncoder = new TextEncoder();
  #bytes;
  #view;
  #position = 0;

  /**
   * @param {number} [initialCapacity=256] Initial buffer capacity in bytes.
   */
  constructor(initialCapacity = 256) {
    if (!Number.isSafeInteger(initialCapacity) || initialCapacity < 0) {
      throw new RangeError('Initial capacity must be a non-negative integer');
    }

    this.#bytes = new Uint8Array(initialCapacity);
    this.#view = new DataView(this.#bytes.buffer);
  }

  /** @returns {number} Offset of the next byte to write. */
  get position() {
    return this.#position;
  }

  /** @returns {number} Current buffer capacity in bytes. */
  get capacity() {
    return this.#bytes.byteLength;
  }

  /**
   * Ensures sufficient capacity for an upcoming write.
   * Expands the underlying buffer if necessary.
   *
   * @param {number} byteLength Number of additional bytes required.
   */
  #ensureCapacity(byteLength) {
    const required = this.#position + byteLength;

    // Already have enough, nothing to do
    if (required <= this.capacity) {
      return;
    }

    // Scale exponentially
    const capacity = Math.max(required, this.capacity * 2);
    const bytes = new Uint8Array(capacity);

    bytes.set(this.#bytes);

    this.#bytes = bytes;
    this.#view = new DataView(bytes.buffer);
  }

  /**
   * Writes an integer and advances the cursor by its byte length.
   *
   * @param {1|2|3|4} byteLength Number of bytes to write.
   * @param {number} value The integer to write.
   * @param {boolean} [littleEndian=false] Whether to use little-endian byte order.
   * @param {boolean} [signed=false] Whether to use a signed integer.
   * @throws {RangeError} If the value is outside the supported range.
   */
  #writeInteger(byteLength, value, littleEndian = false, signed = false) {
    const bits = byteLength * 8;
    const min = signed ? -(2 ** (bits - 1)) : 0;
    const max = 2 ** (signed ? bits - 1 : bits) - 1;

    if (!Number.isInteger(value) || value < min || value > max) {
      throw new RangeError(`Expected an integer between ${min} and ${max}`);
    }

    this.#ensureCapacity(byteLength);

    const offset = this.#position;

    // DataView has no 24-bit setter. Split the low 24 bits in the requested byte order.
    if (byteLength === 3) {
      const raw = value & 0xffffff;
      if (littleEndian) {
        this.#view.setUint16(offset, raw & 0xffff, true);
        this.#view.setUint8(offset + 2, raw >>> 16);
      } else {
        this.#view.setUint16(offset, raw >>> 8);
        this.#view.setUint8(offset + 2, raw & 0xff);
      }
    } else {
      this.#view[`set${signed ? 'Int' : 'Uint'}${bits}`](offset, value, littleEndian);
    }

    this.#position += byteLength;
  }

  writeUint8(value) {
    this.#writeInteger(1, value);
  }

  writeUint16(value, littleEndian = false) {
    this.#writeInteger(2, value, littleEndian);
  }

  writeUint24(value, littleEndian = false) {
    this.#writeInteger(3, value, littleEndian);
  }

  writeUint32(value, littleEndian = false) {
    this.#writeInteger(4, value, littleEndian);
  }

  /**
   * @param {number} value A signed 8-bit integer.
   * @throws {RangeError} If the value is not an integer in the signed 8-bit range.
   */
  writeInt8(value) {
    this.#writeInteger(1, value, false, true);
  }

  /**
   * @param {number} value A signed 16-bit integer.
   * @param {boolean} [littleEndian=false] Use little-endian byte order. Defaults to big-endian.
   * @throws {RangeError} If the value is not an integer in the signed 16-bit range.
   */
  writeInt16(value, littleEndian = false) {
    this.#writeInteger(2, value, littleEndian, true);
  }

  /**
   * @param {number} value A signed 24-bit integer.
   * @param {boolean} [littleEndian=false] Use little-endian byte order. Defaults to big-endian.
   * @throws {RangeError} If the value is not an integer in the signed 24-bit range.
   */
  writeInt24(value, littleEndian = false) {
    this.#writeInteger(3, value, littleEndian, true);
  }

  /**
   * @param {number} value A signed 32-bit integer.
   * @param {boolean} [littleEndian=false] Use little-endian byte order. Defaults to big-endian.
   * @throws {RangeError} If the value is not an integer in the signed 32-bit range.
   */
  writeInt32(value, littleEndian = false) {
    this.#writeInteger(4, value, littleEndian, true);
  }

  /**
   * Writes a sequence of bytes and advances the cursor.
   *
   * @param {Uint8Array} bytes The bytes to write.
   * @throws {TypeError} If the input is not a Uint8Array.
   */
  writeBytes(bytes) {
    if (!(bytes instanceof Uint8Array)) {
      throw new TypeError('Expected a Uint8Array');
    }

    this.#ensureCapacity(bytes.byteLength);
    this.#bytes.set(bytes, this.#position);
    this.#position += bytes.byteLength;
  }

  /**
   * Encodes a string as UTF-8 and writes the resulting bytes.
   *
   * @param {string} string The string to write.
   * @throws {TypeError} If the input is not a string.
   */
  writeString(string) {
    if (typeof string !== 'string') {
      throw new TypeError('Expected a string');
    }

    this.writeBytes(ByteWriter.#textEncoder.encode(string));
  }

  toBytes() {
    return this.#bytes.slice(0, this.#position);
  }
}
