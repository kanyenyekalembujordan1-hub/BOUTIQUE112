import React, { useState, useEffect } from 'react';
import { Order, OrderStatus, Product, Category } from '../types';
import { Search, QrCode, Check, Store, Truck, Clock, Trash2, ShieldCheck, Phone, ClipboardList, Package, PlusCircle, Edit2, X, Tag, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface StaffPortalProps {
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus, paymentStatus?: 'paye' | 'en_attente') => void;
  onClearAllOrders: () => void;
  preSelectedOrderId?: string;
  products: Product[];
  onAddProduct: (product: Omit<Product, 'id'>) => Promise<void>;
  onUpdateProduct: (productId: string, updatedFields: Partial<Product>) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
}

export default function StaffPortal({
  orders,
  onUpdateOrderStatus,
  onClearAllOrders,
  preSelectedOrderId,
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
}: StaffPortalProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'inventory'>('orders');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [activeFilter, setActiveFilter] = useState<'tous' | OrderStatus>('tous');
  const [scannerMode, setScannerMode] = useState(false);
  const [scanValue, setScanValue] = useState('');
  const [scanSuccess, setScanSuccess] = useState(false);

  // Inventaire State
  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryCategory, setInventoryCategory] = useState<'all' | 'vetements' | 'accessoires'>('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formError, setFormError] = useState('');

  // Form states for Add/Edit Product
  const [prodName, setProdName] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState(0);
  const [prodOrigPrice, setProdOrigPrice] = useState<number | undefined>(undefined);
  const [prodCat, setProdCat] = useState<'vetements' | 'accessoires'>('vetements');
  const [prodImg, setProdImg] = useState('');
  const [prodSizes, setProdSizes] = useState('');
  const [prodColors, setProdColors] = useState('');
  const [prodInStock, setProdInStock] = useState(true);
  const [prodFeatured, setProdFeatured] = useState(false);

  // Charger automatiquement la commande pré-sélectionnée
  useEffect(() => {
    if (preSelectedOrderId) {
      const ord = orders.find((o) => o.id === preSelectedOrderId);
      if (ord) {
        setSelectedOrder(ord);
        setSearchQuery(preSelectedOrderId);
        setActiveTab('orders');
      }
    }
  }, [preSelectedOrderId, orders]);

  // Filtrer les commandes selon la recherche et le filtre de statut
  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customerPhone.includes(searchQuery);

    const matchesFilter = activeFilter === 'tous' ? true : order.status === activeFilter;

    return matchesSearch && matchesFilter;
  });

  // Filtrer les produits de l'inventaire
  const filteredProducts = products.filter((prod) => {
    const matchesSearch =
      prod.name.toLowerCase().includes(inventorySearch.toLowerCase()) ||
      prod.description.toLowerCase().includes(inventorySearch.toLowerCase());
    
    const matchesCat = inventoryCategory === 'all' ? true : prod.category === inventoryCategory;
    
    return matchesSearch && matchesCat;
  });

  // Simuler le scan du QR code
  const handleSimulateScan = (orderId: string) => {
    setScannerMode(true);
    setScanValue('');
    setScanSuccess(false);

    setTimeout(() => {
      setScanValue(orderId);
      setScanSuccess(true);
      
      setTimeout(() => {
        const found = orders.find((o) => o.id === orderId);
        if (found) {
          setSelectedOrder(found);
          setSearchQuery(orderId);
        }
        setScannerMode(false);
        setScanSuccess(false);
      }, 800);
    }, 1000);
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'en_attente':
        return <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">En attente</span>;
      case 'prepare':
        return <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">Préparé</span>;
      case 'en_livraison':
        return <span className="bg-purple-100 text-purple-850 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">En livraison</span>;
      case 'recupere':
        return <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">Récupéré / Livré</span>;
      case 'annule':
        return <span className="bg-red-100 text-red-800 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">Annulé</span>;
    }
  };

  // Remplir le formulaire pour modification
  const handleOpenEdit = (prod: Product) => {
    setEditingProduct(prod);
    setProdName(prod.name);
    setProdDesc(prod.description);
    setProdPrice(prod.price);
    setProdOrigPrice(prod.originalPrice);
    setProdCat(prod.category);
    setProdImg(prod.image);
    setProdSizes(prod.sizes ? prod.sizes.join(', ') : '');
    setProdColors(prod.colors ? prod.colors.join(', ') : '');
    setProdInStock(prod.inStock);
    setProdFeatured(prod.featured || false);
    setFormError('');
  };

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setProdName('');
    setProdDesc('');
    setProdPrice(0);
    setProdOrigPrice(undefined);
    setProdCat('vetements');
    setProdImg('https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&q=80&w=600');
    setProdSizes('S, M, L, XL');
    setProdColors('Noir, Blanc');
    setProdInStock(true);
    setProdFeatured(false);
    setIsAddModalOpen(true);
    setFormError('');
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim() || !prodDesc.trim() || !prodImg.trim() || prodPrice <= 0) {
      setFormError('Veuillez remplir correctement tous les champs obligatoires.');
      return;
    }

    const sizesArr = prodSizes.split(',').map((s) => s.trim()).filter((s) => s.length > 0);
    const colorsArr = prodColors.split(',').map((c) => c.trim()).filter((c) => c.length > 0);

    const productPayload = {
      name: prodName.trim(),
      description: prodDesc.trim(),
      price: Number(prodPrice),
      originalPrice: prodOrigPrice ? Number(prodOrigPrice) : undefined,
      category: prodCat,
      image: prodImg.trim(),
      sizes: sizesArr.length > 0 ? sizesArr : undefined,
      colors: colorsArr.length > 0 ? colorsArr : undefined,
      inStock: prodInStock,
      featured: prodFeatured,
      rating: editingProduct ? editingProduct.rating : 4.8
    };

    try {
      if (editingProduct) {
        await onUpdateProduct(editingProduct.id, productPayload);
        setEditingProduct(null);
      } else {
        await onAddProduct(productPayload);
        setIsAddModalOpen(false);
      }
      setFormError('');
    } catch (err) {
      setFormError("Erreur d'enregistrement dans Firestore");
    }
  };

  const handleDeleteClick = async (prodId: string) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer définitivement ce produit de la boutique ? Cette action est immédiate.")) {
      try {
        await onDeleteProduct(prodId);
      } catch (err) {
        alert("Impossible de supprimer le produit.");
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 animate-fade-in" id="staff-portal-container">
      
      {/* Header Portail */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-brand-sand pb-6 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-terracotta animate-pulse" />
            <h1 className="font-serif text-3xl font-bold text-brand-slate">Espace d'Administration Gérant</h1>
          </div>
          <p className="text-brand-sage text-xs md:text-sm mt-1">
            Gérez les commandes, validez les QR codes de retrait au guichet, et gérez l'inventaire des produits et prix en temps réel.
          </p>
        </div>

        {/* Boutons d'onglets de navigation */}
        <div className="flex items-center gap-2 bg-brand-cream border border-brand-sand p-1.5 rounded-2xl self-start md:self-auto">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-brand-green text-white shadow-xs'
                : 'text-brand-slate hover:bg-brand-sand/65'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Commandes</span>
          </button>
          <button
            onClick={() => setActiveTab('inventory')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'inventory'
                ? 'bg-brand-green text-white shadow-xs'
                : 'text-brand-slate hover:bg-brand-sand/65'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Inventaire & Prix</span>
          </button>
        </div>
      </div>

      {/* Mode scanner simulateur */}
      {scannerMode && (
        <div className="fixed inset-0 z-50 bg-brand-slate/85 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white text-brand-slate rounded-3xl p-8 max-w-sm w-full border border-brand-sand text-center relative shadow-xl">
            <h3 className="font-serif text-xl font-bold mb-2">Simulateur de Lecteur QR</h3>
            <p className="text-xs text-brand-sage mb-6">Positionnement de la caméra sur le code QR client...</p>
            
            {/* Boite de scan animée */}
            <div className="relative w-48 h-48 mx-auto mb-6 border-2 border-brand-sand rounded-2xl flex items-center justify-center overflow-hidden bg-brand-cream">
              <div className="absolute inset-0 border-2 border-brand-terracotta/55 m-4 rounded-xl animate-pulse" />
              <div className="absolute top-0 inset-x-0 h-0.5 bg-brand-terracotta shadow-[0_0_8px_#b8624c] animate-[bounce_2s_infinite]" />
              <QrCode className="w-20 h-20 text-brand-sage" />
            </div>

            {scanSuccess ? (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-emerald-700 font-semibold text-sm flex items-center justify-center gap-1.5"
              >
                <Check className="w-5 h-5 bg-emerald-100 text-emerald-800 rounded-full p-0.5" />
                <span>Code QR lu : {scanValue}</span>
              </motion.div>
            ) : (
              <p className="text-xs text-brand-terracotta animate-pulse font-medium">Recherche d'un code QR valide...</p>
            )}
          </div>
        </div>
      )}

      {/* CONTENU ONGLET 1: COMMANDES */}
      {activeTab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Colonne de gauche : Recherche & Liste des commandes */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-brand-sand p-5 shadow-xs flex flex-col h-[650px]">
            <div className="flex items-center justify-between mb-4 flex-shrink-0">
              <h2 className="font-serif text-base font-bold text-brand-slate flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-brand-terracotta" />
                <span>Commandes clients ({filteredOrders.length})</span>
              </h2>
              {orders.length > 0 && (
                <button
                  onClick={() => {
                    if (confirm('Voulez-vous supprimer l\'historique des commandes terminées ou toutes ?')) {
                      onClearAllOrders();
                      setSelectedOrder(null);
                    }
                  }}
                  className="text-[9px] uppercase font-bold tracking-wider text-red-600 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Tout effacer</span>
                </button>
              )}
            </div>

            {/* Recherche barre */}
            <div className="relative mb-4 flex-shrink-0">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-brand-sage">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher ID, nom ou tél..."
                className="w-full pl-10 pr-10 py-2.5 border border-brand-sand bg-brand-cream/35 rounded-xl text-xs text-brand-slate focus:bg-white focus:ring-1 focus:ring-brand-green focus:outline-hidden transition-all font-semibold"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-brand-sage hover:text-brand-slate text-xs font-semibold"
                >
                  X
                </button>
              )}
            </div>

            {/* Filtres de statut horizontaux */}
            <div className="flex gap-1.5 overflow-x-auto pb-3 mb-4 border-b border-brand-sand/60 scrollbar-none flex-shrink-0">
              {(['tous', 'en_attente', 'prepare', 'en_livraison', 'recupere'] as const).map((flt) => (
                <button
                  key={flt}
                  onClick={() => setActiveFilter(flt)}
                  className={`px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-all flex-shrink-0 cursor-pointer ${
                    activeFilter === flt
                      ? 'bg-brand-green text-white shadow-xs'
                      : 'bg-brand-sand/40 text-brand-slate hover:bg-brand-sand'
                  }`}
                >
                  {flt === 'tous' ? 'Tous' : flt === 'en_attente' ? 'En attente' : flt === 'prepare' ? 'Préparé' : flt === 'en_livraison' ? 'En livraison' : 'Livré'}
                </button>
              ))}
            </div>

            {/* Liste déroulante des commandes */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {filteredOrders.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 text-brand-sage">
                  <p className="text-xs">Aucune commande enregistrée à ce jour.</p>
                </div>
              ) : (
                filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer text-left ${
                      selectedOrder?.id === order.id
                        ? 'border-brand-terracotta bg-brand-sand/20 shadow-xs'
                        : 'border-brand-sand bg-white hover:bg-brand-cream/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-brand-slate">{order.id}</span>
                      <div className="flex items-center gap-1.5">
                        {order.deliveryMethod === 'guichet' ? (
                          <Store className="w-3.5 h-3.5 text-brand-green" title="Retrait Guichet" />
                        ) : (
                          <Truck className="w-3.5 h-3.5 text-brand-terracotta" title="Livraison Coursier" />
                        )}
                        {getStatusBadge(order.status)}
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-brand-sage">
                      <div>
                        <span className="font-bold text-brand-slate block">{order.customerName}</span>
                        <span className="text-[10px] block mt-0.5">{order.customerPhone}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-brand-slate block">{order.total} $</span>
                        <span className="text-[10px] block mt-0.5">
                          {order.items.reduce((sum, item) => sum + item.quantity, 0)} art.
                        </span>
                      </div>
                    </div>

                    {/* Simuler Scan QR */}
                    <div className="mt-3 pt-2.5 border-t border-brand-sand flex justify-end">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSimulateScan(order.id);
                        }}
                        className="flex items-center gap-1 text-[9px] uppercase font-bold tracking-wider text-brand-terracotta hover:text-brand-slate transition-colors"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>Scanner son code QR</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Colonne de droite : Vue détaillée de la commande */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-brand-sand p-6 shadow-xs flex flex-col justify-between min-h-[650px]">
            {selectedOrder ? (
              <div className="h-full flex flex-col justify-between space-y-6">
                <div>
                  {/* Entête */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-brand-sand pb-4 mb-5">
                    <div>
                      <span className="text-[9px] font-mono text-brand-sage uppercase">Fiche Client & Encaissement</span>
                      <h3 className="font-mono text-base font-bold text-brand-slate flex items-center gap-1.5 mt-0.5">
                        <span>{selectedOrder.id}</span>
                        <span className="text-xs font-serif font-normal text-brand-sage">
                          ({selectedOrder.customerName})
                        </span>
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(selectedOrder.status)}
                    </div>
                  </div>

                  {/* Grid Infos */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-brand-cream/40 p-4 rounded-2xl border border-brand-sand/60 text-xs mb-5">
                    <div className="space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-brand-sage block">Contact :</span>
                      <p className="font-bold text-brand-slate">{selectedOrder.customerName}</p>
                      <p className="text-brand-sage flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5" />
                        {selectedOrder.customerPhone}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-brand-sage block">Collecte :</span>
                      <div className="flex items-start gap-1.5 text-brand-slate">
                        {selectedOrder.deliveryMethod === 'guichet' ? (
                          <>
                            <Store className="w-4 h-4 text-brand-green flex-shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold">Retrait au guichet</span>
                              <span className="block text-[10px] text-brand-sage">Boutique Maison La Grâce</span>
                            </div>
                          </>
                        ) : (
                          <>
                            <Truck className="w-4 h-4 text-brand-terracotta flex-shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold">Livraison à domicile</span>
                              {selectedOrder.deliveryAddress && (
                                <span className="block text-[10px] text-brand-sage leading-normal">{selectedOrder.deliveryAddress}</span>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Articles */}
                  <div className="mb-6">
                    <span className="text-[10px] uppercase font-bold text-brand-sage block mb-2.5">Articles à livrer/remettre :</span>
                    <div className="border border-brand-sand rounded-2xl overflow-hidden divide-y divide-brand-sand">
                      {selectedOrder.items.map((item, idx) => (
                        <div key={idx} className="p-3 bg-white flex items-center gap-3 text-xs">
                          <img
                            src={item.product.image}
                            alt={item.product.name}
                            referrerPolicy="no-referrer"
                            className="w-9 h-11 object-cover rounded-md bg-brand-cream"
                          />
                          <div className="flex-1 min-w-0">
                            <span className="font-bold text-brand-slate block truncate">{item.product.name}</span>
                            <span className="text-[10px] text-brand-sage block mt-0.5">
                              {item.selectedSize ? `Taille: ${item.selectedSize}` : ''}
                              {item.selectedColor ? ` | Coul: ${item.selectedColor}` : ''}
                              {` | Qté: ${item.quantity}`}
                            </span>
                          </div>
                          <div className="text-right font-bold text-brand-slate flex-shrink-0">
                            {(item.product.price * item.quantity).toLocaleString('fr-FR')} $
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recette financière / Soldes */}
                  <div className="border-t border-dashed border-brand-sand pt-4 space-y-2 text-xs">
                    <div className="flex justify-between text-brand-sage">
                      <span>Sous-total articles</span>
                      <span>{selectedOrder.subtotal.toLocaleString('fr-FR')} $</span>
                    </div>
                    {selectedOrder.discount > 0 && (
                      <div className="flex justify-between text-brand-terracotta font-semibold">
                        <span>Soldes Maison La Grâce (-15% / Promo)</span>
                        <span>-{selectedOrder.discount.toLocaleString('fr-FR')} $</span>
                      </div>
                    )}
                    <div className="flex justify-between text-brand-sage">
                      <span>Frais de {selectedOrder.deliveryMethod === 'guichet' ? 'retrait' : 'livraison'}</span>
                      <span>{selectedOrder.deliveryFee === 0 ? 'Gratuit' : `${selectedOrder.deliveryFee.toFixed(2)} $`}</span>
                    </div>

                    <div className="flex justify-between text-brand-slate font-bold font-serif text-sm pt-2 border-t border-brand-sand">
                      <span>Solde total à percevoir :</span>
                      <span className="text-base text-brand-terracotta">{selectedOrder.total.toLocaleString('fr-FR')} $</span>
                    </div>

                    <div className="flex justify-between items-center text-[11px] pt-1.5">
                      <span className="text-brand-sage">Mode de règlement :</span>
                      <span className="font-bold text-brand-slate uppercase bg-brand-sand px-2.5 py-0.5 rounded text-[9px] tracking-wider">
                        {selectedOrder.paymentMethod === 'especes'
                          ? 'Espèces'
                          : selectedOrder.paymentMethod === 'mobile_money'
                          ? 'Mobile Money'
                          : 'Carte Bancaire'}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-brand-sage">Statut du règlement :</span>
                      <span className={`px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase ${
                        selectedOrder.paymentStatus === 'paye'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-brand-terracotta/10 text-brand-terracotta'
                      }`}>
                        {selectedOrder.paymentStatus === 'paye' ? 'Perçu / Encaissé ✓' : 'Non encaissé'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Changement de statut */}
                <div className="border-t border-brand-sand pt-5 bg-brand-cream/30 p-4 rounded-2xl">
                  <span className="text-[10px] uppercase font-bold text-brand-slate tracking-wider block mb-3">Mettre à jour le statut client :</span>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    <button
                      disabled={selectedOrder.status !== 'en_attente'}
                      onClick={() => onUpdateOrderStatus(selectedOrder.id, 'prepare')}
                      className="p-2.5 bg-brand-green hover:bg-brand-slate text-white rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Préparé
                    </button>

                    <button
                      disabled={selectedOrder.status !== 'prepare' || selectedOrder.deliveryMethod !== 'livraison'}
                      onClick={() => onUpdateOrderStatus(selectedOrder.id, 'en_livraison')}
                      className="p-2.5 bg-brand-terracotta hover:bg-brand-slate text-white rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      En livraison
                    </button>

                    <button
                      disabled={selectedOrder.status === 'recupere' || selectedOrder.status === 'annule'}
                      onClick={() => onUpdateOrderStatus(selectedOrder.id, 'recupere', 'paye')}
                      className="p-2.5 bg-emerald-700 hover:bg-emerald-850 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Remis / Livré
                    </button>

                    <button
                      disabled={selectedOrder.status === 'recupere' || selectedOrder.status === 'annule'}
                      onClick={() => onUpdateOrderStatus(selectedOrder.id, 'annule')}
                      className="p-2.5 bg-red-600 hover:bg-red-800 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center py-20 text-brand-sage">
                <QrCode className="w-16 h-16 mb-4 stroke-1 text-brand-sand" />
                <h3 className="font-serif text-lg text-brand-slate font-medium mb-1">Sélectionnez une commande</h3>
                <p className="text-xs max-w-sm">
                  Sélectionnez une commande dans la liste ou simulez le scan du QR code présenté par un client pour afficher sa fiche complète de retrait.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONTENU ONGLET 2: INVENTAIRE DES PRODUITS & PRIX */}
      {activeTab === 'inventory' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-5 rounded-3xl border border-brand-sand shadow-xs">
            
            {/* Recherche & Filtres */}
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto flex-grow max-w-2xl">
              <div className="relative flex-grow">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-brand-sage">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="Rechercher un produit ou description..."
                  value={inventorySearch}
                  onChange={(e) => setInventorySearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 border border-brand-sand rounded-xl bg-brand-cream/35 text-xs focus:bg-white text-brand-slate focus:outline-hidden"
                />
              </div>

              <select
                value={inventoryCategory}
                onChange={(e: any) => setInventoryCategory(e.target.value)}
                className="px-3 py-2.5 border border-brand-sand bg-white text-xs rounded-xl focus:outline-hidden text-brand-slate"
              >
                <option value="all">Toutes catégories</option>
                <option value="vetements">Vêtements</option>
                <option value="accessoires">Accessoires</option>
              </select>
            </div>

            {/* Ajouter produit */}
            <button
              onClick={handleOpenAdd}
              className="px-4 py-2.5 bg-brand-terracotta hover:bg-brand-slate text-white text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all flex items-center gap-1.5 cursor-pointer self-stretch md:self-auto justify-center"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Nouveau Produit</span>
            </button>
          </div>

          {/* Grille d'inventaire */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((prod) => (
              <div
                key={prod.id}
                className="bg-white rounded-3xl border border-brand-sand p-4 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-brand-cream mb-4 border border-brand-sand/50">
                    <img
                      src={prod.image}
                      alt={prod.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 left-2 px-2.5 py-0.5 bg-brand-cream border border-brand-sand text-[9px] font-bold uppercase rounded-md text-brand-slate shadow-sm">
                      {prod.category === 'vetements' ? 'Vêtement' : 'Accessoire'}
                    </span>
                    {prod.originalPrice && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 bg-red-600 text-white text-[9px] font-extrabold rounded-md uppercase tracking-wider">
                        Solde
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="font-serif text-sm font-bold text-brand-slate line-clamp-1">{prod.name}</h3>
                      <div className="text-right flex-shrink-0">
                        <span className="text-sm font-bold text-brand-terracotta block">{prod.price} $</span>
                        {prod.originalPrice && (
                          <span className="text-[10px] text-brand-sage line-through block">{prod.originalPrice} $</span>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-brand-sage line-clamp-2 leading-relaxed h-8">
                      {prod.description}
                    </p>
                    
                    <div className="flex justify-between items-center pt-2 text-[10px]">
                      <span className={`font-bold uppercase tracking-wider ${prod.inStock ? 'text-emerald-700' : 'text-red-600 bg-red-50 px-2 py-0.5 rounded-md'}`}>
                        {prod.inStock ? '✓ En Stock' : '✗ Rupture'}
                      </span>
                      {prod.featured && (
                        <span className="text-[9px] bg-brand-gold/10 text-brand-gold font-extrabold border border-brand-gold/25 px-2 py-0.5 rounded-full uppercase">
                          ★ Vedette
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions Modifier / Supprimer */}
                <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-brand-sand">
                  <button
                    onClick={() => handleOpenEdit(prod)}
                    className="py-2 bg-brand-sand hover:bg-brand-green hover:text-white text-brand-slate rounded-xl text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 transition-all cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Modifier</span>
                  </button>

                  <button
                    onClick={() => handleDeleteClick(prod.id)}
                    className="py-2 bg-red-50 hover:bg-red-600 hover:text-white text-red-600 rounded-xl text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Supprimer</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FORMULAIRE MODAL D'AJOUT / MODIFICATION DE PRODUIT (React Modal) */}
      <AnimatePresence>
        {(isAddModalOpen || editingProduct !== null) && (
          <div className="fixed inset-0 z-50 bg-brand-slate/65 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl border border-brand-sand p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-xl space-y-4"
            >
              <div className="flex justify-between items-center border-b border-brand-sand pb-3">
                <h3 className="font-serif text-lg font-bold text-brand-slate">
                  {editingProduct ? `Modifier : ${editingProduct.name}` : 'Ajouter un nouveau produit'}
                </h3>
                <button
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingProduct(null);
                  }}
                  className="p-1 rounded-full hover:bg-brand-sand text-brand-sage"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSaveProduct} className="space-y-4 text-xs text-brand-slate text-left">
                {/* Nom */}
                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-[10px] text-brand-sage block">Nom de l'article *</label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="ex: Robe Fourreau En Lin"
                    className="w-full px-3 py-2.5 rounded-xl border border-brand-sand text-xs bg-brand-cream/40 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-brand-green text-brand-slate font-medium"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-[10px] text-brand-sage block">Description détaillée *</label>
                  <textarea
                    required
                    rows={3}
                    value={prodDesc}
                    onChange={(e) => setProdDesc(e.target.value)}
                    placeholder="Décrivez les matières, la coupe, la fluidité..."
                    className="w-full px-3 py-2.5 rounded-xl border border-brand-sand text-xs bg-brand-cream/40 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-brand-green text-brand-slate font-medium"
                  />
                </div>

                {/* Prix & Catégorie */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-bold uppercase tracking-wider text-[10px] text-brand-sage block">Prix ($) *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={prodPrice}
                      onChange={(e) => setProdPrice(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl border border-brand-sand text-xs text-brand-slate font-medium"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold uppercase tracking-wider text-[10px] text-brand-sage block">Prix d'origine (Soldes) ($)</label>
                    <input
                      type="number"
                      min={1}
                      placeholder="ex: 120 (Si en solde)"
                      value={prodOrigPrice || ''}
                      onChange={(e) => setProdOrigPrice(e.target.value ? Number(e.target.value) : undefined)}
                      className="w-full px-3 py-2.5 rounded-xl border border-brand-sand text-xs text-brand-slate font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-bold uppercase tracking-wider text-[10px] text-brand-sage block">Catégorie *</label>
                    <select
                      value={prodCat}
                      onChange={(e: any) => setProdCat(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-brand-sand text-xs bg-white text-brand-slate font-medium focus:outline-hidden"
                    >
                      <option value="vetements">Vêtements</option>
                      <option value="accessoires">Accessoires</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold uppercase tracking-wider text-[10px] text-brand-sage block">Image (URL) *</label>
                    <input
                      type="text"
                      required
                      value={prodImg}
                      onChange={(e) => setProdImg(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-brand-sand text-xs text-brand-slate font-mono"
                    />
                  </div>
                </div>

                {/* Tailles & Couleurs */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-bold uppercase tracking-wider text-[10px] text-brand-sage block">Tailles disponibles (virgules)</label>
                    <input
                      type="text"
                      placeholder="ex: XS, S, M, L"
                      value={prodSizes}
                      onChange={(e) => setProdSizes(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-brand-sand text-xs text-brand-slate font-medium"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold uppercase tracking-wider text-[10px] text-brand-sage block">Couleurs disponibles (virgules)</label>
                    <input
                      type="text"
                      placeholder="ex: Noir, Blanc, Kaki"
                      value={prodColors}
                      onChange={(e) => setProdColors(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-brand-sand text-xs text-brand-slate font-medium"
                    />
                  </div>
                </div>

                {/* Stock et Vedette */}
                <div className="flex gap-6 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodInStock}
                      onChange={(e) => setProdInStock(e.target.checked)}
                      className="w-4 h-4 text-brand-green border-brand-sand focus:ring-brand-green rounded"
                    />
                    <span className="font-bold uppercase tracking-wider text-[10px] text-brand-slate">En Stock</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodFeatured}
                      onChange={(e) => setProdFeatured(e.target.checked)}
                      className="w-4 h-4 text-brand-green border-brand-sand focus:ring-brand-green rounded"
                    />
                    <span className="font-bold uppercase tracking-wider text-[10px] text-brand-slate">Mettre en Vedette (Accueil)</span>
                  </label>
                </div>

                {/* Actions form */}
                <div className="pt-4 border-t border-brand-sand flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddModalOpen(false);
                      setEditingProduct(null);
                    }}
                    className="px-4 py-2.5 border border-brand-sand text-brand-slate font-bold uppercase text-[9px] rounded-xl hover:bg-brand-sand tracking-wider"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-brand-green hover:bg-brand-slate text-white font-bold uppercase text-[9px] rounded-xl tracking-wider"
                  >
                    {editingProduct ? 'Sauvegarder les modifications' : 'Créer l\'article'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
