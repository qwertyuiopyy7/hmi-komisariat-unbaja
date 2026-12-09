import { describe, expect, it } from 'vitest'
import { sanitizeCsvFormula, escapeCsvCell, buildCsvWithBom, parseCsvText } from '@/utils/admin/csv'

describe('sanitizeCsvFormula (anti formula injection)', () => {
  it('menambahkan tanda kutip satu pada awalan formula berbahaya', () => {
    expect(sanitizeCsvFormula('=HYPERLINK("https://evil.com")')).toBe("'=HYPERLINK(\"https://evil.com\")")
    expect(sanitizeCsvFormula('+CMD')).toBe("'+CMD")
    expect(sanitizeCsvFormula('-2+3+CMD|"/C calc"')).toBe("'-2+3+CMD|\"/C calc\"")
    expect(sanitizeCsvFormula('@SUM(1)')).toBe("'@SUM(1)")
    expect(sanitizeCsvFormula('\tCMD')).toBe("'\tCMD")
    expect(sanitizeCsvFormula('\rCMD')).toBe("'\rCMD")
  })

  it('membiarkan teks biasa tanpa perubahan', () => {
    expect(sanitizeCsvFormula('Raihan')).toBe('Raihan')
    expect(sanitizeCsvFormula('2023')).toBe('2023')
    expect(sanitizeCsvFormula('teks dengan = di tengah')).toBe('teks dengan = di tengah')
  })

  it('menangani null, undefined, dan angka', () => {
    expect(sanitizeCsvFormula(null)).toBe('')
    expect(sanitizeCsvFormula(undefined)).toBe('')
    expect(sanitizeCsvFormula(42)).toBe('42')
    expect(sanitizeCsvFormula(false)).toBe('false')
  })
})

describe('escapeCsvCell', () => {
  it('membungkus sel yang mengandung koma, kutip, atau baris baru dengan kutip ganda', () => {
    expect(escapeCsvCell('a,b')).toBe('"a,b"')
    expect(escapeCsvCell('dia bilang "halo"')).toBe('"dia bilang ""halo"""')
    expect(escapeCsvCell('baris\nbaru')).toBe('"baris\nbaru"')
    expect(escapeCsvCell('baris\r\nbaru')).toBe('"baris\r\nbaru"')
  })

  it('tetap menyimpan awalan escape formula pada sel hasil sanitize', () => {
    // '=1+1 tidak mengandung koma/kutip/baris baru, jadi tidak perlu dibungkus kutip ganda
    expect(escapeCsvCell('=1+1')).toBe("'=1+1")
    // sel formula yang mengandung koma: di-escape DAN dibungkus kutip ganda
    expect(escapeCsvCell('=SUM(1,2)')).toBe('"\'=SUM(1,2)"')
  })

  it('membiarkan sel aman apa adanya', () => {
    expect(escapeCsvCell('Universitas Banten Jaya')).toBe('Universitas Banten Jaya')
  })
})

describe('buildCsvWithBom', () => {
  it('menghasilkan CSV berawalan UTF-8 BOM dan CRLF', () => {
    const csv = buildCsvWithBom(['nama', 'kontak'], [['Raihan', '=SUM(1,2)']])
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('\r\n')
    expect(csv).toContain('nama,kontak')
    // Sel formula yang mengandung koma: di-escape lalu dibungkus kutip ganda
    expect(csv).toContain('"\'=SUM(1,2)"')
  })

  it('meng-escape header yang berbahaya juga', () => {
    const csv = buildCsvWithBom(['=ver', 'nama'], [['x', 'y']])
    // '=ver tidak mengandung koma/kutip, cukup awalan kutip satu
    expect(csv).toContain("'=ver,nama")
  })
})

describe('parseCsvText', () => {
  it('mem-parse CSV sederhana', () => {
    expect(parseCsvText('a,b,c\n1,2,3')).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ])
  })

  it('menghapus UTF-8 BOM di awal', () => {
    expect(parseCsvText('\uFEFFa,b')[0]).toEqual(['a', 'b'])
  })

  it('mendukung sel berkutip yang mengandung koma dan kutip ganda', () => {
    const rows = parseCsvText('"kata, koma","dia bilang ""halo""",c')
    expect(rows[0]).toEqual(['kata, koma', 'dia bilang "halo"', 'c'])
  })

  it('mendukung baris baru di dalam sel berkutip', () => {
    const rows = parseCsvText('"baris\nlanjutan",b')
    expect(rows[0]).toEqual(['baris\nlanjutan', 'b'])
    expect(rows).toHaveLength(1)
  })

  it('mendukung pemisah CRLF dan LF', () => {
    expect(parseCsvText('a,b\r\n1,2')).toHaveLength(2)
    expect(parseCsvText('a,b\n1,2')).toHaveLength(2)
  })

  it('melewati baris kosong sepenuhnya', () => {
    expect(parseCsvText('a,b\n\n\n1,2\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })

  it('trims spasi di sekitar sel tak berkutip', () => {
    expect(parseCsvText('a ,  b')[0]).toEqual(['a', 'b'])
  })

  it('round-trip dengan buildCsvWithBom', () => {
    const headers = ['nama', 'kontak', 'catatan']
    const data = [
      ['Raihan', '=SUM(A1:A2)', 'dia, komar "unbaja"'],
      ['Komar', '0812=345', 'baris\nbaru'],
    ]
    const parsed = parseCsvText(buildCsvWithBom(headers, data))
    expect(parsed).toHaveLength(3) // header + 2 baris data
    // Nilai formula mendapat awalan kutip satu oleh sanitizer — perilaku keamanan yang diinginkan.
    expect(parsed[1]).toEqual(['Raihan', "'=SUM(A1:A2)", 'dia, komar "unbaja"'])
    expect(parsed[2]).toEqual(['Komar', '0812=345', 'baris\nbaru'])
  })
})
