import { validateInspectionData, sanitizeLog } from "../domain/validation";
import { InspectionData } from "../domain/models";

describe("InspectionData Validation & Sanitization", () => {
  test("should validate a correct inspection", () => {
    const validInspection: any = {
      serial_number: "EQ-12345",
      equipment_category: "Electrical",
      condition: "Good",
      inspection_type: "Routine",
      compliance_status: "Compliant",
      condition_summary: "Equipment operating normally",
      safety_concerns: [],
      maintenance_actions: ["Clean filters"],
      replacement_parts_needed: [],
      percent_functional: 95,
      tags: ["motor", "pump"],
      confidence: 0.9,
    };

    const result = validateInspectionData(validInspection);
    expect(result.isValid).toBe(true);
  });

  test("should reject invalid percent_functional", () => {
    const invalidInspection: any = {
      equipment_category: "Safety",
      condition: "Critical",
      condition_summary: "Equipment failure",
      percent_functional: 150,
    };

    const result = validateInspectionData(invalidInspection);
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain(
      "Percent functional must be between 0 and 100",
    );
  });

  test("should sanitize and provide defaults", () => {
    const partialInspection: any = {
      equipment_category: "InvalidCategory",
      percent_functional: "75", // string instead of number
      condition_summary: "Working condition",
    };

    const sanitized = sanitizeLog(partialInspection);

    expect(sanitized.equipment_category).toBe("Mechanical");
    expect(sanitized.percent_functional).toBe(75);
    expect(sanitized.condition).toBe("Good");
    expect(sanitized.safety_concerns).toEqual([]);
    expect(sanitized.compliance_status).toBe("Compliant");
  });

  test("should handle missing summary during validation", () => {
    const invalidInspection: any = {
      equipment_category: "Safety",
      condition: "Critical",
      percent_functional: 50,
    };
    const result = validateInspectionData(invalidInspection);
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain(
      "Condition summary is required and must be a string",
    );
  });

  test("should cap percent_functional during sanitization", () => {
    const inspection1 = sanitizeLog({ percent_functional: 150 });
    const inspection2 = sanitizeLog({ percent_functional: -20 });

    expect(inspection1.percent_functional).toBe(100);
    expect(inspection2.percent_functional).toBe(0);
  });

  test("should handle critical safety conditions", () => {
    const criticalInspection: any = {
      equipment_category: "Safety",
      condition: "Critical",
      condition_summary: "Immediate safety hazard detected",
      safety_concerns: ["exposed wiring", "structural damage"],
      compliance_status: "Non-Compliant",
      percent_functional: 0, // Critical equipment is non-functional
    };

    const result = validateInspectionData(criticalInspection);
    expect(result.isValid).toBe(true);

    const sanitized = sanitizeLog(criticalInspection);
    expect(sanitized.condition).toBe("Critical");
    expect(sanitized.safety_concerns).toContain("exposed wiring");
    expect(sanitized.compliance_status).toBe("Non-Compliant");
    expect(sanitized.percent_functional).toBe(0);
  });
});
