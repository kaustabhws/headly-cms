import { Prisma } from "@prisma/client";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slug";
import { getLocalUserByClerkId } from "@/lib/users";
import { createProjectSchema } from "@/lib/validations/project";

const MAX_SLUG_LENGTH = 64;
const MAX_SLUG_ATTEMPTS = 50;

function buildSlugCandidate(baseSlug: string, index: number) {
  if (index === 0) {
    return baseSlug.slice(0, MAX_SLUG_LENGTH);
  }

  const suffix = `-${index + 1}`;
  return `${baseSlug.slice(0, MAX_SLUG_LENGTH - suffix.length)}${suffix}`;
}

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      {
        success: false,
        message: "You must be signed in to create a project.",
      },
      { status: 401 },
    );
  }

  const localUser = await getLocalUserByClerkId(userId);
  if (!localUser) {
    return NextResponse.json(
      {
        success: false,
        message: "Complete onboarding before creating projects.",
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

  const parsed = createProjectSchema.safeParse(body);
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

  const baseSlug = slugify(parsed.data.name);
  const description = parsed.data.description?.trim() || null;

  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
    const slug = buildSlugCandidate(baseSlug, attempt);

    try {
      const project = await prisma.project.create({
        data: {
          ownerId: localUser.id,
          name: parsed.data.name.trim(),
          slug,
          description,
          lastActivityAt: new Date(),
        },
        select: {
          id: true,
          name: true,
          slug: true,
        },
      });

      return NextResponse.json({ success: true, project }, { status: 201 });
    } catch (error) {
      const isUniqueConstraintError =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002";

      if (isUniqueConstraintError) {
        const target = Array.isArray(error.meta?.target) ? error.meta.target : [];
        const isSlugConflict =
          target.includes("slug") ||
          (target.includes("ownerId") && target.includes("slug"));

        if (isSlugConflict) {
          continue;
        }
      }

      return NextResponse.json(
        {
          success: false,
          message: "Unable to create project right now. Please try again.",
        },
        { status: 500 },
      );
    }
  }

  return NextResponse.json(
    {
      success: false,
      message:
        "Could not reserve a unique project URL. Please try a different name.",
    },
    { status: 409 },
  );
}
