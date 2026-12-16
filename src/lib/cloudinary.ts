import { v2 as cloudinary } from "cloudinary";

/** All uploads go into this Cloudinary folder. */
export const UPLOAD_FOLDER = "blog-platform";
export const ALLOWED_FORMATS = "jpg,jpeg,png,webp,gif,avif";
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

export function getCloudinaryEnv() {
  return {
    cloudName: requireEnv("CLOUDINARY_CLOUD_NAME"),
    apiKey: requireEnv("CLOUDINARY_API_KEY"),
    apiSecret: requireEnv("CLOUDINARY_API_SECRET"),
  };
}

let configured = false;

/** Server-only: returns the Cloudinary SDK, configured from environment variables. */
export function getCloudinary() {
  if (!configured) {
    const { cloudName, apiKey, apiSecret } = getCloudinaryEnv();
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}