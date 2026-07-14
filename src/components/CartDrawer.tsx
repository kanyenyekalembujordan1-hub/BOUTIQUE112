import { CartItem } from '../types';
import { X, Plus, Minus, Trash2, ArrowRight, ShoppingBag, Store, Truck } from 'lucide-react';
import { motion } from 'motion/react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (index: number, newQty: number) => void;
  onRemoveItem: (index: number) => void;
  deliveryMethod: 'guichet' | 'livraison';
  onChangeDeliveryMethod: (method: 'guichet' | 'livraison') => void;
  onProceedToCheckout: () => void;
}

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  deliveryMethod,
  onChangeDeliveryMethod,
  onProceedToCheckout,
}: CartDrawerProps) {
  if (!isOpen) return null;

  // Calculs financiers
  const subtotal = cartItems.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  
  // Économies réalisées grâce aux soldes
  const totalSavings = cartItems.reduce((acc, item) => {
    if (item.product.originalPrice) {
      return acc + (item.product.originalPrice - item.product.price) * item.quantity;
    }
    return acc;
  }, 0);

  const deliveryFee = deliveryMethod === 'livraison' ? 5 : 0;
  const finalTotal = subtotal + deliveryFee;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" id="cart-drawer-container">
      {/* Arrière-plan flouté */}
      <motion.div
        className="absolute inset-0 bg-stone-900/40 backdrop-blur-xs transition-opacity"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <motion.div
          id="cart-drawer-panel"
          className="w-screen max-w-md bg-white flex flex-col shadow-2xl rounded-l-3xl border-l border-stone-100 overflow-hidden"
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        >
          {/* Header */}
          <div className="px-6 py-5 border-b border-stone-100 flex items-center justify-between bg-stone-50">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-stone-800" />
              <h2 className="font-serif text-lg font-semibold text-stone-900">Votre Panier</h2>
              <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-2 py-0.5 rounded-full">
                {cartItems.reduce((sum, i) => sum + i.quantity, 0)}
              </span>
            </div>
            <button
              id="close-cart-btn"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-stone-200 transition-colors text-stone-500 hover:text-stone-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Liste des articles */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {cartItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-16 h-16 bg-stone-50 rounded-full flex items-center justify-center mb-4 border border-stone-100 text-stone-400">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h3 className="font-serif text-lg text-stone-700 font-medium">Panier vide</h3>
                <p className="text-sm text-stone-500 mt-1 max-w-[240px]">
                  Explorez nos collections Maison La Grâce pour y ajouter de magnifiques articles !
                </p>
                <button
                  id="start-shopping-btn"
                  onClick={onClose}
                  className="mt-6 px-5 py-2 bg-stone-900 text-white font-medium rounded-xl text-xs hover:bg-stone-800 transition-colors"
                >
                  Découvrir les vêtements
                </button>
              </div>
            ) : (
              cartItems.map((item, index) => (
                <div
                  id={`cart-item-${index}`}
                  key={`${item.product.id}-${item.selectedSize}-${item.selectedColor}-${index}`}
                  className="flex gap-4 p-3 rounded-xl border border-stone-100 hover:bg-stone-50 transition-colors"
                >
                  {/* Photo produit */}
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-24 object-cover rounded-lg bg-stone-50 flex-shrink-0"
                  />

                  {/* Détails produit */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <h4 className="font-serif text-sm font-medium text-stone-900 line-clamp-1">
                          {item.product.name}
                        </h4>
                        <button
                          id={`delete-cart-item-${index}`}
                          onClick={() => onRemoveItem(index)}
                          className="p-1 rounded text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Caractéristiques sélectionnées */}
                      <div className="flex flex-wrap gap-2 mt-1">
                        {item.selectedSize && (
                          <span className="text-[10px] bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded font-semibold">
                            Taille: {item.selectedSize}
                          </span>
                        )}
                        {item.selectedColor && (
                          <span className="text-[10px] bg-amber-50 text-amber-800 px-1.5 py-0.5 rounded font-medium">
                            {item.selectedColor}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Prix et Quantité */}
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-semibold text-stone-900">
                          {item.product.price} $
                        </span>
                        {item.product.originalPrice && (
                          <span className="text-xs text-stone-400 line-through">
                            {item.product.originalPrice} $
                          </span>
                        )}
                      </div>

                      {/* Sélecteur de quantité */}
                      <div className="flex items-center border border-stone-200 rounded-lg overflow-hidden bg-white">
                        <button
                          id={`minus-qty-btn-${index}`}
                          onClick={() => onUpdateQuantity(index, item.quantity - 1)}
                          className="px-2 py-1 text-stone-500 hover:bg-stone-100 transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold text-stone-700">
                          {item.quantity}
                        </span>
                        <button
                          id={`plus-qty-btn-${index}`}
                          onClick={() => onUpdateQuantity(index, item.quantity + 1)}
                          className="px-2 py-1 text-stone-500 hover:bg-stone-100 transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pied du Panier (Détails de facturation et options) */}
          {cartItems.length > 0 && (
            <div className="border-t border-stone-100 p-6 bg-stone-50 space-y-4">
              {/* Choix du mode de livraison */}
              <div>
                <span className="text-xs font-semibold text-stone-700 block mb-2">
                  Mode de récupération :
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    id="delivery-guichet-btn"
                    onClick={() => onChangeDeliveryMethod('guichet')}
                    className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all text-center ${
                      deliveryMethod === 'guichet'
                        ? 'border-stone-900 bg-stone-900 text-white shadow-xs'
                        : 'border-stone-200 bg-white text-stone-600 hover:border-stone-400'
                    }`}
                  >
                    <Store className="w-4 h-4" />
                    <div className="text-left">
                      <span className="text-xs font-semibold block leading-tight">Retrait Guichet</span>
                      <span className="text-[10px] opacity-80 block mt-0.5">Gratuit • Immédiat</span>
                    </div>
                  </button>

                  <button
                    id="delivery-livraison-btn"
                    onClick={() => onChangeDeliveryMethod('livraison')}
                    className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all text-center ${
                      deliveryMethod === 'livraison'
                        ? 'border-stone-900 bg-stone-900 text-white shadow-xs'
                        : 'border-stone-200 bg-white text-stone-600 hover:border-stone-400'
                    }`}
                  >
                    <Truck className="w-4 h-4" />
                    <div className="text-left">
                      <span className="text-xs font-semibold block leading-tight">Par coursier</span>
                      <span className="text-[10px] opacity-80 block mt-0.5">5,00 $ • 24h/48h</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Détail du solde */}
              <div className="space-y-1.5 pt-2 border-t border-stone-200">
                <div className="flex justify-between text-xs text-stone-600">
                  <span>Sous-total</span>
                  <span>{subtotal.toLocaleString('fr-FR')} $</span>
                </div>
                {totalSavings > 0 && (
                  <div className="flex justify-between text-xs text-emerald-600 font-medium">
                    <span>Soldes & Économies</span>
                    <span>-{totalSavings.toLocaleString('fr-FR')} $</span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-stone-600">
                  <span>Option de livraison</span>
                  <span>{deliveryFee === 0 ? 'Gratuit' : `${deliveryFee.toFixed(2)} $`}</span>
                </div>
                
                {/* Solde des achats (Total) */}
                <div className="flex justify-between text-base font-serif font-bold text-stone-900 pt-1.5 border-t border-dashed border-stone-200">
                  <span>Solde de vos achats :</span>
                  <span className="text-lg text-amber-800">{finalTotal.toLocaleString('fr-FR')} $</span>
                </div>
              </div>

              {/* Bouton de validation */}
              <button
                id="checkout-proceed-btn"
                onClick={onProceedToCheckout}
                className="w-full bg-stone-900 text-white rounded-xl py-3.5 text-xs font-semibold tracking-wider flex items-center justify-center gap-2 hover:bg-stone-800 active:scale-[0.99] transition-all shadow-md cursor-pointer"
              >
                <span>Finaliser ma commande</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
