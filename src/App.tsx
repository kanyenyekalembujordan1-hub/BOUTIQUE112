import React, { useState, useEffect } from 'react';
import { Product, CartItem, Order, OrderStatus, Category, PaymentSettings } from './types';
import { INITIAL_PRODUCTS } from './data';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import CartDrawer from './components/CartDrawer';
import CheckoutForm from './components/CheckoutForm';
import OrderReceipt from './components/OrderReceipt';
import StaffPortal from './components/StaffPortal';
import ClientPortal from './components/ClientPortal';
import { db, auth, loginWithGoogle, logoutUser, handleFirestoreError, OperationType, cleanUndefined } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, query, where, getDocs } from 'firebase/firestore';
import { ShoppingBag, Star, X, Store, Truck, Sparkles, QrCode, Search, LogIn, Lock, ClipboardList } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  // --- États fondamentaux ---
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<Category>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Navigation: 'shop' | 'checkout' | 'receipt' | 'staff' | 'client_portal'
  const [currentView, setCurrentView] = useState<'shop' | 'checkout' | 'receipt' | 'staff' | 'client_portal'>('shop');
  
  // Authentification Google
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  
  // États d'ouverture et de livraison du panier
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [deliveryMethod, setDeliveryMethod] = useState<'guichet' | 'livraison'>('guichet');
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  
  // Toutes les commandes visibles selon le rôle
  const [orders, setOrders] = useState<Order[]>([]);
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [dbLoading, setDbLoading] = useState(true);

  // Suivi local des commandes invités
  const [guestOrderIds, setGuestOrderIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('mlg_guest_order_ids') || '[]');
    } catch {
      return [];
    }
  });
  
  // Commande sélectionnée par défaut lors d'une redirection vers l'espace guichet
  const [preSelectedOrderId, setPreSelectedOrderId] = useState<string | undefined>(undefined);
  
  // Modal de vue rapide produit
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [quickViewSize, setQuickViewSize] = useState('');
  const [quickViewColor, setQuickViewColor] = useState('');
  const [quickViewAdded, setQuickViewAdded] = useState(false);

  // Diagnostic de Connexion et Chargement d'Authentification
  const [authError, setAuthError] = useState<{ code: string; message: string } | null>(null);
  const [isAuthPending, setIsAuthPending] = useState(false);

  // État pour la recherche rapide en page d'accueil
  const [trackingIdInput, setTrackingIdInput] = useState('');
  const [trackingError, setTrackingError] = useState('');

  // Paramètres de paiement mobile money (Airtel, Orange, etc.)
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>({
    airtelMoney: '0998283123',
    orangeMoney: '0820000000',
    mpesa: '0810000000',
    wave: '0700000000',
    mtnPay: '0600000000',
  });

  // Écouteur des paramètres de paiement mobile money
  useEffect(() => {
    const settingsRef = doc(db, 'settings', 'payment_numbers');
    const unsubscribe = onSnapshot(settingsRef, (snapshot) => {
      if (snapshot.exists()) {
        setPaymentSettings(snapshot.data() as PaymentSettings);
      } else {
        setDoc(settingsRef, {
          airtelMoney: '0998283123',
          orangeMoney: '0820000000',
          mpesa: '0810000000',
          wave: '0700000000',
          mtnPay: '0600000000'
        }).catch(err => console.error("Erreur d'initialisation des settings de paiement :", err));
      }
    });
    return () => unsubscribe();
  }, []);

  // 1. Écouteur d'authentification Firebase
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAdmin(currentUser?.email === 'kanyenyekalembujordan1@gmail.com');
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. Écouteur de produits en temps réel + Seeding initial
  useEffect(() => {
    const productsRef = collection(db, 'products');
    const unsubscribe = onSnapshot(productsRef, async (snapshot) => {
      if (snapshot.empty) {
        console.log("Base Firestore vide. Initialisation avec INITIAL_PRODUCTS...");
        try {
          for (const prod of INITIAL_PRODUCTS) {
            await setDoc(doc(db, 'products', prod.id), cleanUndefined(prod));
          }
        } catch (err) {
          console.error("Erreur de seeding des produits :", err);
          handleFirestoreError(err, OperationType.WRITE, 'products');
        }
      } else {
        const prodList: Product[] = [];
        snapshot.forEach((doc) => {
          prodList.push(doc.data() as Product);
        });
        setProducts(prodList);
      }
      setDbLoading(false);
    }, (error) => {
      console.error("Erreur lors de l'écoute des produits :", error);
      handleFirestoreError(error, OperationType.GET, 'products');
    });

    return () => unsubscribe();
  }, []);

  // 3. Écouteur de commandes en temps réel (différencié Admin / Client / Guest)
  useEffect(() => {
    let unsubscribe = () => {};

    if (user) {
      if (user.email === 'kanyenyekalembujordan1@gmail.com') {
        // ADMIN : Voit toutes les commandes du magasin
        const ordersRef = collection(db, 'orders');
        unsubscribe = onSnapshot(ordersRef, (snapshot) => {
          const ordList: Order[] = [];
          snapshot.forEach((doc) => {
            ordList.push(doc.data() as Order);
          });
          ordList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setOrders(ordList);
        });
      } else {
        // CLIENT : Voit uniquement ses commandes
        const ordersRef = collection(db, 'orders');
        const q = query(ordersRef, where('userId', '==', user.uid));
        unsubscribe = onSnapshot(q, (snapshot) => {
          const ordList: Order[] = [];
          snapshot.forEach((doc) => {
            ordList.push(doc.data() as Order);
          });
          ordList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setUserOrders(ordList);
          // On garde 'orders' peuplé de ses propres commandes pour les recherches locales
          setOrders(ordList);
        });
      }
    } else {
      // GUEST / NON CONNECTÉ : Écoute en direct les commandes créées localement durant cette session
      const activeListeners: (() => void)[] = [];
      const guestOrderList: Order[] = [];

      if (guestOrderIds.length > 0) {
        guestOrderIds.forEach((id: string) => {
          const unsubDoc = onSnapshot(doc(db, 'orders', id), (docSnap) => {
            if (docSnap.exists()) {
              const orderData = docSnap.data() as Order;
              const idx = guestOrderList.findIndex((o) => o.id === orderData.id);
              if (idx > -1) {
                guestOrderList[idx] = orderData;
              } else {
                guestOrderList.push(orderData);
              }
              const sorted = [...guestOrderList].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
              setOrders(sorted);
            }
          });
          activeListeners.push(unsubDoc);
        });
      } else {
        setOrders([]);
      }

      unsubscribe = () => {
        activeListeners.forEach((u) => u());
      };
    }

    return () => unsubscribe();
  }, [user, guestOrderIds]);

  // Charger le panier depuis localStorage au démarrage
  useEffect(() => {
    const savedCart = localStorage.getItem('mlg_cart');
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {
        console.error("Erreur lors du chargement du panier", e);
      }
    }
  }, []);

  // Mettre à jour le panier
  const updateCartState = (newCart: CartItem[]) => {
    setCart(newCart);
    localStorage.setItem('mlg_cart', JSON.stringify(newCart));
  };

  // --- Actions Google Auth ---
  const handleGoogleLogin = async () => {
    setIsAuthPending(true);
    setAuthError(null);
    try {
      await loginWithGoogle();
    } catch (error: any) {
      console.error("Erreur d'authentification Google :", error);
      setAuthError({
        code: error?.code || 'auth/unknown-error',
        message: error?.message || "Une erreur inattendue s'est produite lors de la connexion Google."
      });
    } finally {
      setIsAuthPending(false);
    }
  };

  const handleSimulateLogin = (role: 'admin' | 'client') => {
    const dummyUser = {
      uid: role === 'admin' ? 'dummy-admin-uid-123' : 'dummy-client-uid-456',
      displayName: role === 'admin' ? 'Jordan (Gérant Démo)' : 'Client Démo',
      email: role === 'admin' ? 'kanyenyekalembujordan1@gmail.com' : 'client.demo@maisonlagrace.com',
      photoURL: `https://api.dicebear.com/7.x/initials/svg?seed=${role === 'admin' ? 'Jordan' : 'Client'}`,
      emailVerified: true,
      isAnonymous: false,
      metadata: {},
      providerData: [],
    } as unknown as User;

    setUser(dummyUser);
    setIsAdmin(role === 'admin');
    setAuthError(null);
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      setCurrentView('shop');
      setUserOrders([]);
    } catch (error) {
      console.error("Erreur lors de la déconnexion :", error);
    }
  };

  // --- Actions du Panier ---
  const handleAddToCart = (item: CartItem) => {
    const existingIndex = cart.findIndex(
      (i) =>
        i.product.id === item.product.id &&
        i.selectedSize === item.selectedSize &&
        i.selectedColor === item.selectedColor
    );

    if (existingIndex > -1) {
      const newCart = [...cart];
      newCart[existingIndex].quantity += item.quantity;
      updateCartState(newCart);
    } else {
      updateCartState([...cart, item]);
    }
  };

  const handleUpdateCartQuantity = (index: number, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveCartItem(index);
      return;
    }
    const newCart = [...cart];
    newCart[index].quantity = newQty;
    updateCartState(newCart);
  };

  const handleRemoveCartItem = (index: number) => {
    const newCart = cart.filter((_, idx) => idx !== index);
    updateCartState(newCart);
  };

  // --- Actions Commande (Checkout) ---
  const handlePlaceOrder = async (details: {
    customerName: string;
    customerPhone: string;
    deliveryAddress?: string;
    paymentMethod: 'especes' | 'mobile_money' | 'carte';
  }) => {
    const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
    const discount = cart.reduce((acc, item) => {
      if (item.product.originalPrice) {
        return acc + (item.product.originalPrice - item.product.price) * item.quantity;
      }
      return acc;
    }, 0);
    const deliveryFee = deliveryMethod === 'livraison' ? 5 : 0;
    const total = subtotal + deliveryFee;

    const randomDigits = Math.floor(10000 + Math.random() * 90000);
    const randomChar = String.fromCharCode(65 + Math.floor(Math.random() * 26));
    const orderId = `MLG-${randomDigits}-${randomChar}`;

    const newOrder: Order = {
      id: orderId,
      customerName: details.customerName,
      customerPhone: details.customerPhone,
      deliveryMethod,
      deliveryAddress: details.deliveryAddress,
      items: [...cart],
      subtotal,
      discount,
      deliveryFee,
      total,
      status: 'en_attente',
      createdAt: new Date().toISOString(),
      paymentMethod: details.paymentMethod,
      paymentStatus: details.paymentMethod === 'carte' ? 'paye' : 'en_attente',
      userId: user?.uid || undefined
    };

    try {
      // Enregistrer dans Firestore
      await setDoc(doc(db, 'orders', orderId), cleanUndefined(newOrder));

      // Si client invité, enregistrer l'ID localement pour le suivi en direct
      if (!user) {
        const updatedIds = [...guestOrderIds, orderId];
        localStorage.setItem('mlg_guest_order_ids', JSON.stringify(updatedIds));
        setGuestOrderIds(updatedIds);
      }

      // Vider le panier
      updateCartState([]);
      setIsCartOpen(false);

      // Ouvrir le reçu
      setCurrentOrder(newOrder);
      setCurrentView('receipt');
    } catch (err) {
      console.error("Impossible d'enregistrer la commande dans Firestore :", err);
      alert("Une erreur est survenue lors de l'enregistrement de votre commande. Veuillez réessayer.");
    }
  };

  // --- Actions d'Administration (Guichet/Livreur) ---
  const handleUpdateOrderStatus = async (
    orderId: string,
    status: OrderStatus,
    paymentStatus?: 'paye' | 'en_attente'
  ) => {
    try {
      const updatePayload: any = { status };
      if (paymentStatus) {
        updatePayload.paymentStatus = paymentStatus;
      }
      
      await updateDoc(doc(db, 'orders', orderId), updatePayload);

      // Mettre à jour l'affichage en direct du reçu si actif
      if (currentOrder && currentOrder.id === orderId) {
        setCurrentOrder((prev) => prev ? { ...prev, ...updatePayload } : null);
      }
    } catch (err) {
      console.error("Erreur de mise à jour du statut :", err);
    }
  };

  const handleClearAllOrders = async () => {
    if (!isAdmin) return;
    try {
      const querySnapshot = await getDocs(collection(db, 'orders'));
      querySnapshot.forEach(async (d) => {
        await deleteDoc(doc(db, 'orders', d.id));
      });
      setOrders([]);
    } catch (err) {
      console.error("Erreur lors de la réinitialisation :", err);
    }
  };

  // Redirection rapide guichet (Simulation QR Scan)
  const handleGoToStaffPortal = (orderId: string) => {
    setPreSelectedOrderId(orderId);
    setCurrentView('staff');
  };

  // --- Gestion de l'Inventaire Produits (Admin uniquement) ---
  const handleAddProduct = async (productData: Omit<Product, 'id'>) => {
    if (!isAdmin) return;
    const id = 'p_' + Math.random().toString(36).substr(2, 9);
    const newProduct: Product = { id, ...productData };
    try {
      await setDoc(doc(db, 'products', id), cleanUndefined(newProduct));
    } catch (err) {
      console.error("Erreur ajout de produit :", err);
    }
  };

  const handleUpdateProduct = async (productId: string, updatedFields: Partial<Product>) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'products', productId), cleanUndefined(updatedFields));
    } catch (err) {
      console.error("Erreur modification de produit :", err);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'products', productId));
    } catch (err) {
      console.error("Erreur suppression de produit :", err);
    }
  };

  const handleUpdatePaymentSettings = async (updatedSettings: PaymentSettings) => {
    if (!isAdmin) return;
    try {
      await setDoc(doc(db, 'settings', 'payment_numbers'), cleanUndefined(updatedSettings));
    } catch (err) {
      console.error("Erreur de mise à jour des paramètres de paiement :", err);
    }
  };

  // --- Suivi de commande en page d'accueil ---
  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingIdInput.trim()) return;

    try {
      const orderIdNormalized = trackingIdInput.trim().toUpperCase();
      // On cherche d'abord dans nos listes synchronisées
      const found = orders.find((o) => o.id.toUpperCase() === orderIdNormalized);
      if (found) {
        setTrackingError('');
        setCurrentOrder(found);
        setCurrentView('receipt');
        return;
      }

      // Si non trouvé (par exemple un guest sur un autre appareil), on tente un fetch direct sécurisé par ID
      const orderRef = doc(db, 'orders', orderIdNormalized);
      const docSnap = await getDocs(query(collection(db, 'orders'), where('id', '==', orderIdNormalized)));
      if (!docSnap.empty) {
        const orderData = docSnap.docs[0].data() as Order;
        setTrackingError('');
        setCurrentOrder(orderData);
        setCurrentView('receipt');
      } else {
        setTrackingError('Numéro de commande introuvable. Ex: MLG-48291-C');
      }
    } catch (err) {
      setTrackingError('Erreur lors de la recherche.');
    }
  };

  // Annulation commande par le client
  const handleCancelOrder = async (orderId: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: 'annule' });
    } catch (err) {
      console.error("Erreur annulation commande :", err);
    }
  };

  // --- Filtrage des produits de la boutique ---
  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (activeCategory === 'all') return matchesSearch;
    if (activeCategory === 'soldes') return matchesSearch && p.originalPrice !== undefined;
    return matchesSearch && p.category === activeCategory;
  });

  return (
    <div className="min-h-screen bg-brand-cream font-sans text-brand-slate flex flex-col selection:bg-brand-terracotta/20 selection:text-brand-terracotta">
      
      {/* 1. Bandeau de simulation supérieur pour basculer de rôle */}
      <div className="bg-brand-slate text-brand-cream text-xs py-2 px-4 flex flex-wrap items-center justify-between gap-2 border-b border-brand-sand/30 font-medium">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-brand-gold animate-pulse" />
          <span>Boutique de Mode <strong className="text-brand-cream font-bold">Maison La Grâce</strong> — Système de retrait par Code QR</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] opacity-80">Raccourcis de test :</span>
          <div className="inline-flex bg-brand-cream/10 rounded-lg p-0.5 border border-white/10">
            <button
              id="switch-view-shop"
              onClick={() => {
                setPreSelectedOrderId(undefined);
                setCurrentView('shop');
              }}
              className={`px-2.5 py-1 rounded-md text-[9px] font-bold uppercase transition-all cursor-pointer ${
                currentView !== 'staff' && currentView !== 'client_portal'
                  ? 'bg-brand-green text-white shadow-xs'
                  : 'text-brand-sand hover:text-white'
              }`}
            >
              Boutique
            </button>
            <button
              onClick={() => {
                setCurrentView('client_portal');
              }}
              className={`px-2.5 py-1 rounded-md text-[9px] font-bold uppercase transition-all cursor-pointer ${
                currentView === 'client_portal'
                  ? 'bg-brand-green text-white shadow-xs'
                  : 'text-brand-sand hover:text-white'
              }`}
            >
              Espace Client
            </button>
            <button
              id="switch-view-staff"
              onClick={() => {
                setCurrentView('staff');
              }}
              className={`px-2.5 py-1 rounded-md text-[9px] font-bold uppercase transition-all cursor-pointer ${
                currentView === 'staff'
                  ? 'bg-brand-green text-white shadow-xs'
                  : 'text-brand-sand hover:text-white'
              }`}
            >
              Espace Gérant 🔑
            </button>
          </div>
        </div>
      </div>

      {/* 2. Barre de Navigation principale */}
      <Navbar
        activeCategory={activeCategory}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setCurrentView('shop');
        }}
        cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
        onOpenCart={() => setIsCartOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onHomeClick={() => {
          setActiveCategory('all');
          setCurrentView('shop');
        }}
        user={user}
        onLogin={handleGoogleLogin}
        onLogout={handleLogout}
        isAdmin={isAdmin}
        onNavigateToView={setCurrentView}
        currentView={currentView}
      />

      {/* 3. Zone de contenu principal selon l'état de navigation (view) */}
      <main className="flex-grow pb-16">
        
        {/* --- VUE 1 : BOUTIQUE / CATALOGUE --- */}
        {currentView === 'shop' && (
          <div>
            {/* Bannière Hero haut de gamme Natural Tones */}
            <section className="bg-brand-green text-white relative py-16 md:py-20 overflow-hidden mb-12">
              <div className="absolute inset-0 opacity-15 pointer-events-none">
                <img
                  src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=1200"
                  alt="Background"
                  className="w-full h-full object-cover"
                />
              </div>
              
              <div className="max-w-7xl mx-auto px-6 text-center relative z-10 space-y-4">
                <span className="text-[10px] uppercase font-bold tracking-widest text-brand-gold bg-brand-gold/10 border border-brand-gold/20 px-3.5 py-1 rounded-full">
                  L'Art des Matières & de la Coupe
                </span>
                <h1 className="font-serif text-3xl md:text-5xl font-extrabold tracking-tight max-w-2xl mx-auto leading-tight text-brand-cream">
                  L'élégance au naturel, la grâce en héritage.
                </h1>
                <p className="text-brand-sand/90 text-xs md:text-sm max-w-md mx-auto leading-relaxed">
                  Découvrez nos vêtements raffinés et accessoires de créateurs. Commandez en toute simplicité et suivez la préparation de vos colis en temps réel.
                </p>
                
                {/* Formulaire de Suivi de commande rapide */}
                <div className="pt-4 max-w-sm mx-auto">
                  <form onSubmit={handleTrackOrder} className="flex gap-2 p-1.5 bg-brand-cream/10 backdrop-blur-md rounded-2xl border border-brand-cream/15">
                    <input
                      type="text"
                      placeholder="Suivi express : Entrez l'ID"
                      value={trackingIdInput}
                      onChange={(e) => setTrackingIdInput(e.target.value)}
                      className="bg-transparent border-0 text-white text-xs px-3 py-2 flex-grow focus:outline-hidden placeholder:text-brand-sand/60 font-mono font-bold"
                    />
                    <button
                      id="track-submit-btn"
                      type="submit"
                      className="bg-brand-terracotta hover:bg-brand-slate text-white px-4 py-2 rounded-xl text-[10px] uppercase tracking-wider font-bold transition-colors cursor-pointer"
                    >
                      Suivre
                    </button>
                  </form>
                  {trackingError && (
                    <p className="text-brand-terracotta text-[10px] mt-1.5 font-semibold text-left ml-2">{trackingError}</p>
                  )}
                </div>
              </div>
            </section>

            {/* En-tête de section catalogue */}
            <section className="max-w-7xl mx-auto px-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-brand-sand pb-4 mb-8 gap-4">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-brand-slate uppercase tracking-tight">
                    {activeCategory === 'all'
                      ? 'Nos Pièces Uniques'
                      : activeCategory === 'vetements'
                      ? 'Vêtements de Créateur'
                      : activeCategory === 'accessoires'
                      ? 'Accessoires Raffinés'
                      : 'Pièces Soldées'}
                  </h2>
                  <p className="text-brand-sage text-xs mt-1">
                    Chaque vêtement ou accessoire de la maison est conçu pour sublimer votre quotidien.
                  </p>
                </div>
                
                <div className="text-xs text-brand-sage font-medium self-start md:self-auto">
                  {dbLoading ? 'Chargement de la collection...' : `Affichage de ${filteredProducts.length} articles`}
                </div>
              </div>

              {/* Grille des produits */}
              {dbLoading ? (
                <div className="text-center py-24">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-terracotta animate-ping inline-block mr-2" />
                  <span className="text-xs text-brand-sage">Chargement du catalogue en direct...</span>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-3xl border border-brand-sand shadow-xs max-w-xl mx-auto">
                  <p className="text-brand-sage font-medium">Aucun vêtement ne correspond à votre recherche.</p>
                  <button
                    id="reset-search-btn"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('all');
                    }}
                    className="mt-4 px-4 py-2 bg-brand-green text-white text-xs font-semibold rounded-xl hover:bg-brand-slate transition-colors"
                  >
                    Réinitialiser les filtres
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {filteredProducts.map((prod) => (
                    <ProductCard
                      key={prod.id}
                      product={prod}
                      onAddToCart={handleAddToCart}
                      onQuickView={(p) => {
                        setQuickViewProduct(p);
                        setQuickViewSize(p.sizes ? p.sizes[0] : '');
                        setQuickViewColor(p.colors ? p.colors[0] : '');
                        setQuickViewAdded(false);
                      }}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* --- VUE 2 : FORMULAIRE DE CHECKOUT --- */}
        {currentView === 'checkout' && (
          <CheckoutForm
            cartItems={cart}
            deliveryMethod={deliveryMethod}
            onBackToShop={() => setCurrentView('shop')}
            onPlaceOrder={handlePlaceOrder}
            paymentSettings={paymentSettings}
          />
        )}

        {/* --- VUE 3 : REÇU CLIENT + CODE QR --- */}
        {currentView === 'receipt' && currentOrder && (
          <OrderReceipt
            order={currentOrder}
            onNewOrder={() => {
              setCurrentOrder(null);
              setCurrentView('shop');
            }}
            onGoToStaffPortal={handleGoToStaffPortal}
          />
        )}

        {/* --- VUE 4 : PORTAIL GUICHET / GERANT (ADMIN STAFF SECURE) --- */}
        {currentView === 'staff' && (
          <div>
            {isAdmin ? (
              <StaffPortal
                orders={orders}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onClearAllOrders={handleClearAllOrders}
                preSelectedOrderId={preSelectedOrderId}
                products={products}
                onAddProduct={handleAddProduct}
                onUpdateProduct={handleUpdateProduct}
                onDeleteProduct={handleDeleteProduct}
                paymentSettings={paymentSettings}
                onUpdatePaymentSettings={handleUpdatePaymentSettings}
              />
            ) : (
              <div className="max-w-md mx-auto py-16 px-6 text-center space-y-6 animate-fade-in">
                <div className="w-16 h-16 bg-brand-terracotta/10 text-brand-terracotta rounded-full flex items-center justify-center mx-auto border border-brand-terracotta/20">
                  <Lock className="w-6 h-6" />
                </div>
                <div className="space-y-2">
                  <h2 className="font-serif text-2xl font-bold text-brand-slate">Accès Administrateur Restreint</h2>
                  <p className="text-brand-sage text-xs leading-relaxed">
                    Cette partie est strictement réservée au compte Google du Gérant : <strong className="text-brand-slate block mt-1 font-bold font-mono">kanyenyekalembujordan1@gmail.com</strong>
                  </p>
                </div>

                <div className="bg-white border border-brand-sand rounded-2xl p-4 text-xs text-left text-brand-sage space-y-1">
                  <span className="font-bold text-brand-slate uppercase tracking-wider block text-[9px] mb-1">Règles d'authentification :</span>
                  <p>1. Les clients normaux peuvent suivre leurs achats sur l'<strong>Espace Client</strong>.</p>
                  <p>2. Seul l'identifiant ci-dessus dispose des privilèges de modification de l'inventaire et des prix.</p>
                </div>

                {user ? (
                  <div className="space-y-3">
                    <p className="text-[11px] text-red-600 font-medium">Vous êtes actuellement connecté avec : {user.email}</p>
                    <button
                      onClick={handleLogout}
                      className="w-full py-2.5 bg-red-50 text-red-600 font-bold uppercase text-[10px] rounded-xl tracking-wider hover:bg-red-100 transition-colors"
                    >
                      Se déconnecter de ce compte
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleGoogleLogin}
                    className="w-full py-2.5 bg-brand-green hover:bg-brand-slate text-white font-bold uppercase text-[10px] rounded-xl tracking-wider transition-colors flex items-center justify-center gap-1.5"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Se connecter avec Google</span>
                  </button>
                )}

                <button
                  onClick={() => setCurrentView('shop')}
                  className="text-xs text-brand-sage underline block mx-auto pt-2"
                >
                  Retourner à l'accueil Boutique
                </button>
              </div>
            )}
          </div>
        )}

        {/* --- VUE 5 : PORTAIL CLIENT / SUIVI (CLIENT PORTAL) --- */}
        {currentView === 'client_portal' && (
          <ClientPortal
            orders={orders}
            userOrders={userOrders}
            onTrackOrderById={(id) => {
              const found = orders.find((o) => o.id === id);
              if (found) {
                setCurrentOrder(found);
                setCurrentView('receipt');
              }
            }}
            onBackToShop={() => setCurrentView('shop')}
            user={user}
            onLogin={handleGoogleLogin}
            onCancelOrder={handleCancelOrder}
          />
        )}

      </main>

      {/* 4. Drawer de panier glissant */}
      <AnimatePresence>
        {isCartOpen && (
          <CartDrawer
            isOpen={isCartOpen}
            onClose={() => setIsCartOpen(false)}
            cartItems={cart}
            onUpdateQuantity={handleUpdateCartQuantity}
            onRemoveItem={handleRemoveCartItem}
            deliveryMethod={deliveryMethod}
            onChangeDeliveryMethod={setDeliveryMethod}
            onProceedToCheckout={() => {
              setIsCartOpen(false);
              setCurrentView('checkout');
            }}
          />
        )}
      </AnimatePresence>

      {/* 5. Modal de Vue Rapide Produit (Quick View) */}
      <AnimatePresence>
        {quickViewProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in" id="quick-view-overlay">
            {/* Overlay background */}
            <motion.div
              className="absolute inset-0 bg-brand-slate/50 backdrop-blur-xs"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setQuickViewProduct(null)}
            />

            {/* Modal Box */}
            <motion.div
              id="quick-view-modal"
              className="bg-white rounded-3xl overflow-hidden shadow-2xl max-w-2xl w-full border border-brand-sand flex flex-col md:flex-row relative z-10 text-left"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
            >
              <button
                id="close-quickview-btn"
                onClick={() => setQuickViewProduct(null)}
                className="absolute top-4 right-4 z-10 bg-white/80 hover:bg-brand-sand text-brand-slate p-1.5 rounded-full border border-brand-sand transition-colors shadow-xs"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Photo */}
              <div className="w-full md:w-1/2 aspect-5/6 md:aspect-auto bg-brand-cream relative">
                <img
                  src={quickViewProduct.image}
                  alt={quickViewProduct.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>

              {/* Détails */}
              <div className="w-full md:w-1/2 p-6 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-brand-terracotta block mb-1">
                    Maison La Grâce
                  </span>
                  <h3 className="font-serif text-xl font-bold text-brand-slate mb-2">
                    {quickViewProduct.name}
                  </h3>
                  
                  <div className="flex items-center gap-1.5 mb-3">
                    <span className="font-bold text-lg text-brand-slate">{quickViewProduct.price} $</span>
                    {quickViewProduct.originalPrice && (
                      <span className="text-xs text-brand-sage line-through">
                        {quickViewProduct.originalPrice} $
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-brand-sage leading-relaxed mb-4">
                    {quickViewProduct.description}
                  </p>

                  {/* Choix Tailles */}
                  {quickViewProduct.sizes && quickViewProduct.sizes.length > 0 && (
                    <div className="mb-3">
                      <span className="text-[10px] text-brand-sage font-bold uppercase tracking-wider block mb-1.5">Taille</span>
                      <div className="flex flex-wrap gap-1">
                        {quickViewProduct.sizes.map((sz) => (
                          <button
                            id={`quick-size-${sz}`}
                            key={sz}
                            onClick={() => setQuickViewSize(sz)}
                            className={`w-7 h-7 text-[10px] font-bold border rounded-md flex items-center justify-center transition-all ${
                              quickViewSize === sz
                                ? 'border-brand-slate bg-brand-slate text-white'
                                : 'border-brand-sand text-brand-slate hover:border-brand-green'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Choix Couleurs */}
                  {quickViewProduct.colors && quickViewProduct.colors.length > 0 && (
                    <div className="mb-4">
                      <span className="text-[10px] text-brand-sage font-bold uppercase tracking-wider block mb-1.5">Couleur</span>
                      <div className="flex flex-wrap gap-1.5">
                        {quickViewProduct.colors.map((col) => (
                          <button
                            id={`quick-color-${col}`}
                            key={col}
                            onClick={() => setQuickViewColor(col)}
                            className={`px-2.5 py-1 text-[10px] rounded-full border transition-all ${
                              quickViewColor === col
                                ? 'border-brand-slate bg-brand-slate text-white font-semibold'
                                : 'border-brand-sand text-brand-sage hover:border-brand-green bg-brand-cream/40'
                            }`}
                          >
                            {col}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Bouton d'ajout */}
                <button
                  id="quickview-add-btn"
                  onClick={() => {
                    handleAddToCart({
                      product: quickViewProduct,
                      quantity: 1,
                      selectedSize: quickViewSize || undefined,
                      selectedColor: quickViewColor || undefined,
                    });
                    setQuickViewAdded(true);
                    setTimeout(() => {
                      setQuickViewAdded(false);
                      setQuickViewProduct(null);
                    }, 1000);
                  }}
                  className={`w-full py-3 rounded-xl text-xs font-bold tracking-wider uppercase transition-all ${
                    quickViewAdded
                      ? 'bg-emerald-700 text-white'
                      : 'bg-brand-green text-white hover:bg-brand-slate'
                  }`}
                >
                  {quickViewAdded ? '✓ Produit ajouté !' : 'Ajouter au Panier'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modals de Diagnostic d'Authentification */}
      <AnimatePresence>
        {isAuthPending && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" id="auth-pending-overlay">
            <motion.div
              className="absolute inset-0 bg-brand-slate/60 backdrop-blur-xs"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.div
              className="bg-white rounded-2xl p-6 shadow-2xl max-w-sm w-full border border-brand-sand relative z-10 text-center flex flex-col items-center gap-4"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
            >
              <div className="w-12 h-12 rounded-full border-4 border-brand-green/20 border-t-brand-green animate-spin" />
              <div>
                <h4 className="font-serif text-base font-bold text-brand-slate mb-1">Connexion en cours</h4>
                <p className="text-xs text-brand-sage">Veuillez patienter pendant la liaison avec Google Auth...</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {authError && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto animate-fade-in" id="auth-error-overlay">
            <motion.div
              className="absolute inset-0 bg-brand-slate/60 backdrop-blur-xs"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAuthError(null)}
            />
            <motion.div
              id="auth-error-modal"
              className="bg-white rounded-3xl overflow-hidden shadow-2xl max-w-lg w-full border border-brand-sand relative z-10 text-left my-8"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
            >
              <button
                onClick={() => setAuthError(null)}
                className="absolute top-4 right-4 bg-stone-100 hover:bg-brand-sand text-brand-slate p-1.5 rounded-full border border-brand-sand transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="p-6">
                <div className="flex items-center gap-3 mb-4 text-brand-terracotta">
                  <div className="p-2 bg-red-50 rounded-xl border border-red-100">
                    <Lock className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-brand-slate">
                      Échec de la Connexion Google
                    </h3>
                    <p className="text-[10px] text-brand-sage font-mono uppercase tracking-wider">
                      Erreur: {authError.code}
                    </p>
                  </div>
                </div>

                <div className="space-y-4 mb-6">
                  {authError.code === 'auth/unauthorized-domain' ? (
                    <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 text-xs text-stone-700 space-y-2">
                      <p className="font-semibold text-amber-900 flex items-center gap-1.5">
                        <span>⚠️</span> Domaine Non Autorisé dans Firebase
                      </p>
                      <p>
                        Le domaine actuel <strong className="font-bold underline">{window.location.host}</strong> n'est pas encore autorisé dans la console Firebase pour ce projet.
                      </p>
                      <div className="pt-1.5 space-y-1">
                        <p className="font-bold text-stone-800">Comment résoudre :</p>
                        <ol className="list-decimal pl-4 space-y-1 text-stone-600">
                          <li>Ouvrez la <strong>Console Firebase</strong> de votre projet.</li>
                          <li>Allez dans <strong>Authentication</strong> &gt; Onglet <strong>Settings</strong> &gt; section <strong>Authorized domains</strong> (Domaines autorisés).</li>
                          <li>Cliquez sur <strong>"Add domain"</strong> (Ajouter un domaine) et collez exactement : <code className="bg-white px-1.5 py-0.5 rounded border font-mono font-bold text-brand-terracotta">{window.location.host}</code></li>
                          <li>Validez et réessayez la connexion !</li>
                        </ol>
                      </div>
                    </div>
                  ) : authError.code === 'auth/web-storage-unsupported' || authError.code === 'auth/internal-error' ? (
                    <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 text-xs text-stone-700 space-y-2">
                      <p className="font-semibold text-amber-900 flex items-center gap-1.5">
                        <span>🔒</span> Cookies bloqués par l'iFrame (Sécurité Navigateur)
                      </p>
                      <p>
                        Les navigateurs modernes bloquent le stockage des cookies tiers à l'intérieur d'un iFrame d'aperçu d'application (comme ici dans AI Studio).
                      </p>
                      <div className="pt-1.5 space-y-1">
                        <p className="font-bold text-stone-800">Comment résoudre :</p>
                        <ol className="list-decimal pl-4 space-y-1 text-stone-600">
                          <li>Regardez tout en haut à droite de votre éditeur AI Studio.</li>
                          <li>Cliquez sur l'icône <strong>"Ouvrir l'application dans un nouvel onglet"</strong> (External Link).</li>
                          <li>Dans ce nouvel onglet, l'authentification Google fonctionnera parfaitement sans être restreinte par l'iFrame !</li>
                        </ol>
                      </div>
                    </div>
                  ) : authError.code === 'auth/popup-blocked' ? (
                    <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 text-xs text-stone-700 space-y-2">
                      <p className="font-semibold text-amber-900 flex items-center gap-1.5">
                        <span>🚫</span> Fenêtre popup bloquée
                      </p>
                      <p>
                        Votre navigateur a bloqué la fenêtre de connexion Google. Veuillez autoriser les fenêtres popups pour ce site dans votre barre d'adresse puis réessayez.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 text-xs text-stone-700 space-y-1">
                      <p className="font-semibold text-amber-900">Détails de l'erreur :</p>
                      <p className="font-mono text-[10px] bg-white p-2 rounded border break-all text-stone-600">
                        {authError.message}
                      </p>
                      <p className="text-stone-500 text-[10px] pt-1">
                        Conseil : Essayez d'ouvrir l'application dans un nouvel onglet en haut à droite pour contourner les restrictions d'iFrame.
                      </p>
                    </div>
                  )}

                  {/* Option Simulation de Secours */}
                  <div className="border border-brand-sand bg-brand-cream/40 rounded-2xl p-4 text-xs space-y-3">
                    <div>
                      <p className="font-bold text-brand-slate flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-brand-gold animate-pulse" />
                        <span>Mode Simulation de Secours</span>
                      </p>
                      <p className="text-stone-500 text-[10px]">
                        Vous pouvez simuler une connexion pour tester instantanément toutes les fonctionnalités du site (boutons, paniers, espace d'administration) sans configurer Google Auth.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <button
                        onClick={() => handleSimulateLogin('admin')}
                        className="flex-1 bg-brand-green hover:bg-brand-slate text-white py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer shadow-xs flex items-center justify-center gap-1"
                      >
                        <LogIn className="w-3 h-3" />
                        <span>Simuler Gérant (Jordan)</span>
                      </button>
                      <button
                        onClick={() => handleSimulateLogin('client')}
                        className="flex-1 border border-brand-sand bg-white hover:bg-stone-50 text-stone-700 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1"
                      >
                        <LogIn className="w-3 h-3" />
                        <span>Simuler Client Démo</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setAuthError(null)}
                    className="flex-1 py-3 border border-stone-300 hover:bg-stone-50 rounded-xl text-xs font-semibold text-stone-700 transition-all cursor-pointer text-center"
                  >
                    Fermer
                  </button>
                  <button
                    onClick={handleGoogleLogin}
                    className="flex-1 py-3 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer text-center"
                  >
                    Réessayer
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. Footer de marque élégant */}
      <footer className="bg-brand-slate text-brand-sand/70 text-xs py-10 border-t border-brand-sand/10">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          <div className="space-y-3">
            <h4 className="font-serif text-brand-cream text-base font-bold uppercase tracking-widest">
              Maison La Grâce
            </h4>
            <p className="text-[11px] leading-relaxed">
              Boutique en ligne haut de gamme de vêtements prêts-à-porter et accessoires de créateurs. Alliant l'authenticité de nos ateliers physiques à la simplicité du commerce électronique.
            </p>
          </div>
          
          <div className="space-y-3">
            <h5 className="font-bold text-brand-cream text-[11px] uppercase tracking-wider">Comment ça marche ?</h5>
            <ul className="space-y-1.5 text-[11px]">
              <li className="flex gap-2">
                <span className="text-brand-gold font-bold">1.</span> Explorez notre catalogue en ligne.
              </li>
              <li className="flex gap-2">
                <span className="text-brand-gold font-bold">2.</span> Ajoutez vos pièces d'exception au panier.
              </li>
              <li className="flex gap-2">
                <span className="text-brand-gold font-bold">3.</span> Récupérez votre facture et code QR de retrait.
              </li>
              <li className="flex gap-2">
                <span className="text-brand-gold font-bold">4.</span> Présentez-le en direct pour collecter vos achats.
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h5 className="font-bold text-brand-cream text-[11px] uppercase tracking-wider">Suivi en direct</h5>
            <p className="text-[11px] leading-relaxed">
              Vos commandes sont synchronisées de manière instantanée grâce à Firebase. Suivez l'avancement de la préparation de vos vêtements en direct.
            </p>
            <div className="flex items-center gap-1.5 text-[10px] text-brand-gold font-semibold bg-brand-cream/5 border border-brand-cream/10 px-3 py-1.5 rounded-lg w-max">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-gold animate-ping" />
              <span>Base Firestore Active</span>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 border-t border-brand-sand/10 pt-6 mt-8 text-center text-[10px] flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>&copy; {new Date().getFullYear()} Maison La Grâce. Tous droits réservés.</span>
          <div className="flex gap-4">
            <span className="hover:text-brand-cream cursor-pointer">Conditions d'utilisation</span>
            <span>&bull;</span>
            <span className="hover:text-brand-cream cursor-pointer">Confidentialité</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
