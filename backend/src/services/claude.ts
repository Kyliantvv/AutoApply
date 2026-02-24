import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

interface EducationEntry {
  school: string
  degree: string
  year: string
  description?: string
}

interface ExperienceEntry {
  company: string
  role: string
  period: string
  description?: string
}

export async function generateCoverLetter(profile: any, offer: any): Promise<string> {
  const education = (profile.education as EducationEntry[])
    .map(e => `• ${e.degree} — ${e.school} (${e.year})${e.description ? '\n  ' + e.description : ''}`)
    .join('\n')

  const experience = (profile.experience as ExperienceEntry[])
    .map(e => `• ${e.role} chez ${e.company} (${e.period})${e.description ? '\n  ' + e.description : ''}`)
    .join('\n')

  const prompt = `Tu es un expert en recrutement et rédaction de lettres de motivation en français.

## PROFIL DU CANDIDAT

**Nom :** ${profile.firstName} ${profile.lastName}
**Titre(s) recherché(s) :** ${Array.isArray(profile.titles) ? profile.titles.join(', ') : (profile.titles || 'Non précisé')}
**Localisation :** ${profile.city || 'Non précisé'}

**Résumé professionnel :**
${profile.summary}

**Compétences techniques :**
${profile.skills.join(', ')}

**Formation :**
${education || 'Non renseigné'}

**Expériences professionnelles :**
${experience || 'Non renseigné'}

---

## OFFRE D'EMPLOI

**Poste :** ${offer.title}
**Entreprise :** ${offer.company}
**Localisation :** ${offer.location || 'Non précisé'}
**Type de contrat :** ${offer.contractType || 'Non précisé'}

**Description du poste :**
${offer.description}

---

## INSTRUCTIONS

Génère une lettre de motivation professionnelle, personnalisée et percutante, en respectant exactement cette structure :

**Objet :** Candidature au poste de ${offer.title} — ${offer.company}

**Paragraphe 1 — Accroche :** Une accroche originale et percutante, liée directement à l'entreprise ${offer.company} et au secteur. Montre une connaissance du contexte. Pas de "Je me permets de vous contacter..."

**Paragraphe 2 — Compétences techniques :** Met en avant les compétences du candidat qui correspondent directement aux besoins de l'annonce. Cite des compétences concrètes, pas des généralités.

**Paragraphe 3 — Expérience et valeur ajoutée :** Illustre avec des exemples concrets tirés de l'expérience ou de la formation. Ce que le candidat apporte réellement.

**Paragraphe 4 — Motivation et projet professionnel :** Explique pourquoi cette entreprise précisément, pourquoi ce poste, comment ça s'inscrit dans le projet professionnel du candidat.

**Formule de politesse :** Professionnelle et chaleureuse, en cohérence avec le ton de la lettre.

**Contraintes absolues :**
- Ton professionnel mais humain, jamais robotique
- ZÉRO phrase bateau ("passionné par les défis", "esprit d'équipe", "force de proposition")
- 300 à 400 mots maximum
- Personnalisé pour ${offer.company} et le poste ${offer.title}
- Français impeccable
- Signer avec ${profile.firstName} ${profile.lastName}

Génère uniquement la lettre, sans commentaires, sans explications, sans balises markdown.`

  try {
    const message = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    })

    const content = message.content[0]
    if (content.type !== 'text') {
      throw new Error('Réponse inattendue de Claude')
    }

    return content.text
  } catch (error: any) {
    if (error.status === 401) {
      throw new Error('Clé API Anthropic invalide. Vérifiez votre variable ANTHROPIC_API_KEY dans le fichier .env.')
    }
    if (error.status === 429) {
      throw new Error('Limite de taux API atteinte. Veuillez réessayer dans quelques instants.')
    }
    if (error.status === 529) {
      throw new Error("L'API Anthropic est temporairement surchargée. Veuillez réessayer dans un moment.")
    }
    throw new Error(`Erreur lors de la génération : ${error.message}`)
  }
}
