import { useState } from 'react';
import { Order } from '../types';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, MapPin, Phone, User, Calendar, Printer, ExternalLink, RefreshCw, ShoppingBag, FileDown } from 'lucide-react';
import { motion } from 'motion/react';

interface OrderReceiptProps {
  order: Order;
  onNewOrder: () => void;
  onGoToStaffPortal: (orderId: string) => void;
}

export default function OrderReceipt({ order, onNewOrder, onGoToStaffPortal }: OrderReceiptProps) {
  // Calcul du nombre total d'articles
  const totalItemsCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const [showPdfTip, setShowPdfTip] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    setShowPdfTip(true);
    setTimeout(() => {
      window.print();
    }, 400);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 animate-fade-in" id="order-receipt-container">
      {/* Félicitations et statut */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-50 rounded-full mb-3 border border-emerald-100 text-emerald-600">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="font-serif text-3xl font-bold text-stone-900">Commande Confirmée !</h2>
        <p className="text-stone-500 text-sm mt-1.5 max-w-md mx-auto">
          Merci d'avoir choisi <strong className="text-stone-850 font-serif font-medium">Maison La Grâce</strong>. Votre commande a été enregistrée avec succès.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        
        {/* Ticket de caisse / Facture (Gauche) */}
        <div className="md:col-span-7 bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden" id="printable-receipt">
          {/* Header de la facture */}
          <div className="p-6 bg-stone-50 border-b border-stone-200 text-center relative">
            <div className="absolute top-4 left-4 text-[10px] font-mono text-stone-400 bg-stone-200/50 px-1.5 py-0.5 rounded uppercase">
              Facture Officielle
            </div>
            <h1 className="font-serif text-xl font-bold uppercase tracking-widest text-stone-900 mt-2">
              Maison La Grâce
            </h1>
            <p className="text-[10px] text-stone-400 uppercase tracking-widest mt-0.5">Vêtements & Accessoires de Mode</p>
            
            <div className="grid grid-cols-2 gap-2 mt-6 text-left text-xs pt-4 border-t border-stone-200/80">
              <div>
                <span className="text-stone-400 text-[10px] uppercase font-semibold block">Commande N°</span>
                <span className="font-mono font-bold text-stone-800">{order.id}</span>
              </div>
              <div className="text-right">
                <span className="text-stone-400 text-[10px] uppercase font-semibold block">Date</span>
                <span className="text-stone-700 flex items-center justify-end gap-1 font-medium">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(order.createdAt).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Corps de la facture */}
          <div className="p-6 space-y-5">
            {/* Infos client */}
            <div className="bg-stone-50 p-4 rounded-xl space-y-2 border border-stone-100 text-xs text-stone-700">
              <div className="flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
                <span className="font-semibold">{order.customerName}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-stone-500 flex-shrink-0" />
                <span>{order.customerPhone}</span>
              </div>
              <div className="flex items-start gap-2 pt-1 border-t border-stone-200/50 mt-1">
                <MapPin className="w-3.5 h-3.5 text-stone-500 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block text-stone-800">
                    {order.deliveryMethod === 'guichet' ? 'Retrait en Guichet' : 'Livraison à domicile'}
                  </span>
                  {order.deliveryAddress && (
                    <span className="text-stone-500 block mt-0.5 leading-normal">{order.deliveryAddress}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Détail des produits commandés */}
            <div>
              <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider block mb-2">Détail des articles ({totalItemsCount})</span>
              <div className="divide-y divide-stone-100">
                {order.items.map((item, idx) => (
                  <div key={idx} className="py-3 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0 flex-1">
                      <span className="font-medium text-stone-800 block truncate">{item.product.name}</span>
                      <span className="text-[10px] text-stone-400 block mt-0.5">
                        {item.selectedSize ? `Taille: ${item.selectedSize}` : ''}
                        {item.selectedColor ? ` | Couleur: ${item.selectedColor}` : ''}
                        {` | Qté: ${item.quantity}`}
                      </span>
                    </div>
                    <div className="text-right font-semibold text-stone-800 flex-shrink-0">
                      {(item.product.price * item.quantity).toLocaleString('fr-FR')} $
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Calcul final - Solde de ses achats */}
            <div className="border-t border-stone-200 pt-4 space-y-2 text-xs">
              <div className="flex justify-between text-stone-500">
                <span>Sous-total articles</span>
                <span>{order.subtotal.toLocaleString('fr-FR')} $</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Remises & Soldes</span>
                  <span>-{order.discount.toLocaleString('fr-FR')} $</span>
                </div>
              )}
              <div className="flex justify-between text-stone-500">
                <span>Frais de {order.deliveryMethod === 'guichet' ? 'retrait' : 'livraison'}</span>
                <span>{order.deliveryFee === 0 ? 'Gratuit' : `${order.deliveryFee.toFixed(2)} $`}</span>
              </div>
              
              <div className="flex justify-between text-stone-500">
                <span>Mode de paiement</span>
                <span className="font-semibold text-stone-700 uppercase">
                  {order.paymentMethod === 'especes'
                    ? 'Espèces'
                    : order.paymentMethod === 'mobile_money'
                    ? 'Mobile Money'
                    : 'Carte Bancaire'}
                </span>
              </div>

              {/* Solde des achats total */}
              <div className="flex justify-between items-center text-stone-950 font-serif font-bold text-base pt-3 border-t border-dashed border-stone-200/80 mt-2">
                <span>Solde de vos achats :</span>
                <span className="text-xl text-amber-800">{order.total.toLocaleString('fr-FR')} $</span>
              </div>

              {/* Statut de paiement */}
              <div className="flex justify-between items-center text-[11px] pt-1.5">
                <span className="text-stone-400">Statut du paiement :</span>
                <span className={`px-2 py-0.5 rounded-full font-semibold ${
                  order.paymentStatus === 'paye'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {order.paymentStatus === 'paye' ? 'Payé' : 'À régler à la livraison/comptoir'}
                </span>
              </div>
            </div>
          </div>

          {/* Dotted border line for receipt aesthetic */}
          <div className="h-2 bg-radial-dots bg-repeat-x bg-[length:12px_8px] border-b border-stone-100" />
        </div>

        {/* Le Code QR de retrait/livraison (Droite) */}
        <div className="md:col-span-5 flex flex-col gap-6">
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm text-center">
            <span className="text-[10px] uppercase font-extrabold tracking-widest text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full inline-block mb-3">
              Code QR de Retrait
            </span>
            <h3 className="font-serif text-lg font-bold text-stone-900 mb-1">Votre Sésame de Collecte</h3>
            <p className="text-xs text-stone-500 mb-5 leading-normal">
              Présentez ce code QR au guichet en magasin (ou au livreur en cas de livraison à domicile) pour récupérer immédiatement vos vêtements et accessoires.
            </p>

            {/* Affichage du Code QR */}
            <div className="inline-block p-4 bg-white border border-stone-200 rounded-2xl shadow-inner mb-4">
              <QRCodeSVG
                value={order.id}
                size={160}
                bgColor={"#ffffff"}
                fgColor={"#1c1917"} // stone-900 pour un contraste maximal
                level={"H"}
                includeMargin={true}
              />
            </div>

            {/* Identifiant de commande formaté */}
            <div className="font-mono text-xs font-bold bg-stone-100 text-stone-700 py-2 px-3 rounded-lg border border-stone-200 inline-block mb-1">
              ID : {order.id}
            </div>
            
            <div className="text-[10px] text-stone-400 font-medium block mt-1">
              Statut actuel :{' '}
              <span className="font-bold text-amber-800 uppercase">
                {order.status === 'en_attente'
                  ? 'En attente'
                  : order.status === 'prepare'
                  ? 'Préparé'
                  : order.status === 'en_livraison'
                  ? 'En livraison'
                  : order.status === 'recupere'
                  ? 'Récupéré / Livré'
                  : 'Annulé'}
              </span>
            </div>
          </div>

          {/* Actions de Simulation & Administration */}
          <div className="bg-stone-50 rounded-xl p-5 border border-stone-200 space-y-3.5">
            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Zone de Simulation Guichet / Livreur</span>
            <p className="text-xs text-stone-500 leading-normal">
              Vous jouez le rôle du client. Pour voir comment le livreur ou le guichet valide ce code QR, cliquez ci-dessous pour ouvrir l'Espace Guichet avec cette commande pré-chargée !
            </p>
            
            <button
              id="simulate-scan-btn"
              onClick={() => onGoToStaffPortal(order.id)}
              className="w-full bg-amber-800 hover:bg-amber-900 text-white rounded-xl py-2.5 text-xs font-semibold tracking-wide flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Simuler le Scan Guichet</span>
            </button>
          </div>

          {/* Boutons d'Action Clients */}
          <div className="space-y-3">
            {showPdfTip && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-amber-55/80 border border-amber-200 p-3 rounded-xl text-xs text-amber-955 leading-normal flex items-start gap-2 shadow-xs"
              >
                <span className="text-sm mt-0.5">💡</span>
                <div>
                  <strong className="font-semibold block text-amber-900">Astuce de téléchargement :</strong>
                  Dans l'écran d'impression qui vient de s'ouvrir, sélectionnez <span className="font-bold">"Enregistrer au format PDF"</span> comme Destination pour sauvegarder la facture sur votre appareil.
                </div>
              </motion.div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                id="download-pdf-btn"
                onClick={handleDownloadPDF}
                className="flex-1 bg-amber-800 hover:bg-amber-900 text-white rounded-xl py-3 text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Télécharger en PDF</span>
              </button>

              <button
                id="print-receipt-btn"
                onClick={handlePrint}
                className="flex-1 border border-stone-300 hover:bg-stone-50 text-stone-700 rounded-xl py-3 text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimer</span>
              </button>

              <button
                id="new-order-btn"
                onClick={onNewOrder}
                className="flex-1 bg-stone-900 hover:bg-stone-800 text-white rounded-xl py-3 text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 animate-spin-hover" />
                <span>Nouvel achat</span>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
