import React, { useState } from 'react';
import { Order, OrderStatus } from '../types';
import { Search, Clock, Truck, Check, Eye, ShoppingBag, ArrowRight, MapPin, Store, AlertCircle, ShoppingCart } from 'lucide-react';
import { motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';

interface ClientPortalProps {
  orders: Order[];
  userOrders: Order[];
  onTrackOrderById: (orderId: string) => void;
  onBackToShop: () => void;
  user: any;
  onLogin: () => void;
  onCancelOrder: (orderId: string) => void;
}

export default function ClientPortal({
  orders,
  userOrders,
  onTrackOrderById,
  onBackToShop,
  user,
  onLogin,
  onCancelOrder,
}: ClientPortalProps) {
  const [searchId, setSearchId] = useState('');
  const [searchError, setSearchError] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) || userOrders.find((o) => o.id === selectedOrderId) || null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchId.trim()) return;

    const found = orders.find((o) => o.id.toLowerCase() === searchId.trim().toLowerCase()) ||
                  userOrders.find((o) => o.id.toLowerCase() === searchId.trim().toLowerCase());
    if (found) {
      setSearchError('');
      setSelectedOrderId(found.id);
    } else {
      setSearchError("Aucune commande trouvée avec cet identifiant. Exemple : MLG-48291-C");
      setSelectedOrderId('');
    }
  };

  const getStatusStepIndex = (status: OrderStatus) => {
    switch (status) {
      case 'en_attente': return 0;
      case 'prepare': return 1;
      case 'en_livraison': return 2;
      case 'recupere': return 3;
      case 'annule': return -1;
      default: return 0;
    }
  };

  const steps = [
    { label: 'Reçue / En attente', desc: 'La commande a bien été enregistrée par notre atelier.', icon: Clock },
    { label: 'Préparée', desc: 'Vos articles ont été soigneusement emballés.', icon: ShoppingBag },
    { label: 'En transit', desc: 'En route avec le coursier ou prête pour le retrait au comptoir.', icon: Truck },
    { label: 'Récupérée / Livrée', desc: 'La commande a été remise en main propre. Merci de votre confiance !', icon: Check },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 animate-fade-in" id="client-portal-container">
      {/* En-tête de section */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="text-[10px] uppercase font-bold tracking-widest text-brand-terracotta bg-brand-terracotta/10 border border-brand-terracotta/25 px-3.5 py-1 rounded-full">
          Espace Client & Suivi en Direct
        </span>
        <h1 className="font-serif text-3xl md:text-4xl font-bold text-brand-slate mt-3 leading-tight">
          Suivez vos achats Maison La Grâce
        </h1>
        <p className="text-brand-sage text-xs md:text-sm mt-2 leading-relaxed">
          Accédez au suivi en temps réel de vos commandes grâce à notre intégration Firebase instantanée.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Colonne Gauche (4 cols): Recherche Rapide & Vos Commandes */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Bloc 1 : Recherche rapide par ID de commande */}
          <div className="bg-white rounded-3xl border border-brand-sand p-6 shadow-xs">
            <h2 className="font-serif text-base font-bold text-brand-slate mb-3.5">
              Recherche directe par numéro
            </h2>
            <form onSubmit={handleSearch} className="space-y-3">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Numéro de commande (ex: MLG-48291-C)"
                  value={searchId}
                  onChange={(e) => setSearchId(e.target.value)}
                  className="w-full pl-4 pr-10 py-3 rounded-xl border border-brand-sand text-xs bg-brand-cream/40 focus:bg-white focus:ring-1 focus:ring-brand-green focus:outline-hidden font-mono font-bold text-brand-slate"
                />
                <button
                  type="submit"
                  className="absolute inset-y-0 right-2 flex items-center text-brand-sage hover:text-brand-slate"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
              {searchError && (
                <p className="text-brand-terracotta text-[10px] font-semibold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{searchError}</span>
                </p>
              )}
              <button
                type="submit"
                className="w-full py-2.5 bg-brand-green hover:bg-brand-slate text-white text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
              >
                Rechercher & Activer le suivi
              </button>
            </form>
          </div>

          {/* Bloc 2 : Vos Commandes (si connecté) */}
          <div className="bg-white rounded-3xl border border-brand-sand p-6 shadow-xs">
            {user ? (
              <div>
                <div className="flex items-center justify-between border-b border-brand-sand pb-3 mb-4">
                  <h3 className="font-serif text-base font-bold text-brand-slate">
                    Historique de vos commandes
                  </h3>
                  <span className="text-[10px] bg-brand-green/10 text-brand-green px-2 py-0.5 rounded-full font-bold">
                    {userOrders.length} commande{userOrders.length > 1 ? 's' : ''}
                  </span>
                </div>

                {userOrders.length === 0 ? (
                  <div className="text-center py-8 text-brand-sage space-y-2">
                    <ShoppingCart className="w-8 h-8 mx-auto text-brand-sand stroke-1" />
                    <p className="text-[11px]">Vous n'avez pas encore passé de commande avec ce compte.</p>
                    <button
                      onClick={onBackToShop}
                      className="text-[10px] text-brand-terracotta font-bold underline uppercase tracking-wider"
                    >
                      Aller à la boutique
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                    {userOrders.map((order) => (
                      <div
                        key={order.id}
                        onClick={() => setSelectedOrderId(order.id)}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer text-left ${
                          selectedOrderId === order.id
                            ? 'border-brand-green bg-brand-sand/35 shadow-xs'
                            : 'border-brand-sand bg-white hover:bg-brand-cream/50'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-mono text-xs font-bold text-brand-slate">{order.id}</span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            order.status === 'recupere'
                              ? 'bg-emerald-100 text-emerald-800'
                              : order.status === 'annule'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-brand-gold/15 text-brand-terracotta'
                          }`}>
                            {order.status === 'en_attente' ? 'En attente' : order.status === 'prepare' ? 'Préparé' : order.status === 'en_livraison' ? 'En livraison' : order.status === 'recupere' ? 'Livré' : 'Annulé'}
                          </span>
                        </div>
                        <div className="mt-2 flex justify-between items-end text-[10px] text-brand-sage">
                          <div>
                            <span className="block text-brand-slate font-medium">{new Date(order.createdAt).toLocaleDateString('fr-FR')}</span>
                            <span className="text-[9px] text-brand-sage">{order.items.length} article(s)</span>
                          </div>
                          <span className="text-xs font-bold text-brand-slate">{order.total} $</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-6 space-y-4">
                <p className="text-xs text-brand-slate leading-relaxed">
                  Connectez-vous avec votre compte Google pour retrouver automatiquement toutes vos commandes passées.
                </p>
                <button
                  onClick={onLogin}
                  className="py-2.5 px-4 bg-brand-green hover:bg-brand-slate text-white text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all w-full cursor-pointer"
                >
                  Se connecter avec Google
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Colonne Droite (7 cols): Timeline interactive de suivi */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-3xl border border-brand-sand p-6 shadow-xs h-full flex flex-col justify-between min-h-[500px]">
            {selectedOrder ? (
              <div className="space-y-6">
                
                {/* En-tête suivi */}
                <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-brand-sand pb-4 gap-2">
                  <div>
                    <span className="text-[9px] font-mono text-brand-sage uppercase">SUIVI EN TEMPS RÉEL</span>
                    <h3 className="font-mono text-base font-bold text-brand-slate flex items-center gap-1.5 mt-0.5">
                      <span>{selectedOrder.id}</span>
                      <span className="text-xs font-serif font-normal text-brand-sage">
                        ({selectedOrder.customerName})
                      </span>
                    </h3>
                  </div>
                  <div className="text-right text-xs">
                    <span className="text-brand-sage">Total commande : </span>
                    <span className="font-bold text-brand-slate text-sm">{selectedOrder.total} $</span>
                  </div>
                </div>

                {/* Timeline animée */}
                {selectedOrder.status === 'annule' ? (
                  <div className="bg-red-55 p-4 rounded-2xl border border-red-200 text-center space-y-2 py-8">
                    <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
                    <h4 className="font-serif text-base font-bold text-red-950">Commande Annulée</h4>
                    <p className="text-xs text-red-700 max-w-md mx-auto">
                      Cette commande a été annulée. Pour toute réclamation ou question, veuillez contacter notre assistance Maison La Grâce.
                    </p>
                  </div>
                ) : (
                  <div className="relative pl-6 space-y-6 border-l-2 border-brand-sand ml-2.5">
                    {steps.map((st, idx) => {
                      const activeIndex = getStatusStepIndex(selectedOrder.status);
                      const isCompleted = idx < activeIndex;
                      const isCurrent = idx === activeIndex;
                      const StepIcon = st.icon;

                      return (
                        <div key={idx} className="relative">
                          {/* Point indicateur */}
                          <div className={`absolute -left-[31px] top-1 w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                            isCompleted
                              ? 'bg-brand-green border-brand-green text-white'
                              : isCurrent
                              ? 'bg-brand-terracotta border-brand-terracotta text-white animate-pulse'
                              : 'bg-white border-brand-sand text-brand-sage'
                          }`}>
                            {(isCompleted || (isCurrent && idx === 3)) && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </div>

                          {/* Contenu étape */}
                          <div className={`transition-all ${isCurrent ? 'opacity-100' : 'opacity-65'}`}>
                            <h4 className={`text-xs uppercase tracking-wider font-bold flex items-center gap-2 ${
                              isCurrent ? 'text-brand-terracotta' : isCompleted ? 'text-brand-green' : 'text-brand-slate'
                            }`}>
                              <StepIcon className="w-3.5 h-3.5" />
                              <span>{st.label}</span>
                              {isCurrent && (
                                <span className="text-[8px] bg-brand-terracotta/10 text-brand-terracotta px-1.5 py-0.5 rounded font-extrabold tracking-normal">
                                  ACTIF
                                </span>
                              )}
                            </h4>
                            <p className="text-[11px] text-brand-sage mt-1 leading-relaxed">
                              {st.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Détails de livraison/retrait & Code QR de retrait */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {/* Détails (8 colonnes sur large) */}
                  <div className="md:col-span-8 bg-brand-cream/40 border border-brand-sand/60 p-4 rounded-2xl text-xs flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-[9px] uppercase font-bold text-brand-sage block">Mode de collecte</span>
                      <div className="flex items-center gap-1.5 text-brand-slate font-semibold">
                        {selectedOrder.deliveryMethod === 'guichet' ? (
                          <>
                            <Store className="w-4 h-4 text-brand-terracotta" />
                            <span>Retrait au Guichet Express</span>
                          </>
                        ) : (
                          <>
                            <Truck className="w-4 h-4 text-brand-terracotta" />
                            <span>Livraison à Domicile</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[9px] uppercase font-bold text-brand-sage block">Adresse / Point de retrait</span>
                      <p className="text-brand-slate leading-normal">
                        {selectedOrder.deliveryMethod === 'guichet'
                          ? "Atelier Maison La Grâce — Boulevard du 30 Juin, Kinshasa"
                          : selectedOrder.deliveryAddress || "Adresse non fournie"}
                      </p>
                    </div>
                  </div>

                  {/* Code QR (4 colonnes sur large, centré) */}
                  <div className="md:col-span-4 bg-white border border-brand-sand/70 rounded-2xl p-3 flex flex-col items-center justify-center text-center shadow-xs">
                    <span className="text-[8px] uppercase font-extrabold tracking-wider text-brand-terracotta bg-brand-terracotta/10 px-2 py-0.5 rounded-full mb-2">
                      Code QR de Retrait
                    </span>
                    <div className="p-1.5 bg-white border border-brand-sand/55 rounded-xl shadow-inner mb-1.5 flex items-center justify-center">
                      <QRCodeSVG
                        value={selectedOrder.id}
                        size={84}
                        bgColor={"#ffffff"}
                        fgColor={"#1c1917"}
                        level={"H"}
                        includeMargin={true}
                      />
                    </div>
                    <span className="font-mono text-[9px] font-bold text-brand-slate block select-all">
                      {selectedOrder.id}
                    </span>
                  </div>
                </div>

                {/* Articles commandés */}
                <div>
                  <span className="text-[10px] uppercase font-bold text-brand-sage tracking-wider block mb-2.5">Articles inclus :</span>
                  <div className="border border-brand-sand rounded-xl overflow-hidden divide-y divide-brand-sand max-h-[160px] overflow-y-auto">
                    {selectedOrder.items.map((item, idx) => (
                      <div key={idx} className="p-2.5 bg-white flex items-center gap-3 text-xs">
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          referrerPolicy="no-referrer"
                          className="w-8 h-10 object-cover rounded-md bg-brand-cream"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="font-semibold text-brand-slate block truncate">{item.product.name}</span>
                          <span className="text-[9px] text-brand-sage block mt-0.5">
                            {item.selectedSize ? `Taille: ${item.selectedSize}` : ''}
                            {item.selectedColor ? ` | Couleur: ${item.selectedColor}` : ''}
                            {` | Qté: ${item.quantity}`}
                          </span>
                        </div>
                        <div className="font-bold text-brand-slate flex-shrink-0 text-right">
                          {(item.product.price * item.quantity).toLocaleString('fr-FR')} $
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Annulation de commande par le client */}
                {selectedOrder.status === 'en_attente' && (
                  <div className="border-t border-brand-sand pt-4 flex justify-end">
                    <button
                      onClick={() => {
                        if (confirm("Voulez-vous vraiment annuler votre commande ? Cette action est irréversible.")) {
                          onCancelOrder(selectedOrder.id);
                        }
                      }}
                      className="py-2 px-3 border border-red-200 hover:bg-red-55 text-red-600 text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                    >
                      Annuler la commande
                    </button>
                  </div>
                )}

              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center py-16 text-brand-sage">
                <ShoppingCart className="w-16 h-16 mb-4 stroke-1 text-brand-sand" />
                <h3 className="font-serif text-lg text-brand-slate font-medium mb-1">Aucune commande sélectionnée</h3>
                <p className="text-xs text-brand-sage max-w-sm">
                  Sélectionnez une commande dans votre historique ou recherchez-la directement par son identifiant pour suivre sa préparation en temps réel.
                </p>
              </div>
            )}

            <div className="mt-6 pt-4 border-t border-brand-sand flex justify-between items-center text-xs">
              <button
                onClick={onBackToShop}
                className="text-brand-green font-bold uppercase tracking-wider hover:text-brand-slate"
              >
                ← Continuer mes achats
              </button>
              <div className="flex items-center gap-1.5 text-[10px] text-brand-sage">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                <span>Base de données Firestore Connectée</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
