const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;

  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }

  return value;
});

function getCrc32(bytes: Uint8Array) {
  let crc = 0xffffffff;

  for (const byte of bytes) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function pack(fields: [size: 2 | 4, value: number][]) {
  const view = new DataView(
    new ArrayBuffer(fields.reduce((total, [size]) => total + size, 0))
  );
  let offset = 0;

  for (const [size, value] of fields) {
    if (size === 2) view.setUint16(offset, value, true);
    else view.setUint32(offset, value, true);
    offset += size;
  }

  return new Uint8Array(view.buffer);
}

// zip แบบไม่บีบอัด พอสำหรับไฟล์ xlsx เล็กๆ
export function createZip(files: Record<string, string>) {
  const encoder = new TextEncoder();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const directory: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;

  for (const [path, content] of Object.entries(files)) {
    const name = encoder.encode(path);
    const data = encoder.encode(content);
    // เวอร์ชัน, flag, ไม่บีบอัด, เวลา, วันที่ (1 ม.ค. 1980), crc, ขนาด x2, ความยาวชื่อ, extra
    const shared: [2 | 4, number][] = [
      [2, 20],
      [2, 0],
      [2, 0],
      [2, 0],
      [2, 0x21],
      [4, getCrc32(data)],
      [4, data.length],
      [4, data.length],
      [2, name.length],
      [2, 0],
    ];
    const header = pack([[4, 0x04034b50], ...shared]);

    parts.push(header, name, data);
    directory.push(
      pack([
        [4, 0x02014b50],
        [2, 20],
        ...shared,
        [2, 0],
        [2, 0],
        [2, 0],
        [4, 0],
        [4, offset],
      ]),
      name
    );
    offset += header.length + name.length + data.length;
  }

  const count = Object.keys(files).length;
  const directorySize = directory.reduce((total, part) => total + part.length, 0);

  return [
    ...parts,
    ...directory,
    pack([
      [4, 0x06054b50],
      [2, 0],
      [2, 0],
      [2, count],
      [2, count],
      [4, directorySize],
      [4, offset],
      [2, 0],
    ]),
  ];
}
