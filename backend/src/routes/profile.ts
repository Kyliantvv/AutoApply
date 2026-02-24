import { Router } from 'express'
import prisma from '../prisma.js'

const router = Router()

// GET /api/profile
router.get('/', async (req, res, next) => {
  try {
    const profile = await prisma.profile.findFirst()
    res.json(profile ?? null)
  } catch (error) {
    next(error)
  }
})

// PUT /api/profile — create or update
router.put('/', async (req, res, next) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      city,
      titles,
      summary,
      skills,
      education,
      experience,
      cvUrl,
    } = req.body

    if (!firstName || !lastName || !email || !summary) {
      res.status(400).json({ error: 'Prénom, nom, email et résumé sont requis' })
      return
    }

    const data = {
      firstName,
      lastName,
      email,
      phone: phone || null,
      city: city || null,
      titles: Array.isArray(titles) ? titles : [],
      summary,
      skills: Array.isArray(skills) ? skills : [],
      education: Array.isArray(education) ? education : [],
      experience: Array.isArray(experience) ? experience : [],
      cvUrl: cvUrl || null,
    }

    const existing = await prisma.profile.findFirst()

    let profile
    if (existing) {
      profile = await prisma.profile.update({
        where: { id: existing.id },
        data,
      })
    } else {
      profile = await prisma.profile.create({ data })
    }

    res.json(profile)
  } catch (error) {
    next(error)
  }
})

export { router as profileRouter }
