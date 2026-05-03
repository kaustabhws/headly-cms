import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { uploadBufferToCloudinary } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import { getLocalUserByClerkId } from "@/lib/users";

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

function toAssetResponse(asset: {
  id: string;
  projectId: string;
  uploadedById: string | null;
  publicId: string;
  resourceType: string;
  format: string | null;
  bytes: number;
  width: number | null;
  height: number | null;
  originalFilename: string | null;
  url: string;
  secureUrl: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: asset.id,
    projectId: asset.projectId,
    uploadedById: asset.uploadedById,
    publicId: asset.publicId,
    resourceType: asset.resourceType,
    format: asset.format,
    bytes: asset.bytes,
    width: asset.width,
    height: asset.height,
    originalFilename: asset.originalFilename,
    url: asset.url,
    secureUrl: asset.secureUrl,
    createdAt: asset.createdAt,
    updatedAt: asset.updatedAt,
  };
}

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { success: false, message: "You must be signed in to continue." },
      { status: 401 },
    );
  }

  const localUser = await getLocalUserByClerkId(userId);
  if (!localUser) {
    return NextResponse.json(
      { success: false, message: "Complete onboarding before using assets." },
      { status: 403 },
    );
  }

  const { slug } = await params;
  const project = await prisma.project.findFirst({
    where: {
      ownerId: localUser.id,
      slug,
      status: "ACTIVE",
    },
    select: {
      id: true,
      assets: {
        orderBy: [{ createdAt: "desc" }],
        select: {
          id: true,
          projectId: true,
          uploadedById: true,
          publicId: true,
          resourceType: true,
          format: true,
          bytes: true,
          width: true,
          height: true,
          originalFilename: true,
          url: true,
          secureUrl: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  });

  if (!project) {
    return NextResponse.json(
      { success: false, message: "Space not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    success: true,
    assets: project.assets.map(toAssetResponse),
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { success: false, message: "You must be signed in to continue." },
      { status: 401 },
    );
  }

  const localUser = await getLocalUserByClerkId(userId);
  if (!localUser) {
    return NextResponse.json(
      { success: false, message: "Complete onboarding before uploading assets." },
      { status: 403 },
    );
  }

  const { slug } = await params;
  const project = await prisma.project.findFirst({
    where: {
      ownerId: localUser.id,
      slug,
      status: "ACTIVE",
    },
    select: {
      id: true,
      slug: true,
    },
  });

  if (!project) {
    return NextResponse.json(
      { success: false, message: "Space not found." },
      { status: 404 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid multipart form data." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { success: false, message: "Missing file in upload request." },
      { status: 400 },
    );
  }

  if (file.size === 0) {
    return NextResponse.json(
      { success: false, message: "Uploaded file is empty." },
      { status: 400 },
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      {
        success: false,
        message: `File is too large. Maximum size is ${Math.floor(
          MAX_UPLOAD_BYTES / (1024 * 1024),
        )}MB.`,
      },
      { status: 413 },
    );
  }

  let buffer: Buffer;
  try {
    const bytes = await file.arrayBuffer();
    buffer = Buffer.from(bytes);
  } catch {
    return NextResponse.json(
      { success: false, message: "Unable to read uploaded file." },
      { status: 400 },
    );
  }

  let uploaded: Awaited<ReturnType<typeof uploadBufferToCloudinary>>;
  try {
    uploaded = await uploadBufferToCloudinary(buffer, {
      folder: `custom-cms/${project.slug}`,
      filename: file.name,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Upload to Cloudinary failed." },
      { status: 502 },
    );
  }

  const asset = await prisma.projectAsset.create({
    data: {
      projectId: project.id,
      uploadedById: localUser.id,
      publicId: uploaded.public_id,
      resourceType: uploaded.resource_type,
      format: uploaded.format ?? null,
      bytes: uploaded.bytes,
      width: uploaded.width ?? null,
      height: uploaded.height ?? null,
      originalFilename: uploaded.original_filename ?? file.name,
      url: uploaded.url,
      secureUrl: uploaded.secure_url,
    },
    select: {
      id: true,
      projectId: true,
      uploadedById: true,
      publicId: true,
      resourceType: true,
      format: true,
      bytes: true,
      width: true,
      height: true,
      originalFilename: true,
      url: true,
      secureUrl: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json(
    {
      success: true,
      asset: toAssetResponse(asset),
    },
    { status: 201 },
  );
}
