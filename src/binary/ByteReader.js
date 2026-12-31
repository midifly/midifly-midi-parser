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
  #position = 0;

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
   * Reads an unsigned integer and advances the cursor by its byte length.
   *
   * @param {1|2|3|4} byteLength Number of bytes to read.
   * @param {boolean} [littleEndian=false] Whether to use little-endian byte order.
   * @returns {number} The unsigned integer.
   * @throws {RangeError} If insufficient bytes remain.
   */
  #readUintN(byteLength, littleEndian = false) {
    const value = this[`getUint${byteLength * 8}`](this.#position, littleEndian);
    this.#position += byteLength;
    return value;
  }

  /**
   * Reads one byte and advances the cursor by one byte.
   * @returns {number} An unsigned 8-bit integer.
   * @throws {RangeError} If no bytes remain.
   */
  readUint8() {
    return this.#readUintN(1);
  }

  /**
   * Reads an unsigned integer and advances the cursor by two bytes.
   * @param {boolean} [littleEndian=false] Use little-endian byte order. Defaults to big-endian.
   * @returns {number} An unsigned 16-bit integer.
   * @throws {RangeError} If fewer than two bytes remain.
   */
  readUint16(littleEndian = false) {
    return this.#readUintN(2, littleEndian);
  }

  /**
   * Reads an unsigned integer and advances the cursor by three bytes.
   * @param {boolean} [littleEndian=false] Use little-endian byte order. Defaults to big-endian.
   * @returns {number} An unsigned 24-bit integer.
   * @throws {RangeError} If fewer than three bytes remain.
   */
  readUint24(littleEndian = false) {
    return this.#readUintN(3, littleEndian);
  }

  /**
   * Reads an unsigned integer and advances the cursor by four bytes.
   * @param {boolean} [littleEndian=false] Use little-endian byte order. Defaults to big-endian.
   * @returns {number} An unsigned 32-bit integer.
   * @throws {RangeError} If fewer than four bytes remain.
   */
  readUint32(littleEndian = false) {
    return this.#readUintN(4, littleEndian);
  }

  /**
   * Gets the Uint16 value at the specified byte offset from the start of the view. There is
   * no alignment constraint; multi-byte values may be fetched from any offset.
   * @param byteOffset The place in the buffer at which the value should be retrieved.
   * @param littleEndian If false or undefined, a big-endian value should be read.
   * @returns {number} An unsigned 24-bit integer between 0 and 16777215.
   * @throws {RangeError} If the read exceeds the bounds of the view.
   */
  getUint24(byteOffset, littleEndian = false) {
    if (littleEndian) {
      return this.getUint16(byteOffset, true) | (this.getUint8(byteOffset + 2) << 16);
    }

    return (this.getUint16(byteOffset) << 8) | this.getUint8(byteOffset + 2);
  }
}
