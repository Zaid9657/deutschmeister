import { SELLABLE_LEVELS, launchDiscountCode } from '../data/pricing.js'

// Explain the provider code already selected by both checkout paths.
// A referrer can never set a code, an amount or a product here.
export function launchHint(level, search, ar, now = Date.now()) {
  if (!SELLABLE_LEVELS.includes(level)) return ''
  const eligible = globalThis.dmPartner?.hint(level, now, ar ? 'ar' : 'en')
  if (eligible) return eligible
  if (!launchDiscountCode(level, now)) return ''
  const source = new URLSearchParams(search)
  const partner = source.get('utm_source') === 'partner' || source.get('ref') === 'partner'
  if (partner) return ar
    ? 'سعر الإطلاق محسوب تلقائيًا. رابط الشريك ما بضيف خصم ثاني.'
    : 'Launch pricing applies automatically. Partner links don’t add a second discount.'
  return ar
    ? 'خصم الإطلاق محسوب بالسعر. ما بتحتاج تدخل كود.'
    : 'The launch discount is included. No code needed.'
}

// Follow the existing live price refresh, including midnight in Berlin,
// without keeping a second deadline timer or retaining referral information.
export function explainLaunch(price, target, level, ar, eligibleOnly = false) {
  if (!price || !target) return
  const hint = document.createElement('small')
  hint.dataset.launchHint = ''
  const refresh = () => {
    const message = eligibleOnly
      ? globalThis.dmPartner?.hint(level, Date.now(), ar ? 'ar' : 'en')
      : launchHint(level, window.location.search, ar)
    if (!message || price.querySelector('[data-price-fallback]')) {
      hint.remove()
      return
    }
    hint.textContent = message
    if (!hint.parentElement) target.append(hint)
  }
  refresh()
  window.addEventListener('dm-partner-change', refresh)
  new MutationObserver(refresh).observe(price, { childList: true })
}
