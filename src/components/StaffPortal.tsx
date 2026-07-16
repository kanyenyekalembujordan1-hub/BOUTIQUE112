import React, { useState, useEffect } from 'react';
import { Order, OrderStatus, Product, Category, PaymentSettings } from '../types';
import { Search, QrCode, Check, Store, Truck, Clock, Trash2, ShieldCheck, Phone, ClipboardList, Package, PlusCircle, Edit2, X, Tag, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Html5Qrcode } from 'html5-qrcode';

interface StaffPortalProps {
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus, paymentStatus?: 'paye' | 'en_attente') => void;
  onClearAllOrders: () => void;
  preSelectedOrderId?: string;
  products: Product[];
  onAddProduct: (product: Omit<Product, 'id'>) => Promise<void>;
  onUpdateProduct: (productId: string, updatedFields: Partial<Product>) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  paymentSettings?: PaymentSettings;
  onUpdatePaymentSettings: (updatedSettings: PaymentSettings) => Promise<void>;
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
  paymentSettings,
  onUpdatePaymentSettings,
}: StaffPortalProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'inventory' | 'settings'>('orders');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const selectedOrder = orders.find((o) => o.id === selectedOrderId) || null;
  const [activeFilter, setActiveFilter] = useState<'tous' | OrderStatus>('tous');
  const [scannerMode, setScannerMode] = useState(false);
  const [scanValue, setScanValue] = useState('');
  const [scanSuccess, setScanSuccess] = useState(false);
  const [cameraError, setCameraError] = useState('');

  // Paramètres de paiement mobile local state
  const [airtelVal, setAirtelVal] = useState('');
  const [orangeVal, setOrangeVal] = useState('');
  const [mpesaVal, setMpesaVal] = useState('');
  const [waveVal, setWaveVal] = useState('');
  const [mtnVal, setMtnVal] = useState('');
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  // Charger les paramètres de paiement
  useEffect(() => {
    if (paymentSettings) {
      setAirtelVal(paymentSettings.airtelMoney || '');
      setOrangeVal(paymentSettings.orangeMoney || '');
      setMpesaVal(paymentSettings.mpesa || '');
      setWaveVal(paymentSettings.wave || '');
      setMtnVal(paymentSettings.mtnPay || '');
    }
  }, [paymentSettings]);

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
        setSelectedOrderId(preSelectedOrderId);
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

  // Webcam scanner useEffect
  useEffect(() => {
    if (!scannerMode) return;

    let html5Qrcode: Html5Qrcode | null = null;
    const elementId = "qr-reader-webcam";

    const startCamera = async () => {
      try {
        setCameraError('');
        html5Qrcode = new Html5Qrcode(elementId);
        
        await html5Qrcode.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: (width, height) => {
              const w = width > 0 ? width : 300;
              const h = height > 0 ? height : 300;
              const minDim = Math.min(w, h);
              let size = Math.floor(minDim * 0.7);
              if (size < 150) {
                size = Math.min(150, minDim);
              }
              if (size < 50) {
                size = 50;
              }
              return { width: size, height: size };
            },
          },
          (decodedText) => {
            setScanValue(decodedText);
            setScanSuccess(true);
            
            try {
              const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
              const osc = audioCtx.createOscillator();
              const gain = audioCtx.createGain();
              osc.connect(gain);
              gain.connect(audioCtx.destination);
              osc.frequency.value = 1000;
              gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
              osc.start();
              osc.stop(audioCtx.currentTime + 0.1);
            } catch (e) {}

            setTimeout(() => {
              const found = orders.find((o) => o.id === decodedText);
              if (found) {
                setSelectedOrderId(decodedText);
                setSearchQuery(decodedText);
              } else {
                alert(`Commande ${decodedText} introuvable.`);
              }
              setScannerMode(false);
              setScanSuccess(false);
            }, 1000);
          },
          (errorMessage) => {}
        );
      } catch (err: any) {
        console.error("Erreur de démarrage de la caméra :", err);
        setCameraError(err?.message || "Accès caméra refusé ou non supporté.");
      }
    };

    const timer = setTimeout(() => {
      startCamera();
    }, 150);

    return () => {
      clearTimeout(timer);
      if (html5Qrcode) {
        if (html5Qrcode.isScanning) {
          html5Qrcode.stop().then(() => {
            html5Qrcode?.clear();
          }).catch((err) => {
            console.error("Erreur d'arrêt du scanner :", err);
          });
        }
      }
    };
  }, [scannerMode, orders]);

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
          setSelectedOrderId(orderId);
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
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-brand-green text-white shadow-xs'
                : 'text-brand-slate hover:bg-brand-sand/65'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Paramètres Paiement</span>
          </button>
        </div>
      </div>

      {/* Mode scanner par caméra ou simulation */}
      {scannerMode && (
        <div className="fixed inset-0 z-50 bg-brand-slate/90 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in" id="qr-scanner-modal-backdrop">
          <div className="bg-white text-brand-slate rounded-3xl p-6 max-w-md w-full border border-brand-sand shadow-2xl relative">
            <button
              onClick={() => setScannerMode(false)}
              className="absolute top-4 right-4 text-brand-sage hover:text-brand-slate transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif text-xl font-bold mb-1 text-center">Lecteur de Code QR de Retrait</h3>
            <p className="text-xs text-brand-sage mb-4 text-center">
              Scannez le code QR présenté par le client pour charger sa commande
            </p>

            {/* Zone caméra réelle */}
            <div className="relative w-full aspect-square max-w-[280px] mx-auto mb-4 border border-brand-sand rounded-2xl overflow-hidden bg-brand-cream flex flex-col items-center justify-center">
              {scanSuccess ? (
                <div className="absolute inset-0 z-10 bg-emerald-50/95 flex flex-col items-center justify-center p-4 text-center animate-fade-in" id="scan-success-indicator">
                  <Check className="w-16 h-16 bg-emerald-100 text-emerald-800 rounded-full p-2 mb-2 animate-bounce" />
                  <span className="text-emerald-800 font-bold text-sm">Code QR Validé !</span>
                  <span className="text-brand-slate text-xs font-mono mt-1 font-bold">{scanValue}</span>
                </div>
              ) : cameraError ? (
                <div className="absolute inset-0 z-10 bg-amber-50/95 flex flex-col items-center justify-center p-4 text-center" id="scan-camera-error">
                  <AlertCircle className="w-12 h-12 text-brand-terracotta mb-2" />
                  <span className="text-brand-terracotta font-bold text-xs">Accès caméra non disponible</span>
                  <p className="text-[10px] text-brand-sage mt-1 leading-normal max-w-[220px]">
                    {cameraError}. Veuillez utiliser la simulation ci-dessous ou saisir l'identifiant.
                  </p>
                </div>
              ) : (
                <>
                  <div className="absolute inset-0 border-2 border-brand-green/45 m-4 rounded-xl animate-pulse z-10 pointer-events-none" />
                  <div className="absolute top-0 inset-x-0 h-0.5 bg-brand-green shadow-[0_0_8px_#556b2f] animate-[bounce_2s_infinite] z-10" />
                  <div id="qr-reader-webcam" className="w-full h-full object-cover" />
                </>
              )}
            </div>

            {/* Simulateur Fallback */}
            <div className="border-t border-brand-sand pt-4 mt-2 space-y-2.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-brand-sage block text-center">
                Ou Simuler un Scan QR (Outil de test)
              </span>
              <div className="flex flex-col gap-2">
                <select
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val) {
                      setScanValue(val);
                      setScanSuccess(true);
                      setTimeout(() => {
                        const found = orders.find((o) => o.id === val);
                        if (found) {
                          setSelectedOrderId(val);
                          setSearchQuery(val);
                        }
                        setScannerMode(false);
                        setScanSuccess(false);
                      }, 800);
                    }
                  }}
                  className="w-full px-3 py-2 border border-brand-sand bg-brand-cream/40 rounded-xl text-xs text-brand-slate font-semibold focus:outline-hidden"
                  defaultValue=""
                >
                  <option value="" disabled>Sélectionner une commande en attente...</option>
                  {orders.filter(o => o.status !== 'recupere' && o.status !== 'annule').map(order => (
                    <option key={order.id} value={order.id}>
                      {order.id} - {order.customerName} ({order.deliveryMethod === 'livraison' ? 'Livraison' : 'Guichet'})
                    </option>
                  ))}
                  {orders.length === 0 && <option disabled>Aucune commande enregistrée</option>}
                </select>

                <div className="flex gap-2">
                  <input
                    type="text"
                    id="manual-id-input"
                    placeholder="Saisir ID manuellement..."
                    className="flex-1 px-3 py-2 border border-brand-sand bg-brand-cream/40 rounded-xl text-xs font-mono text-brand-slate focus:outline-hidden"
                  />
                  <button
                    onClick={() => {
                      const input = document.getElementById('manual-id-input') as HTMLInputElement;
                      const val = input?.value?.trim();
                      if (val) {
                        setScanValue(val);
                        setScanSuccess(true);
                        setTimeout(() => {
                          const found = orders.find((o) => o.id === val);
                          if (found) {
                            setSelectedOrderId(val);
                            setSearchQuery(val);
                          } else {
                            alert(`ID de commande ${val} non trouvé.`);
                          }
                          setScannerMode(false);
                          setScanSuccess(false);
                        }, 800);
                      }
                    }}
                    className="px-4 bg-brand-slate hover:bg-brand-green text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                  >
                    Valider
                  </button>
                </div>
              </div>
            </div>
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
                      setSelectedOrderId('');
                    }
                  }}
                  className="text-[9px] uppercase font-bold tracking-wider text-red-600 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Tout effacer</span>
                </button>
              )}
            </div>

            {/* Bouton de scan par caméra réelle */}
            <button
              onClick={() => {
                setScannerMode(true);
                setCameraError('');
                setScanSuccess(false);
                setScanValue('');
              }}
              className="mb-4 w-full bg-brand-slate hover:bg-brand-green text-white rounded-xl py-3 px-4 font-bold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              id="start-camera-scan-btn"
            >
              <QrCode className="w-4.5 h-4.5 text-brand-gold animate-bounce" />
              <span>Scanner un Code QR (Caméra)</span>
            </button>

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
                    onClick={() => setSelectedOrderId(order.id)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer text-left ${
                      selectedOrderId === order.id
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

      {/* CONTENU ONGLET 3: PARAMÈTRES DE PAIEMENT */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-3xl border border-brand-sand p-6 md:p-8 shadow-xs max-w-2xl mx-auto animate-fade-in" id="settings-panel">
          <div className="flex items-center gap-3 border-b border-brand-sand pb-4 mb-6">
            <div className="w-10 h-10 bg-brand-green/10 text-brand-green rounded-full flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-brand-slate">Paramètres de Paiement Mobile Money</h2>
              <p className="text-brand-sage text-[11px]">
                Modifiez ici les numéros de téléphone du gérant de la boutique affichés aux clients lors de la commande.
              </p>
            </div>
          </div>

          {settingsSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl text-xs flex items-center gap-2 mb-6 font-semibold"
            >
              <Check className="w-4 h-4 text-emerald-800 bg-emerald-100 rounded-full p-0.5" />
              <span>Les numéros de paiement ont été mis à jour avec succès dans Firestore !</span>
            </motion.div>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await onUpdatePaymentSettings({
                  airtelMoney: airtelVal,
                  orangeMoney: orangeVal,
                  mpesa: mpesaVal,
                  wave: waveVal,
                  mtnPay: mtnVal,
                });
                setSettingsSuccess(true);
                setTimeout(() => setSettingsSuccess(false), 4000);
              } catch (err) {
                alert("Erreur de mise à jour des paramètres : " + err);
              }
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Airtel */}
              <div className="space-y-1.5 text-left">
                <label className="font-bold uppercase tracking-wider text-[10px] text-brand-sage block">Airtel Money</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-brand-sage text-xs font-mono">
                    TEL
                  </span>
                  <input
                    type="text"
                    value={airtelVal}
                    onChange={(e) => setAirtelVal(e.target.value)}
                    placeholder="ex: 0998283123"
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-brand-sand text-xs bg-brand-cream/40 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-brand-green text-brand-slate font-mono font-semibold"
                  />
                </div>
              </div>

              {/* Orange */}
              <div className="space-y-1.5 text-left">
                <label className="font-bold uppercase tracking-wider text-[10px] text-brand-sage block">Orange Money</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-brand-sage text-xs font-mono">
                    TEL
                  </span>
                  <input
                    type="text"
                    value={orangeVal}
                    onChange={(e) => setOrangeVal(e.target.value)}
                    placeholder="ex: 0820000000"
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-brand-sand text-xs bg-brand-cream/40 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-brand-green text-brand-slate font-mono font-semibold"
                  />
                </div>
              </div>

              {/* Mpesa */}
              <div className="space-y-1.5 text-left">
                <label className="font-bold uppercase tracking-wider text-[10px] text-brand-sage block">M-Pesa</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-brand-sage text-xs font-mono">
                    TEL
                  </span>
                  <input
                    type="text"
                    value={mpesaVal}
                    onChange={(e) => setMpesaVal(e.target.value)}
                    placeholder="ex: 0810000000"
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-brand-sand text-xs bg-brand-cream/40 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-brand-green text-brand-slate font-mono font-semibold"
                  />
                </div>
              </div>

              {/* Wave */}
              <div className="space-y-1.5 text-left">
                <label className="font-bold uppercase tracking-wider text-[10px] text-brand-sage block">Wave</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-brand-sage text-xs font-mono">
                    TEL
                  </span>
                  <input
                    type="text"
                    value={waveVal}
                    onChange={(e) => setWaveVal(e.target.value)}
                    placeholder="ex: 0700000000"
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-brand-sand text-xs bg-brand-cream/40 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-brand-green text-brand-slate font-mono font-semibold"
                  />
                </div>
              </div>

              {/* MTN Pay */}
              <div className="space-y-1.5 text-left">
                <label className="font-bold uppercase tracking-wider text-[10px] text-brand-sage block">MTN Pay</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-brand-sage text-xs font-mono">
                    TEL
                  </span>
                  <input
                    type="text"
                    value={mtnVal}
                    onChange={(e) => setMtnVal(e.target.value)}
                    placeholder="ex: 0600000000"
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-brand-sand text-xs bg-brand-cream/40 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-brand-green text-brand-slate font-mono font-semibold"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-brand-sand flex justify-end">
              <button
                type="submit"
                className="px-6 py-3 bg-brand-green hover:bg-brand-slate text-white font-bold uppercase text-[10px] rounded-xl tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <ShieldCheck className="w-4 h-4 text-brand-gold" />
                <span>Enregistrer les Paramètres de Paiement</span>
              </button>
            </div>
          </form>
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
