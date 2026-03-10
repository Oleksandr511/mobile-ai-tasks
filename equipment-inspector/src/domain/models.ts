export type EquipmentCategory = "Mechanical" | "Electrical" | "Safety" | "HVAC";
export type Condition = "Excellent" | "Good" | "Needs Attention" | "Critical";

export interface InspectionData {
  serial_number?: string;
  equipment_category: EquipmentCategory;
  condition: Condition;
  inspection_type: string; // "Routine", "Maintenance", "Safety", "Compliance"
  compliance_status: string; // "Compliant", "Non-Compliant", "Pending Review"
  condition_summary: string;
  safety_concerns: string[];
  maintenance_actions: string[];
  replacement_parts_needed: string[];
  percent_functional: number;
  tags: string[];
  confidence: number;
}

export interface InspectionReport {
  id: string;
  photoUri: string;
  audioUri?: string;
  transcript?: string;
  qrCodeData?: string; // scanned QR/barcode data
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  timestamp: string; // ISO
  inspectionData: InspectionData;
  syncStatus: "Pending" | "Uploaded" | "Failed";
  error?: string;
}

export interface DestinationConnector {
  id: string;
  name: string;
  upload: (
    media: { photoUri: string; audioUri?: string },
    metadata: JobsiteEntry,
  ) => Promise<boolean>;
}
