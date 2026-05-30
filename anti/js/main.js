/**
 * Lankabooks.lk - Core Application JavaScript
 * Handles persistent shopping cart, dark/light theme, layout interactions, and toast alerts.
 */

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initHeaderCartCount();
  setupLayoutInteractions();
  setupGlobalSearch();
});

/* ==========================================================================
   1. THEME CONTROLLER (Dark / Light Mode)
   ========================================================================== */
function initTheme() {
  const currentTheme = localStorage.getItem('theme') || 'light';
  if (currentTheme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  showToast(isDark ? '🌙 Dark Mode Activated' : '☀️ Light Mode Activated', 'success');
}

/* ==========================================================================
   2. PERSISTENT SHOPPING CART SYSTEM
   ========================================================================== */
function getCart() {
  try {
    return JSON.parse(localStorage.getItem('lb_cart')) || [];
  } catch (e) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem('lb_cart', JSON.stringify(cart));
  updateHeaderCartCount();
  // Trigger custom event for other pages or local views to listen to
  window.dispatchEvent(new Event('cartUpdated'));
}

function addToCart(bookId, quantity = 1) {
  const cart = getCart();
  const book = window.books ? window.books.find(b => b.id === Number(bookId)) : null;
  
  if (!book) {
    showToast('❌ Error: Book not found.', 'error');
    return;
  }
  
  if (!book.inStock) {
    showToast('⚠️ Sorry, this book is currently Out of Stock.', 'warning');
    return;
  }

  const existingItem = cart.find(item => item.id === Number(bookId));
  if (existingItem) {
    existingItem.quantity += Number(quantity);
  } else {
    cart.push({
      id: Number(bookId),
      title: book.title,
      price: book.price,
      coverColor: book.coverColor,
      coverText: book.coverText,
      quantity: Number(quantity)
    });
  }

  saveCart(cart);
  showToast(`🛒 "${book.title.split(' (')[0]}" added to cart!`, 'success');
}

function removeFromCart(bookId) {
  let cart = getCart();
  const item = cart.find(i => i.id === Number(bookId));
  cart = cart.filter(i => i.id !== Number(bookId));
  saveCart(cart);
  if (item) {
    showToast(`🗑️ "${item.title.split(' (')[0]}" removed from cart.`, 'info');
  }
}

function updateCartQuantity(bookId, quantity) {
  const cart = getCart();
  const item = cart.find(i => i.id === Number(bookId));
  if (item) {
    item.quantity = Math.max(1, Number(quantity));
    saveCart(cart);
  }
}

function getCartCount() {
  const cart = getCart();
  return cart.reduce((total, item) => total + item.quantity, 0);
}

function getCartTotal() {
  const cart = getCart();
  return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
}

function clearCart() {
  saveCart([]);
}

function initHeaderCartCount() {
  updateHeaderCartCount();
}

function updateHeaderCartCount() {
  const countBadge = document.getElementById('cart-count');
  if (countBadge) {
    const count = getCartCount();
    countBadge.textContent = count;
    if (count > 0) {
      countBadge.classList.remove('hidden');
    } else {
      countBadge.classList.add('hidden');
    }
  }
}

/* ==========================================================================
   3. TOAST NOTIFICATION SYSTEM
   ========================================================================== */
function showToast(message, type = 'success') {
  // Create container if not exists
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'fixed bottom-5 right-5 z-[9999] flex flex-col gap-3 max-w-sm w-full px-4 md:px-0';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  
  // Style type colors
  let bgStyles = 'bg-white dark:bg-slate-900 border-l-4 shadow-2xl';
  let borderStyle = 'border-orange-500';
  if (type === 'error') borderStyle = 'border-red-500';
  if (type === 'warning') borderStyle = 'border-yellow-500';
  if (type === 'info') borderStyle = 'border-blue-500';
  if (type === 'success') borderStyle = 'border-emerald-500';

  toast.className = `transform translate-y-5 opacity-0 transition-all duration-300 ease-out p-4 rounded-xl flex items-center justify-between gap-3 text-slate-800 dark:text-slate-100 font-medium ${bgStyles} ${borderStyle} shadow-lg backdrop-blur-md bg-opacity-95 dark:bg-opacity-95`;
  
  toast.innerHTML = `
    <span class="text-sm">${message}</span>
    <button class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors" onclick="this.parentElement.remove()">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  `;

  container.appendChild(toast);

  // Trigger animations
  setTimeout(() => {
    toast.classList.remove('translate-y-5', 'opacity-0');
  }, 10);

  // Auto remove after 3.5s
  setTimeout(() => {
    toast.classList.add('translate-y-2', 'opacity-0');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3500);
}

/* ==========================================================================
   4. NAVIGATION DRAWER & MOBILE INTERACTIONS
   ========================================================================== */
function setupLayoutInteractions() {
  const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  const closeMobileMenu = document.getElementById('close-mobile-menu');
  
  // Theme toggler click binding
  const themeTogglers = document.querySelectorAll('.theme-toggle-btn');
  themeTogglers.forEach(btn => {
    btn.addEventListener('click', toggleTheme);
  });

  if (mobileMenuToggle && mobileMenu && closeMobileMenu) {
    mobileMenuToggle.addEventListener('click', () => {
      mobileMenu.classList.remove('translate-x-full');
      document.body.classList.add('overflow-hidden');
    });

    closeMobileMenu.addEventListener('click', () => {
      mobileMenu.classList.add('translate-x-full');
      document.body.classList.remove('overflow-hidden');
    });

    // Close menu when clicking links
    const mobileLinks = mobileMenu.querySelectorAll('a');
    mobileLinks.forEach(link => {
      link.addEventListener('click', () => {
        mobileMenu.classList.add('translate-x-full');
        document.body.classList.remove('overflow-hidden');
      });
    });
  }
}

/* ==========================================================================
   5. GLOBAL SEARCH INDEX
   ========================================================================== */
function setupGlobalSearch() {
  const searchInputs = document.querySelectorAll('.global-search-input');
  
  searchInputs.forEach(input => {
    // Wrap input and create suggestions container
    const wrapper = input.parentElement;
    if (!wrapper) return;
    
    // Set absolute positioning on suggestions container
    const suggestions = document.createElement('div');
    suggestions.className = 'absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl z-[100] max-h-60 overflow-y-auto hidden';
    wrapper.classList.add('relative');
    wrapper.appendChild(suggestions);

    input.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase().trim();
      if (!query || !window.books) {
        suggestions.innerHTML = '';
        suggestions.classList.add('hidden');
        return;
      }

      const matches = window.books.filter(book => 
        book.title.toLowerCase().includes(query) || 
        book.author.toLowerCase().includes(query) ||
        book.category.toLowerCase().includes(query)
      ).slice(0, 5); // Max 5 suggestions

      if (matches.length === 0) {
        suggestions.innerHTML = `
          <div class="p-4 text-sm text-slate-500 dark:text-slate-400 text-center">
            No books found for "${e.target.value}"
          </div>
        `;
      } else {
        suggestions.innerHTML = matches.map(book => `
          <a href="book-details.html?id=${book.id}" class="flex items-center gap-3 p-3 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors border-b border-slate-100 dark:border-slate-800 last:border-0">
            <div class="h-10 w-8 rounded flex-shrink-0 bg-gradient-to-br ${book.coverColor} flex items-center justify-center text-[6px] text-white font-bold p-1 text-center shadow">
              ${book.coverText}
            </div>
            <div class="overflow-hidden">
              <div class="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">${book.title}</div>
              <div class="text-xs text-slate-500 dark:text-slate-400 truncate">${book.author} • <span class="text-emerald-500 dark:text-emerald-400 font-bold">Rs. ${book.price.toLocaleString()}</span></div>
            </div>
          </a>
        `).join('');
      }
      
      suggestions.classList.remove('hidden');
    });

    // Close suggestion pane on click outside
    document.addEventListener('click', (e) => {
      if (!wrapper.contains(e.target)) {
        suggestions.classList.add('hidden');
      }
    });

    // Enter key triggers redirect to shop.html?search=query
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const query = e.target.value.trim();
        if (query) {
          window.location.href = `shop.html?search=${encodeURIComponent(query)}`;
        }
      }
    });
  });
}

// Expose functions globally
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateCartQuantity = updateCartQuantity;
window.getCart = getCart;
window.getCartCount = getCartCount;
window.getCartTotal = getCartTotal;
window.clearCart = clearCart;
window.showToast = showToast;
window.toggleTheme = toggleTheme;
