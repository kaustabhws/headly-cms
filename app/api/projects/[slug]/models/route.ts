import { Prisma } from "@prisma/client";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slug";
import { getLocalUserByClerkId } from "@/lib/users";
import { createContentTypeSchema } from "@/lib/validations/content-type";

const MAX_API_NAME_LENGTH = 64;
const MAX_API_NAME_ATTEMPTS = 50;

function buildApiNameCandidate(base: string, index: number) {
  if (index === 0) {
    return base.slice(0, MAX_API_NAME_LENGTH);
  }

  const suffix = `_${index + 1}`;
  return `${base.slice(0, MAX_API_NAME_LENGTH - suffix.length)}${suffix}`;
}

function toApiName(name: string) {
  return slugify(name).replace(/-/g, "_");
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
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
        message: "Complete onboarding before creating models.",
      },
      { status: 403 },
    );
  }

  const { slug } = await params;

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

  const parsed = createContentTypeSchema.safeParse(body);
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
      {
        success: false,
        message: "Project not found.",
      },
      { status: 404 },
    );
  }

  const baseApiName = toApiName(parsed.data.name);
  const description = parsed.data.description?.trim() || null;

  for (let attempt = 0; attempt < MAX_API_NAME_ATTEMPTS; attempt += 1) {
    const apiName = buildApiNameCandidate(baseApiName, attempt);

    try {
      const model = await prisma.contentType.create({
        data: {
          projectId: project.id,
          name: parsed.data.name.trim(),
          apiName,
          description,
          isSingleton: parsed.data.isSingleton ?? false,
        },
        select: {
          id: true,
          name: true,
          apiName: true,
          isSingleton: true,
        },
      });

      revalidatePath("/dashboard");
      revalidatePath(`/dashboard/projects/${project.slug}`);
      revalidatePath(`/dashboard/spaces/${project.slug}`);
      revalidatePath(`/dashboard/spaces/${project.slug}/models`);

      return NextResponse.json({ success: true, model }, { status: 201 });
    } catch (error) {
      const isUniqueConstraintError =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002";

      if (isUniqueConstraintError) {
        const target = Array.isArray(error.meta?.target) ? error.meta.target : [];
        const isApiNameConflict =
          target.includes("apiName") ||
          (target.includes("projectId") && target.includes("apiName"));

        if (isApiNameConflict) {
          continue;
        }
      }

      return NextResponse.json(
        {
          success: false,
          message: "Unable to create model right now. Please try again.",
        },
        { status: 500 },
      );
    }
  }

  return NextResponse.json(
    {
      success: false,
      message: "Could not generate a unique API name for this model.",
    },
    { status: 409 },
  );
}
