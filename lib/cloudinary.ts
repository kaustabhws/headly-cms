import { v2 as cloudinary } from "cloudinary";

let configured = false;

function assertEnv(value: string | undefined, name: string) {
  if (!value || value.trim().length === 0) {
    throw new Error(`${name} is not configured.`);
  }
  return value;
}

function getCloudinary() {
  if (!configured) {
    cloudinary.config({
      cloud_name: assertEnv(process.env.CLOUDINARY_CLOUD_NAME, "CLOUDINARY_CLOUD_NAME"),
      api_key: assertEnv(process.env.CLOUDINARY_API_KEY, "CLOUDINARY_API_KEY"),
      api_secret: assertEnv(process.env.CLOUDINARY_API_SECRET, "CLOUDINARY_API_SECRET"),
      secure: true,
    });
    configured = true;
  }

  return cloudinary;
}

type UploadOptions = {
  folder: string;
  filename?: string | null;
};

export async function uploadBufferToCloudinary(
  buffer: Buffer,
  options: UploadOptions,
) {
  const sdk = getCloudinary();

  return new Promise<{
    public_id: string;
    resource_type: string;
    format?: string;
    bytes: number;
    width?: number;
    height?: number;
    original_filename?: string;
    url: string;
    secure_url: string;
  }>((resolve, reject) => {
    const stream = sdk.uploader.upload_stream(
      {
        folder: options.folder,
        resource_type: "auto",
        use_filename: true,
        unique_filename: true,
        filename_override: options.filename ?? undefined,
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Cloudinary upload failed."));
          return;
        }
        resolve({
          public_id: result.public_id,
          resource_type: result.resource_type,
          format: result.format,
          bytes: result.bytes,
          width: result.width,
          height: result.height,
          original_filename: result.original_filename,
          url: result.url,
          secure_url: result.secure_url,
        });
      },
    );

    stream.end(buffer);
  });
}

export async function destroyFromCloudinary(publicId: string, resourceType: string) {
  const sdk = getCloudinary();
  await sdk.uploader.destroy(publicId, {
    resource_type: resourceType || "image",
  });
}
