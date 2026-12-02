// Money helpers. The API always speaks integer cents; people type dollars.

// 1900 -> "$19.00"
export function formatMoney(cents) {
  const value = Number(cents || 0) / 100
  return '$' + value.toFixed(2)
}

// "19" -> 1900, "4.99" -> 499, "1.005" -> 101.
// Works on the text itself (no floating point), so there are no rounding surprises.
// Returns null if the text is not a number at all.
export function dollarsToCents(text) {
  const match = String(text).trim().match(/^(-?)(\d*)(?:\.(\d*))?$/)
  if (!match || (match[2] === '' && !match[3])) return null
  const [, sign, whole, fraction = ''] = match
  const digits = (fraction + '000').slice(0, 3)
  let cents = Number(whole || 0) * 100 + Number(digits.slice(0, 2))
  if (Number(digits[2]) >= 5) cents += 1
  return sign === '-' ? -cents : cents
}

// 1900 -> "19.00", used to pre-fill the edit form.
export function centsToDollars(cents) {
  return (Number(cents || 0) / 100).toFixed(2)
}
