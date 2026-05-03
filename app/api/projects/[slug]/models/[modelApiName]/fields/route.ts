import { Prisma } from "@prisma/client";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slug";
import { getLocalUserByClerkId } from "@/lib/users";
import { createContentFieldSchema } from "@/lib/validations/content-field";

const MAX_API_NAME_LENGTH = 64;
const MAX_API_NAME_ATTEMPTS = 50;

function toApiName(name: string) {
  return slugify(name).replace(/-/g, "_");
}

function buildApiNameCandidate(base: string, index: number) {
  if (index === 0) {
    return base.slice(0, MAX_API_NAME_LENGTH);
  }

  const suffix = `_${index + 1}`;
  return `${base.slice(0, MAX_API_NAME_LENGTH - suffix.length)}${suffix}`;
}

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
        message: "Complete onboarding before adding fields.",
      },
      { status: 403 },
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

  const parsed = createContentFieldSchema.safeParse(body);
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

  const { slug, modelApiName } = await params;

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
        orderBy: [{ order: "desc" }],
        take: 1,
        select: {
          order: true,
        },
      },
    },
  });

  if (!model) {
    return NextResponse.json(
      {
        success: false,
        message: "Model not found.",
      },
      { status: 404 },
    );
  }

  const baseApiName = toApiName(parsed.data.name);
  const nextOrder = (model.fields[0]?.order ?? -1) + 1;

  for (let attempt = 0; attempt < MAX_API_NAME_ATTEMPTS; attempt += 1) {
    const apiName = buildApiNameCandidate(baseApiName, attempt);

    try {
      const field = await prisma.contentField.create({
        data: {
          contentTypeId: model.id,
          name: parsed.data.name.trim(),
          apiName,
          type: parsed.data.type,
          isRequired: parsed.data.isRequired ?? false,
          isList: parsed.data.isList ?? false,
          order: nextOrder,
        },
        select: {
          id: true,
          name: true,
          apiName: true,
          type: true,
          isRequired: true,
          isList: true,
          order: true,
        },
      });

      revalidatePath("/dashboard");
      revalidatePath(`/dashboard/projects/${model.project.slug}`);
      revalidatePath(
        `/dashboard/projects/${model.project.slug}/models/${model.apiName}`,
      );
      revalidatePath(`/dashboard/spaces/${model.project.slug}`);
      revalidatePath(`/dashboard/spaces/${model.project.slug}/models`);
      revalidatePath(
        `/dashboard/spaces/${model.project.slug}/models/${model.apiName}`,
      );

      return NextResponse.json({ success: true, field }, { status: 201 });
    } catch (error) {
      const isUniqueConstraintError =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002";

      if (isUniqueConstraintError) {
        const target = Array.isArray(error.meta?.target) ? error.meta.target : [];
        const isApiNameConflict =
          target.includes("apiName") ||
          (target.includes("contentTypeId") && target.includes("apiName"));

        if (isApiNameConflict) {
          continue;
        }
      }

      return NextResponse.json(
        {
          success: false,
          message: "Unable to create field right now. Please try again.",
        },
        { status: 500 },
      );
    }
  }

  return NextResponse.json(
    {
      success: false,
      message: "Could not generate a unique API name for this field.",
    },
    { status: 409 },
  );
}
