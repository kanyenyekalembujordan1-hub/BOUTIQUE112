import React, { useState } from 'react';
import { CartItem, PaymentSettings } from '../types';
import { User, Phone, MapPin, ChevronLeft, ShoppingBag, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';

interface CheckoutFormProps {
  cartItems: CartItem[];
  deliveryMethod: 'guichet' | 'livraison';
  onBackToShop: () => void;
  onPlaceOrder: (details: {
    customerName: string;
    customerPhone: string;
    deliveryAddress?: string;
    paymentMethod: 'especes' | 'mobile_money' | 'carte';
  }) => void;
  paymentSettings?: PaymentSettings;
}

export default function CheckoutForm({
  cartItems,
  deliveryMethod,
  onBackToShop,
  onPlaceOrder,
  paymentSettings,
}: CheckoutFormProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'especes' | 'mobile_money' | 'carte'>('especes');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const subtotal = cartItems.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const deliveryFee = deliveryMethod === 'livraison' ? 5 : 0;
  const total = subtotal + deliveryFee;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { [key: string]: string } = {};

    if (!customerName.trim()) {
      newErrors.customerName = 'Veuillez saisir votre nom complet.';
    }
    if (!customerPhone.trim()) {
      newErrors.customerPhone = 'Un numéro de téléphone valide est requis.';
    } else if (customerPhone.trim().length < 8) {
      newErrors.customerPhone = 'Le numéro de téléphone doit contenir au moins 8 chiffres.';
    }
    if (deliveryMethod === 'livraison' && !deliveryAddress.trim()) {
      newErrors.deliveryAddress = 'Veuillez préciser une adresse de livraison.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    // Simulation de validation
    setTimeout(() => {
      onPlaceOrder({
        customerName,
        customerPhone,
        deliveryAddress: deliveryMethod === 'livraison' ? deliveryAddress : undefined,
        paymentMethod,
      });
      setIsSubmitting(false);
    }, 1200);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 animate-fade-in" id="checkout-form-container text-left">
      {/* Bouton Retour */}
      <button
        id="back-to-shop-btn"
        onClick={onBackToShop}
        className="flex items-center gap-2 text-brand-sage hover:text-brand-slate font-bold text-xs uppercase tracking-wider mb-6 transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>Retour aux collections</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
        {/* Formulaire de facturation (Gauche) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-brand-sand p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-2xl font-bold text-brand-slate mb-2">Finaliser votre commande</h2>
          <p className="text-brand-sage text-xs mb-6 leading-relaxed">
            Renseignez vos coordonnées pour valider instantanément vos achats chez Maison La Grâce.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Nom */}
            <div>
              <label htmlFor="customerName" className="block text-[10px] font-bold text-brand-sage uppercase tracking-wider mb-1.5">
                Nom complet *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-brand-sage">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  id="customerName"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex: Jordan Kalembu"
                  className={`w-full pl-10 pr-4 py-3 rounded-xl border text-xs text-brand-slate bg-brand-cream/35 focus:bg-white focus:ring-1 focus:ring-brand-green focus:outline-hidden transition-all ${
                    errors.customerName ? 'border-red-400' : 'border-brand-sand'
                  }`}
                />
              </div>
              {errors.customerName && (
                <p className="text-xs text-red-500 mt-1">{errors.customerName}</p>
              )}
            </div>

            {/* Téléphone */}
            <div>
              <label htmlFor="customerPhone" className="block text-[10px] font-bold text-brand-sage uppercase tracking-wider mb-1.5">
                Téléphone *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-brand-sage">
                  <Phone className="w-4 h-4" />
                </span>
                <input
                  type="tel"
                  id="customerPhone"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Ex: +243 890 000 000"
                  className={`w-full pl-10 pr-4 py-3 rounded-xl border text-xs text-brand-slate bg-brand-cream/35 focus:bg-white focus:ring-1 focus:ring-brand-green focus:outline-hidden transition-all ${
                    errors.customerPhone ? 'border-red-400' : 'border-brand-sand'
                  }`}
                />
              </div>
              {errors.customerPhone && (
                <p className="text-xs text-red-500 mt-1">{errors.customerPhone}</p>
              )}
            </div>

            {/* Adresse de livraison (si applicable) */}
            {deliveryMethod === 'livraison' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <label htmlFor="deliveryAddress" className="block text-[10px] font-bold text-brand-sage uppercase tracking-wider mb-1.5">
                  Adresse complète de livraison *
                </label>
                <div className="relative">
                  <span className="absolute top-3.5 left-3.5 text-brand-sage">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <textarea
                    id="deliveryAddress"
                    rows={3}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Quartier, Avenue, Numéro de maison, Ville, Repères de livraison..."
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border text-xs text-brand-slate bg-brand-cream/35 focus:bg-white focus:ring-1 focus:ring-brand-green focus:outline-hidden transition-all ${
                      errors.deliveryAddress ? 'border-red-400' : 'border-brand-sand'
                    }`}
                  />
                </div>
                {errors.deliveryAddress && (
                  <p className="text-xs text-red-500 mt-1">{errors.deliveryAddress}</p>
                )}
              </motion.div>
            )}

            {/* Mode de paiement */}
            <div>
              <span className="block text-[10px] font-bold text-brand-sage uppercase tracking-wider mb-2">
                Mode de règlement privilégié :
              </span>
              <div className="space-y-2 text-xs">
                <label
                  id="pay-especes-label"
                  className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                    paymentMethod === 'especes'
                      ? 'border-brand-slate bg-brand-sand/15 font-medium'
                      : 'border-brand-sand hover:bg-brand-cream/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="payment_method"
                      value="especes"
                      checked={paymentMethod === 'especes'}
                      onChange={() => setPaymentMethod('especes')}
                      className="accent-brand-slate"
                    />
                    <div>
                      <span className="text-xs font-bold block text-brand-slate">
                        {deliveryMethod === 'guichet' ? 'Espèces au guichet' : 'Espèces au coursier'}
                      </span>
                      <span className="text-[10px] text-brand-sage block mt-0.5">
                        Payer au moment de récupérer physiquement les articles
                      </span>
                    </div>
                  </div>
                  <span className="text-[9px] uppercase font-bold text-brand-slate bg-brand-sand/40 px-2.5 py-0.5 rounded">
                    Sur Place
                  </span>
                </label>

                <label
                  id="pay-money-label"
                  className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                    paymentMethod === 'mobile_money'
                      ? 'border-brand-slate bg-brand-sand/15 font-medium'
                      : 'border-brand-sand hover:bg-brand-cream/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="payment_method"
                      value="mobile_money"
                      checked={paymentMethod === 'mobile_money'}
                      onChange={() => setPaymentMethod('mobile_money')}
                      className="accent-brand-slate"
                    />
                    <div>
                      <span className="text-xs font-bold block text-brand-slate">Mobile Money</span>
                      <span className="text-[10px] text-brand-sage block mt-0.5">
                        Orange Money, Airtel Money, M-Pesa, Wave, MTN Pay
                      </span>
                    </div>
                  </div>
                  <span className="text-[9px] uppercase font-bold text-brand-terracotta bg-brand-terracotta/10 px-2.5 py-0.5 rounded">
                    Instantané
                  </span>
                </label>

                {paymentMethod === 'mobile_money' && (
                  <div className="mt-2 ml-2 p-4 bg-brand-cream/30 border border-brand-sand rounded-xl space-y-3 text-xs animate-fade-in" id="mobile-money-details-box">
                    <p className="font-semibold text-[11px] text-brand-slate uppercase tracking-wider">
                      Numéros de paiement mobile du gérant :
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      {paymentSettings?.airtelMoney && (
                        <div className="flex justify-between items-center bg-white/70 px-2.5 py-1.5 rounded-lg border border-brand-sand/30">
                          <span className="text-brand-sage font-medium">Airtel Money :</span>
                          <span className="font-mono font-bold text-brand-slate">{paymentSettings.airtelMoney}</span>
                        </div>
                      )}
                      {paymentSettings?.orangeMoney && (
                        <div className="flex justify-between items-center bg-white/70 px-2.5 py-1.5 rounded-lg border border-brand-sand/30">
                          <span className="text-brand-sage font-medium">Orange Money :</span>
                          <span className="font-mono font-bold text-brand-slate">{paymentSettings.orangeMoney}</span>
                        </div>
                      )}
                      {paymentSettings?.mpesa && (
                        <div className="flex justify-between items-center bg-white/70 px-2.5 py-1.5 rounded-lg border border-brand-sand/30">
                          <span className="text-brand-sage font-medium">M-Pesa :</span>
                          <span className="font-mono font-bold text-brand-slate">{paymentSettings.mpesa}</span>
                        </div>
                      )}
                      {paymentSettings?.wave && (
                        <div className="flex justify-between items-center bg-white/70 px-2.5 py-1.5 rounded-lg border border-brand-sand/30">
                          <span className="text-brand-sage font-medium">Wave :</span>
                          <span className="font-mono font-bold text-brand-slate">{paymentSettings.wave}</span>
                        </div>
                      )}
                      {paymentSettings?.mtnPay && (
                        <div className="flex justify-between items-center bg-white/70 px-2.5 py-1.5 rounded-lg border border-brand-sand/30">
                          <span className="text-brand-sage font-medium">MTN Pay :</span>
                          <span className="font-mono font-bold text-brand-slate">{paymentSettings.mtnPay}</span>
                        </div>
                      )}
                    </div>
                    <p className="text-[10px] text-brand-sage italic leading-normal">
                      * Veuillez effectuer le transfert vers l'un des comptes du gérant ci-dessus avant de valider. Le gérant confirmera votre paiement lors de la livraison ou du retrait de votre commande.
                    </p>
                  </div>
                )}

                <label
                  id="pay-carte-label"
                  className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                    paymentMethod === 'carte'
                      ? 'border-brand-slate bg-brand-sand/15 font-medium'
                      : 'border-brand-sand hover:bg-brand-cream/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="payment_method"
                      value="carte"
                      checked={paymentMethod === 'carte'}
                      onChange={() => setPaymentMethod('carte')}
                      className="accent-brand-slate"
                    />
                    <div>
                      <span className="text-xs font-bold block text-brand-slate">Carte Bancaire / Visa</span>
                      <span className="text-[10px] text-brand-sage block mt-0.5">
                        Visa, Mastercard, ou cartes locales de paiement
                      </span>
                    </div>
                  </div>
                  <span className="text-[9px] uppercase font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded">
                    Sécurisé
                  </span>
                </label>
              </div>
            </div>

            {/* Bouton de soumission */}
            <button
              id="confirm-checkout-btn"
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-brand-green hover:bg-brand-slate text-white rounded-2xl py-3.5 font-bold text-xs tracking-wider uppercase active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-sm disabled:bg-brand-sand disabled:text-brand-sage disabled:cursor-not-allowed mt-4 cursor-pointer animate-pulse"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Traitement en cours...</span>
                </div>
              ) : (
                <>
                  <ShieldCheck className="w-4.5 h-4.5" />
                  <span>Confirmer & Obtenir mon code QR</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Panneau Récapitulatif du Solde (Droite) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-brand-slate text-brand-cream rounded-3xl p-6 shadow-sm border border-brand-sand/10">
            <h3 className="font-serif text-lg font-bold border-b border-brand-cream/15 pb-3 mb-4 text-brand-cream">
              Solde de vos achats
            </h3>

            {/* Articles dans le récap */}
            <div className="space-y-3.5 max-h-64 overflow-y-auto pr-1">
              {cartItems.map((item, idx) => (
                <div key={idx} className="flex gap-3 justify-between items-start text-xs text-brand-sand">
                  <div className="flex-1 min-w-0">
                    <span className="font-bold block truncate text-brand-cream">
                      {item.product.name}
                    </span>
                    <span className="text-[10px] text-brand-sand/70 block mt-0.5">
                      {item.selectedSize ? `Taille: ${item.selectedSize}` : ''} 
                      {item.selectedColor ? ` | ${item.selectedColor}` : ''}
                      {` | Qté: ${item.quantity}`}
                    </span>
                  </div>
                  <span className="font-bold text-brand-cream flex-shrink-0">
                    {(item.product.price * item.quantity).toLocaleString('fr-FR')} $
                  </span>
                </div>
              ))}
            </div>

            {/* Calculs financiers */}
            <div className="border-t border-brand-cream/15 pt-4 mt-4 space-y-2 text-xs">
              <div className="flex justify-between text-brand-sand/75">
                <span>Sous-total articles</span>
                <span>{subtotal.toLocaleString('fr-FR')} $</span>
              </div>
              
              {/* Économies des Soldes */}
              {cartItems.reduce((acc, item) => acc + (item.product.originalPrice ? (item.product.originalPrice - item.product.price) * item.quantity : 0), 0) > 0 && (
                <div className="flex justify-between text-brand-gold font-bold">
                  <span>Solde / Promotion Maison La Grâce</span>
                  <span>
                    -{cartItems.reduce((acc, item) => acc + (item.product.originalPrice ? (item.product.originalPrice - item.product.price) * item.quantity : 0), 0).toLocaleString('fr-FR')} $
                  </span>
                </div>
              )}

              <div className="flex justify-between text-brand-sand/75">
                <span>Mode: {deliveryMethod === 'guichet' ? 'Retrait au guichet' : 'Livraison par coursier'}</span>
                <span>{deliveryFee === 0 ? 'Gratuit' : `${deliveryFee.toFixed(2)} $`}</span>
              </div>

              {/* Solde final */}
              <div className="flex justify-between items-center text-brand-cream font-serif font-bold text-base pt-3 border-t border-dashed border-brand-cream/20 mt-3">
                <span className="text-sm">Total à payer :</span>
                <span className="text-xl text-brand-gold">{total.toLocaleString('fr-FR')} $</span>
              </div>
            </div>
          </div>

          {/* Note de sécurité */}
          <div className="bg-white rounded-3xl p-5 border border-brand-sand flex items-start gap-3">
            <ShoppingBag className="w-5 h-5 text-brand-terracotta flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-brand-slate">Retrait sécurisé par QR Code</h4>
              <p className="text-[11px] text-brand-sage mt-0.5 leading-normal">
                Après confirmation, un code QR exclusif sera généré instantanément. Présentez-le simplement au coursier ou au guichet physique pour retirer vos vêtements en toute simplicité.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
