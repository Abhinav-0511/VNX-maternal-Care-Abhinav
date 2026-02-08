export type AppointmentStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'completed';


export interface Appointment {
  id: number;
  patientName: string;
  doctorName: string;
  date: string;
  time: string;
  notes?: string;
  status: AppointmentStatus;
}
