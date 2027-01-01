import ByteReader from "./ByteReader.js";
import ByteWriter from "./ByteWriter.js";

export default class BinarySerializable {
    static parse(bytes, options) {
        return this.readFrom(ByteReader.from(bytes), options);
    }

    toBytes() {
        const writer = new ByteWriter();
        this.writeTo(writer);
        return writer.toBytes();
    }
}