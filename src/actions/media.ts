"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import {
  MAX_UPLOAD_BYTES,
  UPLOAD_FOLDER,
  getCloudinary,
} from "@/lib/cloudinary";
import { db } from "@/lib/db";

export type MediaAssetSummary = {
  id: string;
  url: string;
  width: number | null;
  height: number | null;
  altText: string | null;
};

export type RegisterMediaResult =
  | { ok: true; asset: MediaAssetSummary }
  | { ok: false; error: string };

export type MediaActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

const assetSelect = {
  id: true,
  url: true,
  width: true,
  height: true,
  altText: true,
} as const;

const registerSchema = z.object({
  publicId: z.string().min(1).max(200).startsWith(`${UPLOAD_FOLDER}/`),
});

/**
 * Called after the browser finished uploading to Cloudinary. The details are read
 * from Cloudinary itself, never trusted from the browser.
 */
export async function registerMediaAsset(
  input: unknown,
): Promise<RegisterMediaResult> {
  const user = await requireUser();
  if (!can(user, "media:upload")) {
    return { ok: false, error: "You can't upload files." };
  }

  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid upload." };
  const { publicId } = parsed.data;

  const existing = await db.mediaAsset.findUnique({
    where: { publicId },
    select: assetSelect,
  });
  if (existing) return { ok: true, asset: existing };

  const cloudinary = getCloudinary();

  let resource;
  try {
    resource = await cloudinary.api.resource(publicId, {
      resource_type: "image",
    });
  } catch (error) {
    console.error("Looking up upload failed:", error);
    return { ok: false, error: "We couldn't find that upload." };
  }

  if (typeof resource.bytes === "number" && resource.bytes > MAX_UPLOAD_BYTES) {
    await cloudinary.uploader
      .destroy(publicId, { resource_type: "image" })
      .catch(() => undefined);
    return { ok: false, error: "Images must be 10 MB or smaller." };
  }

  try {
    const asset = await db.mediaAsset.create({
      data: {
        publicId,
        url: resource.secure_url,
        width: resource.width ?? null,
        height: resource.height ?? null,
        format: resource.format ?? null,
        bytes: resource.bytes ?? null,
        uploadedById: user.id,
      },
      select: assetSelect,
    });
    revalidatePath("/dashboard/media");
    return { ok: true, asset };
  } catch (error) {
    console.error("Saving media asset failed:", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

const altSchema = z.string().trim().max(200, "Description must be 200 characters or fewer.");

export async function updateMediaAlt(
  id: string,
  altText: string,
): Promise<MediaActionResult> {
  const user = await requireUser();

  const asset = await db.mediaAsset.findUnique({
    where: { id },
    select: { uploadedById: true },
  });
  if (!asset) return { ok: false, error: "Image not found." };
  if (!can(user, "media:delete", { ownerId: asset.uploadedById })) {
    return { ok: false, error: "You can't edit this image." };
  }

  const parsed = altSchema.safeParse(altText);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid text." };
  }

  try {
    await db.mediaAsset.update({
      where: { id },
      data: { altText: parsed.data || null },
    });
  } catch (error) {
    console.error("Updating alt text failed:", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
  // The description is also used as the alt text of featured images on the site
  revalidatePath("/", "layout");
  return { ok: true, message: "Description saved." };
}

export async function deleteMediaAsset(id: string): Promise<MediaActionResult> {
  const user = await requireUser();

  const asset = await db.mediaAsset.findUnique({
    where: { id },
    select: { publicId: true, uploadedById: true },
  });
  if (!asset) return { ok: false, error: "Image not found." };
  if (!can(user, "media:delete", { ownerId: asset.uploadedById })) {
    return { ok: false, error: "You can't delete this image." };
  }

  try {
    // "not found" is fine: the file is already gone from Cloudinary
    await getCloudinary().uploader.destroy(asset.publicId, {
      resource_type: "image",
      invalidate: true,
    });
    // Articles using it as their featured image simply lose it (database rule)
    await db.mediaAsset.delete({ where: { id } });
  } catch (error) {
    console.error("Deleting media asset failed:", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Image deleted." };
}