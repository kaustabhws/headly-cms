import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";

const API_KEY_PREFIX = "cms_sk_";

export function hashApiKey(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function generateApiKeyValue() {
  const token = crypto.randomBytes(24).toString("base64url");
  const value = `${API_KEY_PREFIX}${token}`;
  const hash = hashApiKey(value);

  return {
    value,
    hash,
    fingerprint: hash.slice(0, 12),
  };
}

export function extractApiKeyFromRequest(request: Request) {
  const authorization = request.headers.get("authorization");
  if (authorization) {
    const bearerPrefix = "bearer ";
    const normalized = authorization.trim();
    if (normalized.toLowerCase().startsWith(bearerPrefix)) {
      const token = normalized.slice(bearerPrefix.length).trim();
      if (token.length > 0) {
        return token;
      }
    }
  }

  const apiKeyHeader =
    request.headers.get("x-api-key") ?? request.headers.get("x-space-api-key");
  const apiKey = apiKeyHeader?.trim() ?? "";
  if (apiKey.length === 0) {
    return null;
  }

  return apiKey;
}

export async function verifySpaceApiKey(
  request: Request,
  spaceSlug: string,
) {
  const rawApiKey = extractApiKeyFromRequest(request);
  if (!rawApiKey) {
    return null;
  }

  const keyHash = hashApiKey(rawApiKey);
  const keyRecord = await prisma.projectApiKey.findUnique({
    where: {
      keyHash,
    },
    select: {
      id: true,
      projectId: true,
      project: {
        select: {
          slug: true,
          status: true,
        },
      },
    },
  });

  if (!keyRecord) {
    return null;
  }

  if (keyRecord.project.slug !== spaceSlug || keyRecord.project.status !== "ACTIVE") {
    return null;
  }

  await prisma.projectApiKey
    .update({
      where: {
        id: keyRecord.id,
      },
      data: {
        lastUsedAt: new Date(),
      },
    })
    .catch(() => undefined);

  return {
    projectId: keyRecord.projectId,
    keyId: keyRecord.id,
  };
}
