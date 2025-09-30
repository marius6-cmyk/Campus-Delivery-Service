// CLSU Hatid Mobile Application JavaScript

// Application State
let currentUser = null;
let users = [];
let orders = [];
let currentBooking = {};
let currentStep = 1;
let simulationTimers = {};
let simulationIntervals = {};

// Internal Timing Configuration (fast for demonstration, but hidden from users)
const INTERNAL_TIMING = {
  pending_duration: 3000,     // 3 seconds
  accepted_duration: 5000,    // 5 seconds  
  in_transit_duration: 15000, // 15 seconds
  countdown_interval: 1000,   // 1 second updates
  notification_delay: 500     // 0.5 second delay
};

// Application Data
const appData = {
  fee_structure: {
    "Document Delivery": {normal: 25, urgent: 40, emergency: 60},
    "Package Delivery": {normal: 35, urgent: 50, emergency: 75},
    "Food Delivery": {normal: 30, urgent: 45, emergency: 65},
    "Academic Materials": {normal: 20, urgent: 35, emergency: 55}
  },
  delivery_times: {
    normal: {min: 30, max: 45},
    urgent: {min: 15, max: 30},
    emergency: {min: 10, max: 20}
  },
  campus_locations: [
    {name: "Administration Building", zone: "Central", distance_factor: 1.0},
    {name: "Library", zone: "Central", distance_factor: 1.0},
    {name: "College of Engineering", zone: "North", distance_factor: 1.2},
    {name: "College of Business", zone: "South", distance_factor: 1.1},
    {name: "College of Agriculture", zone: "East", distance_factor: 1.3},
    {name: "College of Education", zone: "West", distance_factor: 1.1},
    {name: "Student Center", zone: "Central", distance_factor: 1.0},
    {name: "Dormitory A", zone: "North", distance_factor: 1.4},
    {name: "Dormitory B", zone: "South", distance_factor: 1.4},
    {name: "Cafeteria", zone: "Central", distance_factor: 1.0},
    {name: "Gymnasium", zone: "West", distance_factor: 1.2},
    {name: "Medical Clinic", zone: "Central", distance_factor: 1.0},
    {name: "Faculty Center", zone: "East", distance_factor: 1.1},
    {name: "Graduate School", zone: "North", distance_factor: 1.2}
  ],
  departments: [
    "College of Agriculture",
    "College of Engineering", 
    "College of Business Administration",
    "College of Education",
    "College of Arts and Sciences",
    "College of Veterinary Science and Medicine",
    "Graduate School",
    "Administration",
    "Extension Services"
  ],
  status_flow: [
    {status: "Pending", description: "Order submitted, waiting for driver", icon: "⏳"},
    {status: "Accepted", description: "Driver assigned and confirmed", icon: "✅"},
    {status: "In Transit", description: "Driver is on the way", icon: "🚚"},
    {status: "Delivered", description: "Package successfully delivered", icon: "📦"},
    {status: "Rated", description: "Service rated by customer", icon: "⭐"}
  ],
  sample_users: [
    {
      id: "2021-001",
      name: "Maria Santos",
      role: "Student",
      department: "College of Engineering",
      email: "maria.santos@clsu.edu.ph",
      phone: "09123456789",
      password: "password123"
    },
    {
      id: "2021-002", 
      name: "Juan Dela Cruz",
      role: "Student",
      department: "College of Business Administration",
      email: "juan.delacruz@clsu.edu.ph",
      phone: "09234567890",
      password: "password123"
    },
    {
      id: "DR-001",
      name: "Roberto Garcia",
      role: "Driver",
      department: "Transportation Services", 
      email: "roberto.garcia@clsu.edu.ph",
      phone: "09345678901",
      password: "driver123"
    }
  ]
};

// Order Processing Functions
function startOrderProcessing(orderId) {
  console.log(`Starting order processing for ${orderId}`);
  
  const order = orders.find(o => o.id === orderId);
  if (!order) return;
  
  // Clear any existing timers for this order
  clearOrderTimers(orderId);
  
  // Set up automatic status progression (internal timing)
  simulationTimers[orderId] = {
    acceptedTimer: setTimeout(() => {
      updateOrderStatus(orderId, 'Accepted');
    }, INTERNAL_TIMING.pending_duration),
    
    inTransitTimer: setTimeout(() => {
      updateOrderStatus(orderId, 'In Transit');
    }, INTERNAL_TIMING.pending_duration + INTERNAL_TIMING.accepted_duration),
    
    deliveredTimer: setTimeout(() => {
      updateOrderStatus(orderId, 'Delivered');
    }, INTERNAL_TIMING.pending_duration + INTERNAL_TIMING.accepted_duration + INTERNAL_TIMING.in_transit_duration)
  };
  
  // Start progress display if on tracking page
  if (document.getElementById('tracking-page').classList.contains('active')) {
    startProgressDisplay(orderId);
  }
  
  showToast(`Order ${orderId} is being processed`, 'success');
}

function updateOrderStatus(orderId, newStatus) {
  console.log(`Updating order ${orderId} to status: ${newStatus}`);
  
  const orderIndex = orders.findIndex(o => o.id === orderId);
  if (orderIndex === -1) return;
  
  const order = orders[orderIndex];
  const previousStatus = order.status;
  order.status = newStatus;
  
  // Assign driver when accepted
  if (newStatus === 'Accepted') {
    order.driver = 'Roberto Garcia';
  }
  
  // Add timestamp for status change
  order.lastStatusUpdate = new Date().toISOString();
  
  // Show notification
  setTimeout(() => {
    let message = '';
    switch (newStatus) {
      case 'Accepted':
        message = `Order ${orderId} accepted by driver`;
        break;
      case 'In Transit':
        message = `Order ${orderId} is on the way`;
        break;
      case 'Delivered':
        message = `Order ${orderId} has been delivered`;
        break;
    }
    if (message) showToast(message, 'success');
  }, INTERNAL_TIMING.notification_delay);
  
  // Update UI if user is viewing relevant pages
  if (currentUser && order.customerId === currentUser.id) {
    updateUI(orderId);
  }
  
  // Special handling for delivered status
  if (newStatus === 'Delivered') {
    clearOrderTimers(orderId);
    setTimeout(() => {
      showToast(`Your order has been delivered successfully! Please rate your experience.`, 'success');
    }, 1000);
  }
}

function clearOrderTimers(orderId) {
  if (simulationTimers[orderId]) {
    Object.values(simulationTimers[orderId]).forEach(timer => {
      if (timer) clearTimeout(timer);
    });
    delete simulationTimers[orderId];
  }
  
  if (simulationIntervals[orderId]) {
    Object.values(simulationIntervals[orderId]).forEach(interval => {
      if (interval) clearInterval(interval);
    });
    delete simulationIntervals[orderId];
  }
}

function startProgressDisplay(orderId) {
  const order = orders.find(o => o.id === orderId);
  if (!order) return;
  
  // Show estimated time remaining based on status
  let estimatedMinutes = 0;
  switch (order.status) {
    case 'Pending':
      estimatedMinutes = Math.floor(Math.random() * 5) + 3; // 3-7 minutes
      break;
    case 'Accepted':
      estimatedMinutes = Math.floor(Math.random() * 10) + 5; // 5-14 minutes
      break;
    case 'In Transit':
      estimatedMinutes = Math.floor(Math.random() * 20) + 10; // 10-29 minutes
      break;
    default:
      return;
  }
  
  // Clear existing interval
  if (simulationIntervals[orderId]?.countdown) {
    clearInterval(simulationIntervals[orderId].countdown);
  }
  
  // Start countdown display (showing realistic estimates to user)
  simulationIntervals[orderId] = simulationIntervals[orderId] || {};
  simulationIntervals[orderId].countdown = setInterval(() => {
    estimatedMinutes -= 1;
    
    if (estimatedMinutes <= 0) {
      clearInterval(simulationIntervals[orderId].countdown);
      return;
    }
    
    // Update countdown display
    const countdownElement = document.getElementById('status-countdown');
    if (countdownElement) {
      countdownElement.textContent = `Est. ${estimatedMinutes} minutes remaining`;
    }
  }, 60000); // Update every minute for realistic display
}

function updateUI(orderId) {
  // Update dashboard if visible
  if (document.getElementById('dashboard-page').classList.contains('active')) {
    updateDashboardStats();
    loadRecentOrders();
  }
  
  // Update orders page if visible
  if (document.getElementById('orders-page').classList.contains('active')) {
    loadOrders();
  }
  
  // Update tracking page if visible and showing this order
  if (document.getElementById('tracking-page').classList.contains('active')) {
    const currentOrder = orders.find(o => o.id === orderId);
    if (currentOrder) {
      loadTrackingInfo(currentOrder);
    }
  }
}

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
  initializeApp();
  setupEventListeners();
  setupTouchEvents();
});

function initializeApp() {
  // Initialize sample data
  users = [...appData.sample_users];
  
  // Create sample orders
  orders = [
    {
      id: "ORD-001",
      customer: "Maria Santos",
      customerId: "2021-001", 
      service_type: "Document Delivery",
      pickup_location: "College of Engineering",
      delivery_location: "Administration Building",
      status: "In Transit",
      driver: "Roberto Garcia",
      fee: 25,
      urgency: "normal",
      estimated_time: "35 minutes",
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      payment_method: "cod",
      rating: null,
      lastStatusUpdate: new Date().toISOString()
    },
    {
      id: "ORD-002",
      customer: "Juan Dela Cruz", 
      customerId: "2021-002",
      service_type: "Package Delivery",
      pickup_location: "Student Center",
      delivery_location: "Dormitory A", 
      status: "Delivered",
      driver: "Roberto Garcia",
      fee: 50,
      urgency: "urgent",
      estimated_time: "20 minutes",
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      payment_method: "gcash",
      rating: 5,
      lastStatusUpdate: new Date().toISOString()
    }
  ];
  
  // Populate dropdowns
  populateDropdowns();
  
  // Show landing page
  showPage('landing-page');
}

function populateDropdowns() {
  // Populate departments
  const departmentSelect = document.getElementById('register-department');
  if (departmentSelect) {
    departmentSelect.innerHTML = '<option value="">Select Department</option>';
    appData.departments.forEach(dept => {
      const option = document.createElement('option');
      option.value = dept;
      option.textContent = dept;
      departmentSelect.appendChild(option);
    });
  }

  // Populate locations
  const pickupSelect = document.getElementById('pickup-location');
  const deliverySelect = document.getElementById('delivery-location');
  
  if (pickupSelect) {
    pickupSelect.innerHTML = '<option value="">Select pickup location</option>';
    appData.campus_locations.forEach(location => {
      const option = document.createElement('option');
      option.value = location.name;
      option.textContent = location.name;
      pickupSelect.appendChild(option);
    });
  }

  if (deliverySelect) {
    deliverySelect.innerHTML = '<option value="">Select delivery location</option>';
    appData.campus_locations.forEach(location => {
      const option = document.createElement('option');
      option.value = location.name;
      option.textContent = location.name;
      deliverySelect.appendChild(option);
    });
  }
}

function setupEventListeners() {
  // Login form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  // Register form
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
  }

  // Profile form
  const profileForm = document.getElementById('profile-form');
  if (profileForm) {
    profileForm.addEventListener('submit', handleProfileUpdate);
  }

  // Service options
  const serviceOptions = document.querySelectorAll('.service-option');
  serviceOptions.forEach(option => {
    option.addEventListener('click', selectService);
  });

  // Payment options
  const paymentOptions = document.querySelectorAll('.payment-option');
  paymentOptions.forEach(option => {
    option.addEventListener('click', selectPayment);
  });
}

function setupTouchEvents() {
  // Add touch feedback to interactive elements
  const interactiveElements = document.querySelectorAll('.action-card, .service-option, .payment-option, .order-card');
  
  interactiveElements.forEach(element => {
    element.addEventListener('touchstart', function() {
      this.style.opacity = '0.7';
    });
    
    element.addEventListener('touchend', function() {
      this.style.opacity = '1';
    });
    
    element.addEventListener('touchcancel', function() {
      this.style.opacity = '1';
    });
  });
}

// Page Navigation
function showPage(pageId) {
  // Update bottom nav active state
  updateBottomNav(pageId);
  
  // Hide all pages
  const pages = document.querySelectorAll('.page');
  pages.forEach(page => page.classList.remove('active'));

  // Show selected page
  const targetPage = document.getElementById(pageId);
  if (targetPage) {
    targetPage.classList.add('active');
  }

  // Load page-specific content
  if (pageId === 'dashboard-page') {
    loadDashboard();
  } else if (pageId === 'booking-page') {
    resetBooking();
  } else if (pageId === 'orders-page') {
    loadOrders();
  } else if (pageId === 'profile-page') {
    loadProfile();
  }
}

function updateBottomNav(pageId) {
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => item.classList.remove('active'));
  
  // Find matching nav item and activate it
  navItems.forEach(item => {
    const onclick = item.getAttribute('onclick');
    if (onclick && onclick.includes(pageId)) {
      item.classList.add('active');
    }
  });
}

// Authentication
function handleLogin(e) {
  e.preventDefault();
  
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  showLoadingOverlay();
  
  // Simulate login processing
  setTimeout(() => {
    // Find user by email or ID
    const user = users.find(u => 
      (u.email === email || u.id === email) && u.password === password
    );
    
    hideLoadingOverlay();
    
    if (user) {
      currentUser = user;
      showToast('Login successful! Welcome to CLSU Hatid', 'success');
      showPage('dashboard-page');
    } else {
      showToast('Invalid credentials', 'error');
    }
  }, 1500);
}

function handleRegister(e) {
  e.preventDefault();
  
  const formData = {
    name: document.getElementById('register-name').value,
    id: document.getElementById('register-id').value,
    email: document.getElementById('register-email').value,
    phone: document.getElementById('register-phone').value,
    role: document.getElementById('register-role').value,
    department: document.getElementById('register-department').value,
    password: document.getElementById('register-password').value
  };

  // Validation
  if (users.find(u => u.email === formData.email)) {
    showToast('Email already registered', 'error');
    return;
  }

  if (users.find(u => u.id === formData.id)) {
    showToast('ID already registered', 'error');
    return;
  }

  // Create new user
  const newUser = { ...formData };
  users.push(newUser);
  
  showToast('Registration successful!', 'success');
  showPage('login-page');
}

function logout() {
  // Clear all timers
  Object.keys(simulationTimers).forEach(orderId => {
    clearOrderTimers(orderId);
  });
  
  currentUser = null;
  showToast('Logged out successfully', 'success');
  showPage('landing-page');
}

// Dashboard
function loadDashboard() {
  if (!currentUser) {
    showPage('landing-page');
    return;
  }

  // Update user info
  document.getElementById('user-name').textContent = currentUser.name;
  document.getElementById('user-role').textContent = currentUser.role;

  // Update stats
  updateDashboardStats();
  
  // Load recent orders
  loadRecentOrders();
}

function updateDashboardStats() {
  const userOrders = orders.filter(order => order.customerId === currentUser.id);
  
  document.getElementById('total-orders').textContent = userOrders.length;
  document.getElementById('pending-orders').textContent = 
    userOrders.filter(order => ['Pending', 'Accepted', 'In Transit'].includes(order.status)).length;
  document.getElementById('completed-orders').textContent = 
    userOrders.filter(order => order.status === 'Delivered').length;
}

function loadRecentOrders() {
  const userOrders = orders
    .filter(order => order.customerId === currentUser.id)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 3);

  const container = document.getElementById('recent-orders');
  if (!container) return;

  if (userOrders.length === 0) {
    container.innerHTML = '<p class="no-orders">No recent orders</p>';
    return;
  }

  container.innerHTML = userOrders.map(order => `
    <div class="order-card" onclick="viewOrderTracking('${order.id}')">
      <div class="order-header">
        <div class="order-id">${order.id}</div>
        <div class="order-status status-${order.status.toLowerCase().replace(' ', '-')}">${order.status}</div>
      </div>
      <div class="order-details">
        <div class="order-detail">
          <span class="label">Service:</span>
          <span class="value">${order.service_type}</span>
        </div>
        <div class="order-detail">
          <span class="label">From:</span>
          <span class="value">${order.pickup_location}</span>
        </div>
        <div class="order-detail">
          <span class="label">To:</span>
          <span class="value">${order.delivery_location}</span>
        </div>
        <div class="order-detail">
          <span class="label">Fee:</span>
          <span class="value">₱${order.fee}</span>
        </div>
      </div>
    </div>
  `).join('');
}

// Booking Flow
function resetBooking() {
  currentBooking = {};
  currentStep = 1;
  showBookingStep(1);
  
  // Reset form
  document.querySelectorAll('.service-option').forEach(el => el.classList.remove('selected'));
  document.querySelectorAll('.payment-option').forEach(el => el.classList.remove('active'));
  document.getElementById('next-step-1').disabled = true;
  
  // Activate first payment option by default
  const firstPayment = document.querySelector('.payment-option');
  if (firstPayment) {
    firstPayment.classList.add('active');
    currentBooking.payment_method = firstPayment.dataset.payment;
  }
}

function showBookingStep(step) {
  // Update step indicators
  for (let i = 1; i <= 4; i++) {
    const stepEl = document.getElementById(`step-${i}`);
    const stepContent = document.getElementById(`booking-step-${i}`);
    
    if (stepEl) {
      stepEl.classList.remove('active', 'completed');
      if (i < step) stepEl.classList.add('completed');
      else if (i === step) stepEl.classList.add('active');
    }
    
    if (stepContent) {
      stepContent.classList.remove('active');
      if (i === step) stepContent.classList.add('active');
    }
  }
  
  currentStep = step;
}

function selectService(e) {
  // Remove previous selection
  document.querySelectorAll('.service-option').forEach(el => el.classList.remove('selected'));
  
  // Add selection to clicked option
  e.currentTarget.classList.add('selected');
  
  // Store service type
  currentBooking.service_type = e.currentTarget.dataset.service;
  
  // Enable next button
  document.getElementById('next-step-1').disabled = false;
  
  // Calculate fee if locations are selected
  calculateFee();
}

function selectPayment(e) {
  // Remove previous selection
  document.querySelectorAll('.payment-option').forEach(el => el.classList.remove('active'));
  
  // Add selection to clicked option
  e.currentTarget.classList.add('active');
  
  // Store payment method
  currentBooking.payment_method = e.currentTarget.dataset.payment;
}

function nextBookingStep() {
  if (currentStep < 4) {
    if (validateCurrentStep()) {
      showBookingStep(currentStep + 1);
      
      if (currentStep === 4) {
        // Show order summary
        showOrderSummary();
      }
    }
  }
}

function prevBookingStep() {
  if (currentStep > 1) {
    showBookingStep(currentStep - 1);
  }
}

function validateCurrentStep() {
  switch (currentStep) {
    case 1:
      return currentBooking.service_type;
    case 2:
      const pickup = document.getElementById('pickup-location').value;
      const delivery = document.getElementById('delivery-location').value;
      const urgency = document.getElementById('urgency-level').value;
      
      if (!pickup || !delivery) {
        showToast('Please select both pickup and delivery locations', 'error');
        return false;
      }
      
      currentBooking.pickup_location = pickup;
      currentBooking.delivery_location = delivery;
      currentBooking.urgency = urgency;
      
      return true;
    case 3:
      const requiredFields = ['pickup-contact', 'pickup-phone', 'recipient-name', 'recipient-phone', 'package-description'];
      
      for (let field of requiredFields) {
        const value = document.getElementById(field).value.trim();
        if (!value) {
          showToast('Please fill in all required fields', 'error');
          return false;
        }
        currentBooking[field.replace('-', '_')] = value;
      }
      
      // Optional special instructions
      currentBooking.special_instructions = document.getElementById('special-instructions').value;
      
      return true;
    default:
      return true;
  }
}

function calculateFee() {
  const serviceType = currentBooking.service_type;
  const pickup = document.getElementById('pickup-location')?.value;
  const delivery = document.getElementById('delivery-location')?.value;
  const urgency = document.getElementById('urgency-level')?.value || 'normal';
  
  if (!serviceType || !pickup || !delivery) return;
  
  // Get base fee
  const baseFee = appData.fee_structure[serviceType]?.[urgency] || 0;
  
  // Get distance factors
  const pickupLocation = appData.campus_locations.find(l => l.name === pickup);
  const deliveryLocation = appData.campus_locations.find(l => l.name === delivery);
  
  let distanceFactor = 1.0;
  if (pickupLocation && deliveryLocation) {
    distanceFactor = Math.max(pickupLocation.distance_factor, deliveryLocation.distance_factor);
  }
  
  // Calculate final fee
  const finalFee = Math.round(baseFee * distanceFactor);
  
  // Get estimated time
  const timeRange = appData.delivery_times[urgency];
  const estimatedTime = `${timeRange.min}-${timeRange.max} minutes`;
  
  // Update fee preview
  const feePreview = document.getElementById('fee-preview');
  if (feePreview) {
    document.getElementById('delivery-fee').textContent = `₱${finalFee}`;
    document.getElementById('estimated-time').textContent = estimatedTime;
    feePreview.style.display = 'block';
    
    // Store in booking
    currentBooking.fee = finalFee;
    currentBooking.estimated_time = estimatedTime;
    
    // Enable next button
    const nextBtn = document.getElementById('next-step-2');
    if (nextBtn) nextBtn.disabled = false;
  }
}

function showOrderSummary() {
  const summaryContainer = document.getElementById('order-summary');
  if (!summaryContainer) return;
  
  summaryContainer.innerHTML = `
    <div class="summary-item">
      <span>Service Type:</span>
      <span>${currentBooking.service_type}</span>
    </div>
    <div class="summary-item">
      <span>From:</span>
      <span>${currentBooking.pickup_location}</span>
    </div>
    <div class="summary-item">
      <span>To:</span>
      <span>${currentBooking.delivery_location}</span>
    </div>
    <div class="summary-item">
      <span>Urgency:</span>
      <span>${currentBooking.urgency}</span>
    </div>
    <div class="summary-item">
      <span>Estimated Time:</span>
      <span>${currentBooking.estimated_time}</span>
    </div>
    <div class="summary-item">
      <span>Total Fee:</span>
      <span>₱${currentBooking.fee}</span>
    </div>
  `;
}

function confirmOrder() {
  showLoadingOverlay();
  
  // Simulate order processing
  setTimeout(() => {
    // Create new order
    const newOrder = {
      id: 'ORD-' + String(orders.length + 1).padStart(3, '0'),
      customer: currentUser.name,
      customerId: currentUser.id,
      ...currentBooking,
      status: 'Pending',
      driver: null,
      timestamp: new Date().toISOString(),
      rating: null,
      lastStatusUpdate: new Date().toISOString()
    };
    
    orders.push(newOrder);
    
    hideLoadingOverlay();
    showToast('Order placed successfully!', 'success');
    
    // Start order processing
    setTimeout(() => {
      startOrderProcessing(newOrder.id);
      viewOrderTracking(newOrder.id);
    }, 1000);
    
  }, 1500);
}

// Order Management
function loadOrders(filter = 'all') {
  const userOrders = orders
    .filter(order => {
      if (order.customerId !== currentUser.id) return false;
      
      switch (filter) {
        case 'pending':
          return order.status === 'Pending';
        case 'active':
          return ['Accepted', 'In Transit'].includes(order.status);
        case 'completed':
          return order.status === 'Delivered';
        default:
          return true;
      }
    })
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const container = document.getElementById('orders-list');
  if (!container) return;

  if (userOrders.length === 0) {
    container.innerHTML = '<p class="no-orders">No orders found</p>';
    return;
  }

  container.innerHTML = userOrders.map(order => `
    <div class="order-card" onclick="viewOrderTracking('${order.id}')">
      <div class="order-header">
        <div class="order-id">${order.id}</div>
        <div class="order-status status-${order.status.toLowerCase().replace(' ', '-')}">${order.status}</div>
      </div>
      <div class="order-details">
        <div class="order-detail">
          <span class="label">Service:</span>
          <span class="value">${order.service_type}</span>
        </div>
        <div class="order-detail">
          <span class="label">From:</span>
          <span class="value">${order.pickup_location}</span>
        </div>
        <div class="order-detail">
          <span class="label">To:</span>
          <span class="value">${order.delivery_location}</span>
        </div>
        <div class="order-detail">
          <span class="label">Fee:</span>
          <span class="value">₱${order.fee}</span>
        </div>
        <div class="order-detail">
          <span class="label">Date:</span>
          <span class="value">${formatDate(order.timestamp)}</span>
        </div>
      </div>
    </div>
  `).join('');
}

function filterOrders(filter) {
  // Update active filter tab
  document.querySelectorAll('.filter-tab').forEach(tab => tab.classList.remove('active'));
  event.target.classList.add('active');
  
  // Load filtered orders
  loadOrders(filter);
}

function viewOrderTracking(orderId) {
  const order = orders.find(o => o.id === orderId);
  if (!order) return;
  
  // Show tracking page
  showPage('tracking-page');
  
  // Load tracking info
  loadTrackingInfo(order);
  
  // Start processing if order is active
  if (['Pending', 'Accepted', 'In Transit'].includes(order.status)) {
    startOrderProcessing(orderId);
  }
}

function loadTrackingInfo(order) {
  const container = document.getElementById('tracking-info');
  if (!container) return;
  
  // Generate progress based on status
  const statusIndex = appData.status_flow.findIndex(s => s.status === order.status);
  
  let progressHTML = `
    <div class="tracking-progress">
      <div class="tracking-header">
        <h3>Order ${order.id}</h3>
        <div class="status-indicator">${order.status}</div>
        <div id="status-countdown" class="countdown-timer">Processing...</div>
      </div>
      
      <div class="progress-bar-container">
        <div class="progress-bar-track">
          <div id="status-progress-bar" class="progress-bar-fill" style="width: ${(statusIndex + 1) * 25}%"></div>
        </div>
      </div>
      
      <div class="progress-steps">
  `;
  
  appData.status_flow.forEach((step, index) => {
    const isCompleted = index < statusIndex;
    const isActive = index === statusIndex;
    const stepClass = isCompleted ? 'completed' : (isActive ? 'active' : '');
    
    let timeText = '';
    if (isActive && ['Pending', 'Accepted', 'In Transit'].includes(step.status)) {
      timeText = '<div class="progress-time">Processing...</div>';
    } else if (isCompleted) {
      timeText = '<div class="progress-time">✓ Complete</div>';
    }
    
    progressHTML += `
      <div class="progress-step ${stepClass}">
        <div class="progress-icon">${step.icon}</div>
        <div class="progress-info">
          <h4>${step.status}</h4>
          <p>${step.description}</p>
          ${timeText}
        </div>
      </div>
    `;
  });
  
  progressHTML += `
      </div>
    </div>
  `;
  
  // Add order details
  progressHTML += `
    <div class="order-summary">
      <h4>Order Details</h4>
      <div class="summary-item">
        <span>Service:</span>
        <span>${order.service_type}</span>
      </div>
      <div class="summary-item">
        <span>From:</span>
        <span>${order.pickup_location}</span>
      </div>
      <div class="summary-item">
        <span>To:</span>
        <span>${order.delivery_location}</span>
      </div>
      <div class="summary-item">
        <span>Fee:</span>
        <span>₱${order.fee}</span>
      </div>
      <div class="summary-item">
        <span>Payment:</span>
        <span>${getPaymentMethodName(order.payment_method)}</span>
      </div>
      <div class="summary-item">
        <span>Estimated Time:</span>
        <span>${order.estimated_time}</span>
      </div>
    </div>
  `;
  
  // Add driver info if assigned
  if (order.driver && order.status !== 'Pending') {
    progressHTML += `
      <div class="driver-info">
        <h4>Driver Information</h4>
        <div class="driver-header">
          <div class="driver-avatar">🚚</div>
          <div class="driver-details">
            <h4>${order.driver}</h4>
            <p>Rating: ⭐⭐⭐⭐⭐ (4.8)</p>
          </div>
        </div>
        <div class="driver-actions">
          <button class="call-btn" onclick="callDriver()">📞 Call Driver</button>
        </div>
      </div>
    `;
  }
  
  // Add rating section if delivered but not rated
  if (order.status === 'Delivered' && !order.rating) {
    progressHTML += `
      <div class="rating-section">
        <h4>Rate Your Experience</h4>
        <button class="btn btn--primary btn--full-width" onclick="showRatingPage('${order.id}')">Rate Service</button>
      </div>
    `;
  }
  
  container.innerHTML = progressHTML;
  
  // Start progress display if order is active
  if (['Pending', 'Accepted', 'In Transit'].includes(order.status)) {
    startProgressDisplay(order.id);
  }
}

function showRatingPage(orderId) {
  const order = orders.find(o => o.id === orderId);
  if (!order) return;
  
  showPage('rating-page');
  
  const container = document.getElementById('rating-content');
  container.innerHTML = `
    <div class="rating-section">
      <h3>Rate Your Experience</h3>
      <p>Order ${order.id} - ${order.service_type}</p>
      
      <div class="rating-stars" id="rating-stars">
        <span class="star" onclick="setRating(1)">⭐</span>
        <span class="star" onclick="setRating(2)">⭐</span>
        <span class="star" onclick="setRating(3)">⭐</span>
        <span class="star" onclick="setRating(4)">⭐</span>
        <span class="star" onclick="setRating(5)">⭐</span>
      </div>
      
      <div class="rating-comment">
        <textarea id="rating-comment" placeholder="Tell us about your experience (optional)"></textarea>
      </div>
      
      <button class="btn btn--primary btn--full-width" onclick="submitRating('${orderId}')">Submit Rating</button>
    </div>
  `;
}

let selectedRating = 0;

function setRating(rating) {
  selectedRating = rating;
  const stars = document.querySelectorAll('.star');
  
  stars.forEach((star, index) => {
    star.classList.toggle('active', index < rating);
  });
}

function submitRating(orderId) {
  if (selectedRating === 0) {
    showToast('Please select a rating', 'error');
    return;
  }
  
  const comment = document.getElementById('rating-comment').value;
  
  // Update order with rating
  const orderIndex = orders.findIndex(o => o.id === orderId);
  if (orderIndex !== -1) {
    orders[orderIndex].rating = selectedRating;
    orders[orderIndex].feedback = comment;
    orders[orderIndex].status = 'Rated';
    orders[orderIndex].lastStatusUpdate = new Date().toISOString();
  }
  
  showToast('Thank you for your feedback!', 'success');
  showPage('orders-page');
  loadOrders();
}

// Profile Management
function loadProfile() {
  if (!currentUser) return;
  
  document.getElementById('profile-name-display').textContent = currentUser.name;
  document.getElementById('profile-role-display').textContent = currentUser.role;
  
  document.getElementById('profile-name').value = currentUser.name;
  document.getElementById('profile-email').value = currentUser.email;
  document.getElementById('profile-phone').value = currentUser.phone;
  document.getElementById('profile-department').value = currentUser.department;
}

function handleProfileUpdate(e) {
  e.preventDefault();
  
  const updatedData = {
    name: document.getElementById('profile-name').value,
    email: document.getElementById('profile-email').value,
    phone: document.getElementById('profile-phone').value
  };

  // Update current user
  Object.assign(currentUser, updatedData);
  
  // Update in users array
  const userIndex = users.findIndex(u => u.id === currentUser.id);
  if (userIndex !== -1) {
    Object.assign(users[userIndex], updatedData);
  }

  showToast('Profile updated successfully!', 'success');
  loadProfile();
}

// Utility Functions
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function getPaymentMethodName(method) {
  const methods = {
    cod: 'Cash on Delivery',
    gcash: 'GCash',
    campus: 'Campus Card'
  };
  return methods[method] || method;
}

function callDriver() {
  showToast('Calling driver...', 'success');
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  
  toast.className = `toast ${type}`;
  toast.textContent = message;
  
  container.appendChild(toast);
  
  // Remove toast after 3 seconds
  setTimeout(() => {
    toast.remove();
  }, 3000);
}

function showLoadingOverlay() {
  document.getElementById('loading-overlay').classList.remove('hidden');
}

function hideLoadingOverlay() {
  document.getElementById('loading-overlay').classList.add('hidden');
}