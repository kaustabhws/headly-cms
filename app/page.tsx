import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  Boxes,
  Database,
  Globe2,
  Layers3,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { ModeToggle } from "@/components/mode-toggle";

const stats = [
  { label: "Space environments", value: "Development + Production" },
  { label: "Schema flexibility", value: "Structured + composable fields" },
  { label: "Delivery", value: "Public API + web-ready content" },
];

const features: Array<{
  title: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    title: "Space-first architecture",
    description:
      "Each space has its own models, fields, entries, and API surface from day one.",
    icon: Layers3,
  },
  {
    title: "Composable content types",
    description:
      "Mix text, rich content, lists, and references to build structures that fit any frontend.",
    icon: Database,
  },
  {
    title: "Ship to any stack",
    description:
      "Consume content through clean endpoints and render it in portfolio sites, apps, or docs.",
    icon: Globe2,
  },
];

const workflow: Array<{
  title: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    title: "Create a space",
    description:
      "Spin up a dedicated CMS workspace for a new product, site, or client.",
    icon: Boxes,
  },
  {
    title: "Define the model",
    description:
      "Add fields and content types that match your frontend's exact data contract.",
    icon: Workflow,
  },
  {
    title: "Publish and consume",
    description:
      "Push entries live and fetch them from your site with predictable APIs.",
    icon: ShieldCheck,
  },
];

export default async function Home() {
  const { userId } = await auth();

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-20 bg-background"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-40 -top-48 -z-10 h-[36rem] w-[36rem] rounded-full bg-muted blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 top-24 -z-10 h-[28rem] w-[28rem] rounded-full bg-accent blur-3xl"
      />

      <div className="mx-auto flex w-full max-w-6xl flex-col px-6 pb-16 pt-6 md:pb-24 md:pt-10">
        <header className="mb-14 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border bg-background/80 px-3 py-1.5 text-sm backdrop-blur"
          >
            <Sparkles className="size-4" />
            <span className="font-medium">Headly</span>
          </Link>
          <div className="flex items-center gap-2">
            <ModeToggle />
            {userId ? (
              <Link href="/dashboard" className={buttonVariants({ size: "sm" })}>
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "hidden sm:inline-flex",
                  )}
                >
                  Sign in
                </Link>
                <Link href="/sign-up" className={buttonVariants({ size: "sm" })}>
                  Start building
                </Link>
              </>
            )}
          </div>
        </header>

        <section className="mb-14 grid items-end gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <Badge variant="secondary">Headless CMS, your way</Badge>
            <h1 className="max-w-2xl text-balance text-4xl leading-tight font-semibold tracking-tight md:text-6xl">
              Launch content platforms for every space, not just one website.
            </h1>
            <p className="max-w-2xl text-pretty text-lg text-muted-foreground md:text-xl">
              Create multiple spaces, define custom schemas, manage entries,
              and publish to public APIs your frontend can consume instantly.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              {userId ? (
                <Link
                  href="/dashboard"
                  className={cn(buttonVariants({ size: "lg" }), "gap-2")}
                >
                  Go to dashboard
                  <ArrowRight className="size-4" />
                </Link>
              ) : (
                <Link
                  href="/sign-up"
                  className={cn(buttonVariants({ size: "lg" }), "gap-2")}
                >
                  Create your first space
                  <ArrowRight className="size-4" />
                </Link>
              )}
            </div>
          </div>

          <Card className="backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-xl">Your CMS control center</CardTitle>
              <CardDescription>
                Build content systems once, reuse everywhere.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2"
                >
                  <span className="text-sm text-muted-foreground">
                    {stat.label}
                  </span>
                  <span className="text-sm font-medium">{stat.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>

        <Separator className="mb-14" />

        <section className="mb-14 space-y-6">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Built for serious multi-space workflows
            </h2>
            <p className="max-w-3xl text-muted-foreground">
              Whether you run one brand or many client properties, keep each
              space isolated while reusing the same publishing workflow.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title} className="h-full">
                <CardHeader>
                  <div className="mb-2 inline-flex size-9 items-center justify-center rounded-md border bg-muted">
                    <feature.icon className="size-4" />
                  </div>
                  <CardTitle>{feature.title}</CardTitle>
                  <CardDescription>{feature.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        <section className="mb-14 space-y-6">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Go live in three clean steps
            </h2>
            <p className="max-w-3xl text-muted-foreground">
              Keep your team focused on structure and publishing, while your
              frontend consumes stable data.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {workflow.map((item, index) => (
              <Card key={item.title}>
                <CardHeader>
                  <div className="mb-2 flex items-center gap-3">
                    <Badge variant="outline">{`0${index + 1}`}</Badge>
                    <item.icon className="size-4" />
                  </div>
                  <CardTitle>{item.title}</CardTitle>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        <Card className="backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-2xl">Ready to build your CMS?</CardTitle>
            <CardDescription>
              Create an account, launch your first space, and start modeling
              content immediately.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row">
            {userId ? (
              <Link href="/dashboard" className={buttonVariants({ size: "lg" })}>
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link href="/sign-up" className={buttonVariants({ size: "lg" })}>
                  Get started free
                </Link>
                <Link
                  href="/sign-in"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  Sign in
                </Link>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
