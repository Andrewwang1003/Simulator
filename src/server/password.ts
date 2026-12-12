import "server-only";
import { createHmac, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { getPepper } from "./env";

/*
 * Passwords are hashed, not encrypted: there is no key that turns a stored
 * value back into a password. Each hash is:
 *
 *   scrypt( HMAC-SHA256(pepper, password), random 16-byte salt )
 *
 * - scrypt is deliberately slow and memory-hard, so guessing is expensive.
 * - The salt is unique per user, so identical passwords hash differently.
 * - The pepper lives in Bitwarden Secrets Manager, not the database.
 *
 * Stored format: scrypt$N$r$p$<salt b64>$<hash b64>, so parameters can be raised later.
 */

const N = 2 ** 15;
const R = 8;
const P = 1;
const KEY_LEN = 64;
const MAX_MEM = 64 * 1024 * 1024;

function derive(input: Buffer, salt: Buffer, opts: ScryptOptions, keyLen: number): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(input, salt, keyLen, opts, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

function peppered(password: string): Buffer {
  return createHmac("sha256", getPepper()).update(password.normalize("NFKC")).digest();
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(peppered(password), salt, { N, r: R, p: P, maxmem: MAX_MEM }, KEY_LEN);
  return ["scrypt", N, R, P, salt.toString("base64"), key.toString("base64")].join("$");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, n, r, p, saltB64, keyB64] = stored.split("$");
  if (algo !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const actual = await derive(
    peppered(password),
    Buffer.from(saltB64, "base64"),
    { N: Number(n), r: Number(r), p: Number(p), maxmem: MAX_MEM },
    expected.length,
  );
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

let dummy: Promise<string> | null = null;
/** A real hash to verify against when the email doesn't exist, so response time doesn't reveal it. */
export function dummyHash(): Promise<string> {
  dummy ??= hashPassword(randomBytes(16).toString("hex"));
  return dummy;
}
