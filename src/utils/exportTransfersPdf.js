import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import { format, parseISO } from 'date-fns'
import { formatCurrency } from './helpers'

export default function exportTransfersPdf({ transactions, accounts, currency, userEmail }) {
  const transfers = transactions
    .filter(transaction => transaction.type === 'transfer')
    .map(transaction => ({
      ...transaction,
      accountId: transaction.accountId ?? transaction.account_id,
      toAccountId: transaction.toAccountId ?? transaction.to_account_id,
    }))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 14

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.setTextColor(37, 99, 235)
  doc.text('Transfer History', margin, 22)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(100, 100, 100)
  doc.text(`Generated for ${userEmail || '-'}`, margin, 30)
  doc.text(`Currency: ${currency}`, margin, 36)

  const rows = transfers.map(transfer => {
    const from = accounts.find(account => account.id === transfer.accountId)
    const to = accounts.find(account => account.id === transfer.toAccountId)
    const date = transfer.date || transfer.created_at?.slice(0, 10)

    return [
      date ? format(parseISO(date), 'dd MMM yyyy') : '-',
      from?.name || '-',
      to?.name || '-',
      formatCurrency(transfer.amount, currency),
      transfer.note || '-',
    ]
  })

  autoTable(doc, {
    startY: 43,
    head: [['Date', 'From Account', 'To Account', 'Amount', 'Note']],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, overflow: 'linebreak' },
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255] },
    margin: { left: margin, right: margin },
    didDrawPage: ({ pageNumber }) => {
      doc.setFontSize(8)
      doc.setTextColor(150, 150, 150)
      doc.text(`Page ${pageNumber}`, pageWidth / 2, pageHeight - 8, { align: 'center' })
    },
  })

  doc.save('transfer-history.pdf')
}
