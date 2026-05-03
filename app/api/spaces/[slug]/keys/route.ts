import { Prisma } from "@prisma/client";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { generateApiKeyValue } from "@/lib/api-keys";
import { prisma } from "@/lib/prisma";
import { getLocalUserByClerkId } from "@/lib/users";
import { createApiKeySchema } from "@/lib/validations/api-key";

const MAX_KEY_GENERATION_ATTEMPTS = 10;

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
      { success: false, message: "Complete onboarding before managing API keys." },
      { status: 403 },
    );
  }

  const { slug } = await params;
  const space = await prisma.project.findFirst({
    where: {
      ownerId: localUser.id,
      slug,
      status: "ACTIVE",
    },
    select: {
      id: true,
      apiKeys: {
        orderBy: [{ createdAt: "desc" }],
        select: {
          id: true,
          name: true,
          keyHash: true,
          createdAt: true,
          updatedAt: true,
          lastUsedAt: true,
        },
      },
    },
  });

  if (!space) {
    return NextResponse.json(
      { success: false, message: "Space not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    success: true,
    keys: space.apiKeys.map((key) => ({
      id: key.id,
      name: key.name,
      fingerprint: key.keyHash.slice(0, 12),
      createdAt: key.createdAt,
      updatedAt: key.updatedAt,
      lastUsedAt: key.lastUsedAt,
    })),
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
      { success: false, message: "Complete onboarding before creating API keys." },
      { status: 403 },
    );
  }

  const { slug } = await params;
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request payload." },
      { status: 400 },
    );
  }

  const parsed = createApiKeySchema.safeParse(body);
  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors;
    return NextResponse.json(
      {
        success: false,
        fieldErrors: {
          name: errors.name?.[0],
        },
      },
      { status: 400 },
    );
  }

  for (let attempt = 0; attempt < MAX_KEY_GENERATION_ATTEMPTS; attempt += 1) {
    const generated = generateApiKeyValue();

    try {
      const key = await prisma.projectApiKey.create({
        data: {
          projectId: space.id,
          name: parsed.data.name,
          keyHash: generated.hash,
        },
        select: {
          id: true,
          name: true,
          keyHash: true,
          createdAt: true,
          updatedAt: true,
          lastUsedAt: true,
        },
      });

      return NextResponse.json(
        {
          success: true,
          key: {
            id: key.id,
            name: key.name,
            fingerprint: key.keyHash.slice(0, 12),
            createdAt: key.createdAt,
            updatedAt: key.updatedAt,
            lastUsedAt: key.lastUsedAt,
          },
          apiKey: generated.value,
        },
        { status: 201 },
      );
    } catch (error) {
      const isUniqueConstraintError =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002";

      if (isUniqueConstraintError) {
        const target = Array.isArray(error.meta?.target) ? error.meta.target : [];
        if (target.includes("keyHash")) {
          continue;
        }
      }

      return NextResponse.json(
        { success: false, message: "Unable to create API key right now." },
        { status: 500 },
      );
    }
  }

  return NextResponse.json(
    {
      success: false,
      message: "Unable to generate a unique API key. Please try again.",
    },
    { status: 500 },
  );
}
