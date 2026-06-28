import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Send, Mic, Paperclip, Bot, Search, Plus, Sparkles } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { aiSuggestedPrompts, mockChatHistories, type Message, type ChatHistory } from '@/constants/aiTutorMockData'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/utils/cn'

function formatMessageContent(content: string) {
  // Very basic markdown parser for code blocks and bold text
  const parts = content.split(/(```[\s\S]*?```)/g)
  
  return parts.map((part, index) => {
    if (part.startsWith('```') && part.endsWith('```')) {
      const code = part.replace(/```[a-z]*\n?/g, '').replace(/```$/, '')
      return (
        <div key={index} className="my-3 overflow-hidden rounded-md bg-[#1e1e2e] border border-border/50">
          <div className="bg-[#181825] px-4 py-1.5 text-xs text-muted-foreground border-b border-border/50 flex justify-between">
            <span>code</span>
          </div>
          <pre className="p-4 overflow-x-auto text-[13px] leading-relaxed text-blue-300">
            <code>{code}</code>
          </pre>
        </div>
      )
    }
    
    // Parse bold text
    const boldParts = part.split(/(\*\*.*?\*\*)/g)
    return (
      <span key={index} className="whitespace-pre-wrap leading-relaxed">
        {boldParts.map((bp, i) => {
          if (bp.startsWith('**') && bp.endsWith('**')) {
            return <strong key={i} className="font-semibold">{bp.slice(2, -2)}</strong>
          }
          return bp
        })}
      </span>
    )
  })
}

export function AITutorPage() {
  const { user } = useAuth()
  const [activeId, setActiveId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [typing, setTyping] = useState(false)
  const [histories, setHistories] = useState<ChatHistory[]>(mockChatHistories)
  
  const scrollRef = useRef<HTMLDivElement>(null)

  const activeChat = histories.find((c) => c.id === activeId)
  
  const filteredHistories = histories.filter((h) => 
    h.title.toLowerCase().includes(searchQuery.toLowerCase())
  )

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [activeChat?.messages, typing])

  const handleSend = () => {
    if (!message.trim()) return

    const newMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    if (activeId) {
      setHistories(prev => prev.map(h => 
        h.id === activeId ? { ...h, messages: [...h.messages, newMessage] } : h
      ))
    } else {
      const newChat: ChatHistory = {
        id: `chat-${Date.now()}`,
        title: message.slice(0, 30) + '...',
        lastActivity: 'Just now',
        messages: [newMessage],
      }
      setHistories(prev => [newChat, ...prev])
      setActiveId(newChat.id)
    }
    
    setMessage('')
    setTyping(true)

    // Simulate AI response
    setTimeout(() => {
      const aiResponse: Message = {
        id: Date.now().toString() + 'ai',
        role: 'ai',
        content: 'I understand you need help with that. Since I am an AI Tutor mockup, I can only provide limited automated responses. However, normally I would generate a detailed explanation, provide code examples if necessary, and offer practice exercises to solidify your understanding.\n\nWould you like me to elaborate on a specific part?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      setHistories(prev => prev.map(h => {
        if (h.id === (activeId || prev[0]?.id)) { // Fallback if no active id yet
           return { ...h, messages: [...h.messages, aiResponse] }
        }
        return h
      }))
      setTyping(false)
    }, 1500)
  }

  const handlePromptClick = (prompt: string) => {
    setMessage(prompt)
  }

  return (
    <div className="space-y-4 h-full flex flex-col">
      <PageHeader title="AI Tutor" description="Your personal AI learning assistant" />
      
      <Card className="flex flex-1 min-h-[600px] overflow-hidden border-border/50 shadow-sm">
        {/* Left Sidebar Panel */}
        <div className="hidden w-80 flex-col border-r border-border/50 bg-card/50 md:flex">
          <div className="p-4 border-b border-border/50 space-y-4">
            <Button 
              className="w-full justify-start gap-2 bg-primary/10 text-primary hover:bg-primary/20" 
              variant="ghost"
              onClick={() => setActiveId(null)}
            >
              <Plus className="h-4 w-4" />
              New Chat
            </Button>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search conversations..."
                className="pl-9 bg-background/50"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
              <p className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Recent</p>
              {filteredHistories.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setActiveId(conv.id)}
                  className={cn(
                    'flex w-full flex-col items-start gap-1 rounded-lg p-3 text-left transition-colors hover:bg-muted/50',
                    activeId === conv.id && 'bg-muted'
                  )}
                >
                  <p className="text-sm font-medium truncate w-full">{conv.title}</p>
                  <span className="text-[10px] text-muted-foreground">{conv.lastActivity}</span>
                </button>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Main Chat Window */}
        <div className="flex flex-1 flex-col bg-background/50 relative min-w-0">
          {/* Chat Header */}
          <div className="flex items-center gap-3 border-b border-border/50 p-4 bg-card/50 backdrop-blur-sm z-10">
            <div className="relative shrink-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-sm">
                <Bot className="h-5 w-5" />
              </div>
              <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card bg-emerald-500" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold tracking-tight truncate">LearnFlow AI Tutor</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-emerald-500" /> Online and ready to help
              </p>
            </div>
          </div>

          {/* Chat Area */}
          <ScrollArea className="flex-1 p-4 lg:p-6">
            {!activeChat ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center justify-center h-full max-w-2xl mx-auto text-center space-y-8 pt-10 pb-20"
              >
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-600/20 text-indigo-500 ring-1 ring-indigo-500/20">
                  <Bot className="h-10 w-10" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold tracking-tight mb-2">How can I help you learn today?</h2>
                  <p className="text-muted-foreground">Select a prompt below or type your own question to start a new conversation.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                  {aiSuggestedPrompts.map((prompt, i) => (
                    <motion.button
                      key={prompt.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      onClick={() => handlePromptClick(prompt.prompt)}
                      className="flex flex-col text-left p-4 rounded-xl border border-border/50 bg-card hover:bg-muted/50 hover:border-primary/50 transition-all text-sm group"
                    >
                      <span className="font-semibold mb-1 group-hover:text-primary transition-colors">{prompt.title}</span>
                      <span className="text-muted-foreground text-xs line-clamp-2">{prompt.prompt}</span>
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <div className="space-y-6 max-w-3xl mx-auto pb-4">
                {activeChat.messages.map((msg) => {
                  const isMe = msg.role === 'user'
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn('flex gap-3', isMe ? 'justify-end' : 'justify-start')}
                    >
                      {!isMe && (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white mt-1">
                          <Bot className="h-4 w-4" />
                        </div>
                      )}
                      
                      <div className={cn(
                        'max-w-[85%] sm:max-w-[75%] rounded-2xl px-5 py-3.5 shadow-sm',
                        isMe ? 'bg-primary text-primary-foreground rounded-tr-sm' : 'bg-card border border-border/50 rounded-tl-sm text-card-foreground'
                      )}>
                        <div className="text-[14px]">
                          {isMe ? msg.content : formatMessageContent(msg.content)}
                        </div>
                      </div>
                      
                      {isMe && (
                        <Avatar className="h-8 w-8 mt-1 shrink-0">
                          <AvatarFallback className="bg-primary/20 text-primary">{user?.name?.[0] || 'U'}</AvatarFallback>
                        </Avatar>
                      )}
                    </motion.div>
                  )
                })}
                
                {typing && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex gap-3 justify-start"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white mt-1">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="bg-card border border-border/50 rounded-2xl rounded-tl-sm px-5 py-4 shadow-sm flex items-center gap-1.5">
                      {[0, 1, 2].map((i) => (
                        <motion.span key={i} className="h-2 w-2 rounded-full bg-primary/60"
                          animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }} 
                          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }} 
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
                <div ref={scrollRef} />
              </div>
            )}
          </ScrollArea>

          {/* Chat Input */}
          <div className="p-4 bg-background/80 backdrop-blur-sm border-t border-border/50">
            <div className="max-w-3xl mx-auto relative">
              <div className="flex items-end gap-2 bg-card border border-border focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/50 rounded-xl p-2 shadow-sm transition-all">
                <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-foreground rounded-full">
                  <Paperclip className="h-4 w-4" />
                </Button>
                <textarea
                  placeholder="Ask anything about your courses..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleSend()
                    }
                  }}
                  className="flex-1 max-h-32 min-h-[40px] resize-none bg-transparent py-2.5 text-sm outline-none placeholder:text-muted-foreground"
                  rows={message.split('\n').length > 1 ? Math.min(message.split('\n').length, 5) : 1}
                />
                <div className="flex gap-1 shrink-0">
                  <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground rounded-full hidden sm:flex">
                    <Mic className="h-4 w-4" />
                  </Button>
                  <Button 
                    onClick={handleSend}
                    disabled={!message.trim() || typing}
                    size="icon" 
                    className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="flex justify-between items-center mt-2 px-1">
                <p className="text-[10px] text-muted-foreground">AI can make mistakes. Verify important information.</p>
                <p className="text-[10px] text-muted-foreground">{message.length} chars</p>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
