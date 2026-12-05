import { test, expect } from "vitest";
import { md5, hashText } from "@/lib/md5";
test("md5 vectors", async () => {
  const e = new TextEncoder();
  expect(md5(e.encode(""))).toBe("d41d8cd98f00b204e9800998ecf8427e");
  expect(md5(e.encode("abc"))).toBe("900150983cd24fb0d6963f7d28e17f72");
  expect(md5(e.encode("The quick brown fox jumps over the lazy dog"))).toBe("9e107d9d372bb6826bd81d3542a419d6");
  expect(md5(e.encode("a".repeat(1000)))).toBe("cabe45dcc9ae5b66ba86600cca6b8ba8");
  expect(await hashText("abc","SHA-256")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});
