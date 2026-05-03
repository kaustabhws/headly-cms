import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const projectAssetSelect = Prisma.validator<Prisma.ProjectAssetSelect>()({
  id: true,
  projectId: true,
  uploadedById: true,
  publicId: true,
  resourceType: true,
  format: true,
  bytes: true,
  width: true,
  height: true,
  originalFilename: true,
  url: true,
  secureUrl: true,
  createdAt: true,
  updatedAt: true,
});

export type ProjectAssetRow = Prisma.ProjectAssetGetPayload<{
  select: typeof projectAssetSelect;
}>;

export async function listAssetsForSpaceOwner(ownerId: string, slug: string) {
  return prisma.projectAsset.findMany({
    where: {
      project: {
        ownerId,
        slug,
        status: "ACTIVE",
      },
    },
    orderBy: [{ createdAt: "desc" }],
    select: projectAssetSelect,
  });
}

export async function getAssetByIdForSpaceOwner(
  ownerId: string,
  slug: string,
  assetId: string,
) {
  return prisma.projectAsset.findFirst({
    where: {
      id: assetId,
      project: {
        ownerId,
        slug,
        status: "ACTIVE",
      },
    },
    select: projectAssetSelect,
  });
}
