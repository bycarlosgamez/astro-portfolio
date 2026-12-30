/** Something in the zip. A path that ends with '/' is an empty folder. */
export type Entry = { path: string; text: string };

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let i = 0; i < 8; i++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  return c >>> 0;
});
const crcOf = (bytes: Uint8Array) => (bytes.reduce((crc, byte) => CRC[(crc ^ byte) & 0xff]! ^ (crc >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;

/** A plain zip, without compression: each file, then a list of them. */
export function zip(entries: Entry[]): Uint8Array<ArrayBuffer> {
  const encode = new TextEncoder();
  const u16 = (n: number) => [n & 0xff, (n >>> 8) & 0xff];
  const u32 = (n: number) => [...u16(n & 0xffff), ...u16(n >>> 16)];
  const UTF8 = 0x0800;
  const [DATE, DIRECTORY] = [0x21, 0x10]; // 1 January 1980, the first day a zip can hold
  const body: number[] = [];
  const list: number[] = [];
  for (const { path, text } of entries) {
    const [name, data] = [encode.encode(path), encode.encode(text)];
    const about = [...u16(20), ...u16(UTF8), ...u16(0), ...u16(0), ...u16(DATE), ...u32(crcOf(data)), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)];
    const offset = body.length;
    body.push(...u32(0x04034b50), ...about, ...name, ...data);
    list.push(...u32(0x02014b50), ...u16(20), ...about, ...u16(0), ...u16(0), ...u16(0), ...u32(path.endsWith('/') ? DIRECTORY : 0), ...u32(offset), ...name);
  }
  const end = [...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(entries.length), ...u16(entries.length), ...u32(list.length), ...u32(body.length), ...u16(0)];
  return Uint8Array.from([...body, ...list, ...end]);
}
