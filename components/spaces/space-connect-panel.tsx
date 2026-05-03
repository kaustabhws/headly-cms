"use client";

import { useMemo, useState, useTransition } from "react";
import { Copy, TerminalSquare } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

type ConnectModel = {
  id: string;
  name: string;
  apiName: string;
  description: string | null;
  isSingleton: boolean;
};

type ApiKeyRow = {
  id: string;
  name: string;
  fingerprint: string;
  createdAt: string;
  updatedAt: string;
  lastUsedAt: string | null;
};

type SpaceConnectPanelProps = {
  spaceSlug: string;
  baseUrl: string;
  models: ConnectModel[];
  initialKeys: ApiKeyRow[];
};

type CreateKeyResponse = {
  success: boolean;
  message?: string;
  fieldErrors?: {
    name?: string;
  };
  key?: ApiKeyRow;
  apiKey?: string;
};

type DeleteKeyResponse = {
  success: boolean;
  message?: string;
};

type QueryParameterDoc = {
  name: string;
  appliesTo: string;
  defaultValue: string;
  example: string;
  meaning: string;
};

type CodeSnippetProps = {
  label: string;
  code: string;
  onCopy: (value: string) => void;
};

const QUERY_PARAMETER_DOCS: QueryParameterDoc[] = [
  {
    name: "status",
    appliesTo: "List + single entry",
    defaultValue: "PUBLISHED",
    example: "status=ALL",
    meaning:
      "Filters by workflow status. Accepts PUBLISHED, DRAFT, UNPUBLISHED, ARCHIVED, or ALL. Invalid values fall back to PUBLISHED.",
  },
  {
    name: "limit",
    appliesTo: "List endpoint only",
    defaultValue: "25",
    example: "limit=50",
    meaning:
      "How many entries to return per request. Must be positive; values above 100 are capped to 100.",
  },
  {
    name: "offset",
    appliesTo: "List endpoint only",
    defaultValue: "0",
    example: "offset=50",
    meaning:
      "Pagination start index (zero-based). Negative or invalid values are treated as 0.",
  },
  {
    name: "slug",
    appliesTo: "List endpoint only",
    defaultValue: "none",
    example: "slug=home-page",
    meaning: "Returns only the entry whose slug exactly matches this value.",
  },
];

function CodeSnippet({ label, code, onCopy }: CodeSnippetProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-zinc-950 text-zinc-50 shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-zinc-900/80 px-3 py-2">
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-400">
          <TerminalSquare className="size-3.5" />
          <span>{label}</span>
        </div>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 rounded-md px-2 text-xs text-zinc-300 hover:bg-white/10 hover:text-zinc-50"
          onClick={() => onCopy(code)}
        >
          <Copy className="mr-1 size-3.5" />
          Copy
        </Button>
      </div>
      <pre className="overflow-x-auto px-4 py-3 text-xs leading-relaxed sm:text-[13px]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function formatDate(dateString: string | null) {
  if (!dateString) {
    return "Never";
  }

  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) {
    return dateString;
  }

  return parsed.toLocaleString();
}

export function SpaceConnectPanel({
  spaceSlug,
  baseUrl,
  models,
  initialKeys,
}: SpaceConnectPanelProps) {
  const [keys, setKeys] = useState<ApiKeyRow[]>(initialKeys);
  const [newKeyName, setNewKeyName] = useState("");
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isRevokingId, setIsRevokingId] = useState<string | null>(null);
  const [keyPendingRevoke, setKeyPendingRevoke] = useState<ApiKeyRow | null>(null);

  const exampleModel = models[0] ?? null;
  const defaultListEndpoint = `${baseUrl}/api/public/spaces/${spaceSlug}/models/{modelApiName}/entries?status=PUBLISHED&limit=25&offset=0`;

  const listEndpointByModel = useMemo(
    () =>
      models.map((model) => ({
        model,
        listUrl: `${baseUrl}/api/public/spaces/${spaceSlug}/models/${model.apiName}/entries?status=PUBLISHED&limit=25&offset=0`,
        singleUrl: `${baseUrl}/api/public/spaces/${spaceSlug}/models/${model.apiName}/entries/{entryIdOrSlug}?status=PUBLISHED`,
      })),
    [baseUrl, models, spaceSlug],
  );

  const exampleFetchSnippet = exampleModel
    ? `const response = await fetch('${baseUrl}/api/public/spaces/${spaceSlug}/models/${exampleModel.apiName}/entries?status=PUBLISHED&limit=25', {
  headers: {
    'x-api-key': process.env.CMS_API_KEY!,
  },
});

if (!response.ok) {
  throw new Error('Request failed');
}

const data = await response.json();
console.log(data.entries);`
    : `const response = await fetch('${defaultListEndpoint}', {
  headers: {
    'x-api-key': process.env.CMS_API_KEY!,
  },
});`;

  const exampleCurlSnippet = exampleModel
    ? `curl -X GET '${baseUrl}/api/public/spaces/${spaceSlug}/models/${exampleModel.apiName}/entries?status=PUBLISHED&limit=25' \\
  -H 'x-api-key: YOUR_API_KEY'`
    : `curl -X GET '${defaultListEndpoint}' \\
  -H 'x-api-key: YOUR_API_KEY'`;

  const createKey = () => {
    setFormError(null);
    setNameError(null);
    setRevealedKey(null);

    startTransition(async () => {
      let result: CreateKeyResponse;
      try {
        const response = await fetch(`/api/spaces/${spaceSlug}/keys`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: newKeyName,
          }),
        });

        result = (await response.json()) as CreateKeyResponse;
      } catch {
        const message = "Unable to create API key right now. Please try again.";
        setFormError(message);
        toast.error(message);
        return;
      }

      if (!result.success || !result.key || !result.apiKey) {
        setNameError(result.fieldErrors?.name ?? null);
        const message = result.message ?? "Unable to create API key right now.";
        setFormError(message);
        toast.error(message);
        return;
      }

      setKeys((prev) => [result.key as ApiKeyRow, ...prev]);
      setNewKeyName("");
      setRevealedKey(result.apiKey);
      toast.success("API key created.");
    });
  };

  const revokeKey = (keyId: string) => {
    setFormError(null);
    setIsRevokingId(keyId);

    startTransition(async () => {
      let result: DeleteKeyResponse;
      try {
        const response = await fetch(`/api/spaces/${spaceSlug}/keys/${keyId}`, {
          method: "DELETE",
        });

        result = (await response.json()) as DeleteKeyResponse;
      } catch {
        const message = "Unable to revoke API key right now. Please try again.";
        setFormError(message);
        toast.error(message);
        setIsRevokingId(null);
        return;
      }

      if (!result.success) {
        const message = result.message ?? "Unable to revoke API key.";
        setFormError(message);
        toast.error(message);
        setIsRevokingId(null);
        return;
      }

      setKeys((prev) => prev.filter((key) => key.id !== keyId));
      setIsRevokingId(null);
      setKeyPendingRevoke((current) => (current?.id === keyId ? null : current));
      toast.success("API key revoked.");
    });
  };

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Copied to clipboard.");
    } catch {
      const message = "Copy failed. You can still copy it manually.";
      setFormError(message);
      toast.error(message);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle>Connection Steps</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>1. Create an API key below (you will only see full key once).</p>
          <p>
            2. Use it in your app request headers as <code>x-api-key</code> or
            <code>Authorization: Bearer &lt;key&gt;</code>.
          </p>
          <p>3. Call the model endpoints listed below.</p>
          <p>
            4. By default, API returns only <code>PUBLISHED</code> entries. Use
            <code>status=ALL</code> if needed.
          </p>
        </CardContent>
      </Card>

      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle>API Keys</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 sm:max-w-lg">
            <Label htmlFor="api-key-name">Key name</Label>
            <div className="flex gap-2">
              <Input
                id="api-key-name"
                placeholder="My portfolio frontend"
                value={newKeyName}
                onChange={(event) => setNewKeyName(event.target.value)}
                aria-invalid={!!nameError}
              />
              <Button
                type="button"
                disabled={isPending}
                onClick={createKey}
                className="shrink-0"
              >
                {isPending ? "Creating..." : "Create key"}
              </Button>
            </div>
            {nameError ? <p className="text-sm text-destructive">{nameError}</p> : null}
          </div>

          {revealedKey ? (
            <div className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">
              <p className="text-sm font-medium">Copy this key now (shown only once):</p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded bg-background/70 px-2 py-1 text-xs">
                  {revealedKey}
                </code>
                <Button size="sm" variant="outline" onClick={() => copyText(revealedKey)}>
                  Copy
                </Button>
              </div>
            </div>
          ) : null}

          {formError ? <p className="text-sm text-destructive">{formError}</p> : null}

          <Separator />

          {keys.length === 0 ? (
            <p className="text-sm text-muted-foreground">No API keys created yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Name</th>
                    <th className="py-2 pr-4 font-medium">Fingerprint</th>
                    <th className="py-2 pr-4 font-medium">Last used</th>
                    <th className="py-2 pr-4 font-medium">Created</th>
                    <th className="py-2 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {keys.map((key) => (
                    <tr key={key.id} className="border-t border-border/60">
                      <td className="py-2 pr-4">{key.name}</td>
                      <td className="py-2 pr-4 font-mono text-xs">{key.fingerprint}</td>
                      <td className="py-2 pr-4 text-muted-foreground">
                        {formatDate(key.lastUsedAt)}
                      </td>
                      <td className="py-2 pr-4 text-muted-foreground">
                        {formatDate(key.createdAt)}
                      </td>
                      <td className="py-2 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          className={cn("text-destructive", isRevokingId === key.id && "opacity-60")}
                          disabled={isPending}
                          onClick={() => setKeyPendingRevoke(key)}
                        >
                          Revoke
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle>REST Endpoints</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">List entries by model</p>
            <CodeSnippet label="GET /entries" code={defaultListEndpoint} onCopy={copyText} />
          </div>

          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Auth header</p>
            <CodeSnippet
              label="Request Header"
              code={`x-api-key: YOUR_API_KEY`}
              onCopy={copyText}
            />
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <p className="text-sm font-medium">Query parameters</p>
              <p className="text-xs text-muted-foreground">
                Every supported query parameter with example values and behavior.
              </p>
            </div>
            <div className="overflow-x-auto rounded-xl border border-border/70">
              <table className="min-w-[880px] w-full border-collapse text-sm">
                <thead className="bg-muted/40 text-left text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Parameter</th>
                    <th className="px-3 py-2 font-semibold">Applies to</th>
                    <th className="px-3 py-2 font-semibold">Default</th>
                    <th className="px-3 py-2 font-semibold">Example</th>
                    <th className="px-3 py-2 font-semibold">Meaning</th>
                  </tr>
                </thead>
                <tbody>
                  {QUERY_PARAMETER_DOCS.map((parameter) => (
                    <tr
                      key={parameter.name}
                      className="border-t border-border/60 align-top"
                    >
                      <td className="px-3 py-3 font-mono text-xs font-medium">
                        {parameter.name}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {parameter.appliesTo}
                      </td>
                      <td className="px-3 py-3">
                        <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                          {parameter.defaultValue}
                        </code>
                      </td>
                      <td className="px-3 py-3">
                        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                          {parameter.example}
                        </code>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {parameter.meaning}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Available model endpoints in this space
            </p>
            <div className="space-y-4">
              {listEndpointByModel.map(({ model, listUrl, singleUrl }) => (
                <div key={model.id} className="rounded-xl border border-border/70 p-3">
                  <p className="font-medium">
                    {model.name} <span className="text-muted-foreground">({model.apiName})</span>
                  </p>
                  {model.description ? (
                    <p className="mb-2 text-xs text-muted-foreground">{model.description}</p>
                  ) : null}
                  <div className="mt-3 space-y-3">
                    <CodeSnippet label="GET list entries" code={listUrl} onCopy={copyText} />
                    <CodeSnippet
                      label="GET single entry"
                      code={singleUrl}
                      onCopy={copyText}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">JavaScript fetch example</p>
            <CodeSnippet
              label="JavaScript / fetch"
              code={exampleFetchSnippet}
              onCopy={copyText}
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">cURL example</p>
            <CodeSnippet label="cURL" code={exampleCurlSnippet} onCopy={copyText} />
          </div>
        </CardContent>
      </Card>

      <AlertDialog
        open={!!keyPendingRevoke}
        onOpenChange={(open) => {
          if (!open) {
            setKeyPendingRevoke(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke API key?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone for{" "}
              <span className="font-medium">{keyPendingRevoke?.name}</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending || !keyPendingRevoke}
              onClick={(event) => {
                event.preventDefault();
                if (!keyPendingRevoke) {
                  return;
                }
                revokeKey(keyPendingRevoke.id);
              }}
            >
              Revoke
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
