import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { prepareAvatar } from "../src/lib/api/avatar-thumbnail.ts";

test("avatar upload rejects oversized and unsupported source images before decode", async () => {
  await assert.rejects(prepareAvatar(new File(["x"], "photo.svg", { type: "image/svg+xml" })), /Choose a JPEG/);
  await assert.rejects(prepareAvatar(new File([new Uint8Array(2 * 1024 * 1024 + 1)], "photo.png", { type: "image/png" })), /2 MB/);
});

test("avatar normalization crops source, reduces encoding size, and revokes the object URL", async () => {
  const globals = { Image: globalThis.Image, document: globalThis.document, createObjectURL: URL.createObjectURL, revokeObjectURL: URL.revokeObjectURL };
  let crop;
  let encodes = 0;
  let revoked;
  const canvas = {
    width: 0, height: 0,
    getContext: () => ({ fillRect() {}, drawImage(_image, ...args) { crop = args; } }),
    toBlob(cb, type) { encodes++; cb(new Blob([new Uint8Array(encodes === 1 ? 40000 : 10000)], { type })); },
  };
  globalThis.Image = class { naturalWidth = 640; naturalHeight = 320; async decode() {} };
  globalThis.document = { createElement: () => canvas };
  URL.createObjectURL = () => "blob:synthetic";
  URL.revokeObjectURL = (url) => { revoked = url; };
  try {
    const file = await prepareAvatar(new File(["synthetic fixture"], "source.png", { type: "image/png" }));
    assert.equal(file.type, "image/jpeg");
    assert.equal(file.name, "avatar.jpg");
    assert.equal(file.size, 10000);
    assert.deepEqual(crop, [160, 0, 320, 320, 0, 0, 256, 256]);
    assert.equal(canvas.width, 256);
    assert.equal(canvas.height, 256);
    assert.equal(revoked, "blob:synthetic");
  } finally {
    globalThis.Image = globals.Image; globalThis.document = globals.document;
    URL.createObjectURL = globals.createObjectURL; URL.revokeObjectURL = globals.revokeObjectURL;
  }
});

test("legacy profile route delegates to canonical settings and shared avatar is account scoped", async () => {
  const legacy = await readFile(new URL("../src/app/(dashboard)/profile/page.tsx", import.meta.url), "utf8");
  const provider = await readFile(new URL("../src/components/providers/AuthProvider.tsx", import.meta.url), "utf8");
  assert.match(legacy, /redirect\("\/settings#settings-profile"\)/);
  assert.match(provider, /profileAvatar\?\.userId === neonUser\?\.id/);
  assert.match(provider, /revision === avatarRevision.current/);
  const client = await readFile(new URL("../src/lib/api/profile.ts", import.meta.url), "utf8");
  assert.match(client, /apiCall<.*>\("\/auth\/avatar-thumbnail"/);
  assert.match(client, /active backend needs an update/);
});
