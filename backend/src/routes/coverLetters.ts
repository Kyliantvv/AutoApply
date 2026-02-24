import { Router } from 'express'
import prisma from '../prisma.js'

const router = Router()

// PUT /api/cover-letters/:id — update content
router.put('/:id', async (req, res, next) => {
  try {
    const { content } = req.body

    if (!content || typeof content !== 'string') {
      res.status(400).json({ error: 'Contenu requis' })
      return
    }

    const letter = await prisma.coverLetter.update({
      where: { id: req.params.id },
      data: { content },
    })

    res.json(letter)
  } catch (error) {
    next(error)
  }
})

// DELETE /api/cover-letters/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await prisma.coverLetter.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (error) {
    next(error)
  }
})

export { router as coverLettersRouter }
