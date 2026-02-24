export type OfferStatus =
  | 'NEW'
  | 'LETTER_GENERATED'
  | 'APPLIED'
  | 'INTERVIEW'
  | 'REJECTED'
  | 'ACCEPTED'

export interface EducationEntry {
  school: string
  degree: string
  year: string
  description?: string
}

export interface ExperienceEntry {
  company: string
  role: string
  period: string
  description?: string
}

export interface Profile {
  id: string
  firstName: string
  lastName: string
  email: string
  phone?: string | null
  city?: string | null
  titles: string[]
  summary: string
  skills: string[]
  education: EducationEntry[]
  experience: ExperienceEntry[]
  cvUrl?: string | null
  createdAt: string
  updatedAt: string
}

export interface Offer {
  id: string
  title: string
  company: string
  location?: string | null
  contractType?: string | null
  description: string
  url?: string | null
  contactEmail?: string | null
  status: OfferStatus
  coverLetters?: CoverLetter[]
  createdAt: string
  updatedAt: string
}

export interface CoverLetter {
  id: string
  content: string
  version: number
  offerId: string
  createdAt: string
}

export interface ScrapedOffer {
  title: string
  company: string
  location: string | null
  contractType: string | null
  description: string
  url: string | null
  contactEmail: string | null
  source: string
}

export interface ScrapeResult {
  offers: ScrapedOffer[]
  sourceResults: Record<string, { count: number; error: string | null }>
}

export interface DashboardStats {
  total: number
  byStatus: Record<OfferStatus, number>
  lettersGenerated: number
  recentOffers: Offer[]
  weeklyStats: { week: string; offers: number }[]
}
