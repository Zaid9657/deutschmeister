import { useTranslation } from 'react-i18next';
import { peopleBlockHtml } from '../lib/peopleBlock.js';

export default function PeopleBlock() {
  const { i18n } = useTranslation();
  const html = peopleBlockHtml(undefined, i18n.language);
  // peopleBlockHtml escapes all names, roles, biographies and photo attributes.
  return html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : null;
}
