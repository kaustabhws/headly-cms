import { Asterisk, ListOrdered } from "lucide-react";
import { CreateFieldDialog } from "@/components/model-workspace/create-field-dialog";
import { EditFieldDialog } from "@/components/model-workspace/edit-field-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ModelWorkspace } from "@/lib/models";

const typeLabelMap: Record<string, string> = {
  TEXT: "Text",
  LONG_TEXT: "Long text",
  RICH_TEXT: "Rich text",
  NUMBER: "Number",
  BOOLEAN: "Boolean",
  DATE: "Date",
  DATETIME: "Date & time",
  URL: "URL",
  EMAIL: "Email",
  JSON: "JSON",
  RELATION: "Relation",
  MEDIA: "File",
};

type FieldsSectionProps = {
  model: ModelWorkspace;
};

export function FieldsSection({ model }: FieldsSectionProps) {
  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight md:text-2xl">Fields</h2>
        <p className="text-sm text-muted-foreground md:text-base">
          Define what data each entry in this model should contain.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <CreateFieldDialog
          spaceSlug={model.project.slug}
          modelApiName={model.apiName}
        />

        {model.fields.map((field) => (
          <Card key={field.id} className="h-full border-border/80 bg-card/90 py-0">
            <CardHeader className="px-4 pt-4">
              <CardTitle className="text-base">{field.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-4 pb-4">
              <p className="truncate font-mono text-xs text-muted-foreground">
                {field.apiName}
              </p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">
                  {typeLabelMap[field.type] ?? field.type}
                </Badge>
                {field.isRequired ? (
                  <Badge variant="secondary">
                    <Asterisk className="size-3" />
                    Required
                  </Badge>
                ) : null}
                {field.isList ? (
                  <Badge variant="outline">
                    <ListOrdered className="size-3" />
                    List
                  </Badge>
                ) : null}
              </div>
              <div className="pt-1">
                <EditFieldDialog
                  spaceSlug={model.project.slug}
                  modelApiName={model.apiName}
                  field={field}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {model.fields.length === 0 ? (
        <Card className="border-dashed bg-card/60">
          <CardHeader>
            <CardTitle className="text-base">No fields yet</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Add fields like text, number, image URL, and more to shape entry data.
          </CardContent>
        </Card>
      ) : null}
    </section>
  );
}
