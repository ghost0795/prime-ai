import { FormEvent, useEffect, useRef, useState } from "react";
import {
  ArrowUp, Bot, ChevronDown, Command, FileText, Globe2, ImagePlus,
  Menu, MessageSquare, Mic, MoreHorizontal, Plus, Search, Settings2,
  Sparkles, SquarePen, Trash2, X
} from "lucide-react";

type Message = { id: string; role: "user" | "assistant"; content: string };
type Conversation = { id: string; title: string; messages: Message[] };

const starterPrompts = [
  { icon: Globe2, title: "Explorer un sujet", text: "Explique-moi un sujet simplement" },
  { icon: FileText, title: "Écrire quelque chose", text: "Aide-moi à rédiger un texte" },
  { icon: Command, title: "Programmer", text: "Aide-moi à créer un projet informatique" },
  { icon: Sparkles, title: "Trouver des idées", text: "Propose-moi des idées originales" },
];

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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [menuConversationId, setMenuConversationId] = useState<string | null>(null);

  const active = conversations.find((conversation) => conversation.id === activeId) ?? conversations[0];
  const messages = active?.messages ?? [];
  const filteredConversations = conversations.filter((conversation) =>
    conversation.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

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

  function cancelLongPress() {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
    longPressTimer.current = null;
  }

  function renameConversation(id: string) {
    const conversation = conversations.find((item) => item.id === id);
    if (!conversation) return;
    const nextTitle = window.prompt("Nouveau nom de la discussion :", conversation.title);
    if (nextTitle?.trim()) {
      setConversations((current) => current.map((item) =>
        item.id === id ? { ...item, title: nextTitle.trim().slice(0, 60) } : item
      ));
    }
    setMenuConversationId(null);
  }

  function deleteConversation(id: string) {
    setMenuConversationId(null);
    const remaining = conversations.filter((conversation) => conversation.id !== id);
    if (remaining.length === 0) {
      const replacement = { id: crypto.randomUUID(), title: "Nouvelle discussion", messages: [] };
      setConversations([replacement]);
      setActiveId(replacement.id);
    } else {
      setConversations(remaining);
      if (activeId === id) setActiveId(remaining[0].id);
    }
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
      if (!response.ok) throw new Error(data?.error || "Le moteur IA n'est pas encore disponible.");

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
    } catch {
      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "Le moteur IA de Prime AI n'est pas encore connecté. Tu peux déjà utiliser l'interface et retrouver tes discussions ; nous connecterons un fournisseur d'IA dans une prochaine étape.",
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
    <div className={`app-shell ${sidebarCollapsed ? "app-shell-collapsed" : ""}`}>
      {sidebarOpen && <button className="mobile-backdrop" aria-label="Fermer le menu" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""} ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><Sparkles size={20} /></div>
          <span className="brand-name">prime<span>ai</span></span>
          <button className="icon-button sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Fermer"><X size={18} /></button>
          <button className="icon-button desktop-collapse" onClick={() => setSidebarCollapsed((value) => !value)} aria-label="Réduire ou agrandir le menu"><MoreHorizontal size={19} /></button>
        </div>

        <button className="new-chat-button" onClick={newChat} title="Nouvelle discussion">
          <SquarePen size={17} /> <span>Nouvelle discussion</span> <Plus size={16} className="new-chat-plus" />
        </button>

        <button className="sidebar-link" onClick={() => { setSearchOpen((value) => !value); setSearchQuery(""); }}>
          <Search size={17} /> <span>Rechercher</span>
          <span className="shortcut">⌘ K</span>
        </button>
        {searchOpen && (
          <input className="search-input" autoFocus placeholder="Rechercher une discussion…" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
        )}

        <div className="sidebar-section-title">RÉCENT</div>
        <div className="conversation-list">
          {filteredConversations.map((conversation) => (
            <div
              key={conversation.id}
              className={`conversation-row ${activeId === conversation.id ? "conversation-active" : ""} ${menuConversationId === conversation.id ? "conversation-menu-open" : ""}`}
              onPointerDown={(event) => {
                if (event.pointerType === "touch" || event.pointerType === "pen") {
                  cancelLongPress();
                  longPressTimer.current = setTimeout(() => setMenuConversationId(conversation.id), 550);
                }
              }}
              onPointerUp={cancelLongPress}
              onPointerLeave={cancelLongPress}
              onPointerCancel={cancelLongPress}
              onContextMenu={(event) => {
                event.preventDefault();
                cancelLongPress();
                setMenuConversationId(conversation.id);
              }}
            >
              <button className="conversation-item" onClick={() => {
                if (menuConversationId === conversation.id) return;
                setActiveId(conversation.id);
                setSidebarOpen(false);
              }}>
                <MessageSquare size={15} />
                <span>{conversation.title}</span>
              </button>
              <button
                className="conversation-options-button"
                title="Options de la discussion"
                aria-label={`Options de ${conversation.title}`}
                onClick={() => setMenuConversationId((current) => current === conversation.id ? null : conversation.id)}
              >
                <MoreHorizontal size={17} />
              </button>
              {menuConversationId === conversation.id && (
                <div className="conversation-context-menu">
                  <button onClick={() => renameConversation(conversation.id)}><SquarePen size={15} /> Renommer</button>
                  <button className="danger-option" onClick={() => deleteConversation(conversation.id)}><Trash2 size={15} /> Supprimer</button>
                </div>
              )}
            </div>
          ))}
          {filteredConversations.length === 0 && <p className="empty-search">Aucune discussion trouvée.</p>}
        </div>

        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-icon"><Sparkles size={16} /></div>
            <div><strong>Prime AI</strong><span>Votre espace intelligent</span></div>
          </div>
          <div className="profile-button">
            <div className="avatar">P</div>
            <span><strong>Mon espace</strong><small>Version de démarrage</small></span>
            <Settings2 size={17} />
          </div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Ouvrir le menu"><Menu size={20} /></button>
            <div className="model-picker"><span className="model-dot" /> Prime AI <ChevronDown size={15} /></div>
            <span className="preview-label">IA NON CONNECTÉE</span>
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
              {sending && <div className="typing-indicator"><span /><span /><span /> Prime AI prépare une réponse…</div>}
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
