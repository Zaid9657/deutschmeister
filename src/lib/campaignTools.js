// Public labels only. The caller supplies the origin, never an arbitrary destination.
export const channels=['instagram','youtube','facebook','tiktok','newsletter','partner']
export function campaignUrl({origin,channel,scene,variant='',locale='ar',campaign}){
  if (!channels.includes(channel)||!['cafe','work','start'].includes(scene)||
    !['','a','b'].includes(variant)||!['ar','en'].includes(locale)||
    typeof campaign!=='string'||!/^[a-z][a-z0-9_-]{1,39}$/.test(campaign))return null
  const url = new URL(locale==='ar'?'/ar/':'/',origin)
  if(!['http:','https:'].includes(url.protocol))return null
  url.searchParams.set('scene',scene)
  if(variant)url.searchParams.set('variant',variant)
  url.searchParams.set('utm_source',channel)
  url.searchParams.set('utm_medium',channel==='partner'?'referral':channel==='newsletter'?'email':'social')
  url.searchParams.set('utm_content',scene)
  url.searchParams.set('utm_campaign',campaign+'_'+scene+(variant?'_'+variant:''))
  return url.href
}
// Identical windows and distinct entrants at each step are required. No revenue inference.
export function funnelSteps(counts) {
  if(!Array.isArray(counts)||counts.length!==4||counts.some((n,i)=>!Number.isSafeInteger(n)||n<0||(i&&n>counts[i-1])))return null
  return counts.map((count,i)=>({ count, rate:i&&counts[i-1]?count/counts[i-1]:null,
    loss:i?counts[i-1]-count:null, overall:counts[0]?count/counts[0]:null }))
}
