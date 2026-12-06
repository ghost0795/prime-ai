import { FormEvent, useEffect, useRef, useState } from "react";
import {
  ArrowUp, Bot, ChevronDown, Command, FileText, Globe2, ImagePlus,
  Menu, MessageSquare, Mic, MoreHorizontal, Plus, Search, Settings2,
  Sparkles, SquarePen, X
} from "lucide-react";

type Message = { id: string; role: "user" | "assistant"; content: string };
type Conversation = { id: string; title: string; messages: Message[] };

const starterPrompts = [
  { icon: Globe2, title: "Explorer un sujet", text: "Explique-moi un sujet simplement" },
  { icon: FileText, title: "Écrire quelque chose", text: "Aide-moi à rédiger un texte" },
  { icon: Code2Icon, title: "Programmer", text: "Aide-moi à créer un projet informatique" },
  { icon: Sparkles, title: "Trouver des idées", text: "Propose-moi des idées originales" },
];

function Code2Icon(props: { size?: number }) {
  return <Command size={props.size ?? 18} />;
}

const initialConversation: Conversation = {
  id: "welcome",
  title: "Nouvelle discussion",
  messages: [],
};

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    try {
      const saved = localStorage.getItem("prime-ai-conversations");
      return saved ? JSON.parse(saved) as Conversation[] : [initialConversation];
    } catch {
      return [initialConversation];
    }
  });
  const [activeId, setActiveId] = useState("welcome");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const active = conversations.find((conversation) => conversation.id === activeId) ?? conversations[0];
  const messages = active?.messages ?? [];

  useEffect(() => {
    localStorage.setItem("prime-ai-conversations", JSON.stringify(conversations));
  }, [conversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  function newChat() {
    const conversation = { id: crypto.randomUUID(), title: "Nouvelle discussion", messages: [] };
    setConversations((current) => [conversation, ...current]);
    setActiveId(conversation.id);
    setInput("");
    setSidebarOpen(false);
  }

  async function sendMessage(event?: FormEvent, suggestedText?: string) {
    event?.preventDefault();
    const text = (suggestedText ?? input).trim();
    if (!text || !active || sending) return;

    const userMessage: Message = { id: crypto.randomUUID(), role: "user", content: text };
    const nextMessages = [...messages, userMessage];
    setConversations((current) => current.map((conversation) =>
      conversation.id === active.id
        ? {
            ...conversation,
            title: conversation.messages.length === 0
              ? text.slice(0, 34) + (text.length > 34 ? "…" : "")
              : conversation.title,
            messages: [...conversation.messages, userMessage],
          }
        : conversation
    ));
    setInput("");
    setSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "Une erreur est survenue.");

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.answer,
      };
      setConversations((current) => current.map((conversation) =>
        conversation.id === active.id
          ? { ...conversation, messages: [...conversation.messages, assistantMessage] }
          : conversation
      ));
    } catch (error) {
      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: error instanceof Error ? error.message : "Impossible de contacter Prime AI.",
      };
      setConversations((current) => current.map((conversation) =>
        conversation.id === active.id
          ? { ...conversation, messages: [...conversation.messages, assistantMessage] }
          : conversation
      ));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="mobile-backdrop" aria-label="Fermer le menu" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><Sparkles size={20} /></div>
          <span className="brand-name">prime<span>ai</span></span>
          <button className="icon-button sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Fermer"><X size={18} /></button>
          <button className="icon-button desktop-collapse" aria-label="Réduire le menu"><MoreHorizontal size={19} /></button>
        </div>

        <button className="new-chat-button" onClick={newChat}>
          <SquarePen size={17} /> <span>Nouvelle discussion</span> <Plus size={16} className="new-chat-plus" />
        </button>

        <button className="sidebar-link" onClick={() => setSearchOpen((value) => !value)}>
          <Search size={17} /> Rechercher
          <span className="shortcut">⌘ K</span>
        </button>
        {searchOpen && (
          <input className="search-input" autoFocus placeholder="Rechercher une discussion…" onChange={(event) => {
            const value = event.target.value.toLowerCase();
            const match = conversations.find((conversation) => conversation.title.toLowerCase().includes(value));
            if (match) setActiveId(match.id);
          }} />
        )}

        <div className="sidebar-section-title">RÉCENT</div>
        <div className="conversation-list">
          {conversations.map((conversation) => (
            <button key={conversation.id} className={`conversation-item ${activeId === conversation.id ? "conversation-active" : ""}`} onClick={() => {
              setActiveId(conversation.id);
              setSidebarOpen(false);
            }}>
              <MessageSquare size={15} />
              <span>{conversation.title}</span>
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-icon"><Sparkles size={16} /></div>
            <div><strong>Prime AI</strong><span>Votre espace intelligent</span></div>
          </div>
          <button className="profile-button">
            <div className="avatar">P</div>
            <span><strong>Mon espace</strong><small>Version de démarrage</small></span>
            <Settings2 size={17} />
          </button>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Ouvrir le menu"><Menu size={20} /></button>
            <div className="model-picker"><span className="model-dot" /> Prime AI <ChevronDown size={15} /></div>
            <span className="preview-label">APERÇU</span>
          </div>
          <button className="topbar-action" onClick={newChat}><Plus size={16} /> <span>Nouveau chat</span></button>
        </header>

        <section className={`chat-area ${messages.length ? "chat-area-active" : ""}`}>
          {messages.length === 0 ? (
            <div className="welcome-content">
              <div className="welcome-orb"><div className="orb-inner"><Sparkles size={31} /></div></div>
              <div className="eyebrow"><span /> VOTRE ASSISTANT INTELLIGENT</div>
              <h1>Bonjour, que pouvons-nous<br /><span>imaginer ensemble ?</span></h1>
              <p className="welcome-subtitle">Posez une question, explorez une idée ou lancez un nouveau projet.</p>
              <div className="suggestion-grid">
                {starterPrompts.map(({ icon: Icon, title, text }) => (
                  <button className="suggestion-card" key={title} onClick={() => sendMessage(undefined, text)}>
                    <span className="suggestion-icon"><Icon size={18} /></span>
                    <span><strong>{title}</strong><small>{text}</small></span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="messages">
              {messages.map((message) => (
                <article key={message.id} className={`message message-${message.role}`}>
                  {message.role === "assistant" && <div className="message-avatar"><Sparkles size={16} /></div>}
                  <div className="message-content">
                    {message.role === "assistant" && <span className="message-author">Prime AI</span>}
                    <p>{message.content}</p>
                  </div>
                </article>
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </section>

        <div className="composer-wrap">
          <form className="composer" onSubmit={(event) => sendMessage(event)}>
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={sending ? "Prime AI réfléchit…" : "Écrivez votre message à Prime AI…"}
              rows={1}
              aria-label="Votre message"
            />
            <div className="composer-toolbar">
              <div className="composer-tools">
                <button type="button" className="tool-button" title="Ajouter un fichier (bientôt disponible)" disabled><Plus size={17} /></button>
                <button type="button" className="tool-button optional-tool" title="Génération d'image (bientôt disponible)" disabled><ImagePlus size={17} /></button>
                <button type="button" className="tool-button optional-tool" title="Recherche web (bientôt disponible)" disabled><Globe2 size={17} /></button>
              </div>
              <div className="composer-right">
                <button type="button" className="tool-button voice-button" title="Mode vocal (bientôt disponible)" disabled><Mic size={17} /></button>
                <button type="submit" className="send-button" disabled={!input.trim() || sending} aria-label="Envoyer"><ArrowUp size={19} /></button>
              </div>
            </div>
          </form>
          <p className="disclaimer"><Bot size={13} /> {sending ? "Prime AI prépare une réponse…" : "Prime AI peut se tromper. Vérifiez les informations importantes."}</p>
        </div>
      </main>
    </div>
  );
}