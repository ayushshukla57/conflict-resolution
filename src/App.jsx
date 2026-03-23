import { useState, useRef, useEffect } from 'react'
import './App.css'

// utility for saving/loading chat to localStorage
const STORAGE_KEY = 'protocol_chat_messages'

export default function App() {
  const [messages, setMessages] = useState(() => {
    // attempt to restore from storage
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const arr = JSON.parse(saved)
        // revive dates
        return arr.map(m => ({ ...m, timestamp: new Date(m.timestamp) }))
      }
    } catch (e) {
      console.error('Failed to restore messages', e)
    }
    return [
      {
        id: 1,
        sender: 'Counselor',
        text: "Hello! I'm here to help you communicate more peacefully. Feel free to share what's on your mind.",
        timestamp: new Date(),
      },
    ]
  })
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [isDark, setIsDark] = useState(false)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
    // persist conversations
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(messages.map(m => ({ ...m, timestamp: m.timestamp.toISOString() })))
      )
    } catch (e) {
      console.error('Unable to save messages', e)
    }
  }, [messages])

  useEffect(() => {
    if (copiedId) {
      const timer = setTimeout(() => setCopiedId(null), 2000)
      return () => clearTimeout(timer)
    }
  }, [copiedId])

  // apply theme class to html element
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  const handleCopy = (text, messageId) => {
    navigator.clipboard.writeText(text)
    setCopiedId(messageId)
  }

  const handleSanitize = async () => {
    if (!inputValue.trim()) return

    const userMessage = {
      id: messages.length + 1,
      sender: 'You',
      text: inputValue,
      timestamp: new Date(),
    }
    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    try {
      const base = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
      const response = await fetch(`${base}/api/sanitize/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content: inputValue, sender: 'You' }),
      })

      if (response.ok) {
        const data = await response.json()
        const counselorMessage = {
          id: messages.length + 2,
          sender: 'Counselor',
          text:
            data.refactored ||
            "I've processed your message. Let's work on communicating this more peacefully.",
          timestamp: new Date(),
        }
        setMessages(prev => [...prev, counselorMessage])
      }
    } catch (error) {
      console.error('Error calling backend:', error)
      const errorMessage = {
        id: messages.length + 2,
        sender: 'Counselor',
        text: "I'm having trouble processing that right now. Please try again.",
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSanitize()
    }
  }

  // helper for theme toggle icon
  const themeIcon = isDark ? (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 3v1m0 16v1m8.66-10H21m-16 0H3m15.36 6.36l-.7.7m-10.3-10.3l-.7.7m12.02 4.94a6 6 0 11-8.48-8.48 6 6 0 018.48 8.48z"
      />
    </svg>
  ) : (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 3C10.343 3 8.8 3.2 7.36 3.56a9 9 0 1011.28 11.28A9.936 9.936 0 0112 3z"
      />
    </svg>
  )

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br dark:from-slate-800 dark:via-slate-900 dark:to-black p-4">
      <div className="w-full max-w-md h-dvh sm:h-screen sm:max-h-[90vh] flex flex-col bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-100 to-blue-100 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Relationship Resolution</h1>
            <p className="text-sm text-slate-600 mt-1">Let's communicate peacefully together</p>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setIsDark(d => !d)}
              className="p-2 rounded-full hover:bg-slate-200 focus:outline-none"
              title="Toggle theme"
            >
              {themeIcon}
            </button>
            <button
              onClick={() => {
                setMessages([
                  {
                    id: 1,
                    sender: 'Counselor',
                    text: "Hello! I'm here to help you communicate more peacefully. Feel free to share what's on your mind.",
                    timestamp: new Date(),
                  },
                ])
                localStorage.removeItem(STORAGE_KEY)
              }}
              className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 pb-2">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.sender === 'You' ? 'justify-end' : 'justify-start'} animate-fade-in gap-2 items-end`}
            >
              {/* avatar */}
              {message.sender === 'Counselor' && (
                <div className="w-6 h-6 flex items-center justify-center text-lg">
                  🤖
                </div>
              )}
              {message.sender === 'You' && (
                <div className="w-6 h-6 flex items-center justify-center text-lg">
                  🙂
                </div>
              )}

              {message.sender === 'Counselor' && (
                <button
                  onClick={() => handleCopy(message.text, message.id)}
                  className="flex-shrink-0 self-end mb-1 p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
                  title="Copy message"
                >
                  {copiedId === message.id ? (
                    <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5 text-slate-500 hover:text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  )}
                </button>
              )}

              <div
                className={`max-w-xs px-4 py-3 rounded-2xl ${
                  message.sender === 'You'
                    ? 'bg-blue-500 text-white rounded-br-none'
                    : 'bg-slate-100 text-slate-800 rounded-bl-none'
                }`}
              >
                <p className="text-sm leading-relaxed">{message.text}</p>
                <p className={`text-xs mt-2 ${message.sender === 'You' ? 'text-blue-100' : 'text-slate-500'}`}>
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-slate-100 text-slate-800 px-4 py-3 rounded-2xl rounded-bl-none">
                <div className="flex space-x-2">
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="border-t border-slate-200 bg-slate-50 p-4 space-y-3 flex-shrink-0">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Share your feelings here... (Enter to send)"
            className="w-full p-3 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-slate-800 placeholder-slate-400"
            rows="3"
            disabled={isLoading}
          />
          <button
            onClick={handleSanitize}
            disabled={!inputValue.trim() || isLoading}
            className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 disabled:from-slate-300 disabled:to-slate-400 text-white font-semibold py-3 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg disabled:shadow-none disabled:cursor-not-allowed"
          >
            {isLoading ? 'Processing...' : 'Sanitize Message'}
          </button>
        </div>
      </div>
    </div>
  )
}
