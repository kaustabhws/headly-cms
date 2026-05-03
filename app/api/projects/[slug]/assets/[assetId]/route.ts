import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { destroyFromCloudinary } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import { getLocalUserByClerkId } from "@/lib/users";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string; assetId: string }> },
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
      { success: false, message: "Complete onboarding before renaming assets." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request payload." },
      { status: 400 },
    );
  }

  const name =
    typeof body === "object" && body !== null && typeof (body as { name?: unknown }).name === "string"
      ? (body as { name: string }).name.trim()
      : "";

  if (name.length < 1 || name.length > 180) {
    return NextResponse.json(
      {
        success: false,
        fieldErrors: {
          name: "File name must be between 1 and 180 characters.",
        },
      },
      { status: 400 },
    );
  }

  const { slug, assetId } = await params;
  const asset = await prisma.projectAsset.findFirst({
    where: {
      id: assetId,
      project: {
        ownerId: localUser.id,
        slug,
        status: "ACTIVE",
      },
    },
    select: {
      id: true,
    },
  });

  if (!asset) {
    return NextResponse.json(
      { success: false, message: "Asset not found." },
      { status: 404 },
    );
  }

  const updated = await prisma.projectAsset.update({
    where: {
      id: asset.id,
    },
    data: {
      originalFilename: name,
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

  return NextResponse.json({ success: true, asset: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ slug: string; assetId: string }> },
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
      { success: false, message: "Complete onboarding before deleting assets." },
      { status: 403 },
    );
  }

  const { slug, assetId } = await params;
  const asset = await prisma.projectAsset.findFirst({
    where: {
      id: assetId,
      project: {
        ownerId: localUser.id,
        slug,
        status: "ACTIVE",
      },
    },
    select: {
      id: true,
      publicId: true,
      resourceType: true,
    },
  });

  if (!asset) {
    return NextResponse.json(
      { success: false, message: "Asset not found." },
      { status: 404 },
    );
  }

  try {
    await destroyFromCloudinary(asset.publicId, asset.resourceType);
  } catch {
    return NextResponse.json(
      { success: false, message: "Unable to remove file from Cloudinary." },
      { status: 502 },
    );
  }

  await prisma.projectAsset.delete({
    where: {
      id: asset.id,
    },
  });

  return NextResponse.json({ success: true });
}
