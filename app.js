class MessengerApp {
    constructor() {
        this.currentUser = null;
        this.activeChat = null;
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.loadUserData();
        this.showMainApp();
    }
    
    setupEventListeners() {
        // Переключение между чатами
        document.querySelectorAll('.chat-item').forEach(item => {
            item.addEventListener('click', () => this.selectChat(item));
        });
        
        // Отправка сообщения
        document.getElementById('sendMessageBtn').addEventListener('click', () => this.sendMessage());
        document.getElementById('messageInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        
        // Автоматическое изменение высоты textarea
        document.getElementById('messageInput').addEventListener('input', this.autoResizeTextarea);
        
        // Поиск
        document.getElementById('searchInput').addEventListener('input', (e) => this.handleSearch(e.target.value));
        document.getElementById('clearSearch').addEventListener('click', () => this.clearSearch());
        
        // Кнопки действий
        document.getElementById('newChatBtn').addEventListener('click', () => this.showNewChatModal());
        document.getElementById('settingsBtn').addEventListener('click', () => this.showSettings());
        document.getElementById('logoutBtn').addEventListener('click', () => this.logout());
        
        // Закрытие модальных окон
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.closest('.modal').style.display = 'none';
            });
        });
        
        // Клик вне модального окна
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.style.display = 'none';
            }
        });
    }
    
    loadUserData() {
        // В реальном приложении здесь бы загружались данные пользователя
        this.currentUser = {
            username: 'Иван Иванов',
            email: 'ivan@example.com',
            avatar: 'https://via.placeholder.com/40'
        };
        
        document.getElementById('currentUsername').textContent = this.currentUser.username;
    }
    
    showMainApp() {
        document.getElementById('authContainer').style.display = 'none';
        document.getElementById('mainApp').style.display = 'flex';
        
        // Показываем первый чат по умолчанию
        const firstChat = document.querySelector('.chat-item');
        if (firstChat) {
            this.selectChat(firstChat);
        }
    }
    
    selectChat(chatItem) {
        // Убираем активный класс у всех чатов
        document.querySelectorAll('.chat-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // Добавляем активный класс выбранному чату
        chatItem.classList.add('active');
        
        // Обновляем заголовок чата
        const chatName = chatItem.querySelector('.chat-name').textContent;
        document.querySelector('.partner-name').textContent = chatName;
        
        // Помечаем сообщения как прочитанные
        const unreadCount = chatItem.querySelector('.unread-count');
        if (unreadCount) {
            unreadCount.remove();
        }
        
        this.activeChat = chatName;
    }
    
    sendMessage() {
        const messageInput = document.getElementById('messageInput');
        const messageText = messageInput.value.trim();
        
        if (!messageText) return;
        
        // Создаем новое сообщение
        this.addMessage(messageText, 'sent');
        
        // Очищаем поле ввода
        messageInput.value = '';
        this.autoResizeTextarea.call(messageInput);
        
        // Имитация ответа (в реальном приложении было бы WebSocket)
        setTimeout(() => {
            const responses = [
                'Интересно! Расскажи подробнее.',
                'Понял, спасибо за информацию!',
                'Отлично! Что думаешь делать дальше?',
                'Хм, нужно подумать над этим...'
            ];
            const randomResponse = responses[Math.floor(Math.random() * responses.length)];
            this.addMessage(randomResponse, 'received');
        }, 1000 + Math.random() * 2000);
    }
    
    addMessage(text, type) {
        const messagesList = document.querySelector('.messages-list');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        
        const time = new Date().toLocaleTimeString('ru-RU', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        if (type === 'received') {
            messageDiv.innerHTML = `
                <div class="message-avatar">
                    <img src="https://via.placeholder.com/35" alt="User">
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
        
        // Прокручиваем к последнему сообщению
        messagesList.scrollTop = messagesList.scrollHeight;
        
        // Анимация появления
        messageDiv.style.animation = 'messageAppear 0.3s ease';
    }
    
    autoResizeTextarea() {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 120) + 'px';
    }
    
    handleSearch(query) {
        const chatItems = document.querySelectorAll('.chat-item');
        const clearBtn = document.getElementById('clearSearch');
        
        if (query.trim() === '') {
            clearBtn.style.display = 'none';
            chatItems.forEach(item => item.style.display = 'flex');
            return;
        }
        
        clearBtn.style.display = 'block';
        
        chatItems.forEach(item => {
            const chatName = item.querySelector('.chat-name').textContent.toLowerCase();
            const lastMessage = item.querySelector('.last-message').textContent.toLowerCase();
            const searchTerm = query.toLowerCase();
            
            if (chatName.includes(searchTerm) || lastMessage.includes(searchTerm)) {
                item.style.display = 'flex';
            } else {
                item.style.display = 'none';
            }
        });
    }
    
    clearSearch() {
        const searchInput = document.getElementById('searchInput');
        searchInput.value = '';
        searchInput.focus();
        this.handleSearch('');
    }
    
    showNewChatModal() {
        document.getElementById('newChatModal').style.display = 'flex';
    }
    
    showSettings() {
        this.createToast('Настройки будут добавлены в следующем обновлении');
    }
    
    logout() {
        if (confirm('Вы уверены, что хотите выйти?')) {
            document.getElementById('mainApp').style.display = 'none';
            document.getElementById('authContainer').style.display = 'block';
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

// Инициализация приложения когда пользователь входит
function initializeMessenger() {
    new MessengerApp();
}

// В существующем script.js нужно добавить вызов initializeMessenger() 
// при успешном входе в модальном окне loginSuccessModal