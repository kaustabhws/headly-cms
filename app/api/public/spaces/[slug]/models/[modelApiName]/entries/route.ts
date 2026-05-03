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

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-api-key, x-space-api-key",
};

type StatusFilter = EntryStatus | "ALL";

function parseLimit(input: string | null) {
  const parsed = Number.parseInt(input ?? "", 10);
  if (Number.isNaN(parsed) || parsed <= 0) {
    return DEFAULT_LIMIT;
  }
  return Math.min(parsed, MAX_LIMIT);
}

function parseOffset(input: string | null) {
  const parsed = Number.parseInt(input ?? "", 10);
  if (Number.isNaN(parsed) || parsed < 0) {
    return 0;
  }
  return parsed;
}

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
  }: { params: Promise<{ slug: string; modelApiName: string }> },
) {
  const { slug, modelApiName } = await params;
  const apiKey = extractApiKeyFromRequest(request);
  const apiKeyFingerprint = apiKey ? hashApiKey(apiKey).slice(0, 12) : "missing";
  const clientIp = getClientIpAddress(request.headers);
  const rateLimitResult = checkRateLimit({
    key: `public-entries:${slug}:${modelApiName}:ip:${clientIp}:key:${apiKeyFingerprint}`,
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
      fields: {
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          name: true,
          apiName: true,
          type: true,
          isRequired: true,
          isList: true,
          order: true,
        },
      },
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
  const limit = parseLimit(searchParams.get("limit"));
  const offset = parseOffset(searchParams.get("offset"));
  const status = parseStatus(searchParams.get("status"));
  const slugFilter = searchParams.get("slug")?.trim() ?? "";

  const where: Prisma.ContentEntryWhereInput = {
    projectId: authContext.projectId,
    contentTypeId: model.id,
  };

  if (status !== "ALL") {
    where.status = status;
  }

  if (slugFilter.length > 0) {
    where.slug = slugFilter;
  }

  const [entries, total] = await Promise.all([
    prisma.contentEntry.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      skip: offset,
      take: limit,
      select: {
        id: true,
        slug: true,
        status: true,
        data: true,
        publishedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.contentEntry.count({ where }),
  ]);

  const nextOffset = offset + entries.length < total ? offset + entries.length : null;

  return NextResponse.json(
    {
      success: true,
      model: {
        id: model.id,
        name: model.name,
        apiName: model.apiName,
        description: model.description,
        isSingleton: model.isSingleton,
        fields: model.fields,
      },
      entries,
      pagination: {
        total,
        limit,
        offset,
        nextOffset,
        hasMore: nextOffset !== null,
      },
      filters: {
        status,
        slug: slugFilter.length > 0 ? slugFilter : null,
      },
    },
    {
      headers: CORS_HEADERS,
    },
  );
}
