import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LEMONSQUEEZY_CONFIG } from '../../config/lemonsqueezy';
import { productBuyDestination } from '../../lib/course/buyDestination.js';
import useUiText from '../../hooks/useUiText.js';
import Button from '../ui/Button.jsx';

/** The buy key of an exam pack on an exam's lock. Without a checkout id it leads to the pack's page. */
export default function ExamPackAction({ pack, name }) {
  const { user } = useAuth();
  const location = useLocation();
  const { say } = useUiText();
  const variantId = LEMONSQUEEZY_CONFIG.offerProducts[pack.key]?.variantId;
  const destination = productBuyDestination({ product: pack, variantId, user, location });
  return <Button {...destination}>
    {variantId ? say(`Buy ${name}`, `${name} kaufen`, `شراء ${name}`) : say(`View ${name}`, `${name} ansehen`, `عرض ${name}`)}
  </Button>;
}
