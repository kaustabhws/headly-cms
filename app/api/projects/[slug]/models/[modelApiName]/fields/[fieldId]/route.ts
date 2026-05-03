import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getLocalUserByClerkId } from "@/lib/users";
import { updateContentFieldSchema } from "@/lib/validations/content-field";

function revalidateModelPaths(slug: string, modelApiName: string) {
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/projects/${slug}`);
  revalidatePath(`/dashboard/projects/${slug}/models/${modelApiName}`);
  revalidatePath(`/dashboard/spaces/${slug}`);
  revalidatePath(`/dashboard/spaces/${slug}/models`);
  revalidatePath(`/dashboard/spaces/${slug}/models/${modelApiName}`);
}

export async function PATCH(
  request: Request,
  {
    params,
  }: { params: Promise<{ slug: string; modelApiName: string; fieldId: string }> },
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
      { success: false, message: "Complete onboarding before updating fields." },
      { status: 403 },
    );
  }

  const { slug, modelApiName, fieldId } = await params;
  const model = await prisma.contentType.findFirst({
    where: {
      apiName: modelApiName,
      project: {
        ownerId: localUser.id,
        slug,
        status: "ACTIVE",
      },
    },
    select: {
      id: true,
      apiName: true,
      project: {
        select: {
          slug: true,
        },
      },
      fields: {
        where: {
          id: fieldId,
        },
        select: {
          id: true,
          apiName: true,
        },
      },
    },
  });

  if (!model || model.fields.length === 0) {
    return NextResponse.json(
      { success: false, message: "Field not found." },
      { status: 404 },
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

  const parsed = updateContentFieldSchema.safeParse(body);
  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors;
    return NextResponse.json(
      {
        success: false,
        fieldErrors: {
          name: errors.name?.[0],
          type: errors.type?.[0],
        },
      },
      { status: 400 },
    );
  }

  const updated = await prisma.contentField.update({
    where: {
      id: fieldId,
    },
    data: {
      name: parsed.data.name.trim(),
      type: parsed.data.type,
      isRequired: parsed.data.isRequired ?? false,
      isList: parsed.data.isList ?? false,
      ...(typeof parsed.data.order === "number" ? { order: parsed.data.order } : {}),
    },
    select: {
      id: true,
      name: true,
      apiName: true,
      type: true,
      isRequired: true,
      isList: true,
      order: true,
      updatedAt: true,
    },
  });

  revalidateModelPaths(model.project.slug, model.apiName);
  return NextResponse.json({ success: true, field: updated });
}

export async function DELETE(
  _request: Request,
  {
    params,
  }: { params: Promise<{ slug: string; modelApiName: string; fieldId: string }> },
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
      { success: false, message: "Complete onboarding before deleting fields." },
      { status: 403 },
    );
  }

  const { slug, modelApiName, fieldId } = await params;
  const field = await prisma.contentField.findFirst({
    where: {
      id: fieldId,
      contentType: {
        apiName: modelApiName,
        project: {
          ownerId: localUser.id,
          slug,
          status: "ACTIVE",
        },
      },
    },
    select: {
      id: true,
      contentType: {
        select: {
          apiName: true,
          project: {
            select: {
              slug: true,
            },
          },
        },
      },
    },
  });

  if (!field) {
    return NextResponse.json(
      { success: false, message: "Field not found." },
      { status: 404 },
    );
  }

  await prisma.contentField.delete({
    where: {
      id: field.id,
    },
  });

  revalidateModelPaths(field.contentType.project.slug, field.contentType.apiName);
  return NextResponse.json({ success: true });
}
