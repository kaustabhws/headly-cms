import { EntryStatus, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  extractApiKeyFromRequest,
  hashApiKey,
  verifySpaceApiKey,
} from "@/lib/api-keys";
import { prisma } from "@/lib/prisma";
import {
  checkRateLimit,
  createRateLimitHeaders,
  getClientIpAddress,
} from "@/lib/rate-limit";

type StatusFilter = EntryStatus | "ALL";
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-api-key, x-space-api-key",
};

function parseStatus(input: string | null): StatusFilter {
  const normalized = input?.trim().toUpperCase();
  if (normalized === "DRAFT") {
    return "DRAFT";
  }
  if (normalized === "UNPUBLISHED") {
    return "UNPUBLISHED";
  }
  if (normalized === "ARCHIVED") {
    return "ARCHIVED";
  }
  if (normalized === "ALL") {
    return "ALL";
  }
  return "PUBLISHED";
}

export const runtime = "nodejs";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function GET(
  request: Request,
  {
    params,
  }: { params: Promise<{ slug: string; modelApiName: string; entryRef: string }> },
) {
  const { slug, modelApiName, entryRef } = await params;
  const apiKey = extractApiKeyFromRequest(request);
  const apiKeyFingerprint = apiKey ? hashApiKey(apiKey).slice(0, 12) : "missing";
  const clientIp = getClientIpAddress(request.headers);
  const rateLimitResult = checkRateLimit({
    key: `public-entry:${slug}:${modelApiName}:ip:${clientIp}:key:${apiKeyFingerprint}`,
    limit: 90,
    windowMs: 60_000,
  });

  if (!rateLimitResult.allowed) {
    return NextResponse.json(
      {
        success: false,
        message: "Too many requests. Please retry shortly.",
      },
      {
        status: 429,
        headers: {
          ...CORS_HEADERS,
          ...createRateLimitHeaders(rateLimitResult),
        },
      },
    );
  }

  const authContext = await verifySpaceApiKey(request, slug);
  if (!authContext) {
    return NextResponse.json(
      {
        success: false,
        message: "Unauthorized. Pass a valid API key in Authorization Bearer or x-api-key.",
      },
      {
        status: 401,
        headers: CORS_HEADERS,
      },
    );
  }

  const model = await prisma.contentType.findFirst({
    where: {
      projectId: authContext.projectId,
      apiName: modelApiName,
    },
    select: {
      id: true,
      name: true,
      apiName: true,
      description: true,
      isSingleton: true,
    },
  });

  if (!model) {
    return NextResponse.json(
      { success: false, message: "Model not found." },
      {
        status: 404,
        headers: CORS_HEADERS,
      },
    );
  }

  const { searchParams } = new URL(request.url);
  const status = parseStatus(searchParams.get("status"));

  const byIdWhere: Prisma.ContentEntryWhereInput = {
    id: entryRef,
    projectId: authContext.projectId,
    contentTypeId: model.id,
  };
  const bySlugWhere: Prisma.ContentEntryWhereInput = {
    slug: entryRef,
    projectId: authContext.projectId,
    contentTypeId: model.id,
  };

  if (status !== "ALL") {
    byIdWhere.status = status;
    bySlugWhere.status = status;
  }

  const entryById = await prisma.contentEntry.findFirst({
    where: byIdWhere,
    select: {
      id: true,
      slug: true,
      status: true,
      data: true,
      publishedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const entry =
    entryById ??
    (await prisma.contentEntry.findFirst({
      where: bySlugWhere,
      select: {
        id: true,
        slug: true,
        status: true,
        data: true,
        publishedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    }));

  if (!entry) {
    return NextResponse.json(
      { success: false, message: "Entry not found." },
      {
        status: 404,
        headers: CORS_HEADERS,
      },
    );
  }

  return NextResponse.json(
    {
      success: true,
      model: {
        id: model.id,
        name: model.name,
        apiName: model.apiName,
        description: model.description,
        isSingleton: model.isSingleton,
      },
      entry,
    },
    {
      headers: CORS_HEADERS,
    },
  );
}
