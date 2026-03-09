/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  Send, 
  BookOpen, 
  MessageSquare, 
  Trash2, 
  Plus, 
  ChevronLeft, 
  ChevronRight,
  Info,
  AlertCircle
} from 'lucide-react';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Message {
  role: 'user' | 'model';
  content: string;
}

export default function App() {
  const [notes, setNotes] = useState<string>(() => {
    return localStorage.getItem('fatwa_notes') || '';
  });
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showNotesEditor, setShowNotesEditor] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('fatwa_notes', notes);
  }, [notes]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      
      const systemInstruction = `You are a Fatwa Assistant. 
      - প্রত্যেকটি নোট মনোযোগ দিয়ে পড়ে বুঝে নাও।
      - শুধুমাত্র প্রদানকৃত নোটের (PROVIDED NOTES) আলোকেই উত্তর দাও।
      - যদি তথ্য নোটে না থাকে, তবে বলো: 'আমার নোটে এই তথ্য নেই।'
      - বানান কাছাকাছি হলেও তুমি নোট থেকে তথ্য বের করে উত্তর দিতে পারো। 
      - উত্তর দেওয়ার সময় অবশ্যই 'ফাতাওয়ায়ে ফকীহুল মিল্লাত'-এর খণ্ড ও পৃষ্ঠা নম্বর উল্লেখ করার চেষ্টা করবে (যদি নোটে থাকে)।
      - পাশাপাশি নোটে থাকা আরবি ও উর্দু তথ্যসূত্রগুলো (Arabic and Urdu references) হুবহু প্রদান করবে।
      
      PROVIDED NOTES:
      ${notes || 'No notes provided yet.'}`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          ...messages.map(m => ({ role: m.role, parts: [{ text: m.content }] })),
          { role: 'user', parts: [{ text: userMessage }] }
        ],
        config: {
          systemInstruction,
          temperature: 0.2, // Low temperature for factual consistency
        },
      });

      const aiResponse = response.text || 'দুঃখিত, আমি উত্তর দিতে পারছি না।';
      setMessages(prev => [...prev, { role: 'model', content: aiResponse }]);
    } catch (error) {
      console.error('Error calling Gemini:', error);
      setMessages(prev => [...prev, { role: 'model', content: 'একটি ত্রুটি ঘটেছে। অনুগ্রহ করে আবার চেষ্টা করুন।' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    if (confirm('আপনি কি নিশ্চিত যে আপনি চ্যাট ইতিহাস মুছে ফেলতে চান?')) {
      setMessages([]);
    }
  };

  return (
    <div className="flex h-screen bg-[#f5f5f0] text-[#1a1a1a] font-serif overflow-hidden">
      {/* Sidebar - Notes Management */}
      <div 
        className={cn(
          "bg-white border-r border-[#e5e5e0] transition-all duration-300 flex flex-col",
          isSidebarOpen ? "w-80" : "w-0"
        )}
      >
        <div className="p-6 border-bottom border-[#e5e5e0] flex justify-between items-center">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#5A5A40]" />
            <h2 className="font-semibold text-lg">নোটসমূহ (Notes)</h2>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="bg-[#f9f9f7] p-4 rounded-2xl border border-[#e5e5e0]">
            <p className="text-sm text-[#5A5A40] mb-3 flex items-center gap-2 italic">
              <Info className="w-4 h-4" />
              এখানে আপনার ফতোয়া সংক্রান্ত নোটগুলো লিখুন। সহকারী শুধুমাত্র এই নোটগুলো ব্যবহার করে উত্তর দেবে।
            </p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="আপনার নোটগুলো এখানে লিখুন..."
              className="w-full h-96 p-3 bg-white border border-[#e5e5e0] rounded-xl focus:ring-2 focus:ring-[#5A5A40] focus:border-transparent outline-none resize-none text-sm leading-relaxed"
            />
          </div>
        </div>

        <div className="p-4 border-t border-[#e5e5e0] text-xs text-center text-[#8e8e8e]">
          © Fatwa Assistant - Powered by Gemini
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative">
        {/* Header */}
        <header className="h-16 bg-white border-b border-[#e5e5e0] flex items-center justify-between px-6 z-10">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-[#f5f5f0] rounded-full transition-colors"
            >
              {isSidebarOpen ? <ChevronLeft /> : <ChevronRight />}
            </button>
            <div>
              <h1 className="text-xl font-bold text-[#5A5A40]">ফতোয়া সহকারী (Fatwa Assistant)</h1>
              <p className="text-xs text-[#8e8e8e] italic">আপনার নোটের ভিত্তিতে উত্তর প্রদানকারী</p>
            </div>
          </div>
          
          <button 
            onClick={clearChat}
            className="p-2 text-[#8e8e8e] hover:text-red-500 hover:bg-red-50/50 rounded-full transition-all"
            title="Clear Chat"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 max-w-md mx-auto">
              <div className="w-16 h-16 bg-[#5A5A40]/10 rounded-full flex items-center justify-center">
                <MessageSquare className="w-8 h-8 text-[#5A5A40]" />
              </div>
              <h3 className="text-xl font-semibold">স্বাগতম!</h3>
              <p className="text-[#8e8e8e]">
                বামে আপনার নোটগুলো যোগ করুন এবং তারপর এখানে প্রশ্ন করুন। সহকারী শুধুমাত্র আপনার দেওয়া তথ্যের ভিত্তিতে উত্তর দেবে।
              </p>
              {!notes && (
                <div className="flex items-center gap-2 p-3 bg-amber-50 text-amber-700 rounded-xl border border-amber-100 text-sm">
                  <AlertCircle className="w-4 h-4" />
                  এখনো কোনো নোট যোগ করা হয়নি।
                </div>
              )}
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div 
                key={idx} 
                className={cn(
                  "flex w-full",
                  msg.role === 'user' ? "justify-end" : "justify-start"
                )}
              >
                <div 
                  className={cn(
                    "max-w-[80%] p-4 rounded-2xl shadow-sm",
                    msg.role === 'user' 
                      ? "bg-[#5A5A40] text-white rounded-tr-none" 
                      : "bg-white border border-[#e5e5e0] rounded-tl-none"
                  )}
                >
                  <div className="markdown-body prose prose-sm max-w-none">
                    <Markdown>{msg.content}</Markdown>
                  </div>
                </div>
              </div>
            ))
          )}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-white border border-[#e5e5e0] p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2">
                <div className="w-2 h-2 bg-[#5A5A40] rounded-full animate-bounce [animation-delay:-0.3s]" />
                <div className="w-2 h-2 bg-[#5A5A40] rounded-full animate-bounce [animation-delay:-0.15s]" />
                <div className="w-2 h-2 bg-[#5A5A40] rounded-full animate-bounce" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-6 bg-white border-t border-[#e5e5e0]">
          <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="আপনার প্রশ্নটি এখানে লিখুন..."
              className="w-full p-4 pr-14 bg-[#f9f9f7] border border-[#e5e5e0] rounded-2xl focus:ring-2 focus:ring-[#5A5A40] focus:border-transparent outline-none transition-all"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-[#5A5A40] text-white rounded-xl hover:bg-[#4a4a34] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
          <p className="text-center text-[10px] text-[#8e8e8e] mt-3 uppercase tracking-widest">
            AI can make mistakes. Verify important information.
          </p>
        </div>
      </div>
    </div>
  );
}
