import { prisma } from "@/lib/prisma";

export async function getLocalUserByClerkId(clerkUserId: string) {
  return prisma.user.findUnique({
    where: { clerkUserId },
    select: {
      id: true,
      clerkUserId: true,
      email: true,
      displayName: true,
      username: true,
      onboardingCompletedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}
