import React, { useState } from 'react';
import { Product, CartItem } from '../types';
import { Star, ShoppingBag, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ProductCardProps {
  product: Product;
  onAddToCart: (item: CartItem) => void;
  onQuickView: (product: Product) => void;
  key?: React.Key;
}

export default function ProductCard({ product, onAddToCart, onQuickView }: ProductCardProps) {
  const [selectedSize, setSelectedSize] = useState<string>(product.sizes ? product.sizes[0] : '');
  const [selectedColor, setSelectedColor] = useState<string>(product.colors ? product.colors[0] : '');
  const [addedFeedback, setAddedFeedback] = useState<boolean>(false);

  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation(); // Évite d'ouvrir la vue rapide
    onAddToCart({
      product,
      quantity: 1,
      selectedSize: selectedSize || undefined,
      selectedColor: selectedColor || undefined,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
  };

  return (
    <motion.div
      id={`product-card-${product.id}`}
      className="group bg-white rounded-2xl border border-stone-100 overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 flex flex-col h-full"
      whileHover={{ y: -4 }}
      onClick={() => onQuickView(product)}
    >
      {/* Conteneur de l'image */}
      <div className="relative aspect-5/6 bg-stone-50 overflow-hidden cursor-pointer">
        <img
          src={product.image}
          alt={product.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
        />
        
        {/* Badge de promotion (Soldes) */}
        {product.originalPrice && (
          <span className="absolute top-3 left-3 bg-red-600 text-white text-xs font-semibold px-2.5 py-1 rounded-full uppercase tracking-wider shadow-xs">
            -{discountPercent}% Solde
          </span>
        )}

        {/* Note étoilée rapide */}
        <div className="absolute bottom-3 right-3 bg-white/90 backdrop-blur-xs px-2 py-0.5 rounded-md flex items-center gap-1 text-[11px] font-medium text-stone-700">
          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
          <span>{product.rating}</span>
        </div>
      </div>

      {/* Contenu textuel */}
      <div className="p-4 flex flex-col flex-grow">
        <span className="text-[10px] uppercase tracking-widest text-stone-400 font-semibold mb-1">
          {product.category === 'vetements' ? 'Vêtement' : 'Accessoire'}
        </span>
        <h3 className="font-serif text-base text-stone-800 font-medium line-clamp-1 group-hover:text-amber-700 transition-colors cursor-pointer">
          {product.name}
        </h3>
        <p className="text-xs text-stone-500 line-clamp-2 mt-1 mb-3 flex-grow">
          {product.description}
        </p>

        {/* Options de tailles (si dispo) */}
        {product.sizes && product.sizes.length > 0 && (
          <div className="mb-3" onClick={(e) => e.stopPropagation()}>
            <span className="text-[10px] text-stone-400 font-medium block mb-1">Taille</span>
            <div className="flex flex-wrap gap-1">
              {product.sizes.map((sz) => (
                <button
                  id={`size-btn-${product.id}-${sz}`}
                  key={sz}
                  onClick={() => setSelectedSize(sz)}
                  className={`w-7 h-7 text-[10px] font-semibold rounded-md border flex items-center justify-center transition-all ${
                    selectedSize === sz
                      ? 'border-stone-800 bg-stone-800 text-white'
                      : 'border-stone-200 text-stone-600 hover:border-stone-400'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Options de couleurs (si dispo) */}
        {product.colors && product.colors.length > 0 && (
          <div className="mb-4" onClick={(e) => e.stopPropagation()}>
            <span className="text-[10px] text-stone-400 font-medium block mb-1">Couleur</span>
            <div className="flex flex-wrap gap-1.5">
              {product.colors.map((col) => (
                <button
                  id={`color-btn-${product.id}-${col}`}
                  key={col}
                  onClick={() => setSelectedColor(col)}
                  className={`px-2 py-0.5 text-[10px] rounded-full border transition-all ${
                    selectedColor === col
                      ? 'border-stone-800 bg-stone-100 text-stone-800 font-semibold'
                      : 'border-stone-200 text-stone-500 hover:border-stone-400 bg-white'
                  }`}
                >
                  {col}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Prix et bouton Ajouter */}
        <div className="flex items-center justify-between pt-2 border-t border-stone-100 mt-auto">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-stone-900 text-base">
                {product.price.toLocaleString('fr-FR')} $
              </span>
              {product.originalPrice && (
                <span className="text-xs text-stone-400 line-through">
                  {product.originalPrice.toLocaleString('fr-FR')} $
                </span>
              )}
            </div>
          </div>

          <button
            id={`add-to-cart-btn-${product.id}`}
            onClick={handleAdd}
            disabled={!product.inStock}
            className={`flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${
              addedFeedback
                ? 'bg-emerald-600 text-white'
                : 'bg-stone-900 text-white hover:bg-stone-800 active:scale-95'
            } disabled:bg-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed`}
          >
            <AnimatePresence mode="wait">
              {addedFeedback ? (
                <motion.div
                  key="check"
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  className="flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Ajouté</span>
                </motion.div>
              ) : (
                <motion.div
                  key="cart"
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  className="flex items-center gap-1"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Panier</span>
                </motion.div>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
