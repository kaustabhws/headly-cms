import { Prisma } from "@prisma/client";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { parseEntryDataByFields, parseEntryStatus } from "@/lib/entries";
import { getModelIdentityForOwner } from "@/lib/models";
import { prisma } from "@/lib/prisma";
import { getLocalUserByClerkId } from "@/lib/users";

const MAX_SLUG_ATTEMPTS = 50;

function revalidateEntryPaths(slug: string, modelApiName: string, entryId: string) {
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/projects/${slug}`);
  revalidatePath(`/dashboard/projects/${slug}/models/${modelApiName}`);
  revalidatePath(`/dashboard/spaces/${slug}`);
  revalidatePath(`/dashboard/spaces/${slug}/models`);
  revalidatePath(`/dashboard/spaces/${slug}/models/${modelApiName}`);
  revalidatePath(`/dashboard/spaces/${slug}/models/${modelApiName}/entries/${entryId}`);
}

async function getAuthorizedContext(
  slug: string,
  modelApiName: string,
  entryId: string,
  clerkUserId: string,
) {
  const localUser = await getLocalUserByClerkId(clerkUserId);
  if (!localUser) {
    return { error: "onboarding" as const };
  }

  const model = await getModelIdentityForOwner(localUser.id, slug, modelApiName);
  if (!model) {
    return { error: "model" as const };
  }

  const entry = await prisma.contentEntry.findFirst({
    where: {
      id: entryId,
      contentTypeId: model.id,
      projectId: model.project.id,
    },
    select: {
      id: true,
      slug: true,
      status: true,
      data: true,
    },
  });

  if (!entry) {
    return { error: "entry" as const };
  }

  return {
    model,
    entry,
    localUserId: localUser.id,
  };
}

function duplicateSlugCandidate(baseSlug: string, index: number) {
  if (index === 0) {
    return `${baseSlug}-copy`;
  }
  return `${baseSlug}-copy-${index + 1}`;
}

export async function PATCH(
  request: Request,
  {
    params,
  }: { params: Promise<{ slug: string; modelApiName: string; entryId: string }> },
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

  const { slug, modelApiName, entryId } = await params;
  const context = await getAuthorizedContext(slug, modelApiName, entryId, userId);

  if ("error" in context) {
    if (context.error === "onboarding") {
      return NextResponse.json(
        {
          success: false,
          message: "Complete onboarding before editing entries.",
        },
        { status: 403 },
      );
    }
    if (context.error === "model") {
      return NextResponse.json(
        {
          success: false,
          message: "Model not found.",
        },
        { status: 404 },
      );
    }
    return NextResponse.json(
      {
        success: false,
        message: "Entry not found.",
      },
      { status: 404 },
    );
  }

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
  const parsedData = parseEntryDataByFields(context.model.fields, payload.data);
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

  const status = parseEntryStatus(payload.status);
  const nextSlug = rawSlug.length > 0 ? rawSlug : null;

  try {
    const entry = await prisma.contentEntry.update({
      where: {
        id: context.entry.id,
      },
      data: {
        slug: nextSlug,
        status,
        data: parsedData.data as Prisma.InputJsonValue,
        publishedAt: status === "PUBLISHED" ? new Date() : null,
      },
      select: {
        id: true,
        slug: true,
        status: true,
        updatedAt: true,
      },
    });

    revalidateEntryPaths(slug, modelApiName, entry.id);
    return NextResponse.json({ success: true, entry });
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
        message: "Unable to update this entry right now. Please try again.",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  {
    params,
  }: { params: Promise<{ slug: string; modelApiName: string; entryId: string }> },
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

  const { slug, modelApiName, entryId } = await params;
  const context = await getAuthorizedContext(slug, modelApiName, entryId, userId);

  if ("error" in context) {
    if (context.error === "onboarding") {
      return NextResponse.json(
        {
          success: false,
          message: "Complete onboarding before deleting entries.",
        },
        { status: 403 },
      );
    }
    if (context.error === "model") {
      return NextResponse.json(
        {
          success: false,
          message: "Model not found.",
        },
        { status: 404 },
      );
    }
    return NextResponse.json(
      {
        success: false,
        message: "Entry not found.",
      },
      { status: 404 },
    );
  }

  await prisma.contentEntry.delete({
    where: {
      id: context.entry.id,
    },
  });

  revalidateEntryPaths(slug, modelApiName, entryId);
  return NextResponse.json({ success: true });
}

export async function POST(
  _request: Request,
  {
    params,
  }: { params: Promise<{ slug: string; modelApiName: string; entryId: string }> },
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

  const { slug, modelApiName, entryId } = await params;
  const context = await getAuthorizedContext(slug, modelApiName, entryId, userId);

  if ("error" in context) {
    if (context.error === "onboarding") {
      return NextResponse.json(
        {
          success: false,
          message: "Complete onboarding before duplicating entries.",
        },
        { status: 403 },
      );
    }
    if (context.error === "model") {
      return NextResponse.json(
        {
          success: false,
          message: "Model not found.",
        },
        { status: 404 },
      );
    }
    return NextResponse.json(
      {
        success: false,
        message: "Entry not found.",
      },
      { status: 404 },
    );
  }

  const baseSlug = context.entry.slug?.trim() || "entry";

  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
    const candidateSlug = duplicateSlugCandidate(baseSlug, attempt);

    try {
      const duplicate = await prisma.contentEntry.create({
        data: {
          projectId: context.model.project.id,
          contentTypeId: context.model.id,
          createdById: context.localUserId,
          slug: candidateSlug,
          status: "DRAFT",
          data: context.entry.data as Prisma.InputJsonValue,
          publishedAt: null,
        },
        select: {
          id: true,
          slug: true,
          status: true,
        },
      });

      revalidateEntryPaths(slug, modelApiName, duplicate.id);
      return NextResponse.json({ success: true, entry: duplicate }, { status: 201 });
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
          continue;
        }
      }

      return NextResponse.json(
        {
          success: false,
          message: "Unable to duplicate this entry right now. Please try again.",
        },
        { status: 500 },
      );
    }
  }

  return NextResponse.json(
    {
      success: false,
      message: "Could not generate a unique slug for duplicate entry.",
    },
    { status: 409 },
  );
}
