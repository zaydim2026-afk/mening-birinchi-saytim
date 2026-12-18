import { useStore } from '../../store/useStore.js';
import { faqatRaqam, chegirmaFoiz } from '../../lib/format.js';

export default function PriceTag() {
  const hoveredId = useStore((s) => s.hoveredId);
  const screen = useStore((s) => s.hoverScreen);
  const products = useStore((s) => s.products);
  const addToCart = useStore((s) => s.addToCart);

  const product = hoveredId
    ? products.find((p) => String(p.id) === String(hoveredId))
    : null;
  if (!product || !screen) return null;

  const discount = chegirmaFoiz(product.narx, product.eski_narx);

  return (
    <button
      type="button"
      className="s3d-pricetag"
      style={{ left: screen.x, top: screen.y }}
      data-ui="1"
      onClick={() => addToCart(product.id, screen)}
    >
      {discount > 0 && <span className="s3d-pricetag-badge">-{discount}%</span>}
      <span className="s3d-pricetag-name">{product.nom}</span>
      {product.birlik && <span className="s3d-pricetag-unit">{product.birlik}</span>}
      <span className="s3d-pricetag-price">
        {faqatRaqam(product.narx)} <small>so'm</small>
      </span>
      {discount > 0 && (
        <span className="s3d-pricetag-old">{faqatRaqam(product.eski_narx)} so'm</span>
      )}
      <span className="s3d-pricetag-hint">Bosing – savatga</span>
    </button>
  );
}
