import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getLocalUserByClerkId } from "@/lib/users";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ slug: string; keyId: string }> },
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
      { success: false, message: "Complete onboarding before revoking API keys." },
      { status: 403 },
    );
  }

  const { slug, keyId } = await params;
  const deleted = await prisma.projectApiKey.deleteMany({
    where: {
      id: keyId,
      project: {
        ownerId: localUser.id,
        slug,
        status: "ACTIVE",
      },
    },
  });

  if (deleted.count === 0) {
    return NextResponse.json(
      { success: false, message: "API key not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({ success: true });
}
