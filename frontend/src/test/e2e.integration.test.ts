/**
 * End-to-end: the real frontend API code talking to the real backend.
 * Start the backend first (`uvicorn app.main:app` in the backend folder), then `npm run test:integration`.
 */
import { describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../lib/api";

function bytesOf(blob: Blob): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(new Uint8Array(r.result as ArrayBuffer));
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(blob);
  });
}

function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i += 65536) crypto.getRandomValues(out.subarray(i, Math.min(n, i + 65536)));
  return out;
}

const PW = "correct horse battery staple";
const ALL = ["vigenere", "playfair", "hill", "autokey", "transposition"];
const asFile = (bytes: BlobPart, name: string, type = "application/octet-stream") => new File([bytes], name, { type });

describe("frontend <-> backend", () => {
  it("reaches the backend from the frontend origin (CORS) and loads ciphers", async () => {
    expect((await api.health()).status).toBe("ok");
    const { ciphers, limits } = await api.ciphers();
    expect(ciphers.filter((c) => c.file_mode).map((c) => c.name).sort()).toEqual([...ALL].sort());
    expect(limits.max_file_bytes).toBe(5 * 1024 * 1024);
  });

  it("encrypts and decrypts a text file, reporting upload progress", async () => {
    const onUploadProgress = vi.fn();
    const enc = await api.encrypt(asFile("hello from the browser", "note.txt", "text/plain"), PW, ["vigenere", "hill"], { onUploadProgress });
    expect(enc.filename).toBe("note.txt.clyr");
    expect(enc.sequence).toEqual(["vigenere", "hill"]);
    expect(onUploadProgress).toHaveBeenCalled();

    const dec = await api.decrypt(asFile(enc.blob, enc.filename), PW);
    expect(dec.filename).toBe("note.txt");
    expect(dec.mime).toBe("text/plain");
    expect(new TextDecoder().decode(await bytesOf(dec.blob))).toBe("hello from the browser");
  });

  it("round-trips 1 MB of random binary data through all five ciphers, byte for byte", async () => {
    const data = randomBytes(1024 * 1024);
    const enc = await api.encrypt(asFile(data as BlobPart, "photo.bin"), PW, ALL);
    expect(enc.sequence).toEqual(ALL);
    expect(enc.blob.size).toBeGreaterThan(data.length);
    const dec = await api.decrypt(asFile(enc.blob, enc.filename), PW);
    const out = await bytesOf(dec.blob);
    expect(out.length).toBe(data.length);
    expect(out.every((b, i) => b === data[i])).toBe(true);
  });

  it("keeps unicode filenames intact", async () => {
    const enc = await api.encrypt(asFile("pdf", "Résumé 简历.pdf", "application/pdf"), PW, ["playfair"]);
    expect(enc.filename).toBe("Résumé 简历.pdf.clyr");
    const dec = await api.decrypt(asFile(enc.blob, enc.filename), PW);
    expect(dec.filename).toBe("Résumé 简历.pdf");
    expect(dec.mime).toBe("application/pdf");
  });

  it("round-trips an empty file", async () => {
    const enc = await api.encrypt(asFile("", "empty.txt"), PW, ["autokey"]);
    const dec = await api.decrypt(asFile(enc.blob, enc.filename), PW);
    expect(dec.blob.size).toBe(0);
  });

  it("returns a 401 decryption_failed error for a wrong password", async () => {
    const enc = await api.encrypt(asFile("secret", "s.txt"), PW, ["hill"]);
    const err = await api.decrypt(asFile(enc.blob, enc.filename), "not the password").catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 401, code: "decryption_failed" });
    expect(err.message).toMatch(/wrong password/i);
  });

  it("rejects a tampered file", async () => {
    const enc = await api.encrypt(asFile("secret", "s.txt"), PW, ["hill"]);
    const bytes = await bytesOf(enc.blob);
    bytes[bytes.length - 1] ^= 1;
    await expect(api.decrypt(asFile(bytes as BlobPart, "t.clyr"), PW)).rejects.toMatchObject({ status: 401 });
  });

  it("inspects the header by uploading only the first bytes", async () => {
    const enc = await api.encrypt(asFile(randomBytes(200_000) as BlobPart, "big.bin"), PW, ["playfair", "transposition", "hill"]);
    const info = await api.inspect(asFile(enc.blob, enc.filename));
    expect(info.sequence).toEqual(["playfair", "transposition", "hill"]);
    await expect(api.inspect(asFile("this is not a clyr file, just some text padding padding padding padding padding", "x.txt")))
      .rejects.toMatchObject({ status: 400, code: "invalid_file" });
  });

  it("surfaces the backend's validation messages", async () => {
    await expect(api.encrypt(asFile("x", "x.txt"), "short", ["hill"])).rejects.toMatchObject({ status: 422, code: "invalid_input" });
    await expect(api.encrypt(asFile("x", "x.txt"), PW, [])).rejects.toMatchObject({ status: 422 });
    await expect(api.encrypt(asFile("x", "x.txt"), PW, ["caesar"])).rejects.toMatchObject({ status: 422 });
  });

  it("refuses files over 5 MB", async () => {
    await expect(api.encrypt(asFile(new Uint8Array(5 * 1024 * 1024 + 1) as BlobPart, "huge.bin"), PW, ["vigenere"]))
      .rejects.toMatchObject({ status: 413, code: "file_too_large" });
  });
});
