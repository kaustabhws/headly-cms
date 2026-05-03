import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getLocalUserByClerkId } from "@/lib/users";
import { updateProjectSchema } from "@/lib/validations/project";

export async function PATCH(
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
      { success: false, message: "Complete onboarding before editing spaces." },
      { status: 403 },
    );
  }

  const { slug } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request payload." },
      { status: 400 },
    );
  }

  const parsed = updateProjectSchema.safeParse(body);
  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors;
    return NextResponse.json(
      {
        success: false,
        fieldErrors: {
          name: errors.name?.[0],
          description: errors.description?.[0],
        },
      },
      { status: 400 },
    );
  }

  const space = await prisma.project.findFirst({
    where: {
      ownerId: localUser.id,
      slug,
      status: "ACTIVE",
    },
    select: {
      id: true,
    },
  });

  if (!space) {
    return NextResponse.json(
      { success: false, message: "Space not found." },
      { status: 404 },
    );
  }

  const updated = await prisma.project.update({
    where: { id: space.id },
    data: {
      name: parsed.data.name.trim(),
      description: parsed.data.description?.trim() || null,
      hasProductionEnvironment: parsed.data.hasProductionEnvironment ?? false,
      lastActivityAt: new Date(),
    },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      hasProductionEnvironment: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({ success: true, space: updated });
}

export async function DELETE(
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
      { success: false, message: "Complete onboarding before deleting spaces." },
      { status: 403 },
    );
  }

  const { slug } = await params;

  const deleted = await prisma.project.deleteMany({
    where: {
      ownerId: localUser.id,
      slug,
      status: "ACTIVE",
    },
  });

  if (deleted.count === 0) {
    return NextResponse.json(
      { success: false, message: "Space not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({ success: true });
}
