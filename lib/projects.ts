import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const dashboardProjectSelect = Prisma.validator<Prisma.ProjectSelect>()({
  id: true,
  name: true,
  slug: true,
  description: true,
  hasProductionEnvironment: true,
  updatedAt: true,
  _count: {
    select: {
      contentTypes: true,
      entries: true,
    },
  },
});

const projectModelSelect = Prisma.validator<Prisma.ContentTypeSelect>()({
  id: true,
  name: true,
  apiName: true,
  description: true,
  isSingleton: true,
  updatedAt: true,
  _count: {
    select: {
      fields: true,
      entries: true,
    },
  },
});

const projectWorkspaceSelect = Prisma.validator<Prisma.ProjectSelect>()({
  id: true,
  name: true,
  slug: true,
  description: true,
  hasProductionEnvironment: true,
  createdAt: true,
  updatedAt: true,
  contentTypes: {
    orderBy: [{ updatedAt: "desc" }],
    select: projectModelSelect,
  },
});

const projectEntryRowSelect = Prisma.validator<Prisma.ContentEntrySelect>()({
  id: true,
  slug: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  contentType: {
    select: {
      id: true,
      name: true,
      apiName: true,
    },
  },
});

export type DashboardProject = Prisma.ProjectGetPayload<{
  select: typeof dashboardProjectSelect;
}>;

export type ProjectWorkspace = Prisma.ProjectGetPayload<{
  select: typeof projectWorkspaceSelect;
}>;

export type ProjectEntryRow = Prisma.ContentEntryGetPayload<{
  select: typeof projectEntryRowSelect;
}>;

export async function listProjectsForOwner(ownerId: string) {
  return prisma.project.findMany({
    where: {
      ownerId,
      status: "ACTIVE",
    },
    select: dashboardProjectSelect,
    orderBy: [{ updatedAt: "desc" }],
  });
}

export async function getProjectBySlugForOwner(
  ownerId: string,
  slug: string,
) {
  return prisma.project.findFirst({
    where: { ownerId, slug, status: "ACTIVE" },
    select: dashboardProjectSelect,
  });
}

export async function getProjectWorkspaceBySlugForOwner(
  ownerId: string,
  slug: string,
) {
  return prisma.project.findFirst({
    where: { ownerId, slug, status: "ACTIVE" },
    select: projectWorkspaceSelect,
  });
}

export async function listProjectEntriesForOwner(
  ownerId: string,
  slug: string,
  limit = 100,
) {
  return prisma.contentEntry.findMany({
    where: {
      project: {
        ownerId,
        slug,
        status: "ACTIVE",
      },
    },
    orderBy: [{ updatedAt: "desc" }],
    take: limit,
    select: projectEntryRowSelect,
  });
}
