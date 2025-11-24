class AuthManager {
    constructor() {
        this.currentForm = 'login';
        this.currentUser = null;
        this.socket = null;
        this.serverUrl = window.location.origin.replace('http', 'ws');
        this.init();
    }
    
    init() {
        this.setupFormSwitching();
        this.setupForms();
        this.checkStoredToken();
    }
    
    setupFormSwitching() {
        document.getElementById('registerLink').addEventListener('click', (e) => {
            e.preventDefault();
            this.showForm('register');
        });
        
        document.getElementById('loginLink').addEventListener('click', (e) => {
            e.preventDefault();
            this.showForm('login');
        });
    }
    
    showForm(formName) {
        document.querySelectorAll('.auth-container').forEach(container => {
            container.classList.remove('active');
        });
        
        const targetForm = document.getElementById(`${formName}Form`);
        targetForm.classList.add('active');
        
        this.currentForm = formName;
        this.clearAllErrors();
    }
    
    setupForms() {
        this.loginForm = new LoginForm(this);
        this.registrationForm = new RegistrationForm(this);
    }
    
    checkStoredToken() {
        const token = localStorage.getItem('authToken');
        if (token) {
            this.validateToken(token);
        }
    }
    
    async validateToken(token) {
        try {
            const response = await fetch('/api/users', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const userData = JSON.parse(localStorage.getItem('userData'));
                initializeMessenger(userData, token);
            } else {
                localStorage.removeItem('authToken');
                localStorage.removeItem('userData');
            }
        } catch (error) {
            console.error('Ошибка валидации токена:', error);
            localStorage.removeItem('authToken');
            localStorage.removeItem('userData');
        }
    }
    
    async registerUser(userData) {
        try {
            const response = await fetch('/api/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(userData)
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error);
            }
            
            return data;
        } catch (error) {
            throw error;
        }
    }
    
    async loginUser(identifier, password) {
        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ identifier, password })
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error);
            }
            
            return data;
        } catch (error) {
            throw error;
        }
    }
    
    async findUserByUsername(username) {
        try {
            const token = localStorage.getItem('authToken');
            const response = await fetch(`/api/user/${username}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                return null;
            }
            
            return await response.json();
        } catch (error) {
            console.error('Ошибка поиска пользователя:', error);
            return null;
        }
    }
    
    clearAllErrors() {
        const errors = document.querySelectorAll('.error-message');
        const errorInputs = document.querySelectorAll('.error');
        
        errors.forEach(error => error.textContent = '');
        errorInputs.forEach(input => input.classList.remove('error'));
    }
    
    showMessage(message, type = 'info') {
        this.createToast(message, type);
    }
    
    createToast(message, type = 'info') {
        const toast = document.createElement('div');
        const bgColor = type === 'error' ? '#FDEDED' : 'var(--beige)';
        const borderColor = type === 'error' ? 'var(--error)' : 'var(--primary-blue)';
        
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${bgColor};
            color: var(--dark-gray);
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.2);
            border-left: 4px solid ${borderColor};
            z-index: 1001;
            transform: translateX(150%);
            transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            max-width: 300px;
        `;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.transform = 'translateX(0)';
        }, 100);
        
        setTimeout(() => {
            toast.style.transform = 'translateX(150%)';
            setTimeout(() => {
                if (document.body.contains(toast)) {
                    document.body.removeChild(toast);
                }
            }, 300);
        }, 4000);
    }
}

class LoginForm {
    constructor(authManager) {
        this.authManager = authManager;
        this.form = document.getElementById('loginFormElement');
        this.loginBtn = document.getElementById('loginBtn');
        this.initEvents();
    }
    
    initEvents() {
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        document.getElementById('forgotPassword').addEventListener('click', (e) => {
            e.preventDefault();
            this.handleForgotPassword();
        });
    }
    
    async handleSubmit(e) {
        e.preventDefault();
        
        if (this.validateForm()) {
            this.showLoading(true);
            
            try {
                const identifier = document.getElementById('loginIdentifier').value.trim();
                const password = document.getElementById('loginPassword').value;
                
                const result = await this.authManager.loginUser(identifier, password);
                this.showLoading(false);
                
                // Сохраняем токен и данные пользователя
                localStorage.setItem('authToken', result.token);
                localStorage.setItem('userData', JSON.stringify(result.user));
                
                initializeMessenger(result.user, result.token);
                
            } catch (error) {
                this.showLoading(false);
                this.showError('loginIdentifier', error.message);
            }
        }
    }
    
    validateForm() {
        const identifier = document.getElementById('loginIdentifier').value.trim();
        const password = document.getElementById('loginPassword').value;
        
        if (!identifier) {
            this.showError('loginIdentifier', 'Email или юзернейм обязателен');
            return false;
        }
        
        if (!password) {
            this.showError('loginPassword', 'Пароль обязателен');
            return false;
        }
        
        return true;
    }
    
    showError(field, message) {
        const input = document.getElementById(field);
        const errorElement = document.getElementById(field + 'Error');
        
        input.classList.add('error');
        errorElement.textContent = message;
    }
    
    showLoading(show) {
        if (show) {
            this.loginBtn.classList.add('loading');
            this.loginBtn.disabled = true;
        } else {
            this.loginBtn.classList.remove('loading');
            this.loginBtn.disabled = false;
        }
    }
    
    handleForgotPassword() {
        this.authManager.showMessage('Функция восстановления пароля будет добавлена позже');
    }
}

class RegistrationForm {
    constructor(authManager) {
        this.authManager = authManager;
        this.form = document.getElementById('registrationForm');
        this.submitBtn = document.getElementById('submitBtn');
        this.initEvents();
    }
    
    initEvents() {
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        
        document.getElementById('fullName').addEventListener('input', () => this.validateFullName());
        document.getElementById('username').addEventListener('input', () => this.validateUsername());
        document.getElementById('email').addEventListener('input', () => this.validateEmail());
        document.getElementById('password').addEventListener('input', () => this.validatePassword());
        document.getElementById('confirmPassword').addEventListener('input', () => this.validateConfirmPassword());
    }
    
    async handleSubmit(e) {
        e.preventDefault();
        
        if (this.validateForm()) {
            this.showLoading(true);
            
            try {
                const userData = {
                    fullName: document.getElementById('fullName').value.trim(),
                    username: document.getElementById('username').value.trim(),
                    email: document.getElementById('email').value.trim(),
                    password: document.getElementById('password').value
                };
                
                await this.authManager.registerUser(userData);
                this.showLoading(false);
                this.authManager.showMessage('Регистрация успешна! Теперь вы можете войти.', 'success');
                this.authManager.showForm('login');
                this.form.reset();
                
            } catch (error) {
                this.showLoading(false);
                if (error.message.includes('юзернейм')) {
                    this.showError('username', error.message);
                } else {
                    this.showError('email', error.message);
                }
            }
        }
    }
    
    validateForm() {
        const isFullNameValid = this.validateFullName();
        const isUsernameValid = this.validateUsername();
        const isEmailValid = this.validateEmail();
        const isPasswordValid = this.validatePassword();
        const isConfirmPasswordValid = this.validateConfirmPassword();
        
        return isFullNameValid && isUsernameValid && isEmailValid && isPasswordValid && isConfirmPasswordValid;
    }
    
    validateFullName() {
        const fullName = document.getElementById('fullName').value.trim();
        
        if (!fullName) {
            this.showError('fullName', 'Полное имя обязательно');
            return false;
        }
        
        if (fullName.length < 2) {
            this.showError('fullName', 'Имя должно содержать минимум 2 символа');
            return false;
        }
        
        this.clearError('fullName');
        return true;
    }
    
    validateUsername() {
        const username = document.getElementById('username').value.trim();
        
        if (!username) {
            this.showError('username', 'Юзернейм обязателен');
            return false;
        }
        
        if (username.length < 3) {
            this.showError('username', 'Юзернейм должен содержать минимум 3 символа');
            return false;
        }
        
        if (!/^[a-zA-Z0-9_]+$/.test(username)) {
            this.showError('username', 'Можно использовать только латинские буквы, цифры и нижнее подчеркивание');
            return false;
        }
        
        this.clearError('username');
        return true;
    }
    
    validateEmail() {
        const email = document.getElementById('email').value.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        
        if (!email) {
            this.showError('email', 'Email обязателен');
            return false;
        }
        
        if (!emailRegex.test(email)) {
            this.showError('email', 'Введите корректный email');
            return false;
        }
        
        this.clearError('email');
        return true;
    }
    
    validatePassword() {
        const password = document.getElementById('password').value;
        
        if (!password) {
            this.showError('password', 'Пароль обязателен');
            return false;
        }
        
        if (password.length < 6) {
            this.showError('password', 'Пароль должен содержать минимум 6 символов');
            return false;
        }
        
        this.clearError('password');
        return true;
    }
    
    validateConfirmPassword() {
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        if (!confirmPassword) {
            this.showError('confirmPassword', 'Подтвердите пароль');
            return false;
        }
        
        if (password !== confirmPassword) {
            this.showError('confirmPassword', 'Пароли не совпадают');
            return false;
        }
        
        this.clearError('confirmPassword');
        return true;
    }
    
    showError(field, message) {
        const input = document.getElementById(field);
        const errorElement = document.getElementById(field + 'Error');
        
        input.classList.add('error');
        errorElement.textContent = message;
    }
    
    clearError(field) {
        const input = document.getElementById(field);
        const errorElement = document.getElementById(field + 'Error');
        
        input.classList.remove('error');
        errorElement.textContent = '';
    }
    
    showLoading(show) {
        if (show) {
            this.submitBtn.classList.add('loading');
            this.submitBtn.disabled = true;
        } else {
            this.submitBtn.classList.remove('loading');
            this.submitBtn.disabled = false;
        }
    }
}

class MessengerApp {
    constructor(userData, authToken) {
        this.currentUser = userData;
        this.authToken = authToken;
        this.activeChat = null;
        this.currentTheme = 'light';
        this.socket = null;
        this.users = [];
        this.userInfoTarget = null;
        this.init();
    }
    
    async init() {
        await this.connectSocket();
        this.setupEventListeners();
        this.loadSettings();
        await this.loadUsersList();
        this.showMainApp();
    }
    
    connectSocket() {
        return new Promise((resolve, reject) => {
            this.socket = io();
            
            this.socket.on('connect', () => {
                console.log('Подключен к серверу');
                
                // Отправляем информацию о пользователе
                this.socket.emit('user_joined', {
                    email: this.currentUser.email,
                    username: this.currentUser.username,
                    fullName: this.currentUser.fullName,
                    avatar: this.currentUser.avatar,
                    status: this.currentUser.status
                });
                
                resolve();
            });
            
            this.socket.on('users_updated', (users) => {
                this.updateOnlineUsers(users);
            });
            
            this.socket.on('new_message', (message) => {
                this.handleNewMessage(message);
            });
            
            this.socket.on('user_status_changed', (data) => {
                this.handleUserStatusChange(data);
            });
            
            this.socket.on('disconnect', () => {
                console.log('Отключен от сервера');
            });
        });
    }
    
    setupEventListeners() {
        // Навигация
        document.getElementById('userProfileBtn').addEventListener('click', () => this.showProfileModal());
        document.getElementById('settingsBtn').addEventListener('click', () => this.showSettingsModal());
        document.getElementById('statusBtn').addEventListener('click', () => this.showStatusModal());
        document.getElementById('logoutBtn').addEventListener('click', () => this.logout());
        
        // Быстрые действия
        document.getElementById('aiAssistantBtn').addEventListener('click', () => this.toggleAiAssistant());
        document.getElementById('searchUserBtn').addEventListener('click', () => this.showSearchUser());
        document.getElementById('notesBtn').addEventListener('click', () => this.showNotes());
        
        // Поиск
        document.getElementById('searchUsers').addEventListener('input', (e) => this.searchUsers(e.target.value));
        document.getElementById('searchUserBtn').addEventListener('click', () => this.searchUserByUsername());
        document.getElementById('searchUserInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchUserByUsername();
            }
        });
        
        // Навигация назад
        document.getElementById('backFromSearchBtn').addEventListener('click', () => this.hideSearchUser());
        
        // Чат
        document.getElementById('sendMessageBtn').addEventListener('click', () => this.sendMessage());
        document.getElementById('messageInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        
        document.getElementById('messageInput').addEventListener('input', this.autoResizeTextarea);
        
        // Звонки
        document.getElementById('voiceCallBtn').addEventListener('click', () => this.startVoiceCall());
        document.getElementById('videoCallBtn').addEventListener('click', () => this.startVideoCall());
        document.getElementById('chatInfoBtn').addEventListener('click', () => this.showChatInfo());
        
        // Информация о пользователе
        document.getElementById('startChatFromInfoBtn').addEventListener('click', () => this.startChatFromInfo());
        document.getElementById('closeInfoBtn').addEventListener('click', () => this.hideUserInfo());
        
        // AI помощник
        document.getElementById('closeAiBtn').addEventListener('click', () => this.toggleAiAssistant());
        document.getElementById('aiSendBtn').addEventListener('click', () => this.sendAiMessage());
        document.getElementById('aiInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendAiMessage();
            }
        });
        
        document.querySelectorAll('.quick-question').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const question = e.target.dataset.question;
                document.getElementById('aiInput').value = question;
                this.sendAiMessage();
            });
        });
        
        // Модальные окна
        this.setupModalEvents();
    }
    
    setupModalEvents() {
        // Профиль
        document.getElementById('profileForm').addEventListener('submit', (e) => this.saveProfile(e));
        document.getElementById('cancelProfileBtn').addEventListener('click', () => this.hideProfileModal());
        document.getElementById('profileHandle').addEventListener('input', () => this.validateProfileHandle());
        
        document.querySelectorAll('.avatar-option').forEach(option => {
            option.addEventListener('click', () => this.selectAvatar(option));
        });
        
        // Настройки
        document.querySelectorAll('.theme-option').forEach(option => {
            option.addEventListener('click', () => this.changeTheme(option.dataset.theme));
        });
        
        document.getElementById('soundNotifications').addEventListener('change', (e) => this.toggleSoundNotifications(e.target.checked));
        document.getElementById('onlineStatus').addEventListener('change', (e) => this.toggleOnlineStatusSetting(e.target.checked));
        
        // Статус
        document.querySelectorAll('.status-option').forEach(option => {
            option.addEventListener('click', () => this.changeStatus(option.dataset.status));
        });
        
        // Закрытие модальных окон
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.closest('.modal').style.display = 'none';
            });
        });
        
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.style.display = 'none';
            }
        });
    }
    
    showMainApp() {
        document.getElementById('authContainer').style.display = 'none';
        document.getElementById('mainApp').style.display = 'flex';
        this.updateUserProfile();
    }
    
    updateUserProfile() {
        document.getElementById('currentUsername').textContent = this.currentUser.fullName;
        document.getElementById('currentUserHandle').textContent = `@${this.currentUser.username}`;
        document.getElementById('currentUserAvatar').textContent = this.currentUser.avatar;
        document.getElementById('currentUserStatus').textContent = this.currentUser.status;
        document.getElementById('currentUserStatus').className = `user-status ${this.currentUser.status}`;
        document.getElementById('sidebarUserHandle').textContent = `@${this.currentUser.username}`;
    }
    
    async loadUsersList() {
        try {
            const response = await fetch('/api/users', {
                headers: {
                    'Authorization': `Bearer ${this.authToken}`
                }
            });
            
            if (response.ok) {
                this.users = await response.json();
                this.renderUsersList();
            }
        } catch (error) {
            console.error('Ошибка загрузки пользователей:', error);
            this.createToast('Ошибка загрузки списка пользователей');
        }
    }
    
    renderUsersList() {
        const usersList = document.getElementById('usersList');
        usersList.innerHTML = '';
        
        let onlineCount = 0;
        
        this.users.forEach(user => {
            const userItem = document.createElement('div');
            userItem.className = 'user-item';
            userItem.innerHTML = `
                <div class="user-item-avatar">
                    <div class="avatar-emoji small">${user.avatar}</div>
                    <span class="online-dot ${user.status}"></span>
                </div>
                <div class="user-item-info">
                    <span class="user-item-name">${user.fullName}</span>
                    <span class="user-item-handle">@${user.username}</span>
                    <span class="user-item-status ${user.status}">${this.getStatusText(user.status)}</span>
                </div>
            `;
            
            userItem.addEventListener('click', () => this.startChat(user));
            userItem.addEventListener('dblclick', () => this.showUserInfo(user));
            usersList.appendChild(userItem);
            
            if (user.status === 'online') onlineCount++;
        });
        
        document.getElementById('onlineCount').textContent = onlineCount;
    }
    
    updateOnlineUsers(onlineUsers) {
        // Обновляем статусы пользователей в списке
        this.users.forEach(user => {
            const isOnline = onlineUsers.some(onlineUser => onlineUser.email === user.email);
            user.status = isOnline ? 'online' : 'offline';
        });
        
        this.renderUsersList();
        
        // Обновляем статус активного чата если нужно
        if (this.activeChat) {
            const activeUser = this.users.find(u => u.email === this.activeChat.email);
            if (activeUser) {
                this.activeChat.status = activeUser.status;
                this.updateChatHeader();
            }
        }
    }
    
    handleUserStatusChange(data) {
        const user = this.users.find(u => u.email === data.email);
        if (user) {
            user.status = data.status;
            this.renderUsersList();
            
            if (this.activeChat && this.activeChat.email === data.email) {
                this.activeChat.status = data.status;
                this.updateChatHeader();
            }
        }
    }
    
    getStatusText(status) {
        const statusMap = {
            'online': 'online',
            'away': 'отошел',
            'dnd': 'не беспокоить',
            'offline': 'offline'
        };
        return statusMap[status] || 'offline';
    }
    
    searchUsers(query) {
        const users = document.querySelectorAll('.user-item');
        users.forEach(user => {
            const name = user.querySelector('.user-item-name').textContent.toLowerCase();
            const handle = user.querySelector('.user-item-handle').textContent.toLowerCase();
            if (name.includes(query.toLowerCase()) || handle.includes(query.toLowerCase())) {
                user.style.display = 'flex';
            } else {
                user.style.display = 'none';
            }
        });
    }
    
    showSearchUser() {
        document.getElementById('welcomeScreen').classList.remove('active');
        document.getElementById('chatArea').classList.remove('active');
        document.getElementById('aiAssistant').classList.remove('active');
        document.getElementById('searchUserScreen').classList.add('active');
        
        document.getElementById('searchUserInput').value = '';
        document.getElementById('searchUserInput').focus();
        this.clearSearchResults();
    }
    
    hideSearchUser() {
        document.getElementById('searchUserScreen').classList.remove('active');
        document.getElementById('welcomeScreen').classList.add('active');
    }
    
    async searchUserByUsername() {
        const searchInput = document.getElementById('searchUserInput');
        const username = searchInput.value.trim();
        
        if (!username) {
            this.showSearchHint('Введите юзернейм для поиска');
            return;
        }
        
        const cleanUsername = username.startsWith('@') ? username.slice(1) : username;
        const user = await authManager.findUserByUsername(cleanUsername);
        
        if (user) {
            this.showSearchResult(user);
        } else {
            this.showNoResults(cleanUsername);
        }
    }
    
    showSearchResult(user) {
        const searchResults = document.getElementById('searchResults');
        searchResults.innerHTML = '';
        
        const resultItem = document.createElement('div');
        resultItem.className = 'search-result-item';
        resultItem.innerHTML = `
            <div class="search-result-avatar">
                <div class="avatar-emoji small">${user.avatar}</div>
                <span class="online-dot ${user.status}"></span>
            </div>
            <div class="search-result-info">
                <div class="search-result-name">${user.fullName}</div>
                <div class="search-result-handle">@${user.username}</div>
                <div class="search-result-status ${user.status}">${this.getStatusText(user.status)}</div>
            </div>
            <i class="fas fa-chevron-right" style="color: var(--gray);"></i>
        `;
        
        resultItem.addEventListener('click', () => {
            this.startChat(user);
            this.hideSearchUser();
        });
        
        resultItem.addEventListener('dblclick', () => {
            this.showUserInfo(user);
        });
        
        searchResults.appendChild(resultItem);
    }
    
    showNoResults(username) {
        const searchResults = document.getElementById('searchResults');
        searchResults.innerHTML = '';
        
        const noResults = document.createElement('div');
        noResults.className = 'no-results';
        noResults.innerHTML = `
            <i class="fas fa-user-slash"></i>
            <h3>Пользователь не найден</h3>
            <p>Пользователь с юзернеймом <strong>@${username}</strong> не зарегистрирован в системе.</p>
            <p style="margin-top: 10px; font-size: 0.8rem;">Проверьте правильность написания юзернейма.</p>
        `;
        
        searchResults.appendChild(noResults);
    }
    
    showSearchHint(message) {
        const searchResults = document.getElementById('searchResults');
        searchResults.innerHTML = '';
        
        const hint = document.createElement('div');
        hint.className = 'search-hint';
        hint.innerHTML = `
            <i class="fas fa-search"></i>
            <p>${message}</p>
        `;
        
        searchResults.appendChild(hint);
    }
    
    clearSearchResults() {
        this.showSearchHint('Введите юзернейм пользователя чтобы начать чат. Юзернеймы начинаются с @ и уникальны для каждого пользователя.');
    }
    
    showUserInfo(user) {
        this.userInfoTarget = user;
        
        document.getElementById('infoUserName').textContent = user.fullName;
        document.getElementById('infoUserHandle').textContent = `@${user.username}`;
        document.getElementById('infoUserAvatar').textContent = user.avatar;
        document.getElementById('infoUserStatusDot').className = `online-dot large ${user.status}`;
        document.getElementById('infoUserStatus').textContent = this.getStatusText(user.status);
        document.getElementById('infoUserStatus').className = `user-status-info ${user.status}`;
        document.getElementById('infoUserBio').textContent = user.bio || 'Пользователь еще не добавил информацию о себе';
        document.getElementById('infoUserMessages').textContent = user.messageCount || 0;
        
        const joinDate = new Date(user.createdAt);
        document.getElementById('infoUserJoined').textContent = joinDate.toLocaleDateString('ru-RU');
        
        document.getElementById('userInfoModal').style.display = 'flex';
    }
    
    hideUserInfo() {
        document.getElementById('userInfoModal').style.display = 'none';
        this.userInfoTarget = null;
    }
    
    startChatFromInfo() {
        if (this.userInfoTarget) {
            this.startChat(this.userInfoTarget);
            this.hideUserInfo();
        }
    }
    
    startChat(user) {
        this.activeChat = user;
        
        document.querySelectorAll('.user-item').forEach(item => item.classList.remove('active'));
        
        document.getElementById('welcomeScreen').classList.remove('active');
        document.getElementById('chatArea').classList.add('active');
        document.getElementById('aiAssistant').classList.remove('active');
        document.getElementById('searchUserScreen').classList.remove('active');
        
        this.updateChatHeader();
        this.loadMessages();
    }
    
    updateChatHeader() {
        if (!this.activeChat) return;
        
        document.getElementById('chatPartnerName').textContent = this.activeChat.fullName;
        document.getElementById('chatPartnerHandle').textContent = `@${this.activeChat.username}`;
        document.getElementById('chatPartnerAvatar').textContent = this.activeChat.avatar;
        document.getElementById('chatPartnerStatusText').textContent = this.getStatusText(this.activeChat.status);
        document.getElementById('chatPartnerStatusText').className = `partner-status ${this.activeChat.status}`;
        document.getElementById('chatPartnerStatus').className = `online-dot ${this.activeChat.status}`;
    }
    
    loadMessages() {
        if (!this.activeChat) return;
        
        const chatId = this.getChatId(this.currentUser.email, this.activeChat.email);
        this.socket.emit('get_messages', chatId);
        
        // Слушаем историю сообщений
        this.socket.once('messages_history', (messages) => {
            this.renderMessages(messages);
        });
    }
    
    renderMessages(messages) {
        const messagesList = document.getElementById('messagesList');
        messagesList.innerHTML = '';
        
        if (messages.length > 0) {
            const dateDivider = document.createElement('div');
            dateDivider.className = 'date-divider';
            dateDivider.innerHTML = '<span>История сообщений</span>';
            messagesList.appendChild(dateDivider);
            
            messages.forEach(msg => {
                const type = msg.sender === this.currentUser.email ? 'sent' : 'received';
                this.addMessageToDOM(msg.text, type, msg.timestamp, false);
            });
        }
        
        messagesList.scrollTop = messagesList.scrollHeight;
    }
    
    handleNewMessage(message) {
        // Показываем сообщение только если оно относится к активному чату
        const chatId = this.getChatId(this.currentUser.email, this.activeChat?.email);
        if (message.chatId === chatId) {
            const type = message.sender === this.currentUser.email ? 'sent' : 'received';
            this.addMessageToDOM(message.text, type, message.timestamp, true);
        }
    }
    
    sendMessage() {
        const messageInput = document.getElementById('messageInput');
        const messageText = messageInput.value.trim();
        
        if (!messageText || !this.activeChat) return;
        
        const chatId = this.getChatId(this.currentUser.email, this.activeChat.email);
        
        this.socket.emit('send_message', {
            sender: this.currentUser.email,
            receiver: this.activeChat.email,
            text: messageText,
            chatId: chatId
        });
        
        messageInput.value = '';
        this.autoResizeTextarea.call(messageInput);
    }
    
    getChatId(user1, user2) {
        return [user1, user2].sort().join('_');
    }
    
    addMessageToDOM(text, type, timestamp, animate = true) {
        const messagesList = document.getElementById('messagesList');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        
        const time = new Date(timestamp).toLocaleTimeString('ru-RU', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        if (type === 'received') {
            messageDiv.innerHTML = `
                <div class="message-avatar">
                    <div class="avatar-emoji small">${this.activeChat.avatar}</div>
                </div>
                <div class="message-content">
                    <div class="message-bubble">
                        <p>${this.escapeHtml(text)}</p>
                        <span class="message-time">${time}</span>
                    </div>
                </div>
            `;
        } else {
            messageDiv.innerHTML = `
                <div class="message-content">
                    <div class="message-bubble">
                        <p>${this.escapeHtml(text)}</p>
                        <span class="message-time">${time}</span>
                    </div>
                </div>
            `;
        }
        
        messagesList.appendChild(messageDiv);
        messagesList.scrollTop = messagesList.scrollHeight;
        
        if (animate) {
            messageDiv.style.animation = 'messageAppear 0.3s ease';
        }
    }
    
    autoResizeTextarea() {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 120) + 'px';
    }
    
    toggleAiAssistant() {
        const aiAssistant = document.getElementById('aiAssistant');
        const isActive = aiAssistant.classList.contains('active');
        
        document.getElementById('welcomeScreen').classList.remove('active');
        document.getElementById('chatArea').classList.remove('active');
        document.getElementById('searchUserScreen').classList.remove('active');
        aiAssistant.classList.toggle('active');
        
        if (!isActive) {
            document.getElementById('aiInput').focus();
        }
    }
    
    sendAiMessage() {
        const aiInput = document.getElementById('aiInput');
        const question = aiInput.value.trim();
        
        if (!question) return;
        
        const aiMessages = document.getElementById('aiMessages');
        const time = new Date().toLocaleTimeString('ru-RU', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        // Добавляем вопрос пользователя
        const userMessage = document.createElement('div');
        userMessage.className = 'ai-message sent';
        userMessage.innerHTML = `
            <div class="message-content">
                <div class="message-bubble">
                    <p>${this.escapeHtml(question)}</p>
                    <span class="message-time">${time}</span>
                </div>
            </div>
        `;
        aiMessages.appendChild(userMessage);
        
        aiInput.value = '';
        
        // Имитируем ответ AI
        setTimeout(() => {
            const responses = {
                'Напиши приветственное сообщение': 'Конечно! Вот вариант: "Здравствуйте! Рад вас видеть. Как прошел ваш день?"',
                'Помоги составить план дня': 'Отлично! Вот примерный план:\n1. Утренняя рутина (8:00-9:00)\n2. Работа/учеба (9:00-13:00)\n3. Обед и отдых (13:00-14:00)\n4. Продолжение работы (14:00-18:00)\n5. Вечерние дела и отдых (18:00-22:00)',
                'Расскажи анекдот': 'Колобок повесился! ... Шутка! 😊 Вот лучше: Программист на пляже. Жена ему говорит: "Сходи в магазин, купи батон колбасы. Да, и спроси, есть ли яйца. Если есть - возьми десяток." Программист приходит в магазин: "Есть яйца?" - "Есть." - "Тогда дайте батон колбасы."'
            };
            
            const response = responses[question] || 'Интересный вопрос! Как AI помощник, я могу помочь вам с различными задачами: ответить на вопросы, помочь с планированием, предложить идеи или просто пообщаться. Что еще вас интересует?';
            
            const aiMessage = document.createElement('div');
            aiMessage.className = 'ai-message received';
            aiMessage.innerHTML = `
                <div class="message-bubble">
                    <p>${response.replace(/\n/g, '<br>')}</p>
                    <span class="message-time">${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
            `;
            aiMessages.appendChild(aiMessage);
            aiMessages.scrollTop = aiMessages.scrollHeight;
            
        }, 1000 + Math.random() * 1000);
        
        aiMessages.scrollTop = aiMessages.scrollHeight;
    }
    
    showProfileModal() {
        this.loadProfileData();
        document.getElementById('profileModal').style.display = 'flex';
    }
    
    hideProfileModal() {
        document.getElementById('profileModal').style.display = 'none';
    }
    
    loadProfileData() {
        document.getElementById('profileName').value = this.currentUser.fullName;
        document.getElementById('profileHandle').value = this.currentUser.username;
        document.getElementById('profileStatus').value = this.currentUser.status;
        document.getElementById('profileBio').value = this.currentUser.bio || '';
        document.getElementById('avatarPreview').textContent = this.currentUser.avatar;
        
        document.querySelectorAll('.avatar-option').forEach(option => {
            option.classList.remove('active');
            if (option.dataset.emoji === this.currentUser.avatar) {
                option.classList.add('active');
            }
        });
    }
    
    selectAvatar(option) {
        document.querySelectorAll('.avatar-option').forEach(opt => opt.classList.remove('active'));
        option.classList.add('active');
        document.getElementById('avatarPreview').textContent = option.dataset.emoji;
    }
    
    validateProfileHandle() {
        const handle = document.getElementById('profileHandle').value.trim();
        
        if (!handle) {
            this.showProfileError('profileHandle', 'Юзернейм обязателен');
            return false;
        }
        
        if (handle.length < 3) {
            this.showProfileError('profileHandle', 'Юзернейм должен содержать минимум 3 символа');
            return false;
        }
        
        if (!/^[a-zA-Z0-9_]+$/.test(handle)) {
            this.showProfileError('profileHandle', 'Можно использовать только латинские буквы, цифры и нижнее подчеркивание');
            return false;
        }
        
        this.clearProfileError('profileHandle');
        return true;
    }
    
    showProfileError(field, message) {
        const errorElement = document.getElementById(field + 'Error');
        errorElement.textContent = message;
    }
    
    clearProfileError(field) {
        const errorElement = document.getElementById(field + 'Error');
        errorElement.textContent = '';
    }
    
    saveProfile(e) {
        e.preventDefault();
        
        if (!this.validateProfileHandle()) {
            return;
        }
        
        const profileData = {
            fullName: document.getElementById('profileName').value,
            username: document.getElementById('profileHandle').value.trim(),
            status: document.getElementById('profileStatus').value,
            bio: document.getElementById('profileBio').value,
            avatar: document.getElementById('avatarPreview').textContent
        };
        
        // В реальном приложении здесь был бы API запрос для обновления профиля
        // Для демо просто обновляем локально
        Object.assign(this.currentUser, profileData);
        
        // Обновляем статус через сокет
        this.socket.emit('change_status', {
            email: this.currentUser.email,
            status: profileData.status
        });
        
        this.updateUserProfile();
        this.renderUsersList();
        
        this.hideProfileModal();
        this.createToast('Профиль успешно обновлен!');
    }
    
    showSettingsModal() {
        document.getElementById('settingsModal').style.display = 'flex';
    }
    
    loadSettings() {
        const settings = JSON.parse(localStorage.getItem('appSettings')) || {
            theme: 'light',
            soundNotifications: true,
            onlineStatus: true
        };
        
        this.currentTheme = settings.theme;
        this.applyTheme(settings.theme);
        document.getElementById('soundNotifications').checked = settings.soundNotifications;
        document.getElementById('onlineStatus').checked = settings.onlineStatus;
        
        document.querySelectorAll('.theme-option').forEach(option => {
            option.classList.remove('active');
            if (option.dataset.theme === settings.theme) {
                option.classList.add('active');
            }
        });
    }
    
    saveSettings() {
        const settings = {
            theme: this.currentTheme,
            soundNotifications: document.getElementById('soundNotifications').checked,
            onlineStatus: document.getElementById('onlineStatus').checked
        };
        
        localStorage.setItem('appSettings', JSON.stringify(settings));
    }
    
    changeTheme(theme) {
        this.currentTheme = theme;
        this.applyTheme(theme);
        this.saveSettings();
        this.createToast(`Тема изменена на ${theme === 'light' ? 'светлую' : 'темную'}`);
    }
    
    applyTheme(theme) {
        if (theme === 'dark') {
            document.body.classList.add('dark-theme');
        } else {
            document.body.classList.remove('dark-theme');
        }
    }
    
    toggleSoundNotifications(enabled) {
        this.saveSettings();
        this.createToast(`Звуковые уведомления ${enabled ? 'включены' : 'выключены'}`);
    }
    
    toggleOnlineStatusSetting(enabled) {
        this.saveSettings();
        if (!enabled) {
            this.changeStatus('offline');
        } else {
            this.changeStatus('online');
        }
    }
    
    showStatusModal() {
        document.getElementById('statusModal').style.display = 'flex';
    }
    
    changeStatus(status) {
        this.currentUser.status = status;
        
        // Отправляем изменение статуса на сервер
        this.socket.emit('change_status', {
            email: this.currentUser.email,
            status: status
        });
        
        this.updateUserProfile();
        this.renderUsersList();
        
        document.getElementById('statusModal').style.display = 'none';
        this.createToast(`Статус изменен на "${this.getStatusText(status)}"`);
    }
    
    showNotes() {
        this.createToast('Функция заметок будет добавлена в следующем обновлении');
    }
    
    startVoiceCall() {
        this.createToast('Голосовой вызов будет доступен в следующем обновлении');
    }
    
    startVideoCall() {
        this.createToast('Видеозвонок будет доступен в следующем обновлении');
    }
    
    showChatInfo() {
        if (this.activeChat) {
            this.showUserInfo(this.activeChat);
        } else {
            this.createToast('Выберите чат для просмотра информации');
        }
    }
    
    logout() {
        if (confirm('Вы уверены, что хотите выйти?')) {
            // Отключаем сокет
            if (this.socket) {
                this.socket.disconnect();
            }
            
            // Очищаем локальное хранилище
            localStorage.removeItem('authToken');
            localStorage.removeItem('userData');
            
            // Показываем экран аутентификации
            document.getElementById('mainApp').style.display = 'none';
            document.getElementById('authContainer').style.display = 'block';
            document.getElementById('loginForm').classList.add('active');
            document.getElementById('registerForm').classList.remove('active');
            
            this.createToast('Вы вышли из системы');
        }
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    createToast(message) {
        const toast = document.createElement('div');
        toast.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%) translateY(100px);
            background: var(--primary-blue);
            color: white;
            padding: 12px 20px;
            border-radius: 25px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.2);
            z-index: 1001;
            transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            font-size: 0.9rem;
        `;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.transform = 'translateX(-50%) translateY(0)';
        }, 100);
        
        setTimeout(() => {
            toast.style.transform = 'translateX(-50%) translateY(100px)';
            setTimeout(() => {
                if (document.body.contains(toast)) {
                    document.body.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }
}

// Глобальные переменные
let authManager;
let messengerApp;

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    authManager = new AuthManager();
});

// Функция для инициализации мессенджера
function initializeMessenger(userData, authToken) {
    messengerApp = new MessengerApp(userData, authToken);
}