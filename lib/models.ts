import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const modelFieldSelect = Prisma.validator<Prisma.ContentFieldSelect>()({
  id: true,
  name: true,
  apiName: true,
  type: true,
  isRequired: true,
  isList: true,
  order: true,
  updatedAt: true,
});

const modelEntrySelect = Prisma.validator<Prisma.ContentEntrySelect>()({
  id: true,
  slug: true,
  status: true,
  data: true,
  createdAt: true,
  updatedAt: true,
});

const modelWorkspaceSelect = Prisma.validator<Prisma.ContentTypeSelect>()({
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
  project: {
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      hasProductionEnvironment: true,
    },
  },
  fields: {
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    select: modelFieldSelect,
  },
  entries: {
    orderBy: [{ updatedAt: "desc" }],
    take: 50,
    select: modelEntrySelect,
  },
});

const spaceEntryModelSelect = Prisma.validator<Prisma.ContentTypeSelect>()({
  id: true,
  name: true,
  apiName: true,
  description: true,
  isSingleton: true,
  _count: {
    select: {
      entries: true,
    },
  },
  fields: {
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    select: modelFieldSelect,
  },
});

const entryEditorModelSelect = Prisma.validator<Prisma.ContentTypeSelect>()({
  id: true,
  name: true,
  apiName: true,
  description: true,
  isSingleton: true,
  project: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
  fields: {
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    select: modelFieldSelect,
  },
});

const entryEditorEntrySelect = Prisma.validator<Prisma.ContentEntrySelect>()({
  id: true,
  slug: true,
  status: true,
  data: true,
  createdAt: true,
  updatedAt: true,
  publishedAt: true,
  contentType: {
    select: {
      id: true,
      apiName: true,
      name: true,
    },
  },
});

export type ModelWorkspace = Prisma.ContentTypeGetPayload<{
  select: typeof modelWorkspaceSelect;
}>;

export type ModelWorkspaceField = Prisma.ContentFieldGetPayload<{
  select: typeof modelFieldSelect;
}>;

export type SpaceEntryModel = Prisma.ContentTypeGetPayload<{
  select: typeof spaceEntryModelSelect;
}>;

export type EntryEditorModel = Prisma.ContentTypeGetPayload<{
  select: typeof entryEditorModelSelect;
}>;

export type EntryEditorEntry = Prisma.ContentEntryGetPayload<{
  select: typeof entryEditorEntrySelect;
}>;

export async function getModelWorkspaceForOwner(
  ownerId: string,
  projectSlug: string,
  modelApiName: string,
) {
  return prisma.contentType.findFirst({
    where: {
      apiName: modelApiName,
      project: {
        ownerId,
        slug: projectSlug,
        status: "ACTIVE",
      },
    },
    select: modelWorkspaceSelect,
  });
}

export async function getModelIdentityForOwner(
  ownerId: string,
  projectSlug: string,
  modelApiName: string,
) {
  return prisma.contentType.findFirst({
    where: {
      apiName: modelApiName,
      project: {
        ownerId,
        slug: projectSlug,
        status: "ACTIVE",
      },
    },
    select: {
      id: true,
      name: true,
      apiName: true,
      isSingleton: true,
      project: {
        select: {
          id: true,
          slug: true,
        },
      },
      fields: {
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        select: modelFieldSelect,
      },
      _count: {
        select: {
          entries: true,
        },
      },
    },
  });
}

export async function listEntryModelsForSpace(ownerId: string, projectSlug: string) {
  return prisma.contentType.findMany({
    where: {
      project: {
        ownerId,
        slug: projectSlug,
        status: "ACTIVE",
      },
    },
    orderBy: [{ updatedAt: "desc" }],
    select: spaceEntryModelSelect,
  });
}

export async function getEntryEditorModelForOwner(
  ownerId: string,
  projectSlug: string,
  modelApiName: string,
) {
  return prisma.contentType.findFirst({
    where: {
      apiName: modelApiName,
      project: {
        ownerId,
        slug: projectSlug,
        status: "ACTIVE",
      },
    },
    select: entryEditorModelSelect,
  });
}

export async function getEntryByIdForOwner(
  ownerId: string,
  projectSlug: string,
  modelApiName: string,
  entryId: string,
) {
  return prisma.contentEntry.findFirst({
    where: {
      id: entryId,
      contentType: {
        apiName: modelApiName,
        project: {
          ownerId,
          slug: projectSlug,
          status: "ACTIVE",
        },
      },
    },
    select: entryEditorEntrySelect,
  });
}

export async function getEntryByIdInSpaceForOwner(
  ownerId: string,
  projectSlug: string,
  entryId: string,
) {
  return prisma.contentEntry.findFirst({
    where: {
      id: entryId,
      project: {
        ownerId,
        slug: projectSlug,
        status: "ACTIVE",
      },
    },
    select: entryEditorEntrySelect,
  });
}
