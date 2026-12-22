const arabic = () => typeof window !== 'undefined' && window.dmReviewLanguage === 'ar';

export function readingWords(count, isGerman) {
  if (!arabic()) return count + (isGerman ? ' Wörter' : ' words');
  if (count === 1) return 'كلمة واحدة';
  if (count === 2) return 'كلمتان';
  return count + (count % 100 >= 3 && count % 100 <= 10 ? ' كلمات' : ' كلمة');
}

export function readingMinutes(count) {
  if (!arabic()) return count + ' min';
  return new Intl.NumberFormat('ar-u-nu-latn', {
    style: 'unit', unit: 'minute', unitDisplay: 'long',
  }).format(count);
}
