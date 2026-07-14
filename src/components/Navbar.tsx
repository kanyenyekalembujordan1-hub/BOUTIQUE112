import { Category } from '../types';
import { ShoppingBag, Search, Menu, X, LogIn, LogOut, ShieldAlert, ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { User } from 'firebase/auth';

interface NavbarProps {
  activeCategory: Category;
  onSelectCategory: (category: Category) => void;
  cartCount: number;
  onOpenCart: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onHomeClick: () => void;
  user: User | null;
  onLogin: () => void;
  onLogout: () => void;
  isAdmin: boolean;
  onNavigateToView: (view: 'shop' | 'checkout' | 'receipt' | 'staff' | 'client_portal') => void;
  currentView: string;
}

export default function Navbar({
  activeCategory,
  onSelectCategory,
  cartCount,
  onOpenCart,
  searchQuery,
  onSearchChange,
  onHomeClick,
  user,
  onLogin,
  onLogout,
  isAdmin,
  onNavigateToView,
  currentView,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const categories: { key: Category; label: string; badge?: string }[] = [
    { key: 'all', label: 'Tout explorer' },
    { key: 'vetements', label: 'Vêtements' },
    { key: 'accessoires', label: 'Accessoires' },
    { key: 'soldes', label: 'Soldes', badge: 'PROMO' },
  ];

  return (
    <nav className="bg-brand-cream border-b border-brand-sand sticky top-0 z-40" id="main-navigation">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between items-center h-20 gap-4">
          
          {/* 1. Logo / Branding */}
          <div
            onClick={onHomeClick}
            className="font-serif text-2xl font-black uppercase tracking-widest text-brand-slate cursor-pointer select-none hover:opacity-90 flex-shrink-0"
          >
            Maison <span className="text-brand-terracotta">La Grâce</span>
          </div>

          {/* 2. Filtres Catégories de bureau */}
          <div className="hidden lg:flex items-center gap-1.5 flex-grow justify-center max-w-xl">
            {categories.map((cat) => (
              <button
                id={`nav-cat-btn-${cat.key}`}
                key={cat.key}
                onClick={() => {
                  onSelectCategory(cat.key);
                  onNavigateToView('shop');
                }}
                className={`relative px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all duration-250 cursor-pointer flex items-center gap-1.5 ${
                  activeCategory === cat.key && currentView === 'shop'
                    ? 'bg-brand-green text-white shadow-sm'
                    : 'text-brand-slate hover:text-brand-green hover:bg-brand-sand/60'
                }`}
              >
                <span>{cat.label}</span>
                {cat.badge && (
                  <span className={`text-[8px] font-extrabold px-1 rounded-sm tracking-normal ${
                    activeCategory === cat.key && currentView === 'shop' ? 'bg-brand-gold text-brand-slate' : 'bg-brand-terracotta text-white'
                  }`}>
                    {cat.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* 3. Recherche, Panier et Google Auth */}
          <div className="flex items-center gap-3.5 flex-shrink-0">
            {/* Recherche barre */}
            <div className="relative hidden md:block max-w-xs">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-brand-sage pointer-events-none">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                id="navbar-search-input"
                type="text"
                placeholder="Rechercher des articles..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-9 pr-3 py-2 rounded-xl border border-brand-sand text-xs bg-brand-cream focus:bg-white focus:ring-1 focus:ring-brand-green focus:outline-hidden w-40 focus:w-56 transition-all duration-300 text-brand-slate"
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute inset-y-0 right-2 flex items-center text-brand-sage hover:text-brand-slate text-xs font-semibold"
                >
                  X
                </button>
              )}
            </div>

            {/* Bouton Panier */}
            {currentView !== 'staff' && (
              <button
                id="cart-toggle-btn"
                onClick={onOpenCart}
                className="relative p-2.5 rounded-full hover:bg-brand-sand transition-colors text-brand-slate hover:text-brand-green flex items-center justify-center cursor-pointer border border-brand-sand bg-brand-cream"
                aria-label="Voir le panier"
              >
                <ShoppingBag className="w-5 h-5 stroke-2" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-brand-terracotta text-white text-[9px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-brand-cream animate-scale-in">
                    {cartCount}
                  </span>
                )}
              </button>
            )}

            {/* Zone Utilisateur & Authentification Google */}
            <div className="flex items-center gap-2 pl-2 border-l border-brand-sand">
              {user ? (
                <div className="flex items-center gap-2">
                  {/* Photo d'avatar ou initiale */}
                  <div className="relative group">
                    <img
                      src={user.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${user.displayName || 'MLG'}`}
                      alt={user.displayName || 'Utilisateur'}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full border border-brand-sand object-cover shadow-xs cursor-pointer hover:border-brand-green"
                    />
                    
                    {/* Menu déroulant profil */}
                    <div className="absolute right-0 mt-2 w-48 bg-white border border-brand-sand rounded-xl shadow-lg p-2.5 hidden group-hover:block hover:block z-50">
                      <div className="px-2 py-1.5 border-b border-brand-sand/60 mb-1.5">
                        <p className="text-[11px] font-bold text-brand-slate truncate">{user.displayName}</p>
                        <p className="text-[9px] text-brand-sage truncate">{user.email}</p>
                      </div>

                      {isAdmin && (
                        <button
                          onClick={() => onNavigateToView('staff')}
                          className="w-full text-left px-2 py-1.5 rounded-lg text-[10px] font-bold uppercase text-brand-terracotta hover:bg-brand-sand flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                          <span>Espace Gérant</span>
                        </button>
                      )}

                      <button
                        onClick={() => onNavigateToView('client_portal')}
                        className="w-full text-left px-2 py-1.5 rounded-lg text-[10px] font-bold uppercase text-brand-green hover:bg-brand-sand flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ClipboardList className="w-3.5 h-3.5" />
                        <span>Mes Commandes</span>
                      </button>

                      <button
                        onClick={onLogout}
                        className="w-full text-left px-2 py-1.5 rounded-lg text-[10px] font-bold uppercase text-red-600 hover:bg-red-50 flex items-center gap-1.5 transition-colors mt-1 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Se déconnecter</span>
                      </button>
                    </div>
                  </div>

                  {/* Accès rapide Espace Gérant/Client */}
                  <div className="hidden md:flex flex-col text-left">
                    <span className="text-[9px] text-brand-sage leading-tight">Bonjour,</span>
                    <button
                      onClick={() => onNavigateToView(isAdmin ? 'staff' : 'client_portal')}
                      className="text-[10px] font-bold text-brand-green hover:text-brand-terracotta transition-colors leading-tight cursor-pointer"
                    >
                      {isAdmin ? 'Espace Gérant 🔑' : 'Mes Commandes ✓'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  id="google-login-btn"
                  onClick={onLogin}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-brand-green hover:bg-brand-slate text-white text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all shadow-xs cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Connexion Google</span>
                </button>
              )}
            </div>

            {/* Menu Mobile Button */}
            <button
              id="mobile-menu-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-brand-slate hover:bg-brand-sand transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* Menu mobile déplié */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-brand-cream border-t border-brand-sand px-4 py-4 space-y-3.5 shadow-lg absolute inset-x-0 top-20 z-30 animate-fade-in" id="mobile-menu">
          {/* Recherche barre mobile */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-brand-sage">
              <Search className="w-3.5 h-3.5" />
            </span>
            <input
              type="text"
              placeholder="Rechercher des articles..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-brand-sand text-xs bg-brand-cream focus:bg-white text-brand-slate"
            />
          </div>

          {/* Catégories de vêtements */}
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-brand-sage block px-2.5 mb-1.5">Collections</span>
            {categories.map((cat) => (
              <button
                id={`mobile-cat-btn-${cat.key}`}
                key={cat.key}
                onClick={() => {
                  onSelectCategory(cat.key);
                  onNavigateToView('shop');
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all flex items-center justify-between ${
                  activeCategory === cat.key && currentView === 'shop'
                    ? 'bg-brand-green text-white font-bold'
                    : 'text-brand-slate hover:bg-brand-sand hover:text-brand-green'
                }`}
              >
                <span>{cat.label}</span>
                {cat.badge && (
                  <span className="text-[8px] bg-brand-terracotta text-white font-extrabold px-1.5 py-0.5 rounded">
                    {cat.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Section utilisateur mobile */}
          <div className="pt-3.5 border-t border-brand-sand">
            {user ? (
              <div className="space-y-2 px-2.5">
                <div className="flex items-center gap-2.5">
                  <img
                    src={user.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${user.displayName}`}
                    alt="User"
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full border border-brand-sand"
                  />
                  <div>
                    <p className="text-xs font-bold text-brand-slate">{user.displayName}</p>
                    <p className="text-[10px] text-brand-sage">{user.email}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    onClick={() => {
                      onNavigateToView('client_portal');
                      setMobileMenuOpen(false);
                    }}
                    className="py-2 px-3 text-center bg-brand-sand text-brand-green font-bold uppercase text-[9px] rounded-lg tracking-wider"
                  >
                    Mes Commandes
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => {
                        onNavigateToView('staff');
                        setMobileMenuOpen(false);
                      }}
                      className="py-2 px-3 text-center bg-brand-sand text-brand-terracotta font-bold uppercase text-[9px] rounded-lg tracking-wider"
                    >
                      Espace Gérant
                    </button>
                  )}
                </div>
                <button
                  onClick={() => {
                    onLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2 px-3 text-center bg-red-50 text-red-600 font-bold uppercase text-[9px] rounded-lg tracking-wider block"
                >
                  Se déconnecter
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  onLogin();
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-3 bg-brand-green text-white font-bold uppercase text-[10px] rounded-xl tracking-widest shadow-sm"
              >
                <LogIn className="w-4 h-4" />
                <span>Connexion Google</span>
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
