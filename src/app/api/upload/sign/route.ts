import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { can } from "@/lib/auth/permissions";
import {
  ALLOWED_FORMATS,
  UPLOAD_FOLDER,
  getCloudinary,
  getCloudinaryEnv,
} from "@/lib/cloudinary";

const noStore = { "Cache-Control": "no-store" };

/** Returns a short-lived signature so the browser can upload straight to Cloudinary. */
export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: noStore },
    );
  }
  if (!can(session.user, "media:upload")) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403, headers: noStore },
    );
  }

  try {
    const { cloudName, apiKey, apiSecret } = getCloudinaryEnv();
    const timestamp = Math.round(Date.now() / 1000);

    // Cloudinary only accepts the upload if the browser sends exactly these values
    const signature = getCloudinary().utils.api_sign_request(
      { timestamp, folder: UPLOAD_FOLDER, allowed_formats: ALLOWED_FORMATS },
      apiSecret,
    );

    return NextResponse.json(
      {
        signature,
        timestamp,
        apiKey,
        cloudName,
        folder: UPLOAD_FOLDER,
        allowedFormats: ALLOWED_FORMATS,
      },
      { headers: noStore },
    );
  } catch (error) {
    console.error("Signing upload failed:", error);
    return NextResponse.json(
      { error: "Image uploads are not configured." },
      { status: 500, headers: noStore },
    );
  }
}