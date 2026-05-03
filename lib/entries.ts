import { EntryStatus, FieldType } from "@prisma/client";

type FieldShape = {
  apiName: string;
  type: FieldType;
  isRequired: boolean;
  isList: boolean;
};

type ParsedEntryResult = {
  success: boolean;
  data?: Record<string, unknown>;
  fieldErrors?: Record<string, string>;
};

function isEmptyValue(value: unknown) {
  if (value === null || value === undefined) {
    return true;
  }

  if (typeof value === "string") {
    return value.trim().length === 0;
  }

  if (Array.isArray(value)) {
    return value.length === 0;
  }

  return false;
}

function parseJsonString(value: string) {
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

function parseScalarByType(type: FieldType, value: unknown) {
  if (typeof value === "string") {
    const trimmed = value.trim();
    value = trimmed;
  }

  switch (type) {
    case "TEXT":
    case "LONG_TEXT":
    case "RICH_TEXT":
    case "URL":
    case "EMAIL":
    case "MEDIA":
    case "RELATION": {
      if (typeof value !== "string" || value.length === 0) {
        return { valid: false as const };
      }
      return { valid: true as const, value };
    }

    case "NUMBER": {
      if (typeof value === "number" && Number.isFinite(value)) {
        return { valid: true as const, value };
      }

      if (typeof value === "string" && value.length > 0) {
        const parsed = Number(value);
        if (Number.isFinite(parsed)) {
          return { valid: true as const, value: parsed };
        }
      }

      return { valid: false as const };
    }

    case "BOOLEAN": {
      if (typeof value === "boolean") {
        return { valid: true as const, value };
      }

      if (typeof value === "string") {
        if (value === "true") {
          return { valid: true as const, value: true };
        }
        if (value === "false") {
          return { valid: true as const, value: false };
        }
      }

      return { valid: false as const };
    }

    case "DATE":
    case "DATETIME": {
      if (typeof value !== "string" || value.length === 0) {
        return { valid: false as const };
      }

      const parsed = new Date(value);
      if (Number.isNaN(parsed.getTime())) {
        return { valid: false as const };
      }

      return { valid: true as const, value: parsed.toISOString() };
    }

    case "JSON": {
      if (typeof value === "string") {
        const parsed = parseJsonString(value);
        if (parsed === undefined) {
          return { valid: false as const };
        }
        return { valid: true as const, value: parsed };
      }

      if (typeof value === "object" && value !== null) {
        return { valid: true as const, value };
      }

      return { valid: false as const };
    }

    default:
      return { valid: false as const };
  }
}

function parseListByType(type: FieldType, value: unknown) {
  let normalizedValues: unknown[] = [];

  if (Array.isArray(value)) {
    normalizedValues = value;
  } else if (typeof value === "string") {
    normalizedValues = value
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  } else {
    return { valid: false as const };
  }

  const parsed: unknown[] = [];
  for (const item of normalizedValues) {
    const result = parseScalarByType(type, item);
    if (!result.valid) {
      return { valid: false as const };
    }
    parsed.push(result.value);
  }

  return { valid: true as const, value: parsed };
}

function fieldTypeLabel(type: FieldType) {
  return type.toLowerCase().replace("_", " ");
}

export function parseEntryDataByFields(
  fields: FieldShape[],
  rawData: unknown,
): ParsedEntryResult {
  if (typeof rawData !== "object" || rawData === null || Array.isArray(rawData)) {
    return {
      success: false,
      fieldErrors: {
        data: "Entry data must be an object.",
      },
    };
  }

  const input = rawData as Record<string, unknown>;
  const parsedData: Record<string, unknown> = {};
  const fieldErrors: Record<string, string> = {};

  for (const field of fields) {
    const rawValue = input[field.apiName];
    const valueMissing = isEmptyValue(rawValue);

    if (valueMissing) {
      if (field.isRequired) {
        fieldErrors[field.apiName] = `${field.apiName} is required.`;
      }
      continue;
    }

    const result = field.isList
      ? parseListByType(field.type, rawValue)
      : parseScalarByType(field.type, rawValue);

    if (!result.valid) {
      fieldErrors[field.apiName] =
        field.isList
          ? `${field.apiName} must be a list of ${fieldTypeLabel(field.type)} values.`
          : `${field.apiName} must be a valid ${fieldTypeLabel(field.type)} value.`;
      continue;
    }

    parsedData[field.apiName] = result.value;
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { success: false, fieldErrors };
  }

  return { success: true, data: parsedData };
}

export function parseEntryStatus(value: unknown): EntryStatus {
  if (value === "PUBLISHED") {
    return "PUBLISHED";
  }
  if (value === "UNPUBLISHED") {
    return "UNPUBLISHED";
  }
  if (value === "ARCHIVED") {
    return "ARCHIVED";
  }
  return "DRAFT";
}
