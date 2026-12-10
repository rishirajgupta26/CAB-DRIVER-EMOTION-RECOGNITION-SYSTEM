
import { aiRequest } from "./api";

export interface MonitoringData {
  face_detected: boolean;
  ear: number | null;
  drowsiness: boolean;
  head_pose: {
    pitch: number;
    yaw: number;
    roll: number;
  } | null;
  distraction: boolean;
  emotion: {
    emotion: string;
    confidence: number;
  } | null;
  status: string;
  timestamp: string | null;
}

interface MonitoringResponse {
  success: boolean;
  data: MonitoringData;
}

export async function getLatestMonitoring(): Promise<MonitoringData> {
  const response = await aiRequest<MonitoringResponse>(
    "/api/monitoring/latest"
  );

  return response.data;
}
