// User Types
export interface User {
  _id: string
  name: string
  email: string
  phone: string
  role: 'patient' | 'doctor' | 'admin'
  avatar?: string
  isVerified: boolean
  isActive: boolean
}

// Doctor Profile Types
export interface DoctorProfile {
  _id: string
  userId: User
  specializations: string[]
  qualifications: Qualification[]
  registrationNumber: string
  experience: number
  bio?: string
  consultationFee: number
  consultationMode?: ('video' | 'in-person')[]
  languages: string[]
  address?: string
  city: string
  state?: string
  country?: string
  availability: Availability[]
  rating: {
    average: number
    count: number
  }
  totalConsultations?: number
  isApproved: boolean
  isAvailableForConsultation: boolean
}

export interface Qualification {
  degree: string
  institution: string
  year: number
}

export interface Availability {
  dayOfWeek: string
  startTime: string
  endTime: string
  slotDurationMinutes: number
}

// Appointment Types
export interface Appointment {
  _id: string
  slotId: string | Slot
  doctorId: DoctorProfile
  patientId: User
  status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show'
  scheduledAt: string
  duration: number
  consultationMode?: 'video' | 'in-person'
  paymentId?: string
  paymentStatus: 'pending' | 'completed' | 'failed' | 'refunded'
  amount: number
  roomId?: string
  patientName: string
  patientPhone: string
  patientAge?: number
  patientGender?: 'male' | 'female' | 'other'
  chiefComplaint: string
  symptoms?: string[]
  notes?: string
  createdAt: string
}

// Slot Types
export interface Slot {
  _id: string
  doctorId: string
  startAt: string
  endAt: string
  status: 'open' | 'held' | 'booked' | 'blocked' | 'completed'
}

// Prescription Types
export interface Prescription {
  _id: string
  appointmentId: string
  doctorId: string
  patientId: string
  diagnosis: string
  medicines: Medicine[]
  labTests?: LabTest[]
  advice?: string
  dietaryInstructions?: string
  vitals?: Vitals
  pdfUrl?: string
  followUpRequired: boolean
  followUpAfterDays?: number
  createdAt: string
}

export interface Medicine {
  name: string
  dosage: string
  frequency: string
  duration: string
  instructions?: string
  timing?: 'before_meal' | 'after_meal' | 'with_meal' | 'empty_stomach' | 'anytime'
}

export interface LabTest {
  testName: string
  priority?: 'routine' | 'urgent' | 'stat'
  instructions?: string
}

export interface Vitals {
  bloodPressure?: string
  heartRate?: number
  temperature?: number
  weight?: number
  height?: number
  oxygenSaturation?: number
}

// Health Record Types
export interface HealthRecord {
  _id: string
  patientId: string
  type: 'prescription' | 'lab_report' | 'imaging' | 'discharge_summary' | 'medical_certificate' | 'other'
  title: string
  description?: string
  fileUrl: string
  fileName: string
  fileSize: number
  recordDate: string
  doctorName?: string
  hospitalName?: string
  category?: string
  tags?: string[]
  createdAt: string
}

// Notification Types
export interface Notification {
  _id: string
  userId: string
  type: 'email' | 'sms' | 'in_app'
  category: 'appointment' | 'prescription' | 'payment' | 'system' | 'reminder'
  title: string
  message: string
  isRead: boolean
  readAt?: string
  createdAt: string
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  errors?: string[]
}

export interface PaginatedResponse<T> {
  success: boolean
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

// WebRTC Types
export interface RTCConfig {
  iceServers: RTCIceServer[]
}

export interface ChatMessage {
  id: string
  message: string
  from: string
  timestamp: Date
}
