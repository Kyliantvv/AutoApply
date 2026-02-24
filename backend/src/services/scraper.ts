/**
 * Scraper d'offres d'emploi multi-sources :
 *  - France Travail (API officielle, gratuite)
 *  - Indeed France  (HTML / JSON embarqué)
 *  - Welcome to the Jungle (Next.js __NEXT_DATA__)
 *  - Google Jobs (JSON-LD schema.org)
 *
 * Chaque source est indépendante : une erreur sur l'une n'affecte pas les autres.
 */

import { load } from 'cheerio'

// ─── Types ──────────────────────────────────────────────────────────────────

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

// ─── Helpers ─────────────────────────────────────────────────────────────────

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7',
  'Cache-Control': 'no-cache',
}

async function fetchWithTimeout(url: string, options?: RequestInit, ms = 12000): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

// ─── France Travail ──────────────────────────────────────────────────────────

const FT_TOKEN_URL =
  'https://entreprise.francetravail.fr/connexion/oauth2/access_token?realm=%2Fpartenaire'
const FT_SEARCH_URL =
  'https://api.francetravail.io/partenaire/offresdemploi/v2/offres/search'

let cachedToken: { value: string; expiresAt: number } | null = null

async function getFTToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.value

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: process.env.FRANCE_TRAVAIL_CLIENT_ID!,
    client_secret: process.env.FRANCE_TRAVAIL_CLIENT_SECRET!,
    scope: 'api_offresdemploiv2 o2dsoffre',
  })

  const res = await fetch(FT_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(
      `Authentification France Travail échouée (${res.status}). Vérifiez vos identifiants API. Détail : ${text}`
    )
  }

  const data = (await res.json()) as any
  cachedToken = { value: data.access_token, expiresAt: Date.now() + 20 * 60 * 1000 }
  return cachedToken.value
}

const FT_CONTRACT_MAP: Record<string, string> = {
  CDI: 'CDI',
  CDD: 'CDD',
  Alternance: 'CI',
  Freelance: 'LIB',
}

const FT_CONTRACT_LABEL: Record<string, string> = {
  CDI: 'CDI',
  CDD: 'CDD',
  CI: 'Alternance',
  MIS: 'Intérim',
  SAI: 'Saisonnier',
  LIB: 'Freelance',
  FRA: 'Franchise',
}

async function scrapeFranceTravail(titles: string[], contractType?: string): Promise<ScrapedOffer[]> {
  if (!process.env.FRANCE_TRAVAIL_CLIENT_ID || !process.env.FRANCE_TRAVAIL_CLIENT_SECRET) {
    throw new Error(
      'Clés API France Travail non configurées. Ajoutez FRANCE_TRAVAIL_CLIENT_ID et FRANCE_TRAVAIL_CLIENT_SECRET dans votre fichier .env.\n\nInscription gratuite sur https://francetravail.io/data/api/offres-emploi'
    )
  }

  const token = await getFTToken()
  const ftType = contractType ? FT_CONTRACT_MAP[contractType] : undefined
  const offers: ScrapedOffer[] = []
  const seen = new Set<string>()

  for (const title of titles) {
    const keywords =
      contractType === 'Stage'
        ? `${title} stage`
        : contractType === 'Alternance'
          ? `${title} alternance`
          : title

    const params = new URLSearchParams({ motsCles: keywords, range: '0-14', sort: '1' })
    if (ftType) params.set('typeContrat', ftType)

    const res = await fetchWithTimeout(`${FT_SEARCH_URL}?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })

    if (res.status === 204) continue
    if (!res.ok) {
      console.warn(`France Travail API (${res.status}) pour "${title}" — ignoré`)
      continue
    }

    const data = (await res.json()) as any
    for (const o of data.resultats || []) {
      const key = `${o.intitule}|${o.entreprise?.nom || ''}`
      if (seen.has(key)) continue
      seen.add(key)
      offers.push({
        title: o.intitule || '',
        company: o.entreprise?.nom || 'Entreprise non précisée',
        location: o.lieuTravail?.libelle || null,
        contractType: FT_CONTRACT_LABEL[o.typeContrat] || o.typeContrat || null,
        description: buildFTDescription(o),
        url: o.origineOffre?.urlOrigine || null,
        contactEmail: o.contact?.courriel || null,
        source: 'France Travail',
      })
    }
  }

  return offers
}

function buildFTDescription(o: any): string {
  const parts: string[] = []
  if (o.description) parts.push(o.description)
  if (o.competences?.length) {
    parts.push(
      '\n\n--- Compétences requises ---\n' +
        o.competences.map((c: any) => `• ${c.libelle}`).join('\n')
    )
  }
  if (o.formations?.length) {
    parts.push(
      '\n\n--- Formation ---\n' +
        o.formations
          .map((f: any) => `• ${f.niveauLibelle || ''} ${f.domaineLibelle || ''}`.trim())
          .join('\n')
    )
  }
  if (o.salaire?.libelle) parts.push(`\n\n--- Salaire ---\n${o.salaire.libelle}`)
  return parts.join('').trim() || 'Description non disponible.'
}

// ─── LinkedIn ────────────────────────────────────────────────────────────────
// Utilise l'API publique LinkedIn "guest jobs" (pas d'authentification requise)

const LI_CONTRACT_PARAM: Record<string, string> = {
  Stage: 'I',      // Internship
  CDD: 'T',        // Temporary
  Freelance: 'C',  // Contract
  // CDI et Alternance : filtrés via mots-clés seulement
}

async function scrapeLinkedIn(titles: string[], contractType?: string): Promise<ScrapedOffer[]> {
  const offers: ScrapedOffer[] = []
  const seen = new Set<string>()

  const jobTypeParam = contractType ? LI_CONTRACT_PARAM[contractType] : undefined

  for (const title of titles) {
    // Pour CDI / Alternance, on enrichit les mots-clés
    const keywords =
      contractType === 'Alternance'
        ? `${title} alternance`
        : contractType === 'CDI'
          ? `${title} CDI`
          : title

    const params = new URLSearchParams({
      keywords,
      location: 'France',
      start: '0',
      count: '25',
      sortBy: 'DD', // date
    })
    if (jobTypeParam) params.set('f_JT', jobTypeParam)

    const url = `https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?${params.toString()}`

    let html: string
    try {
      const res = await fetchWithTimeout(url, {
        headers: {
          ...BROWSER_HEADERS,
          Referer: 'https://www.linkedin.com/jobs/search/',
        },
      })
      if (!res.ok) continue
      html = await res.text()
    } catch {
      continue
    }

    const $ = load(html)

    $('.job-search-card, .base-card').each((_, el) => {
      const $el = $(el)

      const jobTitle = $el.find('h3.base-search-card__title').text().trim()
      if (!jobTitle) return

      const company = $el
        .find('h4.base-search-card__subtitle .hidden-nested-link, h4.base-search-card__subtitle a')
        .first()
        .text()
        .trim()

      const location = $el.find('.job-search-card__location').text().trim() || null

      // URL: strip tracking params, keep clean LinkedIn URL
      const rawUrl = $el.find('a.base-card__full-link, a[data-tracking-control-name]').first().attr('href') || null
      const jobUrl = rawUrl ? rawUrl.split('?')[0] : null

      // Listed date
      const listedAt = $el.find('time').attr('datetime') || null

      const key = `${jobTitle}|${company}`
      if (seen.has(key)) return
      seen.add(key)

      const description = listedAt
        ? `Offre publiée le ${new Date(listedAt).toLocaleDateString('fr-FR')}. Voir le détail sur LinkedIn.`
        : `Voir l'annonce complète sur LinkedIn.`

      offers.push({
        title: jobTitle,
        company: company || 'Entreprise non précisée',
        location,
        contractType: contractType || null,
        description,
        url: jobUrl,
        contactEmail: null,
        source: 'LinkedIn',
      })
    })
  }

  return offers
}

// ─── Google Jobs ─────────────────────────────────────────────────────────────

const GOOGLE_CONTRACT: Record<string, string> = {
  FULL_TIME: 'CDI',
  PART_TIME: 'CDI temps partiel',
  CONTRACTOR: 'Freelance',
  TEMPORARY: 'CDD',
  INTERN: 'Stage',
  OTHER: 'Autre',
}

async function scrapeGoogleJobs(titles: string[], contractType?: string): Promise<ScrapedOffer[]> {
  const offers: ScrapedOffer[] = []
  const seen = new Set<string>()

  for (const title of titles) {
    const query =
      contractType && contractType !== 'Autre'
        ? `${title} ${contractType} offre emploi`
        : `${title} offre emploi`
    const url = `https://www.google.com/search?q=${encodeURIComponent(query)}&ibp=htl;jobs&hl=fr&gl=fr`

    let html: string
    try {
      const res = await fetchWithTimeout(url, {
        headers: { ...BROWSER_HEADERS, Accept: 'text/html,application/xhtml+xml' },
      })
      if (!res.ok) continue
      html = await res.text()
    } catch {
      continue
    }

    const $ = load(html)

    $('script[type="application/ld+json"]').each((_, el) => {
      const text = $(el).html() || ''
      try {
        const json = JSON.parse(text)
        const items: any[] = Array.isArray(json) ? json : [json]
        for (const item of items) {
          if (item['@type'] !== 'JobPosting') continue
          const jobTitle = item.title || ''
          const company = item.hiringOrganization?.name || ''
          if (!jobTitle) continue
          const key = `${jobTitle}|${company}`
          if (seen.has(key)) continue
          seen.add(key)
          const address = item.jobLocation?.address || {}
          const location =
            [address.addressLocality, address.addressRegion].filter(Boolean).join(', ') ||
            null
          const empType = (item.employmentType || '').toUpperCase()
          offers.push({
            title: jobTitle,
            company: company || 'Entreprise non précisée',
            location,
            contractType:
              GOOGLE_CONTRACT[empType] || item.employmentType || contractType || null,
            description:
              (item.description || '').replace(/<[^>]*>/g, '').slice(0, 1000) ||
              `Poste de ${jobTitle} chez ${company}.`,
            url: item.url || null,
            contactEmail: null,
            source: 'Google Jobs',
          })
        }
      } catch {
        /* ignore invalid JSON-LD */
      }
    })
  }

  return offers
}

// ─── Orchestrateur principal ─────────────────────────────────────────────────

export async function scrapeOffers(
  titles: string[],
  contractType?: string,
  sources?: string[]
): Promise<ScrapeResult> {
  const enabled =
    sources && sources.length > 0
      ? sources
      : ['france_travail', 'linkedin', 'google']

  const sourceResults: Record<string, { count: number; error: string | null }> = {}
  const buckets: Map<string, ScrapedOffer[]> = new Map()

  const tasks: Promise<void>[] = []

  if (enabled.includes('france_travail')) {
    if (!process.env.FRANCE_TRAVAIL_CLIENT_ID || !process.env.FRANCE_TRAVAIL_CLIENT_SECRET) {
      sourceResults['france_travail'] = {
        count: 0,
        error:
          'Clés API non configurées. Inscription gratuite sur francetravail.io/data/api/offres-emploi',
      }
    } else {
      tasks.push(
        scrapeFranceTravail(titles, contractType)
          .then(offers => {
            sourceResults['france_travail'] = { count: offers.length, error: null }
            buckets.set('france_travail', offers)
          })
          .catch(err => {
            sourceResults['france_travail'] = { count: 0, error: err.message }
          })
      )
    }
  }

  if (enabled.includes('linkedin')) {
    tasks.push(
      scrapeLinkedIn(titles, contractType)
        .then(offers => {
          sourceResults['linkedin'] = { count: offers.length, error: null }
          buckets.set('linkedin', offers)
        })
        .catch(err => {
          sourceResults['linkedin'] = { count: 0, error: err.message }
        })
    )
  }

  if (enabled.includes('google')) {
    tasks.push(
      scrapeGoogleJobs(titles, contractType)
        .then(offers => {
          sourceResults['google'] = { count: offers.length, error: null }
          buckets.set('google', offers)
        })
        .catch(err => {
          sourceResults['google'] = { count: 0, error: err.message }
        })
    )
  }

  await Promise.all(tasks)

  const allOffers = [...buckets.values()].flat()
  return { offers: allOffers, sourceResults }
}
