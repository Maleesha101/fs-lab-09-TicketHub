/* TicketHub frontend - plain HTML + CSS + vanilla JavaScript */
(function () {
	'use strict';

	const BASE = ''; // relative paths work on localhost, LAN IP, and ngrok
	const API = BASE + '/api';

	// --- State ---
	let token = sessionStorage.getItem('token') || '';
	let username = sessionStorage.getItem('username') || '';
	let fullName = sessionStorage.getItem('fullName') || '';
	let role = sessionStorage.getItem('role') || '';
	let tokenExpiryMs = 0;

	// --- DOM refs ---
	const authScreen = document.getElementById('auth-screen');
	const appShell = document.getElementById('app-shell');
	const appHeader = document.getElementById('app-header');
	const userChip = document.getElementById('user-chip');
	const authForm = document.getElementById('auth-form');
	const authModeInput = document.getElementById('auth-mode');
	const authModeTitle = document.getElementById('auth-mode-title');
	const fullnameRow = document.getElementById('fullname-row');
	const modeToggleText = document.getElementById('mode-toggle-text');
	const modeToggleBtn = document.getElementById('mode-toggle-btn');
	const authError = document.getElementById('auth-error');
	const authSubmitBtn = document.getElementById('auth-submit-btn');

	const searchInput = document.getElementById('search-input');
	const searchBtn = document.getElementById('search-btn');
	const eventList = document.getElementById('event-list');
	const newEventBtn = document.getElementById('new-event-btn');

	const tabEls = document.querySelectorAll('.tab');
	const tabPanels = document.querySelectorAll('.tabpanel');

	const reservationList = document.getElementById('reservation-list');

	// New event modal
	const newEventModal = document.getElementById('new-event-modal');
	const newEventBackdrop = document.getElementById('new-event-backdrop');
	const newEventForm = document.getElementById('new-event-form');
	const newEventTitle = document.getElementById('new-event-title');
	const newEventName = document.getElementById('new-event-name');
	const newEventDescription = document.getElementById('new-event-description');
	const newEventVenue = document.getElementById('new-event-venue');
	const newEventDate = document.getElementById('new-event-date');
	const newEventTotalSeats = document.getElementById('new-event-total-seats');
	const newEventTicketPrice = document.getElementById('new-event-ticket-price');
	const newEventCancel = document.getElementById('new-event-cancel');
	const newEventError = document.getElementById('new-event-error');

	// Admin stats
	const statUsers = document.getElementById('stat-users');
	const statEvents = document.getElementById('stat-events');
	const statTickets = document.getElementById('stat-tickets');
	const statRevenue = document.getElementById('stat-revenue');
	const refreshStatsBtn = document.getElementById('refresh-stats');
	const userTableBody = document.getElementById('user-table-body');

	// New user modal elements
	const createUserBtn = document.getElementById('create-user-btn');
	const newUserModal = document.getElementById('new-user-modal');
	const newUserBackdrop = document.getElementById('new-user-backdrop');
	const newUserForm = document.getElementById('new-user-form');
	const newUserUsername = document.getElementById('new-user-username');
	const newUserFullName = document.getElementById('new-user-fullname');
	const newUserRole = document.getElementById('new-user-role');
	const newUserPassword = document.getElementById('new-user-password');
	const newUserCancel = document.getElementById('new-user-cancel');
	const newUserError = document.getElementById('new-user-error');

	// JWT inspector
	const jwtTokenEl = document.getElementById('jwt-token');
	const jwtHeaderEl = document.getElementById('jwt-header');
	const jwtPayloadEl = document.getElementById('jwt-payload');
	const jwtExpiresEl = document.getElementById('jwt-expires');
	const jwtTamperBtn = document.getElementById('jwt-tamper-btn');
	const jwtResult = document.getElementById('jwt-result');

	// Book modal
	const bookModal = document.getElementById('book-modal');
	const bookBackdrop = document.getElementById('book-backdrop');
	const bookForm = document.getElementById('book-form');
	const bookEventId = document.getElementById('book-event-id');
	const bookEventName = document.getElementById('book-event-name');
	const bookSeats = document.getElementById('book-seats');
	const bookCancel = document.getElementById('book-cancel');
	const bookError = document.getElementById('book-error');

	// Edit event modal
	const eventEditModal = document.getElementById('event-edit-modal');
	const eventEditBackdrop = document.getElementById('event-edit-backdrop');
	const eventEditForm = document.getElementById('event-edit-form');
	const eventEditTitle = document.getElementById('event-edit-title');
	const eventEditId = document.getElementById('event-edit-id');
	const eventEditName = document.getElementById('event-edit-name');
	const eventEditVenue = document.getElementById('event-edit-venue');
	const eventEditDate = document.getElementById('event-edit-date');
	const eventEditTotalSeats = document.getElementById('event-edit-total-seats');
	const eventEditPrice = document.getElementById('event-edit-price');
	const eventEditDescription = document.getElementById('event-edit-description');
	const eventEditCancel = document.getElementById('event-edit-cancel');
	const eventEditError = document.getElementById('event-edit-error');

	// Edit reservation modal
	const resEditModal = document.getElementById('res-edit-modal');
	const resEditBackdrop = document.getElementById('res-edit-backdrop');
	const resEditForm = document.getElementById('res-edit-form');
	const resEditTitle = document.getElementById('res-edit-title');
	const resEditId = document.getElementById('res-edit-id');
	const resEditEventName = document.getElementById('res-edit-event-name');
	const resEditSeats = document.getElementById('res-edit-seats');
	const resEditCancelBtn = document.getElementById('res-edit-cancel');
	const resEditError = document.getElementById('res-edit-error');

	// Cancel reservation modal
	const resCancelModal = document.getElementById('res-cancel-modal');
	const resCancelBackdrop = document.getElementById('res-cancel-backdrop');
	const resCancelMessage = document.getElementById('res-cancel-message');
	const resCancelNo = document.getElementById('res-cancel-no');
	const resCancelYes = document.getElementById('res-cancel-yes');

	// Logout
	const logoutBtn = document.getElementById('logout-btn');

	// --- escape (XSS prevention) ---
	function escapeHtml(text) {
		if (text == null) return '';
		const div = document.createElement('div');
		div.textContent = String(text);
		return div.innerHTML;
	}

	// --- JS-string escape for inline onclick handlers ---
	function jsString(text) {
		if (text == null) return '';
		return String(text)
			.replace(/\\/g, '\\\\')
			.replace(/'/g, "\\'")
			.replace(/"/g, '\\"')
			.replace(/\n/g, '\\n')
			.replace(/\r/g, '\\r');
	}

	// --- formatDateTime helper ---
	function formatDateTime(value) {
		if (!value) return '';
		const d = new Date(value);
		if (isNaN(d.getTime())) return String(value);
		const pad = (n) => String(n).padStart(2, '0');
		return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
			' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
	}

	// --- formatDateTime helper ---
	function formatDateTime(value) {
		if (!value) return '';
		const d = new Date(value);
		if (isNaN(d.getTime())) return String(value);
		const pad = (n) => String(n).padStart(2, '0');
		return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
			' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
	}

	// --- toast ---
	const toast = document.getElementById('toast');
	function showToast(msg, type) {
		toast.textContent = msg;
		toast.className = 'toast ' + (type || 'info') + (toast.classList.contains('hidden') ? '' : ' hidden');
		// remove hidden then reflow
		toast.classList.remove('hidden');
		toast.offsetHeight;
		setTimeout(() => {
			toast.classList.add('hidden');
		}, 3000);
	}

	// --- api() helper exactly per lab spec ---
	async function api(path, options = {}) {
		const headers = {
			'Content-Type': 'application/json',
			'ngrok-skip-browser-warning': 'true',
			...options.headers,
		};
		if (token) {
			headers.Authorization = 'Bearer ' + token;
		}
		const res = await fetch(API + path, {
			...options,
			headers,
		});

		// parse JSON safely
		let data = null;
		const ct = res.headers.get('content-type') || '';
		if (ct.indexOf('application/json') !== -1) {
			try { data = await res.json(); } catch (e) { data = null; }
		}

		if (!res.ok) {
			const err = new Error(data && data.message ? data.message : 'HTTP ' + res.status);
			err.status = res.status;
			err.data = data;
			throw err;
		}

		return { ok: true, status: res.status, data };
	}

	function isAuthEndpoint(path) {
		return path.startsWith('/api/auth/');
	}

	function logout(reason) {
		token = '';
		username = '';
		fullName = '';
		role = '';
		tokenExpiryMs = 0;
		sessionStorage.removeItem('token');
		sessionStorage.removeItem('username');
		sessionStorage.removeItem('fullName');
		sessionStorage.removeItem('role');
		sessionStorage.removeItem('tokenExpiryMs');

		appShell.classList.add('hidden');
		appHeader.classList.add('hidden');
		authScreen.classList.remove('hidden');

		authModeInput.value = 'login';
		authModeTitle.textContent = 'Welcome back';
		fullnameRow.style.display = 'none';
		authSubmitBtn.textContent = 'Log in';
		modeToggleText.textContent = "Don't have an account?";
		modeToggleBtn.textContent = 'Sign up';
		authError.textContent = '';

		if (reason) {
			showToast(reason, 'error');
		}
	}

	// --- session restore ---
	function restoreSession() {
		const storedToken = sessionStorage.getItem('token');
		const storedUsername = sessionStorage.getItem('username');
		const storedFullName = sessionStorage.getItem('fullName');
		const storedRole = sessionStorage.getItem('role');
		const storedExpiry = sessionStorage.getItem('tokenExpiryMs');

		if (storedToken && storedUsername && storedRole) {
			token = storedToken;
			username = storedUsername;
			fullName = storedFullName || '';
			role = storedRole;
			tokenExpiryMs = storedExpiry ? parseInt(storedExpiry, 10) : 0;

			// If expired, clear session
			const now = Date.now();
			if (tokenExpiryMs > 0 && now >= tokenExpiryMs) {
				logout('Session expired - please log in again.');
				return;
			}

			showApp();
			startJwtInspector();
		}
	}

	// --- navigation ---
	function showApp() {
		authScreen.classList.add('hidden');
		appShell.classList.remove('hidden');
		appHeader.classList.remove('hidden');
		userChip.textContent = escapeHtml(username) + ' · ' + escapeHtml(role);

		// Admin tab visible only for admin
		const adminTab = document.querySelector('.tab-admin');
		if (adminTab) adminTab.style.display = role === 'ADMIN' ? '' : 'none';

		// Select first visible tab - admins land on the Admin dashboard
		let visible = Array.from(tabEls).filter(t => !t.classList.contains('hidden') && t.style.display !== 'none');
		if (role === 'ADMIN') {
			const admin = Array.from(tabEls).find(t => t.dataset.tab === 'admin');
			if (admin) visible = [admin];
		}
		if (visible.length) {
			selectTab(visible[0].dataset.tab);
		}
	}

	function selectTab(tabName) {
		tabEls.forEach(t => {
			t.classList.toggle('active', t.dataset.tab === tabName);
			t.setAttribute('aria-selected', t.dataset.tab === tabName);
		});
		tabPanels.forEach(p => {
			p.classList.toggle('hidden', p.id !== 'tab-' + tabName);
		});

		if (tabName === 'events') loadEvents();
		else if (tabName === 'reservations') loadReservations();
		else if (tabName === 'admin') loadAdmin();
		else if (tabName === 'jwt') startJwtInspector();
	}

	tabEls.forEach(t => {
		t.addEventListener('click', () => selectTab(t.dataset.tab));
	});

	logoutBtn.addEventListener('click', () => logout('Logged out.'));

	// --- New event modal ---
	newEventBtn.addEventListener('click', () => {
		newEventModal.classList.remove('hidden');
		newEventBackdrop.classList.remove('hidden');
		newEventError.textContent = '';
	});

	newEventCancel.addEventListener('click', () => {
		newEventModal.classList.add('hidden');
		newEventBackdrop.classList.add('hidden');
	});

	newEventBackdrop.addEventListener('click', () => {
		newEventModal.classList.add('hidden');
		newEventBackdrop.classList.add('hidden');
	});

	newEventForm.addEventListener('submit', async (e) => {
		e.preventDefault();
		newEventError.textContent = '';
		try {
			const payload = {
				name: newEventName.value,
				description: newEventDescription.value,
				venue: newEventVenue.value,
				eventDate: newEventDate.value,
				totalSeats: parseInt(newEventTotalSeats.value, 10),
				ticketPrice: parseFloat(newEventTicketPrice.value)
			};
			const { data } = await api('/events', { method: 'POST', body: JSON.stringify(payload) });
			newEventModal.classList.add('hidden');
			newEventBackdrop.classList.add('hidden');
			showToast('Event created', 'success');
			loadEvents();
		} catch (err) {
			if (err.status === 401) return handleAuthExpired(err);
			newEventError.textContent = err.message || 'Failed to create event';
			showToast(newEventError.textContent, 'error');
		}
	});

	// --- auth forms ---
	authForm.addEventListener('submit', async (e) => {
		e.preventDefault();
		authError.textContent = '';
		const mode = authModeInput.value;
		const body = {
			username: document.getElementById('input-username').value,
			password: document.getElementById('input-password').value,
		};
		if (mode === 'register') {
			body.fullName = document.getElementById('input-fullname').value;
		}

		try {
			if (mode === 'login') {
				const { data } = await api('/auth/login', { method: 'POST', body: JSON.stringify(body) });
				setSession(data.token, data.username, data.fullName, data.role, data.expiresInMs);
				showApp();
			} else {
				await api('/auth/register', { method: 'POST', body: JSON.stringify(body) });
				showToast('Registered successfully. Please log in.', 'success');
				authModeInput.value = 'login';
				authModeTitle.textContent = 'Welcome back';
				fullnameRow.style.display = 'none';
				authSubmitBtn.textContent = 'Log in';
				modeToggleText.textContent = "Don't have an account?";
				modeToggleBtn.textContent = 'Sign up';
				document.getElementById('input-password').value = '';
			}
		} catch (err) {
			authError.textContent = err.message || 'Request failed';
			if (err.status === 409) showToast(err.message || 'Conflict - try again', 'error');
		}
	});

	modeToggleBtn.addEventListener('click', () => {
		const mode = authModeInput.value;
		if (mode === 'login') {
			authModeInput.value = 'register';
			authModeTitle.textContent = 'Create account';
			fullnameRow.style.display = '';
			authSubmitBtn.textContent = 'Register';
			modeToggleText.textContent = "Already have an account?";
			modeToggleBtn.textContent = 'Log in';
		} else {
			authModeInput.value = 'login';
			authModeTitle.textContent = 'Welcome back';
			fullnameRow.style.display = 'none';
			authSubmitBtn.textContent = 'Log in';
			modeToggleText.textContent = "Don't have an account?";
			modeToggleBtn.textContent = 'Sign up';
		}
		authError.textContent = '';
	});

	function setSession(t, u, fn, r, expiresInMs) {
		token = t;
		username = u;
		fullName = fn || u;
		role = r;
		tokenExpiryMs = expiresInMs ? Date.now() + expiresInMs : 0;
		sessionStorage.setItem('token', t);
		sessionStorage.setItem('username', u);
		sessionStorage.setItem('fullName', fn || u);
		sessionStorage.setItem('role', r);
		sessionStorage.setItem('tokenExpiryMs', String(tokenExpiryMs));
	}

	// --- quick-fill demo accounts ---
	document.querySelectorAll('.quick-btn').forEach(btn => {
		btn.addEventListener('click', () => {
			document.getElementById('input-username').value = btn.dataset.user || '';
			document.getElementById('input-password').value = btn.dataset.pass || '';
			document.getElementById('input-fullname').value = btn.dataset.full || '';
		});
	});

	// --- Events ---
	async function loadEvents() {
		eventList.innerHTML = '<p class="error">Loading…</p>';
		const params = new URLSearchParams();
		const kw = searchInput.value.trim();
		if (kw) params.set('keyword', kw);
		try {
			const { data } = await api('/events' + (params.toString() ? '?' + params.toString() : ''));
			renderEvents(data || []);
		} catch (err) {
			handleApiError(err, 'Failed to load events');
		}
	}

	function renderEvents(events) {
		eventList.innerHTML = '';
		if (!events || events.length === 0) {
			eventList.innerHTML = '<p class="error">No events found.</p>';
			return;
		}
		events.forEach(ev => {
			const card = document.createElement('div');
			card.className = 'event-card';

			const total = ev.totalSeats || 0;
			const avail = ev.availableSeats || 0;
			const sold = total - avail;
			const pct = total > 0 ? Math.round((sold / total) * 100) : 0;
			const badgeClass = avail <= 0 ? 'badge-full' : avail < total * 0.2 ? 'badge-low' : 'badge-available';
			const badgeText = avail <= 0 ? 'Full' : avail + ' left';

			let actionsHtml = '';
			if (role === 'CUSTOMER') {
				actionsHtml = '<button class="btn btn-primary" onclick="appBook(\'' + jsString(ev.id) + '\')">Book</button>';
			} else if (role === 'ORGANIZER' || role === 'ADMIN') {
				const own = ev.organizerUsername === username;
				actionsHtml =
					'<button class="btn btn-outline" onclick="appEditEvent(\'' + jsString(ev.id) + '\')">Edit</button>' +
					(role === 'ADMIN' && own ? '' : '') +
					(role === 'ADMIN' ? '<button class="btn btn-danger" onclick="appDeleteEvent(\'' + jsString(ev.id) + '\')">Delete</button>' : '');
			}

			card.innerHTML =
				'<div class="event-header">' +
				'<span class="event-name">' + escapeHtml(ev.name) + '</span>' +
				'<span class="event-badge ' + badgeClass + '">' + badgeText + '</span>' +
				'</div>' +
				'<div class="event-meta">' +
				'<strong>Venue:</strong> ' + escapeHtml(ev.venue) + '<br>' +
				'<strong>Date:</strong> ' + formatDateTime(ev.eventDate) + '<br>' +
				'<strong>Organizer:</strong> ' + escapeHtml(ev.organizerUsername || '—') +
				'</div>' +
				'<div class="event-description">' + escapeHtml(ev.description || '') + '</div>' +
				'<div class="seat-meter">' + pct + '% booked (' + sold + '/' + total + ')</div>' +
				'<div class="event-footer">' +
				'<span class="price">Rs. ' + Number(ev.ticketPrice || 0).toLocaleString() + '</span>' +
				actionsHtml +
				'</div>';
			eventList.appendChild(card);
		});
	}

	window.appBook = function (eventId) {
		bookError.textContent = '';
		bookEventId.value = eventId;
		bookSeats.innerHTML = '';
		for (let i = 1; i <= 10; i++) {
			const o = document.createElement('option');
			o.value = i;
			o.textContent = i + ' seat' + (i > 1 ? 's' : '');
			bookSeats.appendChild(o);
		}
		// fetch event name for display
		api('/events/' + eventId).then(({ data }) => {
			bookEventName.textContent = escapeHtml(data.name);
			bookModal.classList.remove('hidden');
		}).catch(() => {
			bookEventName.textContent = 'this event';
			bookModal.classList.remove('hidden');
		});
	};

	bookCancel.addEventListener('click', () => { bookModal.classList.add('hidden'); });
	bookBackdrop.addEventListener('click', () => { bookModal.classList.add('hidden'); });

	bookForm.addEventListener('submit', async (e) => {
		e.preventDefault();
		bookError.textContent = '';
		try {
			await api('/reservations', {
				method: 'POST',
				body: JSON.stringify({ eventId: bookEventId.value, seats: parseInt(bookSeats.value, 10) }),
			});
			bookModal.classList.add('hidden');
			showToast('Booking confirmed!', 'success');
			loadEvents();
		} catch (err) {
			if (err.status === 401) return handleAuthExpired(err);
			bookError.textContent = err.message || 'Booking failed';
			showToast(err.message || 'Booking failed', 'error');
		}
	});

	searchBtn.addEventListener('click', loadEvents);
	searchInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') loadEvents(); });

	// New event
	newEventBtn.addEventListener('click', () => {
		eventEditTitle.textContent = 'Create event';
		eventEditForm.reset();
		eventEditId.value = '';
		eventEditError.textContent = '';
		eventEditModal.classList.remove('hidden');
	});

	eventEditCancel.addEventListener('click', () => { eventEditModal.classList.add('hidden'); });
	eventEditBackdrop.addEventListener('click', () => { eventEditModal.classList.add('hidden'); });

	eventEditForm.addEventListener('submit', async (e) => {
		e.preventDefault();
		eventEditError.textContent = '';
		const id = eventEditId.value;
		const body = {
			name: eventEditName.value,
			description: eventEditDescription.value,
			venue: eventEditVenue.value,
			eventDate: eventEditDate.value,
			totalSeats: parseInt(eventEditTotalSeats.value, 10),
			ticketPrice: parseFloat(eventEditPrice.value),
		};
		try {
			const method = id ? 'PUT' : 'POST';
			const path = id ? '/events/' + id : '/events';
			await api(path, { method: method, body: JSON.stringify(body) });
			eventEditModal.classList.add('hidden');
			showToast(id ? 'Event updated' : 'Event created', 'success');
			loadEvents();
		} catch (err) {
			if (err.status === 401) return handleAuthExpired(err);
			eventEditError.textContent = err.message || 'Save failed';
			showToast(err.message || 'Save failed', 'error');
		}
	});

	window.appEditEvent = function (eventId) {
		eventEditTitle.textContent = 'Edit event';
		eventEditForm.reset();
		eventEditId.value = eventId;
		eventEditError.textContent = '';
		eventEditModal.classList.remove('hidden');
	};

	// Edit event prefill (fetch event details)
	document.getElementById('event-edit-id').addEventListener('change', async () => {
		const id = eventEditId.value;
		if (!id) return;
		try {
			const { data } = await api('/events/' + id);
			eventEditName.value = data.name || '';
			eventEditVenue.value = data.venue || '';
			eventEditDescription.value = data.description || '';
			eventEditTotalSeats.value = data.totalSeats || '';
			eventEditPrice.value = data.ticketPrice || '';
			if (data.eventDate) eventEditDate.value = data.eventDate.slice(0, 16);
		} catch (err) {
			eventEditError.textContent = err.message || 'Failed to load event';
		}
	});

	window.appDeleteEvent = async function (eventId) {
		if (!confirm('Delete this event? This cannot be undone.')) return;
		try {
			await api('/events/' + eventId, { method: 'DELETE' });
			showToast('Event deleted', 'success');
			loadEvents();
		} catch (err) {
			if (err.status === 401) return handleAuthExpired(err);
			showToast(err.message || 'Delete failed', 'error');
		}
	};

	// --- Reservations ---
	async function loadReservations() {
		reservationList.innerHTML = '<p class="error">Loading…</p>';
		try {
			let url = '/reservations';
			// CUSTOMER sees only their own reservations
			if (role === 'CUSTOMER') url = '/reservations/my';
			const { data } = await api(url);
			renderReservations(data || []);
		} catch (err) {
			if (err.status === 401) return handleAuthExpired(err);
			handleApiError(err, 'Failed to load reservations');
		}
	}

	function renderReservations(reservations) {
		reservationList.innerHTML = '';
		if (!reservations || reservations.length === 0) {
			reservationList.innerHTML = '<p class="error">No reservations.</p>';
			return;
		}
		reservations.forEach(r => {
			const card = document.createElement('div');
			card.className = 'res-card';
			const statusClass = r.status === 'CONFIRMED' ? 'status-confirmed' : 'status-cancelled';
			let actionsHtml = '';
			if (role === 'CUSTOMER' && r.status === 'CONFIRMED') {
				actionsHtml =
					'<button class="btn btn-outline" onclick="appEditRes(\'' + jsString(r.id) + '\')">Edit seats</button>' +
					'<button class="btn btn-danger" onclick="appCancelRes(\'' + jsString(r.id) + '\', \'' + jsString(r.eventName) + '\')">Cancel</button>';
			} else if ((role === 'ADMIN' || role === 'ORGANIZER') && r.status === 'CONFIRMED') {
				actionsHtml =
					'<button class="btn btn-danger" onclick="appCancelRes(\'' + jsString(r.id) + '\', \'' + jsString(r.eventName) + '\')">Cancel</button>';
			}
			card.innerHTML =
				'<div class="res-header">' +
				'<span class="res-event">' + escapeHtml(r.eventName) + '</span>' +
				'<span class="res-status ' + statusClass + '">' + escapeHtml(r.status) + '</span>' +
				'</div>' +
				'<div class="res-meta">' +
				'<span>' + escapeHtml(r.seats) + ' seat' + (r.seats > 1 ? 's' : '') + '</span>' +
				'<span>Rs. ' + Number(r.totalAmount || 0).toLocaleString() + '</span>' +
				'<span>' + formatDateTime(r.createdAt) + '</span>' +
				'</div>' +
				'<div class="res-price">' + escapeHtml(r.reservationCode || r.id) + '</div>' +
				'<div class="res-actions">' + actionsHtml + '</div>';
			reservationList.appendChild(card);
		});
	}

	window.appEditRes = function (resId) {
		resEditError.textContent = '';
		resEditId.value = resId;
		resEditModal.classList.remove('hidden');
	};
	resEditCancelBtn.addEventListener('click', () => { resEditModal.classList.add('hidden'); });
	resEditBackdrop.addEventListener('click', () => { resEditModal.classList.add('hidden'); });

	resEditForm.addEventListener('submit', async (e) => {
		e.preventDefault();
		resEditError.textContent = '';
		try {
			await api('/reservations/' + resEditId.value, {
				method: 'PUT',
				body: JSON.stringify({ seats: parseInt(resEditSeats.value, 10) }),
			});
			resEditModal.classList.add('hidden');
			showToast('Reservation updated', 'success');
			loadReservations();
			loadEvents();
		} catch (err) {
			if (err.status === 401) return handleAuthExpired(err);
			resEditError.textContent = err.message || 'Update failed';
			showToast(err.message || 'Update failed', 'error');
		}
	});

	let pendingCancelId = null;
	window.appCancelRes = function (resId, eventName) {
		pendingCancelId = resId;
		resCancelMessage.textContent = 'Cancel reservation for ' + escapeHtml(eventName) + '? Seats will be returned to the event.';
		resCancelModal.classList.remove('hidden');
	};
	resCancelNo.addEventListener('click', () => { resCancelModal.classList.add('hidden'); pendingCancelId = null; });
	resCancelBackdrop.addEventListener('click', () => { resCancelModal.classList.add('hidden'); pendingCancelId = null; });
	resCancelYes.addEventListener('click', async () => {
		if (!pendingCancelId) return;
		try {
			await api('/reservations/' + pendingCancelId, { method: 'DELETE' });
			resCancelModal.classList.add('hidden');
			showToast('Reservation cancelled', 'success');
			loadReservations();
			loadEvents();
			pendingCancelId = null;
		} catch (err) {
			if (err.status === 401) return handleAuthExpired(err);
			showToast(err.message || 'Cancel failed', 'error');
		}
	});

	// --- Admin ---
	async function loadAdmin() {
		try {
			// stats
			const statsRes = await api('/admin/stats');
			const s = statsRes.data;
			statUsers.textContent = s.totalUsers;
			statEvents.textContent = s.totalEvents;
			statTickets.textContent = s.ticketsSold;
			statRevenue.textContent = Number(s.revenue || 0).toLocaleString();

			// users
			const usersRes = await api('/admin/users');
			renderUsers(usersRes.data || []);
		} catch (err) {
			if (err.status === 401) return handleAuthExpired(err);
			handleApiError(err, 'Failed to load admin data');
		}
	}

	refreshStatsBtn.addEventListener('click', loadAdmin);

	// --- Create User modal ---
	createUserBtn.addEventListener('click', () => {
		newUserModal.classList.remove('hidden');
		newUserBackdrop.classList.remove('hidden');
		newUserError.textContent = '';
	});

	newUserCancel.addEventListener('click', () => {
		newUserModal.classList.add('hidden');
		newUserBackdrop.classList.add('hidden');
	});

	newUserBackdrop.addEventListener('click', () => {
		newUserModal.classList.add('hidden');
		newUserBackdrop.classList.add('hidden');
	});

	newUserForm.addEventListener('submit', async (e) => {
		e.preventDefault();
		newUserError.textContent = '';
		try {
			const payload = {
				username: newUserUsername.value,
				fullName: newUserFullName.value,
				role: newUserRole.value,
				password: newUserPassword.value
			};
			const { data } = await api('/auth/register', { method: 'POST', body: JSON.stringify(payload) });
			newUserModal.classList.add('hidden');
			newUserBackdrop.classList.add('hidden');
			showToast('User created', 'success');
			loadAdmin();
		} catch (err) {
			if (err.status === 401) return handleAuthExpired(err);
			newUserError.textContent = err.message || 'Failed to create user';
			showToast(newUserError.textContent, 'error');
		}
	});

	function renderUsers(users) {
		userTableBody.innerHTML = '';
		if (!users || users.length === 0) {
			userTableBody.innerHTML = '<tr><td colspan="5">No users.</td></tr>';
			return;
		}
		users.forEach(u => {
			const tr = document.createElement('tr');
			let roleBadge = '<span class="user-role role-' + (u.role || 'customer').toLowerCase() + '">' + escapeHtml(u.role || '') + '</span>';
			let actions =
				'<button class="btn btn-outline" style="padding:0.35rem 0.6rem" onclick="appEditUser(\'' + jsString(u.username) + '\', \'' + jsString(u.fullName || '') + '\', \'' + jsString(u.role || '') + '\')">Edit</button>' +
				(u.username === username ? '' : '<button class="btn btn-danger" style="padding:0.35rem 0.6rem" onclick="appDeleteUser(\'' + jsString(u.username) + '\')">Delete</button>');
			tr.innerHTML =
				'<td>' + escapeHtml(u.username) + '</td>' +
				'<td>' + escapeHtml(u.fullName || '') + '</td>' +
				'<td>' + roleBadge + '</td>' +
				'<td>' + formatDateTime(u.createdAt) + '</td>' +
				'<td>' + actions + '</td>';
			userTableBody.appendChild(tr);
		});
	}

	window.appEditUser = function (user, fullNameVal, roleVal) {
		const newFullName = prompt('New full name for ' + escapeHtml(user) + ':', fullNameVal || '');
		if (newFullName === null) return;
		let newRole = prompt('New role (CUSTOMER / ORGANIZER / ADMIN):', roleVal || '');
		if (newRole === null) return;
		newRole = newRole.trim().toUpperCase();
		if (newRole !== 'CUSTOMER' && newRole !== 'ORGANIZER' && newRole !== 'ADMIN') {
			showToast('Invalid role', 'error');
			return;
		}
		const newPassword = prompt('New password (leave blank to keep):', '');
		if (newPassword === null) return;

		const body = { fullName: newFullName, role: newRole, password: newPassword || '' };
		api('/admin/users?' + new URLSearchParams({id: user}).toString(), { method: 'PUT', body: JSON.stringify(body) })
			.then(() => {
				showToast('User updated', 'success');
				loadAdmin();
			})
			.catch(err => {
				if (err.status === 401) return handleAuthExpired(err);
				showToast(err.message || 'Update failed', 'error');
			});
	};

	window.appDeleteUser = async function (user) {
		if (user === username) { showToast('Cannot delete yourself', 'error'); return; }
		if (!confirm('Delete user ' + escapeHtml(user) + '?')) return;
		api('/admin/users?' + new URLSearchParams({id: user}).toString(), { method: 'DELETE' })
			.then(() => {
				showToast('User deleted', 'success');
				loadAdmin();
			})
			.catch(err => {
				if (err.status === 401) return handleAuthExpired(err);
				showToast(err.message || 'Delete failed', 'error');
			});
	};

	// --- JWT inspector ---
	function startJwtInspector() {
		jwtTokenEl.value = token || '';
		decodeJwt(token);
		startJwtCountdown();
	}
	jwtTamperBtn.addEventListener('click', async () => {
		jwtResult.textContent = '';
		if (!token) { jwtResult.textContent = 'No token'; return; }
		const parts = token.split('.');
		if (parts.length !== 3) { jwtResult.textContent = 'Invalid token format'; return; }
		// flip role claim in payload (base64url), keep old signature
		const tamperedPayload = flipRoleClaim(parts[1]);
		const tampered = parts[0] + '.' + tamperedPayload + '.' + parts[2];
		try {
			await api('/events', { headers: { Authorization: 'Bearer ' + tampered } });
			jwtResult.textContent = 'Unexpected: request succeeded';
			jwtResult.className = 'error';
		} catch (err) {
			jwtResult.textContent = 'Server returned ' + (err.status || '?') + ': ' + (err.message || '');
			jwtResult.className = 'error';
			showToast('Tampered token rejected (' + (err.status || '?') + ')', 'error');
		}
	});

	function flipRoleClaim(b64urlPayload) {
		let json;
		try {
			json = JSON.parse(base64urlDecode(b64urlPayload));
		} catch (e) {
			return b64urlPayload;
		}
		if (json.role === 'ADMIN') json.role = 'CUSTOMER';
		else if (json.role === 'CUSTOMER') json.role = 'ADMIN';
		else if (json.role === 'ORGANIZER') json.role = 'CUSTOMER';
		return base64urlEncode(JSON.stringify(json));
	}

	function base64urlDecode(str) {
		let s = str.replace(/-/g, '+').replace(/_/g, '/');
		while (s.length % 4) s += '=';
		return decodeURIComponent(atob(s).split('').map(function (c) {
			return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
		}).join(''));
	}
	function base64urlEncode(str) {
		return btoa(unescape(encodeURIComponent(str)))
			.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
	}

	function decodeJwt(t) {
		if (!t) { jwtHeaderEl.textContent = '{}'; jwtPayloadEl.textContent = '{}'; return; }
		const parts = t.split('.');
		if (parts.length !== 3) return;
		try {
			jwtHeaderEl.textContent = JSON.stringify(JSON.parse(base64urlDecode(parts[0])), null, 2);
			jwtPayloadEl.textContent = JSON.stringify(JSON.parse(base64urlDecode(parts[1])), null, 2);
		} catch (e) {
			jwtHeaderEl.textContent = '{}';
			jwtPayloadEl.textContent = '{}';
		}
	}

	let jwtCountdownTimer;
	function startJwtCountdown() {
		if (jwtCountdownTimer) clearInterval(jwtCountdownTimer);
		jwtCountdownTimer = setInterval(() => {
			const now = Date.now();
			const remaining = tokenExpiryMs - now;
			if (remaining <= 0) {
				jwtExpiresEl.textContent = 'Expired';
				clearInterval(jwtCountdownTimer);
				return;
			}
			const sec = Math.floor(remaining / 1000);
			jwtExpiresEl.textContent = sec + 's';
		}, 1000);
	}

	// --- error handling ---
	function handleAuthExpired(err) {
		if (err.status === 401 && !isAuthEndpoint(window.location.pathname)) {
			logout('Session expired or token rejected - please log in again.');
		}
	}
	function handleApiError(err, fallback) {
		if (err.status === 401) return handleAuthExpired(err);
		if (err.status === 403) { showToast('Access denied - you do not have permission for this action.', 'error'); return; }
		if (err.status === 409) { showToast(err.message || 'Conflict - request could not be completed.', 'error'); return; }
		showToast(err.message || fallback, 'error');
	}

	// --- init ---
	restoreSession();

})();