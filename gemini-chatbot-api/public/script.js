
const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const darkModeBtn = document.getElementById('dark-mode-btn');

let conversation = [];

// Dark mode initialization
const isDarkMode = localStorage.getItem('darkMode') === 'true';
if (isDarkMode) {
  document.body.classList.add('dark-mode');
  darkModeBtn.textContent = '☀️';
}

// Dark mode toggle
darkModeBtn.addEventListener('click', function () {
  const isDark = document.body.classList.toggle('dark-mode');
  localStorage.setItem('darkMode', isDark);
  darkModeBtn.textContent = isDark ? '☀️' : '🌙';
});

// Form submission handler
form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // Add user message to chat
  appendMessage('user', userMessage);
  input.value = '';

  // Add user message to conversation history
  conversation.push({
    role: 'user',
    text: userMessage
  });

  // Show loading message
  const thinkingMessageElement = appendMessage('bot', 'Thinking...');

  try {
    // Send request to backend API
    const response = await fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        conversation: conversation
      })
    });

    console.log('Response status:', response.status);

    // Check if response is OK
    if (!response.ok) {
      const errorData = await response.json();
      console.error('Server error:', errorData);
      throw new Error(`HTTP error! status: ${response.status} - ${errorData.error}`);
    }

    // Parse response
    const data = await response.json();
    console.log('Response data:', data);

    // Validate response has result field
    if (!data.result) {
      throw new Error('No result in response');
    }

    const aiResponse = data.result;

    // Clean up the response: remove asterisks and format nicely
    const cleanedResponse = cleanResponse(aiResponse);

    // Add AI response to conversation history
    conversation.push({
      role: 'model',
      text: cleanedResponse
    });

    // Replace thinking message with actual response
    thinkingMessageElement.innerHTML = cleanedResponse.replace(/\n/g, '<br>');
  } catch (error) {
    console.error('Error:', error);

    // Check if it's a quota error
    let errorMessage = 'Failed to get response from server.';
    if (error.message && error.message.includes('QuotaFailure')) {
      errorMessage = 'Quota limit reached! Please try again tomorrow.';
    } else if (error.message && error.message.includes('429')) {
      errorMessage = 'Too many requests. Please wait a moment and try again.';
    } else if (error.message && error.message.includes('401')) {
      errorMessage = 'API key error. Please check configuration.';
    }

    // Replace thinking message with error message
    thinkingMessageElement.textContent = errorMessage;

    // Optional: Remove the failed message from conversation if needed
    if (conversation[conversation.length - 1].role === 'user') {
      // Keep it for retry, or remove it based on your preference
    }
  }

  // Auto-scroll to latest message
  chatBox.scrollTop = chatBox.scrollHeight;
});

/**
 * Append a message to the chat box
 * @param {string} sender - 'user' or 'bot'
 * @param {string} text - Message text
 * @returns {HTMLElement} The created message element
 */
function appendMessage(sender, text) {
  const messageDiv = document.createElement('div');
  messageDiv.classList.add('message', sender);

  // Escape HTML and preserve line breaks
  const escapedText = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
    .replace(/\n/g, '<br>');

  messageDiv.innerHTML = escapedText;
  chatBox.appendChild(messageDiv);
  return messageDiv;
}

/**
 * Clean up response text by removing asterisks and formatting properly
 * @param {string} text - Raw response text
 * @returns {string} Cleaned response text
 */
function cleanResponse(text) {
  // Remove asterisks and clean up formatting
  let cleaned = text
    // Remove asterisks at the beginning and end of lines
    .replace(/^\s*\*+\s*/gm, '')
    .replace(/\s*\*+\s*$/gm, '')
    // Remove standalone asterisks
    .replace(/\*+/g, '')
    // Clean up excessive whitespace
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return cleaned;
}
