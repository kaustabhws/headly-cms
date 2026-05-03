import { Prisma } from "@prisma/client";
import { auth, currentUser } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { onboardingSchema } from "@/lib/validations/onboarding";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      {
        success: false,
        message: "You must be signed in to continue.",
      },
      { status: 401 },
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

  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors;
    return NextResponse.json(
      {
        success: false,
        fieldErrors: {
          displayName: errors.displayName?.[0],
          username: errors.username?.[0],
        },
      },
      { status: 400 },
    );
  }

  const clerkProfile = await currentUser();
  const primaryEmail =
    clerkProfile?.emailAddresses.find(
      (address) => address.id === clerkProfile.primaryEmailAddressId,
    )?.emailAddress ?? clerkProfile?.emailAddresses[0]?.emailAddress ?? null;

  try {
    await prisma.user.upsert({
      where: { clerkUserId: userId },
      update: {
        displayName: parsed.data.displayName,
        username: parsed.data.username,
        email: primaryEmail,
        onboardingCompletedAt: new Date(),
      },
      create: {
        clerkUserId: userId,
        displayName: parsed.data.displayName,
        username: parsed.data.username,
        email: primaryEmail,
        onboardingCompletedAt: new Date(),
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const target =
        Array.isArray(error.meta?.target) ? error.meta.target : [];

      if (target.includes("username")) {
        return NextResponse.json(
          {
            success: false,
            fieldErrors: {
              username: "This username is already taken.",
            },
          },
          { status: 409 },
        );
      }

      return NextResponse.json(
        {
          success: false,
          message: "A user record already exists with conflicting details.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong. Please try again.",
      },
      { status: 500 },
    );
  }

  revalidatePath("/dashboard");

  return NextResponse.json({ success: true });
}
