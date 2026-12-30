/**
 * Zero-Dependency Pure TypeScript PKZIP Store Archive Builder (method 0)
 * Produces valid UTF-8 ZIP files containing .dxf, .svg, .csv, .json, and README.txt
 * for one-click handoff to NEC-registered Civil/Structural Engineers.
 */

export interface ZipEntry {
  name: string;
  content: string | Uint8Array;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

/**
 * Standard IEEE 802.3 CRC-32 checksum.
 * Test vector: crc32("123456789") === 0xCBF43926.
 */
export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function getDosDateTime(date: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, date.getFullYear());
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);

  const dosTime = (hours << 11) | (minutes << 5) | seconds;
  const dosDate = ((year - 1980) << 9) | (month << 5) | day;
  return { dosTime, dosDate };
}

/**
 * Builds an uncompressed PKZIP archive (method 0, UTF-8 flag 0x0800).
 */
export function buildZipArchive(entries: ZipEntry[], date = new Date()): Uint8Array {
  const encoder = new TextEncoder();
  const { dosTime, dosDate } = getDosDateTime(date);

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const safeName = entry.name.replace(/^\/+/, "");
    const nameBytes = encoder.encode(safeName);
    const dataBytes =
      typeof entry.content === "string" ? encoder.encode(entry.content) : entry.content;
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    // Local file header (30 bytes + filename)
    const lfh = new Uint8Array(30 + nameBytes.length);
    const lfhView = new DataView(lfh.buffer);
    lfhView.setUint32(0, 0x04034b50, true); // local file header signature
    lfhView.setUint16(4, 20, true); // version needed to extract (2.0)
    lfhView.setUint16(6, 0x0800, true); // general purpose bit flag (UTF-8)
    lfhView.setUint16(8, 0, true); // compression method: store
    lfhView.setUint16(10, dosTime, true);
    lfhView.setUint16(12, dosDate, true);
    lfhView.setUint32(14, crc, true);
    lfhView.setUint32(18, size, true); // compressed size
    lfhView.setUint32(22, size, true); // uncompressed size
    lfhView.setUint16(26, nameBytes.length, true);
    lfhView.setUint16(28, 0, true); // extra field length
    lfh.set(nameBytes, 30);

    localParts.push(lfh, dataBytes);

    // Central directory header (46 bytes + filename)
    const cdh = new Uint8Array(46 + nameBytes.length);
    const cdhView = new DataView(cdh.buffer);
    cdhView.setUint32(0, 0x02014b50, true); // central file header signature
    cdhView.setUint16(4, 20, true); // version made by
    cdhView.setUint16(6, 20, true); // version needed to extract
    cdhView.setUint16(8, 0x0800, true); // UTF-8 filename flag
    cdhView.setUint16(10, 0, true); // compression method: store
    cdhView.setUint16(12, dosTime, true);
    cdhView.setUint16(14, dosDate, true);
    cdhView.setUint32(16, crc, true);
    cdhView.setUint32(20, size, true);
    cdhView.setUint32(24, size, true);
    cdhView.setUint16(28, nameBytes.length, true);
    cdhView.setUint16(30, 0, true); // extra length
    cdhView.setUint16(32, 0, true); // comment length
    cdhView.setUint16(34, 0, true); // disk number start
    cdhView.setUint16(36, 0, true); // internal attrs
    cdhView.setUint32(38, 0, true); // external attrs
    cdhView.setUint32(42, offset, true); // relative offset of local header
    cdh.set(nameBytes, 46);

    centralParts.push(cdh);
    offset += lfh.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  // End of central directory record (22 bytes)
  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true);
  eocdView.setUint16(4, 0, true); // disk number
  eocdView.setUint16(6, 0, true); // central dir disk
  eocdView.setUint16(8, entries.length, true);
  eocdView.setUint16(10, entries.length, true);
  eocdView.setUint32(12, centralSize, true);
  eocdView.setUint32(16, offset, true); // offset of start of central dir
  eocdView.setUint16(20, 0, true); // comment length

  const totalSize = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalSize);
  let pos = 0;
  for (const part of localParts) {
    out.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    out.set(part, pos);
    pos += part.length;
  }
  out.set(eocd, pos);
  return out;
}

export function buildEngineerHandoffReadme(params: {
  docNumber: string;
  projectName: string;
  clientName: string;
  revision: string;
  fileList: string[];
}): string {
  return [
    "================================================================",
    "GREENHOUSE PRELIMINARY ENGINEERING HANDOFF PACKAGE",
    "================================================================",
    `Document No. : ${params.docNumber}`,
    `Revision     : ${params.revision}`,
    `Project      : ${params.projectName}`,
    `Client       : ${params.clientName}`,
    `Generated At : ${new Date().toISOString()}`,
    "",
    "INCLUDED FILES:",
    ...params.fileList.map((f) => `  - ${f}`),
    "",
    "IMPORTANT ENGINEERING DISCLAIMER:",
    "  All drawings (.dxf / .svg), BOQ spreadsheets (.csv), and",
    "  preliminary structural checks (.json) are provided as editable",
    "  engineering aids referencing IS 875 (Parts 1-4), IS 800:2007,",
    "  IS 1161, IS 456:2000, and NBC 104 / NBC 105:2020.",
    "",
    "  This package MUST be reviewed, site-verified (wind, seismic,",
    "  snow, and geotechnical soil bearing), adjusted as required,",
    "  and formally stamped by a licensed NEC-registered Civil /",
    "  Structural Engineer prior to construction or approval.",
    "================================================================",
    "",
  ].join("\r\n");
}
