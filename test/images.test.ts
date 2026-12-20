import { existsSync, readFileSync, readdirSync, statSync } from "fs";
import { createHash } from "crypto";
import { join } from "path";
import { describe, expect, it } from "vitest";
import {
  APPROVED_GATHERING_IMAGES,
  findDuplicateImageAssignments,
  gatheringImage,
} from "../frontend/src/lib/images";
import { SEED_GATHERINGS } from "../scripts/seed-data";

const root = process.cwd();

interface ManifestAsset {
  assetId: string;
  path?: string;
  src?: string;
  sha256?: string | null;
  gatheringTitle?: string;
  [key: string]: unknown;
}

interface ImageManifest {
  approved: ManifestAsset[];
  retainedNonPhotographic: ManifestAsset[];
  removed: ManifestAsset[];
  blockedGatheringImages: ManifestAsset[];
}

const manifest = JSON.parse(
  readFileSync(join(root, "docs/image-manifest.json"), "utf8"),
) as ImageManifest;

function sha256File(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function walk(dir: string): string[] {
  const entries: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) entries.push(...walk(full));
    else entries.push(full);
  }
  return entries;
}

describe("photography provenance", () => {
  it("keeps the frontend approved-image map in sync with the manifest", () => {
    expect(Object.keys(APPROVED_GATHERING_IMAGES).sort()).toEqual(
      manifest.approved.map((asset) => asset.assetId).sort(),
    );
  });

  it("only bundles photographs that the manifest approves, with matching hashes", () => {
    for (const asset of manifest.approved) {
      expect(asset.path, asset.assetId).toBeTruthy();
      const full = join(root, asset.path as string);
      expect(existsSync(full), asset.assetId).toBe(true);
      if (asset.sha256) expect(sha256File(full), asset.assetId).toBe(asset.sha256);
      expect(asset.licence, asset.assetId).toBeTruthy();
      expect(asset.pinUrl || asset.sourceUrl, asset.assetId).toBeTruthy();
      expect(asset.creator, asset.assetId).toBeTruthy();
    }
  });

  it("has provenance for every file shipped under public/images", () => {
    const knownPaths = new Set<string>([
      ...manifest.approved.map((asset) => asset.src ?? asset.path),
      ...manifest.retainedNonPhotographic.map((asset) => asset.path),
    ]);
    const shipped = walk(join(root, "frontend/public/images")).map((full) =>
      full.slice(root.length + 1).split("\\").join("/"),
    );
    for (const path of shipped) {
      const variants = [path, path.replace("frontend/public", "")];
      expect(
        variants.some((variant) => knownPaths.has(variant)),
        `${path} has no provenance record`,
      ).toBe(true);
    }
  });

  it("keeps the retained brand mark byte-identical to its manifest hash", () => {
    const brand = manifest.retainedNonPhotographic.find(
      (asset) => asset.assetId === "brand-mark",
    );
    expect(brand).toBeTruthy();
    expect(sha256File(join(root, brand?.path as string))).toBe(brand?.sha256);
  });

  it("does not ship any removed photograph", () => {
    for (const asset of manifest.removed) {
      expect(existsSync(join(root, asset.path as string)), asset.path).toBe(false);
    }
  });

  it("references no removed asset and no keyword image selector in frontend source", () => {
    const sourceFiles = walk(join(root, "frontend/src")).filter((file) =>
      /\.(ts|tsx)$/.test(file),
    );
    const needles = [
      ...manifest.removed.map((asset) => (asset.path as string).replace("frontend/public", "")),
      "imageForActivity",
    ];
    for (const file of sourceFiles) {
      const text = readFileSync(file, "utf8");
      for (const needle of needles) {
        expect(text.includes(needle), `${file} still references ${needle}`).toBe(false);
      }
    }
  });
});

describe("gathering image assignment", () => {
  it("assigns every seed gathering an explicit, unique manifest image slot", () => {
    const slotIds = new Set([
      ...manifest.blockedGatheringImages.map((asset) => asset.assetId),
      ...manifest.approved.map((asset) => asset.assetId),
    ]);
    const assigned = SEED_GATHERINGS.map((gathering) => gathering.imageAssetId);
    expect(new Set(assigned).size).toBe(assigned.length);
    for (const gathering of SEED_GATHERINGS) {
      expect(slotIds.has(gathering.imageAssetId), gathering.title).toBe(true);
      const slot = manifest.blockedGatheringImages.find(
        (asset) => asset.assetId === gathering.imageAssetId,
      );
      if (slot) expect(slot.gatheringTitle).toBe(gathering.title);
    }
    expect(findDuplicateImageAssignments(SEED_GATHERINGS)).toEqual([]);
  });

  it("detects unintended duplicate image assignments", () => {
    expect(
      findDuplicateImageAssignments([
        { imageAssetId: "a" },
        { imageAssetId: "a" },
        { imageAssetId: "b" },
        {},
      ]),
    ).toEqual(["a"]);
  });

  it("falls back when an image is missing, unknown or not approved", () => {
    expect(gatheringImage({})).toBeNull();
    expect(gatheringImage({ imageAssetId: "pending-dinner-vauxhall" })).toBeNull();
    expect(gatheringImage({ imageAssetId: "approved-coffee-fitzrovia" })).not.toBeNull();
    expect(gatheringImage({ imageAssetId: "no-such-asset" })).toBeNull();
  });
});
