import { Prisma } from "@prisma/client";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { parseEntryDataByFields, parseEntryStatus } from "@/lib/entries";
import { getModelIdentityForOwner } from "@/lib/models";
import { prisma } from "@/lib/prisma";
import { getLocalUserByClerkId } from "@/lib/users";

export async function POST(
  request: Request,
  {
    params,
  }: { params: Promise<{ slug: string; modelApiName: string }> },
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      {
        success: false,
        message: "You must be signed in to continue.",
      },
      { status: 401 },
    );
  }

  const localUser = await getLocalUserByClerkId(userId);
  if (!localUser) {
    return NextResponse.json(
      {
        success: false,
        message: "Complete onboarding before creating entries.",
      },
      { status: 403 },
    );
  }

  const { slug, modelApiName } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Invalid request payload.",
      },
      { status: 400 },
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      {
        success: false,
        message: "Invalid entry payload.",
      },
      { status: 400 },
    );
  }

  const payload = body as Record<string, unknown>;

  const model = await getModelIdentityForOwner(localUser.id, slug, modelApiName);
  if (!model) {
    return NextResponse.json(
      {
        success: false,
        message: "Model not found.",
      },
      { status: 404 },
    );
  }

  if (model.isSingleton && model._count.entries > 0) {
    return NextResponse.json(
      {
        success: false,
        message: "This singleton model already has an entry.",
      },
      { status: 409 },
    );
  }

  const parsedData = parseEntryDataByFields(model.fields, payload.data);
  if (!parsedData.success || !parsedData.data) {
    return NextResponse.json(
      {
        success: false,
        fieldErrors: parsedData.fieldErrors ?? {
          data: "Invalid entry payload.",
        },
      },
      { status: 400 },
    );
  }

  const rawSlug = typeof payload.slug === "string" ? payload.slug.trim() : "";
  if (rawSlug.length > 120) {
    return NextResponse.json(
      {
        success: false,
        fieldErrors: {
          slug: "Entry slug must be 120 characters or less.",
        },
      },
      { status: 400 },
    );
  }

  const entrySlug = rawSlug.length > 0 ? rawSlug : null;
  const status = parseEntryStatus(payload.status);

  try {
    const entry = await prisma.contentEntry.create({
      data: {
        projectId: model.project.id,
        contentTypeId: model.id,
        createdById: localUser.id,
        slug: entrySlug,
        status,
        data: parsedData.data as Prisma.InputJsonValue,
        publishedAt: status === "PUBLISHED" ? new Date() : null,
      },
      select: {
        id: true,
        slug: true,
        status: true,
        createdAt: true,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/projects/${model.project.slug}`);
    revalidatePath(`/dashboard/projects/${model.project.slug}/models/${model.apiName}`);
    revalidatePath(`/dashboard/spaces/${model.project.slug}`);
    revalidatePath(`/dashboard/spaces/${model.project.slug}/models`);
    revalidatePath(`/dashboard/spaces/${model.project.slug}/models/${model.apiName}`);

    return NextResponse.json({ success: true, entry }, { status: 201 });
  } catch (error) {
    const isUniqueConstraintError =
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002";

    if (isUniqueConstraintError) {
      const target = Array.isArray(error.meta?.target) ? error.meta.target : [];
      const isSlugConflict =
        target.includes("slug") ||
        (target.includes("contentTypeId") && target.includes("slug"));

      if (isSlugConflict) {
        return NextResponse.json(
          {
            success: false,
            fieldErrors: {
              slug: "This entry slug is already in use for this model.",
            },
          },
          { status: 409 },
        );
      }
    }

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create entry right now. Please try again.",
      },
      { status: 500 },
    );
  }
}
