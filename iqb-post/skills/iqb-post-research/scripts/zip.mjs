import * as zlib from 'node:zlib';

/** @param {{ name: string, body: Buffer }[]} entries */
export function zip(entries) {
  const parts = [];
  const index = [];
  let offset = 0;
  for (const { name, body } of entries) {
    const label = Buffer.from(name);
    const packed = zlib.deflateRawSync(body, { level: 9 });
    const shared = Buffer.alloc(26);
    shared.writeUInt16LE(20, 0);
    shared.writeUInt16LE(0x800, 2); // nama file UTF-8
    shared.writeUInt16LE(8, 4); // deflate
    shared.writeUInt16LE(0x21, 8); // tanggal tetap, supaya hasil build selalu sama
    shared.writeUInt32LE(checksum(body), 10);
    shared.writeUInt32LE(packed.length, 14);
    shared.writeUInt32LE(body.length, 18);
    shared.writeUInt16LE(label.length, 22);
    parts.push(Buffer.from('PK\x03\x04'), shared, label, packed);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE((0o100644 << 16) >>> 0, 6);
    tail.writeUInt32LE(offset, 10);
    index.push(Buffer.from('PK\x01\x02\x14\x03', 'latin1'), shared, tail, label);
    offset += 30 + label.length + packed.length;
  }
  const directory = Buffer.concat(index);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directory, end]);
}

/** zlib.crc32 baru ada di Node 22, jadi versi lama menghitung sendiri. */
function checksum(body) {
  if (zlib.crc32) return zlib.crc32(body);
  let crc = -1;
  for (const byte of body) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return ~crc >>> 0;
}
