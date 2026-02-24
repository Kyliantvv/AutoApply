import axios from 'axios'
import type { OfferStatus } from '../types'

const api = axios.create({
  baseURL: '/api',
})

api.interceptors.response.use(
  res => res,
  err => {
    const message = err.response?.data?.error || err.message || 'Erreur réseau'
    return Promise.reject(new Error(message))
  }
)

// Profile
export const getProfile = () => api.get('/profile')
export const updateProfile = (data: any) => api.put('/profile', data)

// Offers
export const getOffers = (status?: OfferStatus) =>
  api.get('/offers', { params: status ? { status } : {} })
export const createOffer = (data: any) => api.post('/offers', data)
export const getOffer = (id: string) => api.get(`/offers/${id}`)
export const updateOfferStatus = (id: string, status: OfferStatus) =>
  api.patch(`/offers/${id}`, { status })
export const deleteOffer = (id: string) => api.delete(`/offers/${id}`)
export const scrapeOffers = (contractType?: string, sources?: string[]) =>
  api.post('/offers/scrape', { contractType: contractType || null, sources: sources || null })

// Cover Letters
export const generateCoverLetter = (offerId: string) =>
  api.post(`/offers/${offerId}/generate`)
export const getCoverLetters = (offerId: string) =>
  api.get(`/offers/${offerId}/cover-letters`)
export const updateCoverLetter = (id: string, content: string) =>
  api.put(`/cover-letters/${id}`, { content })
export const deleteCoverLetter = (id: string) => api.delete(`/cover-letters/${id}`)

// Dashboard
export const getDashboardStats = () => api.get('/dashboard/stats')
