import { Router } from 'express'
import prisma from '../prisma.js'

const router = Router()

function getWeekStart(date: Date): string {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - d.getDay())
  return d.toISOString().split('T')[0]
}

function formatWeekLabel(date: Date): string {
  const d = new Date(date)
  d.setDate(d.getDate() - d.getDay())
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

// GET /api/dashboard/stats
router.get('/stats', async (req, res, next) => {
  try {
    const [total, statusGroups, lettersGenerated, recentOffers] = await Promise.all([
      prisma.offer.count(),
      prisma.offer.groupBy({ by: ['status'], _count: { id: true } }),
      prisma.coverLetter.count(),
      prisma.offer.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          coverLetters: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      }),
    ])

    // Weekly stats — last 8 weeks
    const eightWeeksAgo = new Date()
    eightWeeksAgo.setDate(eightWeeksAgo.getDate() - 56)

    const allOffers = await prisma.offer.findMany({
      where: { createdAt: { gte: eightWeeksAgo } },
      select: { createdAt: true },
    })

    const weekMap: Record<string, number> = {}
    allOffers.forEach(o => {
      const key = getWeekStart(o.createdAt)
      weekMap[key] = (weekMap[key] || 0) + 1
    })

    const weeklyStats = []
    for (let i = 7; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i * 7)
      const key = getWeekStart(d)
      weeklyStats.push({
        week: formatWeekLabel(d),
        offers: weekMap[key] || 0,
      })
    }

    const byStatus = statusGroups.reduce(
      (acc, g) => {
        acc[g.status] = g._count.id
        return acc
      },
      {} as Record<string, number>
    )

    res.json({
      total,
      byStatus: {
        NEW: byStatus.NEW || 0,
        LETTER_GENERATED: byStatus.LETTER_GENERATED || 0,
        APPLIED: byStatus.APPLIED || 0,
        INTERVIEW: byStatus.INTERVIEW || 0,
        REJECTED: byStatus.REJECTED || 0,
        ACCEPTED: byStatus.ACCEPTED || 0,
      },
      lettersGenerated,
      recentOffers,
      weeklyStats,
    })
  } catch (error) {
    next(error)
  }
})

export { router as dashboardRouter }
