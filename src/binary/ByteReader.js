/**
 * Reads integers sequentially from a DataView. The cursor starts at the
 * beginning of the view. Failed reads and inherited get* methods leave it
 * unchanged.
 *
 * Uses the DataView constructor. For a Uint8Array or Node.js Buffer, pass
 * its offset and length to keep reads within the original byte range.
 *
 * @example
 * const bytes = Uint8Array.of(0x00, 0x01, 0xe0);
 * const reader = new ByteReader(bytes.buffer, bytes.byteOffset, bytes.byteLength);
 * reader.readUint8();  // 0
 * reader.readUint16(); // 480
 * reader.eof;          // true
 */
export default class ByteReader extends DataView {
  static #textDecoder = new TextDecoder('utf-8');
  #position = 0;

  /**
   * Creates a ByteReader over an existing buffer or buffer view without
   * copying the underlying bytes. The cursor starts at position zero.
   * @param {ArrayBuffer|ArrayBufferView} source The binary data to read.
   * @returns {ByteReader} A reader bounded to the supplied byte range.
   * @throws {TypeError} If the source is not a supported binary type.
   */
  static from(source) {
    if (ArrayBuffer.isView(source)) {
      return new ByteReader(source.buffer, source.byteOffset, source.byteLength);
    }

    if (source instanceof ArrayBuffer) {
      return new ByteReader(source);
    }

    throw new TypeError('Expected an ArrayBuffer or ArrayBufferView');
  }

  /** @returns {number} Offset of the next byte relative to the start of this view. */
  get position() {
    return this.#position;
  }

  /** @returns {number} Number of unread bytes in this view. */
  get remaining() {
    return this.byteLength - this.#position;
  }

  /** @returns {boolean} Whether the cursor has reached the end of this view. */
  get eof() {
    return this.remaining === 0;
  }

  /**
   * Reads an integer and advances the cursor by its byte length.
   *
   * @param {1|2|3|4} byteLength Number of bytes to read.
   * @param {boolean} [littleEndian=false] Whether to use little-endian byte order.
   * @param {boolean} [signed=false] Whether to use a signed integer.
   * @returns {number} The decoded integer.
   * @throws {RangeError} If insufficient bytes remain.
   */
  #readInteger(byteLength, littleEndian = false, signed = false) {
    const value = this[`get${signed ? 'Int' : 'Uint'}${byteLength * 8}`](this.#position, littleEndian);
    this.#position += byteLength;
    return value;
  }

  /**
   * Reads one byte and advances the cursor by one byte.
   * @returns {number} An unsigned 8-bit integer.
   * @throws {RangeError} If no bytes remain.
   */
  readUint8() {
    return this.#readInteger(1);
  }

  /**
   * Reads an unsigned integer and advances the cursor by two bytes.
   * @param {boolean} [littleEndian=false] Use little-endian byte order. Defaults to big-endian.
   * @returns {number} An unsigned 16-bit integer.
   * @throws {RangeError} If fewer than two bytes remain.
   */
  readUint16(littleEndian = false) {
    return this.#readInteger(2, littleEndian);
  }

  /**
   * Reads an unsigned integer and advances the cursor by three bytes.
   * @param {boolean} [littleEndian=false] Use little-endian byte order. Defaults to big-endian.
   * @returns {number} An unsigned 24-bit integer.
   * @throws {RangeError} If fewer than three bytes remain.
   */
  readUint24(littleEndian = false) {
    return this.#readInteger(3, littleEndian);
  }

  /**
   * Reads an unsigned integer and advances the cursor by four bytes.
   * @param {boolean} [littleEndian=false] Use little-endian byte order. Defaults to big-endian.
   * @returns {number} An unsigned 32-bit integer.
   * @throws {RangeError} If fewer than four bytes remain.
   */
  readUint32(littleEndian = false) {
    return this.#readInteger(4, littleEndian);
  }

  /**
   * Reads a signed integer and advances the cursor by one byte.
   * @returns {number} A signed 8-bit integer.
   * @throws {RangeError} If no bytes remain.
   */
  readInt8() {
    return this.#readInteger(1, false, true);
  }

  /**
   * Reads a signed integer and advances the cursor by two bytes.
   * @param {boolean} [littleEndian=false] Use little-endian byte order. Defaults to big-endian.
   * @returns {number} A signed 16-bit integer.
   * @throws {RangeError} If fewer than two bytes remain.
   */
  readInt16(littleEndian = false) {
    return this.#readInteger(2, littleEndian, true);
  }

  /**
   * Reads a signed integer and advances the cursor by three bytes.
   * @param {boolean} [littleEndian=false] Use little-endian byte order. Defaults to big-endian.
   * @returns {number} A signed 24-bit integer.
   * @throws {RangeError} If fewer than three bytes remain.
   */
  readInt24(littleEndian = false) {
    return this.#readInteger(3, littleEndian, true);
  }

  /**
   * Reads a signed integer and advances the cursor by four bytes.
   * @param {boolean} [littleEndian=false] Use little-endian byte order. Defaults to big-endian.
   * @returns {number} A signed 32-bit integer.
   * @throws {RangeError} If fewer than four bytes remain.
   */
  readInt32(littleEndian = false) {
    return this.#readInteger(4, littleEndian, true);
  }

  /**
   * Gets an unsigned 24-bit integer without moving the cursor.
   * @param {number} byteOffset Offset from the start of the view.
   * @param {boolean} [littleEndian=false] Use little-endian byte order. Defaults to big-endian.
   * @returns {number} An unsigned 24-bit integer between 0 and 16777215.
   * @throws {RangeError} If the read exceeds the bounds of the view.
   */
  getUint24(byteOffset, littleEndian = false) {
    return littleEndian
      ? this.getUint16(byteOffset, true) | (this.getUint8(byteOffset + 2) << 16)
      : (this.getUint16(byteOffset) << 8) | this.getUint8(byteOffset + 2);
  }

  /**
   * Gets a signed 24-bit integer without moving the cursor.
   * @param {number} byteOffset Offset from the start of the view.
   * @param {boolean} [littleEndian=false] Use little-endian byte order. Defaults to big-endian.
   * @returns {number} A signed 24-bit integer between -8388608 and 8388607.
   * @throws {RangeError} If the read exceeds the bounds of the view.
   */
  getInt24(byteOffset, littleEndian = false) {
    const value = this.getUint24(byteOffset, littleEndian);
    // Sign-extend bit 23 to the full 32-bit integer.
    return (value << 8) >> 8;
  }

  /**
   * Reads a sequence of bytes and advances the cursor without copying
   * the underlying data.
   *
   * @param {number} byteLength Number of bytes to read.
   * @returns {Uint8Array} A view over the requested bytes.
   * @throws {RangeError} If the length is invalid or insufficient bytes remain.
   */
  readBytes(byteLength) {
    if (!Number.isInteger(byteLength) || byteLength < 0) {
      throw new RangeError('Byte length must be a non-negative integer');
    }

    if (byteLength > this.remaining) {
      throw new RangeError(`Cannot read ${byteLength} bytes, only ${this.remaining} remain`);
    }

    const bytes = new Uint8Array(
      this.buffer,
      this.byteOffset + this.#position,
      byteLength
    );

    this.#position += byteLength;

    return bytes;
  }

  /**
   * Reads and decodes a UTF-8 string, advancing the cursor by the
   * specified number of bytes.
   * @param {number} byteLength Number of bytes to read.
   * @returns {string} The decoded string.
   * @throws {RangeError} If the length is invalid or insufficient bytes remain.
   */
  readString(byteLength) {
    return ByteReader.#textDecoder.decode(this.readBytes(byteLength));
  }
}
