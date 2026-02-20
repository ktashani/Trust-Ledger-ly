import React, { useState, useEffect } from 'react';
import { 
  Search, ThumbsUp, ThumbsDown, Shield, ShieldAlert, 
  Plus, AlertCircle, Phone, CheckCircle, X, MapPin, 
  Facebook, Globe, Lock, LayoutGrid, Coffee, ShoppingBag, 
  Car, Monitor, Store, Utensils, Tag, MessageSquare, 
  ChevronDown, ChevronUp, Clock, Share2, Users, Home
} from 'lucide-react';

// --- Utility: Device Fingerprinting ---
const getDeviceFingerprint = () => {
  const { userAgent, language } = navigator;
  const { width, height, colorDepth } = window.screen;
  const rawFingerprint = `${userAgent}-${language}-${width}x${height}-${colorDepth}`;
  
  let hash = 0;
  for (let i = 0; i < rawFingerprint.length; i++) {
    const char = rawFingerprint.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16);
};

// --- Utility: Date Formatting ---
const formatDate = (timestamp) => {
  return new Date(timestamp).toLocaleDateString('en-GB', { 
    day: 'numeric', month: 'short', year: 'numeric' 
  });
};

// --- Categories ---
const CATEGORIES = [
  { id: 'All', name: 'All Neighborhoods', icon: Home },
  { id: 'Retail & Fashion', name: 'Retail & Fashion', icon: ShoppingBag },
  { id: 'Restaurant', name: 'Restaurant', icon: Utensils },
  { id: 'Cafe', name: 'Cafe & Bakery', icon: Coffee },
  { id: 'Tech', name: 'Tech & Electronics', icon: Monitor },
  { id: 'Auto', name: 'Automotive', icon: Car },
  { id: 'Supermarket', name: 'Supermarket', icon: Store },
  { id: 'Other', name: 'Other Services', icon: Tag }
];

// --- Mock Initial Data ---
const INITIAL_BUSINESSES = [
  { 
    id: '1', name: 'Al-Madina Cafe', location: 'Tripoli', category: 'Cafe', source: 'google', 
    recommends: 1, complains: 0, isShielded: false,
    reviews: [
      { id: 'r1', type: 'recommend', text: 'Great espresso and quiet place to work. Wi-Fi is fast.', timestamp: Date.now() - 86400000, isVerified: true }
    ]
  },
  { 
    id: '2', name: 'Benghazi Tech Solutions', location: 'Benghazi', category: 'Tech', source: 'facebook', 
    recommends: 1, complains: 1, isShielded: true,
    reviews: [
      { id: 'r2', type: 'complain', text: 'Took 3 weeks to fix my laptop instead of the promised 3 days. Very frustrating.', timestamp: Date.now() - 172800000, isVerified: true },
      { id: 'r3', type: 'recommend', text: 'They managed to recover all my data from a dead hard drive. Lifesavers.', timestamp: Date.now() - 259200000, isVerified: false }
    ]
  },
  { id: '3', name: 'Misrata Auto Parts', location: 'Misrata', category: 'Auto', source: 'manual', recommends: 0, complains: 0, isShielded: false, reviews: [] },
  { id: '4', name: 'Omar Market', location: 'Zawiya', category: 'Supermarket', source: 'google', recommends: 0, complains: 0, isShielded: false, reviews: [] },
  { 
    id: '5', name: 'Tripoli Trends Boutique', location: 'Tripoli', category: 'Retail & Fashion', source: 'facebook', 
    recommends: 1, complains: 0, isShielded: true,
    reviews: [
      { id: 'r4', type: 'recommend', text: 'Good quality imported tops, sizes are accurate to European standards.', timestamp: Date.now() - 5000000, isVerified: true }
    ]
  },
];

const WEEK_IN_MS = 7 * 24 * 60 * 60 * 1000;
const VOTE_LIMIT = 3;

export default function App() {
  // --- State ---
  const [businesses, setBusinesses] = useState(() => {
    const saved = localStorage.getItem('dtl_businesses');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.map(b => ({ 
        ...b, 
        category: b.category || 'Other',
        reviews: b.reviews || [] 
      }));
    }
    return INITIAL_BUSINESSES;
  });
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');
  
  const [userLogs, setUserLogs] = useState(() => {
    const saved = localStorage.getItem('dtl_userLogs');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [isVerified, setIsVerified] = useState(() => {
    return localStorage.getItem('dtl_isVerified') === 'true';
  });

  const [fingerprint, setFingerprint] = useState('');
  
  // Modals & UI State
  const [showAddModal, setShowAddModal] = useState(false);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [pendingReview, setPendingReview] = useState(null); 
  const [expandedLedgerId, setExpandedLedgerId] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Derive unique cities
  const availableCities = ['All', ...Array.from(new Set(businesses.map(b => b.location).filter(Boolean)))];

  // --- Initialization ---
  useEffect(() => {
    setFingerprint(getDeviceFingerprint());
  }, []);

  useEffect(() => {
    localStorage.setItem('dtl_businesses', JSON.stringify(businesses));
  }, [businesses]);

  useEffect(() => {
    localStorage.setItem('dtl_userLogs', JSON.stringify(userLogs));
  }, [userLogs]);

  useEffect(() => {
    localStorage.setItem('dtl_isVerified', isVerified.toString());
  }, [isVerified]);

  // --- Core Logic ---
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // --- Native Share Integration ---
  const triggerShare = async (text, business) => {
    const url = `https://trustledger.ly/biz/ ${business.id}`;
    const shareTitle = `${business.name} - Local Trust Ledger`;
    const shareText = text;

    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: url });
      } catch (err) {
        if (err.name !== 'AbortError') fallbackCopy(shareText, url);
      }
    } else {
      fallbackCopy(shareText, url);
    }
  };

  const fallbackCopy = (text, url) => {
    const fullText = `${text}\n\nLink: ${url}`;
    try {
      const textArea = document.createElement("textarea");
      textArea.value = fullText;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      showToast("📝 Text & link copied to clipboard to share with neighbors!");
    } catch (err) {
      showToast("Failed to copy automatically.");
    }
  };

  const checkVoteLimits = (businessId) => {
    if (isVerified) return true;
    const now = Date.now();
    const recentLogs = userLogs.filter(log => log.fingerprint === fingerprint && (now - log.timestamp) < WEEK_IN_MS);
    const hasVotedForBusiness = recentLogs.some(log => log.businessId === businessId);
    
    if (hasVotedForBusiness) {
      showToast("Security: You have already logged feedback for this business recently.");
      return false;
    }
    if (recentLogs.length >= VOTE_LIMIT) {
      setShowLimitModal(true);
      return false;
    }
    return true;
  };

  const initiateVote = (businessId, type) => {
    const business = businesses.find(b => b.id === businessId);
    if (business.isShielded && type === 'complain' && !isVerified) {
      showToast("This local business is Shielded. Please verify your identity to complain.");
      setShowVerificationModal(true);
      return;
    }
    if (!checkVoteLimits(businessId)) return;
    setPendingReview({ businessId, type, businessName: business.name });
  };

  const submitReview = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const text = formData.get('reason');
    if (!pendingReview || !text.trim()) return;

    const { businessId, type } = pendingReview;
    const newReview = { id: Math.random().toString(36).substr(2, 9), type, text, timestamp: Date.now(), isVerified };

    setBusinesses(prev => prev.map(b => {
      if (b.id === businessId) {
        return {
          ...b,
          recommends: type === 'recommend' ? b.recommends + 1 : b.recommends,
          complains: type === 'complain' ? b.complains + 1 : b.complains,
          reviews: [newReview, ...(b.reviews || [])]
        };
      }
      return b;
    }));

    setUserLogs(prev => [...prev, { businessId, type, timestamp: Date.now(), fingerprint }]);
    setPendingReview(null);
    setExpandedLedgerId(businessId);
    showToast(`Successfully added to the Neighborhood Ledger.`);
  };

  const calculateHealthScore = (recommends, complains) => {
    const total = recommends + complains;
    if (total === 0) return null;
    return Math.round((recommends / total) * 100);
  };

  const handleAddBusiness = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const newBusiness = {
      id: Math.random().toString(36).substr(2, 9),
      name: formData.get('name'),
      location: formData.get('location') || 'Libya',
      category: formData.get('category') || 'Other',
      source: formData.get('source'),
      url: formData.get('url'),
      recommends: 0, complains: 0, reviews: [], isShielded: false
    };
    setBusinesses(prev => [newBusiness, ...prev]);
    setShowAddModal(false);
    showToast("Business successfully added to the neighborhood.");
  };

  const handleVerify = (e) => {
    e.preventDefault();
    setTimeout(() => {
      setIsVerified(true);
      setShowVerificationModal(false);
      setShowLimitModal(false);
      showToast("Welcome neighbor! Your account is verified.");
    }, 1500);
  };

  const toggleLedger = (businessId) => {
    setExpandedLedgerId(prev => prev === businessId ? null : businessId);
  };

  // --- Search Engine ---
  const filteredBusinesses = businesses.filter(b => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = (b.name || '').toLowerCase().includes(query) || (b.location || '').toLowerCase().includes(query) || (b.category || '').toLowerCase().includes(query);
    const matchesCategory = selectedCategory === 'All' || b.category === selectedCategory;
    const matchesCity = selectedCity === 'All' || b.location === selectedCity;
    return matchesSearch && matchesCategory && matchesCity;
  });

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#2C2D30] font-sans selection:bg-teal-200">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 bg-[#1A1B1C] text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-3 animate-in fade-in slide-in-from-top-4 w-max max-w-[90vw] text-center border border-slate-700">
          <CheckCircle className="w-5 h-5 text-teal-400 flex-shrink-0" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Navigation (Clean, White, Flat) */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer">
            <div className="bg-teal-600 p-1.5 rounded-lg">
              <Users className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-teal-700">
              Local<span className="text-gray-900">Ledger</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            {!isVerified ? (
              <button 
                onClick={() => setShowVerificationModal(true)}
                className="text-sm font-bold text-teal-700 hover:text-teal-800 hover:bg-teal-50 flex items-center gap-1.5 px-4 py-2 rounded-full transition-colors"
              >
                <AlertCircle className="w-4 h-4" />
                <span className="hidden sm:inline">Verify Account</span>
                <span className="sm:hidden">Verify</span>
              </button>
            ) : (
              <span className="text-sm font-bold text-teal-700 flex items-center gap-1.5 bg-teal-50 px-4 py-2 rounded-full">
                <CheckCircle className="w-4 h-4" />
                Verified Neighbor
              </span>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Banner Section (Nextdoor Style: Flat Teal, Community Focus) */}
      <div className="bg-teal-600 text-white py-12 px-4">
        <div className="max-w-5xl mx-auto flex flex-col items-center text-center">
          <h1 className="text-3xl md:text-5xl font-extrabold mb-4 tracking-tight">
            Discover places your neighbors trust.
          </h1>
          <p className="text-lg md:text-xl text-teal-50 mb-8 max-w-2xl mx-auto font-medium">
            Read real reasons, share local experiences, and build a verified health score for businesses in Libya.
          </p>

          <div className="w-full max-w-2xl bg-white p-2 rounded-full flex flex-col sm:flex-row gap-2 shadow-lg focus-within:ring-4 focus-within:ring-teal-500/30 transition-shadow">
            <div className="relative flex-grow flex items-center">
              <div className="absolute left-4 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                className="block w-full pl-12 pr-4 py-3.5 border-0 rounded-full bg-transparent text-gray-900 placeholder-gray-500 focus:outline-none sm:text-base font-medium"
                placeholder="Search businesses, tops, cafes, or cities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center justify-center px-6 py-3.5 border border-transparent text-base font-bold rounded-full text-white bg-teal-700 hover:bg-teal-800 transition-colors whitespace-nowrap"
            >
              <Plus className="w-5 h-5 mr-1" />
              Add Business
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Filters Area (Pill shaped, clean) */}
        <div className="mb-8 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
          
          <div className="overflow-x-auto pb-2 hide-scrollbar w-full md:w-auto">
            <div className="flex gap-2">
              {CATEGORIES.map(category => {
                const Icon = category.icon;
                const isSelected = selectedCategory === category.id;
                return (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-full whitespace-nowrap font-bold text-sm transition-all ${
                      isSelected 
                        ? 'bg-teal-600 text-white' 
                        : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isSelected ? 'text-teal-100' : 'text-gray-400'}`} />
                    {category.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-full px-4 py-1.5 shadow-sm shrink-0">
            <MapPin className="w-4 h-4 text-gray-400" />
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="bg-transparent text-gray-700 py-1 outline-none font-bold text-sm cursor-pointer"
            >
              {availableCities.map(city => (
                <option key={city} value={city}>{city === 'All' ? 'All Neighborhoods' : city}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Business Feed */}
        <div className="space-y-6">
          <div className="px-1">
            <h2 className="text-xl font-extrabold text-gray-900 flex items-center gap-2">
              {selectedCategory === 'All' ? 'Recent in Neighborhood' : `${selectedCategory}`} 
              {selectedCity !== 'All' && ` in ${selectedCity}`}
              <span className="text-gray-400 font-medium text-sm bg-gray-200 px-2 py-0.5 rounded-full">{filteredBusinesses.length}</span>
            </h2>
          </div>

          {filteredBusinesses.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-gray-200 shadow-sm">
              <Home className="mx-auto h-12 w-12 text-gray-300 mb-4" />
              <h3 className="text-lg font-bold text-gray-900">No places found</h3>
              <p className="mt-1 text-gray-500 max-w-sm mx-auto">We couldn&apos;t find anything matching your filters in this neighborhood.</p>
              <button 
                onClick={() => setShowAddModal(true)}
                className="mt-6 inline-flex items-center px-6 py-3 border border-gray-300 rounded-full text-sm font-bold text-gray-700 bg-white hover:bg-gray-50 transition-colors"
              >
                <Plus className="w-4 h-4 mr-2" /> Add a place
              </button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {filteredBusinesses.map(business => {
                const healthScore = calculateHealthScore(business.recommends, business.complains);
                const totalVotes = business.recommends + business.complains;
                const categoryData = CATEGORIES.find(c => c.id === business.category) || CATEGORIES[0];
                const CategoryIcon = categoryData.icon;
                const isLedgerExpanded = expandedLedgerId === business.id;
                
                return (
                  <div key={business.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm flex flex-col h-full overflow-hidden">
                    
                    {/* Card Header (Nextdoor post style) */}
                    <div className="p-5 border-b border-gray-100 flex justify-between items-start">
                      <div className="flex gap-3">
                        {/* Avatar block for Business */}
                        <div className="w-12 h-12 rounded-xl bg-teal-100 flex items-center justify-center shrink-0">
                          <span className="text-teal-700 font-bold text-xl">{business.name.charAt(0)}</span>
                        </div>
                        
                        <div>
                          <h3 className="text-lg font-extrabold text-gray-900 leading-tight">{business.name}</h3>
                          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-gray-500 mt-1">
                            <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {business.location}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1 text-teal-600">
                              <CategoryIcon className="w-3.5 h-3.5" /> {business.category}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      {/* Shield Indicator */}
                      {business.isShielded && (
                        <div className="flex flex-col items-end group relative shrink-0">
                          <div className="bg-green-50 p-1.5 rounded-full border border-green-200 text-green-700">
                            <Shield className="w-4 h-4" />
                          </div>
                          <div className="hidden group-hover:block absolute top-8 right-0 w-56 bg-gray-900 text-white text-xs p-3 rounded-lg shadow-xl z-20 leading-relaxed font-medium">
                            <strong>Safe Neighborhood Shield:</strong> Unverified anonymous complaints are blocked to prevent fake reviews.
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="p-5 flex-grow">
                      {/* Health Score Component */}
                      <div className="mb-5 bg-gray-50 p-4 rounded-xl border border-gray-100">
                        <div className="flex justify-between text-sm mb-2 font-bold">
                          <span className="text-gray-700">Neighborhood Health Score</span>
                          <span className={healthScore >= 50 ? 'text-green-600' : healthScore !== null ? 'text-red-500' : 'text-gray-400'}>
                            {healthScore !== null ? `${healthScore}% Trust` : 'New Place'}
                          </span>
                        </div>
                        <div className="h-2.5 w-full bg-gray-200 rounded-full overflow-hidden flex">
                          {totalVotes === 0 ? (
                            <div className="w-full bg-gray-200"></div>
                          ) : (
                            <>
                              <div style={{ width: `${(business.recommends / totalVotes) * 100}%` }} className="bg-green-500 transition-all duration-500"></div>
                              <div style={{ width: `${(business.complains / totalVotes) * 100}%` }} className="bg-red-500 transition-all duration-500"></div>
                            </>
                          )}
                        </div>
                        <div className="flex justify-between mt-2 text-xs font-bold text-gray-500">
                          <span className="flex items-center gap-1"><ThumbsUp className="w-3.5 h-3.5 text-green-500"/> {business.recommends} Recommends</span>
                          <span className="flex items-center gap-1">{business.complains} Complains <ThumbsDown className="w-3.5 h-3.5 text-red-500"/></span>
                        </div>
                      </div>

                      {/* Vote Action Buttons */}
                      <div className="flex gap-3">
                        <button 
                          onClick={() => initiateVote(business.id, 'recommend')}
                          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full bg-gray-100 hover:bg-green-100 text-gray-700 hover:text-green-800 font-bold transition-colors text-sm"
                        >
                          <ThumbsUp className="w-4 h-4" /> Recommend
                        </button>
                        <button 
                          onClick={() => initiateVote(business.id, 'complain')}
                          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full font-bold transition-colors text-sm ${
                            business.isShielded && !isVerified 
                              ? 'bg-gray-50 text-gray-400 cursor-not-allowed border border-gray-200' 
                              : 'bg-gray-100 hover:bg-red-100 text-gray-700 hover:text-red-800'
                          }`}
                          title={business.isShielded && !isVerified ? "Verification required" : ""}
                        >
                          <ThumbsDown className="w-4 h-4" /> Complain
                        </button>
                      </div>
                    </div>

                    {/* Social/Ledger Actions Footer */}
                    <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 bg-gray-50">
                      <button 
                        onClick={() => toggleLedger(business.id)}
                        className="text-gray-600 hover:text-teal-700 font-bold text-sm flex items-center gap-1.5 transition-colors"
                      >
                        <MessageSquare className="w-4 h-4" />
                        {business.reviews?.length || 0} Neighbor Logs
                        {isLedgerExpanded ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />}
                      </button>
                      
                      <button 
                        onClick={() => triggerShare(`Check out what neighbors are saying about ${business.name} on the Local Ledger!`, business)}
                        className="text-gray-500 hover:text-teal-700 font-bold text-sm flex items-center gap-1.5 transition-colors"
                      >
                        <Share2 className="w-4 h-4" /> Share
                      </button>
                    </div>

                    {/* Expanded Ledger Section (Comment Thread Style) */}
                    {isLedgerExpanded && (
                      <div className="bg-white border-t border-gray-100 px-5 py-4 space-y-4 max-h-80 overflow-y-auto">
                        {(!business.reviews || business.reviews.length === 0) ? (
                          <div className="text-center py-4 text-gray-400">
                            <p className="text-sm font-medium">No experiences logged yet.<br/>Be the first neighbor to share.</p>
                          </div>
                        ) : (
                          business.reviews.map(review => (
                            <div key={review.id} className="flex gap-3 group">
                              {/* User Avatar Placeholder */}
                              <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center shrink-0 mt-1">
                                <Users className="w-4 h-4 text-gray-500" />
                              </div>
                              
                              <div className="flex-grow">
                                {/* Review Bubble */}
                                <div className="bg-gray-100 rounded-2xl p-3 relative">
                                  <div className="flex justify-between items-baseline mb-1">
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-sm text-gray-900">
                                        {review.isVerified ? 'Verified Neighbor' : 'Anonymous Neighbor'}
                                      </span>
                                      {review.isVerified && <CheckCircle className="w-3.5 h-3.5 text-teal-600" />}
                                    </div>
                                    <span className="text-xs font-bold text-gray-400 ml-2">
                                      {formatDate(review.timestamp)}
                                    </span>
                                  </div>
                                  
                                  {/* Type Tag */}
                                  <div className="mb-2">
                                    {review.type === 'recommend' ? 
                                      <span className="text-green-700 text-xs font-bold flex items-center gap-1"><ThumbsUp className="w-3 h-3"/> Recommends</span> : 
                                      <span className="text-red-600 text-xs font-bold flex items-center gap-1"><ThumbsDown className="w-3 h-3"/> Complains</span>
                                    }
                                  </div>
                                  
                                  <p className="text-gray-800 text-sm leading-relaxed">{review.text}</p>
                                </div>
                                
                                {/* Share specific comment */}
                                <div className="mt-1 ml-2">
                                  <button 
                                    onClick={() => triggerShare(`A neighbor just logged a ${review.type} for ${business.name}: "${review.text}"`, business)}
                                    className="text-xs font-bold text-gray-500 hover:text-teal-700 transition-colors"
                                  >
                                    Share this log
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* --- MODALS (Rounded, friendly style) --- */}

      {/* Write Reason Modal */}
      {pendingReview && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className={`px-6 py-5 border-b flex justify-between items-center ${pendingReview.type === 'recommend' ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
              <div className="flex items-center gap-2">
                {pendingReview.type === 'recommend' ? 
                  <ThumbsUp className="w-5 h-5 text-green-700" /> : 
                  <ThumbsDown className="w-5 h-5 text-red-600" />
                }
                <h2 className={`text-xl font-extrabold ${pendingReview.type === 'recommend' ? 'text-green-900' : 'text-red-900'}`}>
                  {pendingReview.type === 'recommend' ? 'Recommend' : 'Complain'}
                </h2>
              </div>
              <button onClick={() => setPendingReview(null)} className="text-gray-400 hover:text-gray-600 bg-white rounded-full p-1.5 shadow-sm">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={submitReview} className="p-6">
              <p className="text-sm font-bold text-gray-600 mb-4">
                You are logging a {pendingReview.type} for <span className="text-gray-900">{pendingReview.businessName}</span>.
              </p>
              
              <label className="block text-sm font-extrabold text-gray-800 mb-2">
                Why? (Help your neighbors)
              </label>
              <textarea 
                required 
                name="reason" 
                rows="4" 
                minLength="10"
                placeholder={pendingReview.type === 'recommend' ? "E.g., Great coffee and friendly staff..." : "E.g., The food was cold and service was slow..."}
                className="w-full px-4 py-3 border border-gray-300 rounded-2xl focus:ring-2 focus:ring-teal-500 outline-none transition-shadow resize-none mb-4 text-sm bg-gray-50 focus:bg-white"
              ></textarea>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setPendingReview(null)}
                  className="px-6 py-3 text-sm font-bold text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className={`px-6 py-3 text-sm font-bold text-white rounded-full transition-colors shadow-sm ${
                    pendingReview.type === 'recommend' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  Post to Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Business Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h2 className="text-xl font-extrabold text-gray-900">Add a Place</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600 bg-white rounded-full p-1.5 shadow-sm border border-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddBusiness} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-extrabold text-gray-700 mb-1.5">Business Name *</label>
                <input required name="name" type="text" className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none transition-shadow bg-gray-50 focus:bg-white" placeholder="e.g., Tripoli Supermarket" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-extrabold text-gray-700 mb-1.5">City *</label>
                  <input required name="location" type="text" className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none transition-shadow bg-gray-50 focus:bg-white" placeholder="e.g., Tripoli" />
                </div>
                <div>
                  <label className="block text-sm font-extrabold text-gray-700 mb-1.5">Category *</label>
                  <select name="category" required className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none bg-gray-50 focus:bg-white transition-shadow">
                    {CATEGORIES.filter(c => c.id !== 'All').map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-extrabold text-gray-700 mb-1.5">Social Link</label>
                <select name="source" className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none mb-2 bg-gray-50 focus:bg-white transition-shadow">
                  <option value="facebook">Facebook Page URL</option>
                  <option value="google">Google Maps Link</option>
                  <option value="manual">No Link</option>
                </select>
                <input name="url" type="url" className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none transition-shadow text-sm bg-gray-50 focus:bg-white" placeholder="Paste link here (optional)" />
              </div>
              <div className="pt-2">
                <button type="submit" className="w-full bg-teal-600 hover:bg-teal-700 text-white font-extrabold py-3.5 rounded-full transition-colors shadow-sm">
                  Add to Neighborhood
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Limit Reached Modal */}
      {showLimitModal && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl p-8 text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="w-20 h-20 bg-teal-50 text-teal-600 rounded-full flex items-center justify-center mx-auto mb-5 border-4 border-white shadow-sm">
              <Shield className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-extrabold text-gray-900 mb-3">Keep the Neighborhood Safe</h2>
            <p className="text-gray-600 mb-8 font-medium">
              You&apos;ve hit your limit of <strong>{VOTE_LIMIT} anonymous logs</strong> this week. Please verify your account to continue keeping local reviews genuine. It&apos;s free!
            </p>
            <div className="space-y-3">
              <button 
                onClick={() => { setShowLimitModal(false); setShowVerificationModal(true); }}
                className="w-full bg-teal-600 hover:bg-teal-700 text-white font-extrabold py-4 rounded-full transition-colors shadow-sm"
              >
                Verify Free Account
              </button>
              <button 
                onClick={() => setShowLimitModal(false)}
                className="w-full bg-transparent text-gray-500 hover:text-gray-800 font-bold py-3 rounded-full transition-colors"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verification Modal */}
      {showVerificationModal && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h2 className="text-xl font-extrabold text-gray-900">Neighbor Verification</h2>
              <button onClick={() => setShowVerificationModal(false)} className="text-gray-400 hover:text-gray-600 bg-white rounded-full p-1.5 shadow-sm border border-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleVerify} className="p-6">
              <div className="mb-6 flex items-start gap-3 p-4 bg-teal-50 border border-teal-100 text-teal-800 rounded-2xl text-sm font-medium">
                <Shield className="w-5 h-5 flex-shrink-0 mt-0.5 text-teal-600" />
                <p>Verifying prevents fake reviews and unlocks future local rewards. <strong>Your number is never shared publicly.</strong></p>
              </div>
              
              <div className="mb-8">
                <label className="block text-sm font-extrabold text-gray-700 mb-2">Libyan Phone Number</label>
                <div className="flex shadow-sm rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-teal-500">
                  <span className="inline-flex items-center px-4 border border-r-0 border-gray-300 bg-gray-100 text-gray-500 font-bold">
                    +218
                  </span>
                  <input required type="tel" pattern="[0-9]{9}" placeholder="9X XXX XXXX" className="flex-1 block w-full px-4 py-3 border border-gray-300 outline-none bg-gray-50 focus:bg-white" />
                </div>
              </div>

              <button type="submit" className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-extrabold py-4 rounded-full transition-colors shadow-sm">
                <Phone className="w-5 h-5" />
                Send SMS Code
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
