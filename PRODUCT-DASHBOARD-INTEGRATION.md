<!-- 
  INTEGRATION CODE FOR STAFF PORTAL DASHBOARD
  
  Add this to your existing staff portal (portal.cirkledevelopment.co.uk)
  
  1. Add the button to your dashboard nav/menu
  2. Include the modal HTML and JavaScript
  3. Update the product dashboard iframe src to your actual path
-->

<!-- ===== ADD THIS BUTTON TO YOUR DASHBOARD NAV ===== -->
<button id="productDashBtn" class="nav-btn products-btn" onclick="openProductDashboard()">
    <span>📦</span> Product Manager
</button>

<!-- ===== ADD THIS STYLE TO YOUR STYLESHEET ===== -->
<style>
  .products-btn {
    background: linear-gradient(135deg, #0090ff, #00d4ff);
    color: white;
    padding: 10px 20px;
    border-radius: 10px;
    border: none;
    cursor: pointer;
    font-weight: 600;
    transition: all 0.3s;
    font-size: 0.9rem;
  }

  .products-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(0, 130, 255, 0.4);
  }

  /* Loading Screen */
  .loading-overlay {
    position: fixed;
    inset: 0;
    background: rgba(5, 13, 26, 0.95);
    backdrop-filter: blur(10px);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    gap: 24px;
    z-index: 9999;
    opacity: 0;
    visibility: hidden;
    transition: all 0.3s ease;
  }

  .loading-overlay.active {
    opacity: 1;
    visibility: visible;
  }

  .loading-content {
    text-align: center;
  }

  .loading-logo {
    width: 80px;
    height: 80px;
    margin: 0 auto 20px;
    background: linear-gradient(135deg, #00b4ff, #0066ff);
    border-radius: 16px;
    display: grid;
    place-items: center;
    font-size: 2rem;
    animation: float 3s ease-in-out infinite;
  }

  @keyframes float {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-20px); }
  }

  .loading-text {
    color: #6cb8ff;
    font-size: 1.1rem;
    font-weight: 600;
    margin-bottom: 20px;
  }

  .loading-bar {
    width: 200px;
    height: 4px;
    background: rgba(0, 130, 255, 0.1);
    border-radius: 4px;
    overflow: hidden;
  }

  .loading-bar-inner {
    height: 100%;
    background: linear-gradient(90deg, #00b4ff, #0066ff, #7b61ff);
    width: 0%;
    animation: loadingFill 2s ease-in-out forwards;
    border-radius: 4px;
  }

  @keyframes loadingFill {
    0% { width: 0%; }
    50% { width: 70%; }
    100% { width: 100%; }
  }

  /* Product Dashboard Modal */
  .product-dashboard-container {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(5px);
    display: none;
    align-items: center;
    justify-content: center;
    z-index: 10000;
    padding: 20px;
  }

  .product-dashboard-container.active {
    display: flex;
  }

  .product-dashboard-iframe {
    width: 100%;
    max-width: 1200px;
    height: 90vh;
    border: none;
    border-radius: 20px;
    background: #050d1a;
  }
</style>

<!-- ===== ADD THIS HTML TO YOUR DASHBOARD ===== -->
<div class="loading-overlay" id="loadingOverlay">
  <div class="loading-content">
    <div class="loading-logo">📦</div>
    <div class="loading-text">Loading Product Manager...</div>
    <div class="loading-bar">
      <div class="loading-bar-inner"></div>
    </div>
  </div>
</div>

<div class="product-dashboard-container" id="productDashContainer">
  <!-- The product dashboard will load here -->
  <!-- Update the src to match your product-dashboard.html location -->
  <iframe 
    id="productDashIframe" 
    class="product-dashboard-iframe"
    src="https://cirkledevelopment.co.uk/product-dashboard.html"
    allow="none"
  ></iframe>
</div>

<!-- ===== ADD THIS JAVASCRIPT TO YOUR DASHBOARD ===== -->
<script>
  function openProductDashboard() {
    // Show loading screen
    const loadingOverlay = document.getElementById('loadingOverlay');
    const dashContainer = document.getElementById('productDashContainer');
    
    loadingOverlay.classList.add('active');
    
    // Simulate loading delay, then show dashboard
    // (Adjust timeout based on your network speed - 1500ms is safe)
    setTimeout(() => {
      loadingOverlay.classList.remove('active');
      dashContainer.classList.add('active');
    }, 1500);
  }

  function closeProductDashboard() {
    document.getElementById('productDashContainer').classList.remove('active');
  }

  // Listen for iframe close message
  window.addEventListener('message', (event) => {
    if (event.data.type === 'productDashboardClosed') {
      closeProductDashboard();
    }
  });
</script>

<!--
  DEPLOYMENT INSTRUCTIONS:
  
  1. Product Dashboard HTML:
     - Place product-dashboard.html on your main website (cirkledevelopment.co.uk)
     - Update the iframe src above to point to it
  
  2. Cloudflare Worker API:
     - Worker is deployed: `https://cirkle-products-api.marcusray.workers.dev`
     - No additional setup needed! API is live and ready
  
  3. Staff Portal Integration:
     - Copy all the code above into your staff portal dashboard
     - The button will open the product manager in a modal
     - Loading screen shows while iframe loads
  
  Example file structure:
  
  Main Website (cirkledevelopment.co.uk):
  ├── product-dashboard.html (the product manager UI)
  └── other pages...
  
  Staff Portal (portal.cirkledevelopment.co.uk):
  ├── admin/index.html (or your main dashboard)
  └── includes the integration code above
  
  Cloudflare Workers (workers-kv):
  └── products-api.cirkledevelopment.workers.dev (API endpoint)
-->
