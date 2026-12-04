import ExcelJS from 'exceljs'

export interface ColonneExport {
  titre: string
  largeur: number
}

/**
 * Construit un classeur Excel (.xlsx) d'une seule feuille.
 * Les valeurs sont écrites comme du texte : aucune formule n'est jamais interprétée
 * (protection contre l'injection de formules dans Excel).
 */
export async function construireClasseur(
  nomFeuille: string,
  colonnes: ColonneExport[],
  lignes: (string | null)[][]
): Promise<Uint8Array> {
  const classeur = new ExcelJS.Workbook()
  classeur.creator = 'ATS Select RH'
  classeur.created = new Date()

  const feuille = classeur.addWorksheet(nomFeuille)
  feuille.columns = colonnes.map((c) => ({ header: c.titre, width: c.largeur }))

  for (const ligne of lignes) {
    const rangee = feuille.addRow(ligne.map((v) => (v === null ? '' : String(v))))
    rangee.eachCell((cellule) => {
      cellule.numFmt = '@'
    })
  }

  const entete = feuille.getRow(1)
  entete.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  entete.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E79' } }
  feuille.views = [{ state: 'frozen', ySplit: 1 }]
  feuille.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: colonnes.length } }

  const tampon = await classeur.xlsx.writeBuffer()
  return new Uint8Array(tampon as ArrayBuffer)
}
