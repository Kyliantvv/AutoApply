import { Router } from 'express'
import prisma from '../prisma.js'
import { generateCoverLetter } from '../services/claude.js'
import { scrapeOffers } from '../services/scraper.js'

const router = Router()

const VALID_STATUSES = ['NEW', 'LETTER_GENERATED', 'APPLIED', 'INTERVIEW', 'REJECTED', 'ACCEPTED']

// GET /api/offers
router.get('/', async (req, res, next) => {
  try {
    const { status } = req.query
    const where =
      status && VALID_STATUSES.includes(status as string)
        ? { status: status as any }
        : undefined

    const offers = await prisma.offer.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        coverLetters: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    })

    res.json(offers)
  } catch (error) {
    next(error)
  }
})

// POST /api/offers
router.post('/', async (req, res, next) => {
  try {
    const { title, company, location, contractType, description, url, contactEmail } = req.body

    if (!title || !company || !description) {
      res.status(400).json({ error: 'Titre, entreprise et description sont requis' })
      return
    }

    const offer = await prisma.offer.create({
      data: {
        title,
        company,
        location: location || null,
        contractType: contractType || null,
        description,
        url: url || null,
        contactEmail: contactEmail || null,
      },
    })

    res.status(201).json(offer)
  } catch (error) {
    next(error)
  }
})

// POST /api/offers/scrape — scrape multi-sources based on profile titles
router.post('/scrape', async (req, res, next) => {
  try {
    const { contractType, sources } = req.body

    const profile = await prisma.profile.findFirst()
    if (!profile) {
      res.status(400).json({
        error: "Créez d'abord votre profil avec au moins un titre de poste recherché.",
      })
      return
    }

    const titles: string[] = (profile as any).titles || []
    if (titles.length === 0) {
      res.status(400).json({
        error: 'Ajoutez au moins un titre de poste recherché dans votre profil.',
      })
      return
    }

    const result = await scrapeOffers(
      titles,
      contractType || undefined,
      Array.isArray(sources) ? sources : undefined
    )
    res.json(result)
  } catch (error) {
    next(error)
  }
})

// GET /api/offers/:id
router.get('/:id', async (req, res, next) => {
  try {
    const offer = await prisma.offer.findUnique({
      where: { id: req.params.id },
      include: {
        coverLetters: {
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    if (!offer) {
      res.status(404).json({ error: 'Offre non trouvée' })
      return
    }

    res.json(offer)
  } catch (error) {
    next(error)
  }
})

// PATCH /api/offers/:id — update status
router.patch('/:id', async (req, res, next) => {
  try {
    const { status } = req.body

    if (!status || !VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Statut invalide' })
      return
    }

    const offer = await prisma.offer.update({
      where: { id: req.params.id },
      data: { status },
    })

    res.json(offer)
  } catch (error) {
    next(error)
  }
})

// DELETE /api/offers/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await prisma.offer.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (error) {
    next(error)
  }
})

// POST /api/offers/:id/generate — generate cover letter via Claude
router.post('/:id/generate', async (req, res, next) => {
  try {
    const offer = await prisma.offer.findUnique({
      where: { id: req.params.id },
    })

    if (!offer) {
      res.status(404).json({ error: 'Offre non trouvée' })
      return
    }

    const profile = await prisma.profile.findFirst()

    if (!profile) {
      res.status(404).json({
        error: "Profil introuvable. Veuillez d'abord compléter votre profil.",
      })
      return
    }

    const content = await generateCoverLetter(profile, offer)

    const lastLetter = await prisma.coverLetter.findFirst({
      where: { offerId: offer.id },
      orderBy: { version: 'desc' },
    })

    const version = (lastLetter?.version ?? 0) + 1

    const letter = await prisma.coverLetter.create({
      data: { content, offerId: offer.id, version },
    })

    await prisma.offer.update({
      where: { id: offer.id },
      data: { status: 'LETTER_GENERATED' },
    })

    res.status(201).json(letter)
  } catch (error) {
    next(error)
  }
})

// GET /api/offers/:id/cover-letters
router.get('/:id/cover-letters', async (req, res, next) => {
  try {
    const letters = await prisma.coverLetter.findMany({
      where: { offerId: req.params.id },
      orderBy: { createdAt: 'desc' },
    })

    res.json(letters)
  } catch (error) {
    next(error)
  }
})

export { router as offersRouter }
