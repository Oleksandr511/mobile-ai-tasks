import { InspectionData, EquipmentCategory, Condition } from "./models";

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

const VALID_CATEGORIES: EquipmentCategory[] = [
  "Mechanical",
  "Electrical",
  "Safety",
  "HVAC",
];
const VALID_CONDITIONS: Condition[] = [
  "Excellent",
  "Good",
  "Needs Attention",
  "Critical",
];

export function validateInspectionData(data: any): ValidationResult {
  const errors: string[] = [];

  // Check required fields (basic structure)
  if (!data) {
    return { isValid: false, errors: ["Inspection data is empty"] };
  }

  // Percent functional validation
  if (typeof data.percent_functional !== "number") {
    errors.push("Percent functional must be a number");
  } else if (data.percent_functional < 0 || data.percent_functional > 100) {
    errors.push("Percent functional must be between 0 and 100");
  }

  // Equipment category validation
  if (!data.equipment_category) {
    errors.push("Equipment category is required");
  } else if (!VALID_CATEGORIES.includes(data.equipment_category)) {
    errors.push(
      `Invalid equipment category: ${data.equipment_category}. Must be one of: ${VALID_CATEGORIES.join(", ")}`,
    );
  }

  // Condition validation
  if (!data.condition) {
    errors.push("Condition is required");
  } else if (!VALID_CONDITIONS.includes(data.condition)) {
    errors.push(
      `Invalid condition: ${data.condition}. Must be one of: ${VALID_CONDITIONS.join(", ")}`,
    );
  }

  // Summary validation
  if (!data.condition_summary || typeof data.condition_summary !== "string") {
    errors.push("Condition summary is required and must be a string");
  }

  // Array validations
  [
    "safety_concerns",
    "maintenance_actions",
    "replacement_parts_needed",
    "tags",
  ].forEach((field) => {
    if (data[field] && !Array.isArray(data[field])) {
      errors.push(`${field} must be an array of strings`);
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Sanitizes and provides defaults for inspection data object.
 */
export function sanitizeLog(data: any): InspectionData {
  return {
    serial_number: data.serial_number || null,
    equipment_category: VALID_CATEGORIES.includes(data.equipment_category)
      ? data.equipment_category
      : "Mechanical",
    condition: VALID_CONDITIONS.includes(data.condition)
      ? data.condition
      : "Good",
    inspection_type: data.inspection_type || "Routine",
    compliance_status: data.compliance_status || "Compliant",
    condition_summary: data.condition_summary || "No summary provided",
    safety_concerns: Array.isArray(data.safety_concerns)
      ? data.safety_concerns
      : [],
    maintenance_actions: Array.isArray(data.maintenance_actions)
      ? data.maintenance_actions
      : [],
    replacement_parts_needed: Array.isArray(data.replacement_parts_needed)
      ? data.replacement_parts_needed
      : [],
    percent_functional: Math.max(
      0,
      Math.min(
        100,
        typeof data.percent_functional === "number"
          ? data.percent_functional
          : Number.isNaN(Number(data.percent_functional))
            ? 100
            : Number(data.percent_functional),
      ),
    ),
    tags: Array.isArray(data.tags) ? data.tags : [],
    confidence: Number(data.confidence) || 0,
  };
}
