// Grateful GPT – frontend logic
const chatContainer = document.getElementById('chatContainer');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const statusDiv = document.getElementById('status');

// Conversation history (preserves context)
let conversationHistory = [
  { role: 'system', content: 'You are Grateful GPT, an AI that answers any question with extreme accuracy and detail. You never stay silent. For code, provide working, well-commented solutions.' }
];

// Helper: add message to UI
function addMessage(content, isUser) {
  const messageDiv = document.createElement('div');
  messageDiv.classList.add('message', isUser ? 'user-message' : 'bot-message');
  
  if (!isUser) {
    // Render markdown and highlight code blocks
    const rawHtml = marked.parse(content);
    messageDiv.innerHTML = rawHtml;
    messageDiv.querySelectorAll('pre code').forEach((block) => {
      hljs.highlightElement(block);
    });
  } else {
    messageDiv.textContent = content;
  }
  
  chatContainer.appendChild(messageDiv);
  chatContainer.scrollTop = chatContainer.scrollHeight;
  return messageDiv;
}

// Show typing / status
function setStatus(text, isError = false) {
  statusDiv.textContent = text;
  statusDiv.style.color = isError ? '#f87171' : '#94a3b8';
}

// Send message to backend
async function sendMessage() {
  const query = userInput.value.trim();
  if (!query) return;
  
  // Add user message to UI and history
  addMessage(query, true);
  conversationHistory.push({ role: 'user', content: query });
  userInput.value = '';
  setStatus('🤔 Grateful GPT is thinking...');
  
  // Temporary bot message placeholder (for "no silence")
  const botPlaceholder = addMessage('⏳ Generating response...', false);
  
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: conversationHistory,
        model: 'gpt-3.5-turbo',  // or 'gpt-4' if available
        temperature: 0.5,
        max_tokens: 2000,
      }),
    });
    
    const data = await response.json();
    
    if (!response.ok || data.error) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    
    const botReply = data.reply;
    // Update placeholder with real reply
    botPlaceholder.innerHTML = marked.parse(botReply);
    botPlaceholder.querySelectorAll('pre code').forEach((block) => {
      hljs.highlightElement(block);
    });
    botPlaceholder.classList.remove('bot-message'); // force reflow? no, just keep style
    botPlaceholder.classList.add('bot-message');
    
    // Add to history
    conversationHistory.push({ role: 'assistant', content: botReply });
    setStatus('✅ Ready for next question');
    
  } catch (err) {
    console.error(err);
    botPlaceholder.textContent = `⚠️ Error: ${err.message}. Please try again.`;
    botPlaceholder.style.background = '#7f1a1a';
    setStatus('❌ Request failed – check connection or API key', true);
  }
}

// Event listeners
sendBtn.addEventListener('click', sendMessage);
userInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

// Initial focus
userInput.focus();